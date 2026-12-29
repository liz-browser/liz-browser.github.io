/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Recurso "Aviso de extensão que mudou de dono": a parte que confere. Uma so para o Liz inteiro; os avisos
// e a lista ficam em extdono.js.
//
// O que da para saber: a loja da Mozilla publica quem sao os desenvolvedores de cada extensao (numero da conta
// e nome). O Liz guarda essa lista e compara uma vez por dia e na hora de cada atualizacao. Se entrou uma conta
// que nao estava la, a atualizacao e segurada ate a pessoa decidir.
// O que NAO da para saber: extensao de fora da loja; conta vendida ou emprestada com a senha (o numero e o mesmo);
// troca feita antes de ligar este recurso. A loja tambem nao diz o motivo da troca.
// O que e enviado: so a lista dos codigos das extensoes, sem cookies, para o mesmo endereco da loja que o Firefox
// ja consulta todo dia (pref extensions.getAddons.get.url). Nada vai para o Liz.
//
// Guardado em liz.extdono.dados: { id: { a: [[numero, nome]], t: hora, fora: 1, falhas: n, alerta: {...} } }

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  AddonManager: "resource://gre/modules/AddonManager.sys.mjs",
  AddonManagerPrivate: "resource://gre/modules/AddonManager.sys.mjs",
  clearTimeout: "resource://gre/modules/Timer.sys.mjs",
  setTimeout: "resource://gre/modules/Timer.sys.mjs",
});

const HORA = 3600000, DIA = 24 * HORA;
const PREF = "liz.extdono.dados", PREF_ULTIMA = "liz.extdono.ultima";
const POR_VEZ = 25; // a loja responde ate 25 por pagina

export const LizExtDono = {
  janelas: new Set(),
  _timer: null,
  _dados: null,

  get dados() {
    if (!this._dados) {
      try {
        this._dados = JSON.parse(Services.prefs.getStringPref(PREF, "{}")) || {};
      } catch (e) {
        this._dados = {};
      }
    }
    return this._dados;
  },
  _gravar() {
    Services.prefs.setStringPref(PREF, JSON.stringify(this.dados));
  },
  get ultima() {
    return Number(Services.prefs.getStringPref(PREF_ULTIMA, "0")) || 0;
  },

  // ---------------------------------------------------------------- ligar e desligar
  entrar(win) {
    this.janelas.add(win);
    if (this.janelas.size > 1) {
      return;
    }
    this._dados = null;
    lazy.AddonManager.addInstallListener(this);
    lazy.AddonManager.addAddonListener(this);
    this._agendar(20000);
  },
  sair(win) {
    if (!this.janelas.delete(win) || this.janelas.size) {
      return;
    }
    lazy.AddonManager.removeInstallListener(this);
    lazy.AddonManager.removeAddonListener(this);
    this._timer?.cancel();
    this._timer = null;
  },
  _agendar(ms) {
    this._timer?.cancel();
    this._timer = Cc["@mozilla.org/timer;1"].createInstance(Ci.nsITimer);
    this._timer.initWithCallback(async () => {
      if (Date.now() - this.ultima >= DIA) {
        await this.conferir().catch(e => console.warn("Liz: donos das extensoes", e));
      }
      if (this.janelas.size) {
        this._agendar(HORA);
      }
    }, ms, Ci.nsITimer.TYPE_ONE_SHOT);
  },
  _avisar(id) {
    for (let w of Services.wm.getEnumerator("navigator:browser")) {
      w.LizRecursos?.extdonoMudou?.(id);
    }
  },

  // ---------------------------------------------------------------- loja
  // so extensoes que a pessoa instalou (temas, as que vem no navegador e as de sistema ficam de fora)
  vale(a) {
    return a?.type === "extension" && !a.isBuiltin && !a.isSystem && !a.temporarilyInstalled;
  },
  async instaladas() {
    return (await lazy.AddonManager.getAddonsByTypes(["extension"])).filter(a => this.vale(a));
  },
  // Map id -> [[numero, nome]]; quem nao esta na loja nao aparece no Map. Lanca erro se a loja nao responder
  async perguntar(ids) {
    let achados = new Map();
    for (let i = 0; i < ids.length; i += POR_VEZ) {
      let parte = ids.slice(i, i + POR_VEZ);
      let modelo = Services.prefs.getStringPref("extensions.getAddons.get.url", "");
      let url = Services.urlFormatter.formatURL(modelo.replace("%IDS%", parte.map(encodeURIComponent).join(",")));
      if (!/^https?:/.test(url)) {
        throw new Error("loja desligada");
      }
      let corta = new AbortController(), relogio = lazy.setTimeout(() => corta.abort(), 15000);
      let d;
      try {
        let r = await fetch(url, { credentials: "omit", cache: "no-store", signal: corta.signal });
        if (!r.ok) {
          throw new Error("loja respondeu " + r.status);
        }
        d = await r.json();
      } finally {
        lazy.clearTimeout(relogio);
      }
      if (!Array.isArray(d?.results)) {
        throw new Error("resposta estranha da loja");
      }
      for (let x of d.results) {
        let autores = (x.authors || []).filter(a => a?.id).map(a => [a.id, String(a.name || a.username || a.id).slice(0, 80)]);
        if (parte.includes(x.guid) && autores.length) {
          achados.set(x.guid, autores);
        }
      }
    }
    return achados;
  },

  // compara com o que estava guardado. Devolve true se ha um aviso esperando decisao
  _comparar(addon, agora) {
    let d = (this.dados[addon.id] ||= {});
    d.t = Date.now();
    delete d.falhas;
    if (!agora) {
      // nao esta na loja (ou saiu dela): nao da para saber; mantem o que ja se sabia
      d.fora = 1;
      return !!d.alerta;
    }
    delete d.fora;
    if (!d.a) {
      d.a = agora;
      return false;
    }
    let antes = new Set(d.a.map(x => x[0]));
    let entrou = agora.filter(x => !antes.has(x[0]));
    if (!entrou.length) {
      // ninguem novo: so atualiza nomes e quem saiu (e, se a troca foi desfeita, o aviso some)
      d.a = agora;
      delete d.alerta;
      return false;
    }
    let ficou = agora.some(x => antes.has(x[0]));
    let novo = !d.alerta || JSON.stringify(d.alerta.para) !== JSON.stringify(agora);
    d.alerta = { para: agora, entrou: entrou.map(x => x[1]), total: !ficou, nome: addon.name, versao: novo ? "" : d.alerta.versao };
    return true;
  },

  async conferir() {
    let lista = await this.instaladas();
    let ids = new Set(lista.map(a => a.id));
    for (let id of Object.keys(this.dados)) {
      if (!ids.has(id)) {
        delete this.dados[id];
      }
    }
    if (lista.length) {
      let achados = await this.perguntar([...ids]);
      if (!this.janelas.size) {
        return;
      }
      for (let a of lista) {
        this._comparar(a, achados.get(a.id));
      }
    }
    Services.prefs.setStringPref(PREF_ULTIMA, String(Date.now()));
    this._gravar();
    for (let a of lista) {
      if (this.dados[a.id].alerta) {
        this._avisar(a.id);
      }
    }
  },

  // ---------------------------------------------------------------- atualizacoes
  // o arquivo novo ja foi baixado e conferido, mas ainda nao foi instalado: entra uma pergunta antes
  onDownloadEnded(install) {
    let velho = install.existingAddon;
    if (!this.vale(velho)) {
      return;
    }
    let original = install.promptHandler;
    install.promptHandler = async info => {
      if (this.janelas.size && (await this._segurar(velho, install.version))) {
        // rejeitar sem valor = cancelar sem erro; o Firefox tenta de novo na proxima verificacao
        return Promise.reject();
      }
      return original?.(info);
    };
  },
  async _segurar(addon, versao) {
    let segura;
    try {
      segura = this._comparar(addon, (await this.perguntar([addon.id])).get(addon.id));
    } catch (e) {
      // a loja nao respondeu: espera a proxima verificacao, mas no maximo 3 vezes seguidas, para uma
      // correcao de seguranca nao ficar presa para sempre
      let d = (this.dados[addon.id] ||= {});
      d.falhas = (d.falhas || 0) + 1;
      segura = !!d.alerta || d.falhas <= 3;
      if (d.falhas > 3) {
        delete d.falhas;
      }
      console.warn(`Liz: nao deu para conferir o dono de ${addon.id}`, e);
    }
    let al = this.dados[addon.id].alerta;
    if (al) {
      al.versao = versao || "";
    }
    this._gravar();
    if (al) {
      this._avisar(addon.id);
    }
    return segura;
  },
  // extensao nova: guarda logo quem e o dono
  onInstallEnded(install, addon) {
    if (!install.existingAddon && this.vale(addon)) {
      this.perguntar([addon.id]).then(m => {
        if (this.janelas.size) {
          this._comparar(addon, m.get(addon.id));
          this._gravar();
        }
      }).catch(() => {}); // sem resposta agora: a conferencia do dia pega
    }
  },
  onUninstalled(addon) {
    if (this.dados[addon.id]) {
      delete this.dados[addon.id];
      this._gravar();
      this._avisar(addon.id);
    }
  },

  // ---------------------------------------------------------------- decisoes da pessoa
  async confiar(id) {
    let d = this.dados[id];
    if (!d?.alerta) {
      return;
    }
    let tinha = d.alerta.versao;
    d.a = d.alerta.para;
    delete d.alerta;
    this._gravar();
    this._avisar(id);
    if (tinha) {
      // a mesma verificacao diaria do Firefox: respeita "atualizar automaticamente" e pede permissoes novas
      lazy.AddonManagerPrivate.backgroundUpdateCheck().catch(() => {});
    }
  },
  async desativar(id) {
    await (await lazy.AddonManager.getAddonByID(id))?.disable();
    this._avisar(id);
  },
  async remover(id) {
    await (await lazy.AddonManager.getAddonByID(id))?.uninstall();
  },
};
