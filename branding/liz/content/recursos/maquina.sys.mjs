/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Recurso "Máquina do tempo dos espaços": a parte que guarda e le as copias. Uma so para o Liz inteiro
// (as janelas entram e saem); a tela e a restauracao ficam em maquina.js.
//
// Cada copia e um arquivo pequeno e comprimido em <perfil>/liz-maquina/<hora>-<tipo>.json, com os espacos,
// as pastas e as abas (endereco, titulo e o que o Liz guarda na aba). Nada sai do computador.
// Olha a cada 10 minutos e so grava se algo mudou (titulo de pagina que muda sozinho nao conta).
// Guarda uma copia por hora no ultimo dia, uma por dia nos ultimos 30 dias, e por 7 dias as copias
// "antes" (feitas logo antes de cada volta no tempo). Janela anonima nunca entra.
// Limpar o historico no Firefox tambem apaga as copias do mesmo periodo; "Esquecer este site" tira o site delas.

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  PrivateBrowsingUtils: "resource://gre/modules/PrivateBrowsingUtils.sys.mjs",
  SessionStore: "moz-src:///browser/components/sessionstore/SessionStore.sys.mjs",
});

const MINUTO = 60000, HORA = 60 * MINUTO, DIA = 24 * HORA;
const TOPICOS = ["browser:purge-session-history", "browser:purge-session-history-for-domain", "quit-application-granted", "browser-lastwindow-close-granted"];
// o que outros pedacos do Liz guardam na aba e volta junto com ela
const EXTRAS = ["liz-space-pin", "liz-title", "liz-icon", "liz-sub", "liz-sub-closed", "liz-feed", "liz-feed-item", "liz-feed-novo"];
const VALE = /^(https?|file|ftp|about|moz-extension|view-source|chrome):/i;
const VAZIAS = ["about:blank", "about:newtab", "about:home", "about:privatebrowsing", "chrome://browser/content/blanktab.html"];
const NOME = /^(\d{12,14})-(auto|antes)\.json$/;

const valor = (tab, chave) => {
  try {
    return lazy.SessionStore.getCustomTabValue(tab, chave) || "";
  } catch (e) {
    return "";
  }
};

// a mesma coisa para comparar: titulo e pasta aberta/fechada nao contam como mudanca
export const chaveDe = x => JSON.stringify(x, (k, v) => (["titulo", "fechada", "liz-feed-novo", "liz-sub-closed"].includes(k) ? undefined : v));

export const LizMaquina = {
  INTERVALO: 10 * MINUTO,
  PRIMEIRA: MINUTO,
  EXTRAS,
  janelas: new Set(),
  _timer: null,
  _ultima: "", // chave da ultima copia gravada
  _fila: Promise.resolve(),

  get pasta() {
    return PathUtils.join(PathUtils.profileDir, "liz-maquina");
  },

  entrar(win) {
    this.janelas.add(win);
    if (this.janelas.size > 1) {
      return;
    }
    for (let t of TOPICOS) {
      Services.obs.addObserver(this, t);
    }
    this._ultima = "";
    this._agendar(this.PRIMEIRA);
  },
  sair(win) {
    if (!this.janelas.delete(win) || this.janelas.size) {
      return;
    }
    for (let t of TOPICOS) {
      Services.obs.removeObserver(this, t);
    }
    this._timer?.cancel();
    this._timer = null;
  },
  _agendar(ms) {
    this._timer?.cancel();
    this._timer = Cc["@mozilla.org/timer;1"].createInstance(Ci.nsITimer);
    this._timer.initWithCallback(() => {
      this._agendar(this.INTERVALO);
      this.salvar("auto").catch(e => console.error("Liz: maquina do tempo", e));
    }, ms, Ci.nsITimer.TYPE_ONE_SHOT);
  },

  observe(subject, topic, data) {
    if (topic === "quit-application-granted" || topic === "browser-lastwindow-close-granted") {
      this.salvar("auto").catch(() => {});
    } else if (topic === "browser:purge-session-history") {
      // sem data = tudo; com data = microssegundos a partir de quando limpar
      let desde = Number(data) / 1000 || 0;
      this._emFila(() => this._apagar(c => c.t >= desde)).catch(console.error);
    } else if (topic === "browser:purge-session-history-for-domain" && data) {
      this._emFila(() => this._esquecerSite(String(data).toLowerCase())).catch(console.error);
    }
  },
  // gravar, apagar e reescrever nunca acontecem ao mesmo tempo
  _emFila(fn) {
    let p = this._fila.then(fn);
    this._fila = p.catch(() => {});
    return p;
  },

  // ---------------------------------------------------------------- foto de agora
  // null se a sessao ainda nao terminou de voltar (nao pode virar uma copia "vazia")
  fotografar() {
    let espacos = null, mapa = new Map();
    for (let win of this.janelas) {
      let L = win.LizBrowser;
      if (win.closed || !L?._ready || lazy.PrivateBrowsingUtils.isWindowPrivate(win)) {
        continue;
      }
      if (!espacos) {
        espacos = L.spaces.map(s => ({ ...s, itens: [] }));
        for (let e of espacos) {
          mapa.set(e.id, e);
        }
      }
      let pastas = new Map();
      for (let tab of win.gBrowser.tabs) {
        if (tab.pinned || tab.closing || tab.hasAttribute("liz-glance")) {
          continue;
        }
        let esp = mapa.get(tab.getAttribute("liz-space") || valor(tab, "liz-space"));
        if (!esp) {
          continue;
        }
        let lista = esp.itens;
        let g = tab.group;
        if (g) {
          let k = esp.id + "|" + g.id;
          if (!pastas.has(k)) {
            let p = { pasta: g.label || "", cor: g.color, fechada: !!g.collapsed, abas: [] };
            pastas.set(k, p);
            lista.push(p);
          }
          let p = pastas.get(k);
          let feed = valor(tab, "liz-feed");
          if (feed) {
            p.feed = feed;
          }
          lista = p.abas;
        }
        let aba = !L.isFolderKeeper(tab) && this._aba(L, tab);
        if (aba) {
          lista.push(aba);
        }
      }
    }
    return espacos;
  },
  _aba(L, tab) {
    // aba que ainda nao carregou: a sessao sabe o endereco sem precisar montar o estado inteiro
    let url = lazy.SessionStore.getLazyTabValue(tab, "url") || L.tabUrl(tab) || "";
    if (!VALE.test(url) || VAZIAS.includes(url) || url.length > 8000) {
      return null;
    }
    let aba = { url, titulo: tab.label || url };
    if (tab.userContextId) {
      aba.perfil = tab.userContextId;
    }
    for (let k of EXTRAS) {
      let v = valor(tab, k);
      if (v) {
        (aba.extras ||= {})[k] = v;
      }
    }
    return aba;
  },

  // ---------------------------------------------------------------- arquivos
  // devolve a hora da copia que tem o estado de agora. "auto" so grava se mudou; "antes" grava sempre
  salvar(tipo) {
    let espacos = this.fotografar();
    if (!espacos) {
      return tipo === "auto" ? Promise.resolve(0) : Promise.reject(new Error("sem janela pronta"));
    }
    let t = Date.now();
    return this._emFila(async () => {
      let chave = chaveDe(espacos);
      if (tipo === "auto") {
        if (!this._ultima) {
          let ult = (await this.listar()).at(-1);
          this._ultima = ult ? chaveDe((await this.ler(ult))?.espacos ?? null) : "";
        }
        if (chave === this._ultima) {
          return 0;
        }
      }
      await IOUtils.makeDirectory(this.pasta, { ignoreExisting: true });
      let arq = PathUtils.join(this.pasta, `${t}-${tipo}.json`);
      await IOUtils.writeJSON(arq, { v: 1, t, tipo, espacos }, { compress: true, tmpPath: arq + ".tmp" });
      this._ultima = chave;
      await this._enxugar();
      return t;
    });
  },
  // da mais antiga para a mais nova
  async listar() {
    if (!(await IOUtils.exists(this.pasta))) {
      return [];
    }
    let out = [];
    for (let arquivo of await IOUtils.getChildren(this.pasta)) {
      let m = PathUtils.filename(arquivo).match(NOME);
      if (m) {
        out.push({ t: Number(m[1]), tipo: m[2], arquivo });
      }
    }
    return out.sort((a, b) => a.t - b.t);
  },
  async ler(copia) {
    try {
      let d = await IOUtils.readJSON(copia.arquivo, { decompress: true });
      return Array.isArray(d?.espacos) ? d : null;
    } catch (e) {
      console.warn("Liz: copia ilegivel", copia.arquivo, e);
      return null;
    }
  },
  async lerTudo() {
    await this._fila;
    let r = await Promise.all((await this.listar()).map(c => this.ler(c)));
    return r.filter(Boolean);
  },
  async _enxugar(agora = Date.now()) {
    let lista = await this.listar();
    let fora = new Set(), vagas = new Set();
    for (let c of lista.slice(0, -1).reverse()) {
      let idade = agora - c.t;
      if (c.tipo === "antes" && idade < 7 * DIA) {
        continue;
      }
      let d = new Date(c.t);
      let vaga = d.toDateString() + (idade < DIA ? " " + d.getHours() : "");
      if (idade > 30 * DIA || vagas.has(vaga)) {
        fora.add(c.t);
      }
      vagas.add(vaga);
    }
    if (fora.size) {
      await this._apagar(c => fora.has(c.t));
    }
  },
  async _apagar(quais) {
    for (let c of await this.listar()) {
      if (quais(c)) {
        await IOUtils.remove(c.arquivo, { ignoreAbsent: true });
      }
    }
    this._ultima = "";
  },
  apagarTudo() {
    return this._emFila(() => this._apagar(() => true));
  },
  async _esquecerSite(site) {
    let fica = a => {
      let u = URL.parse(a.url.replace(/^view-source:/, ""));
      return !u?.hostname || (u.hostname !== site && !u.hostname.endsWith("." + site));
    };
    for (let c of await this.listar()) {
      let d = await this.ler(c);
      if (!d) {
        continue;
      }
      let antes = chaveDe(d.espacos);
      for (let e of d.espacos) {
        e.itens = e.itens.filter(i => i.abas || fica(i));
        for (let p of e.itens) {
          if (p.abas) {
            p.abas = p.abas.filter(fica);
          }
        }
      }
      if (chaveDe(d.espacos) !== antes) {
        await IOUtils.writeJSON(c.arquivo, d, { compress: true, tmpPath: c.arquivo + ".tmp" });
      }
    }
    this._ultima = "";
  },
};
