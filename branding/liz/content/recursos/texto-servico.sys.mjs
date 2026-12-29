/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Recurso "Texto digitado volta", parte unica do navegador: guarda os textos em liz-textos.json no perfil
// (so neste PC), apaga os velhos e avisa a janela quando um texto volta. Existe so enquanto a funcao esta ligada.
import { LizSensivel } from "chrome://branding/content/recursos/sensivel.sys.mjs";
import { LizTrancados } from "chrome://branding/content/recursos/trancados.sys.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  AsyncShutdown: "resource://gre/modules/AsyncShutdown.sys.mjs",
  clearInterval: "resource://gre/modules/Timer.sys.mjs",
  clearTimeout: "resource://gre/modules/Timer.sys.mjs",
  setInterval: "resource://gre/modules/Timer.sys.mjs",
  setTimeout: "resource://gre/modules/Timer.sys.mjs",
});

const DIA = 864e5;
const MAX_TEXTOS = 200;
const MAX_TOTAL = 4e6; // letras, somando tudo
const NOME = "LizTexto";

export const LizTexto = {
  ligado: false,
  textos: new Map(), // uid -> { uid, chave, url, titulo, campo, base, valor, quando, enviado, espaco }
  donos: new Map(), // uid -> innerWindowId da pagina que esta com o texto agora

  get arquivo() {
    return PathUtils.join(PathUtils.profileDir, "liz-textos.json");
  },
  get dias() {
    return Math.max(1, Services.prefs.getIntPref("liz.texto.dias", 7));
  },

  ligar() {
    if (this.ligado) {
      return;
    }
    this.ligado = true;
    this.pronto = this.carregar();
    ChromeUtils.registerWindowActor(NOME, {
      parent: { esModuleURI: "chrome://branding/content/recursos/texto-servico.sys.mjs" },
      child: {
        esModuleURI: "chrome://branding/content/recursos/texto-child.sys.mjs",
        events: {
          DOMContentLoaded: {},
          input: { capture: true, mozSystemGroup: true },
          beforeinput: { capture: true, mozSystemGroup: true },
          paste: { capture: true, mozSystemGroup: true, createActor: false },
          focusin: { capture: true, mozSystemGroup: true },
          // estes nao criam nada: so contam quando a pagina ja tem texto sendo guardado
          submit: { capture: true, mozSystemGroup: true, createActor: false },
          click: { capture: true, mozSystemGroup: true, createActor: false },
          keydown: { capture: true, mozSystemGroup: true, createActor: false },
          pagehide: { createActor: false },
        },
      },
      matches: ["http://*/*", "https://*/*"],
      messageManagerGroups: ["browsers"],
      allFrames: true,
      // roda em pagina comum: por isso o pai confere o site, o dono e o tamanho de tudo o que chega (LizTextoParent)
      safeForUntrustedWebProcess: true,
    });
    this.ouvir = evs => this.historico(evs);
    PlacesObservers.addListener(["page-removed", "history-cleared"], this.ouvir);
    Services.obs.addObserver(this, "browser:purge-session-history");
    this.sumiu ||= ids => this.pronto.then(() => this.apagar([...this.textos.values()].filter(t => ids.includes(t.espaco)).map(t => t.uid)));
    LizTrancados.ouvir(this.sumiu);
    this.relogio = lazy.setInterval(() => this.limpar() && this.gravarLogo(), 36e5);
    this.fim ||= () => this.gravar();
    lazy.AsyncShutdown.profileBeforeChange.addBlocker("Liz: textos digitados", this.fim);
  },

  // desligou: nada fica para tras, nem o arquivo
  async desligar() {
    if (!this.ligado) {
      return;
    }
    this.ligado = false;
    ChromeUtils.unregisterWindowActor(NOME);
    PlacesObservers.removeListener(["page-removed", "history-cleared"], this.ouvir);
    Services.obs.removeObserver(this, "browser:purge-session-history");
    LizTrancados.parar(this.sumiu);
    lazy.clearInterval(this.relogio);
    lazy.clearTimeout(this.timer);
    this.timer = null;
    lazy.AsyncShutdown.profileBeforeChange.removeBlocker(this.fim);
    this.textos.clear();
    this.donos.clear();
    await this.escrita;
    if (!this.ligado) {
      await IOUtils.remove(this.arquivo, { ignoreAbsent: true });
    }
  },

  async carregar() {
    await this.escrita;
    try {
      for (let t of (await IOUtils.readJSON(this.arquivo)).textos) {
        if (this.ligado && t.uid && t.chave && typeof t.valor === "string" && !this.textos.has(t.uid)) {
          this.textos.set(t.uid, t);
        }
      }
    } catch (e) {
      if (!DOMException.isInstance(e) || e.name !== "NotFoundError") {
        console.error("Liz: textos guardados", e);
      }
    }
    if (this.limpar()) {
      this.gravarLogo();
    }
  },
  vencido(t) {
    return Date.now() - t.quando > (t.enviado ? 1 : this.dias) * DIA;
  },
  limpar() {
    let antes = this.textos.size, soma = 0, n = 0;
    for (let t of [...this.textos.values()].sort((a, b) => b.quando - a.quando)) {
      soma += t.valor.length;
      if (this.vencido(t) || ++n > MAX_TEXTOS || soma > MAX_TOTAL) {
        this.textos.delete(t.uid);
      }
    }
    return this.textos.size !== antes;
  },
  gravarLogo() {
    if (this.ligado) {
      this.timer ||= lazy.setTimeout(() => this.gravar(), 2000);
    }
  },
  async gravar() {
    lazy.clearTimeout(this.timer);
    this.timer = null;
    await this.pronto;
    if (!this.ligado) {
      return;
    }
    let textos = [...this.textos.values()];
    this.escrita = (async () => {
      try {
        if (textos.length) {
          await IOUtils.writeJSON(this.arquivo, { versao: 1, textos }, { tmpPath: this.arquivo + ".tmp" });
        } else {
          await IOUtils.remove(this.arquivo, { ignoreAbsent: true });
        }
      } catch (e) {
        console.error("Liz: gravar textos", e);
      }
    })();
    await this.escrita;
  },

  apagar(uids) {
    for (let u of uids || [...this.textos.keys()]) {
      this.textos.delete(u);
      this.donos.delete(u);
    }
    // as paginas abertas param de seguir o texto apagado
    for (let bc of this.contextos()) {
      try {
        bc.currentWindowGlobal?.getExistingActor(NOME)?.sendAsyncMessage("esquecer", { uids });
      } catch (e) {}
    }
    this.gravarLogo();
  },
  *contextos() {
    for (let w of Services.wm.getEnumerator("navigator:browser")) {
      for (let b of w.gBrowser?.browsers || []) {
        if (b.browsingContext) {
          yield* b.browsingContext.getAllBrowsingContextsInSubtree();
        }
      }
    }
  },

  // apagar o historico apaga tambem os textos
  observe(s, topico, desde) {
    let us = Number(desde) || 0;
    this.pronto.then(() => this.apagar([...this.textos.values()].filter(t => t.quando * 1000 >= us).map(t => t.uid)));
  },
  historico(evs) {
    for (let ev of evs) {
      if (ev.type === "history-cleared") {
        this.pronto.then(() => this.apagar());
      } else if (ev.reason !== PlacesVisitRemoved.REASON_EXPIRED) {
        let k = LizSensivel.chave(ev.url);
        let u = [...this.textos.values()].filter(t => t.url === k).map(t => t.uid);
        if (u.length) {
          this.apagar(u);
        }
      }
    }
  },

  // L: a janela que vai mostrar; texto de espaco trancado nela nao entra
  lista(L) {
    this.limpar();
    let fora = LizTrancados.fechados(L);
    return [...this.textos.values()].filter(t => !fora.includes(t.espaco)).sort((a, b) => b.quando - a.quando);
  },
  // a pessoa quer este texto de volta na pagina dele
  reativar(uid) {
    let t = this.textos.get(uid);
    if (t) {
      t.enviado = false;
      this.donos.delete(uid);
      this.gravarLogo();
    }
    return t;
  },
  usado(uid, meu) {
    let id = this.donos.get(uid);
    if (!id || id === meu) {
      return false;
    }
    let g = WindowGlobalParent.getByInnerWindowId(id);
    return !!g && g.isCurrentGlobal && !g.isClosed;
  },
};

export class LizTextoParent extends JSWindowActorParent {
  // o endereco vem da pagina: so vale se for do mesmo site dela
  chave(url) {
    let doc = this.manager.documentURI;
    if (!LizTexto.ligado || this.browsingContext.usePrivateBrowsing || !doc) {
      return null;
    }
    try {
      if (Services.io.newURI(url).prePath !== doc.prePath || LizSensivel.endereco(url)) {
        return null;
      }
    } catch (e) {
      return null;
    }
    return url + "|" + this.manager.documentPrincipal.originSuffix;
  }
  get L() {
    return this.browsingContext.topChromeWindow?.LizBrowser;
  }
  get espaco() {
    let win = this.browsingContext.topChromeWindow;
    return LizTrancados.de(this.L, win?.gBrowser?.getTabForBrowser(this.browsingContext.top.embedderElement));
  }
  avisar(tipo, uids) {
    let bc = this.browsingContext.top, win = bc.topChromeWindow;
    let textos = uids.map(u => LizTexto.textos.get(u)).filter(Boolean);
    if (win && textos.length) {
      win.LizRecursos?.modulos.texto?.aviso?.(tipo, bc.embedderElement, textos, this);
    }
  }
  async receiveMessage(m) {
    let d = m.data;
    if (m.name === "pedir") {
      let k = this.chave(d.url);
      await LizTexto.pronto;
      let meu = this.manager.innerWindowId;
      return !k ? [] : LizTexto.lista(this.L).filter(t => t.chave === k && !t.enviado && !LizTexto.usado(t.uid, meu))
        .map(({ uid, campo, base, valor }) => ({ uid, campo, base, valor }));
    }
    await LizTexto.pronto;
    if (!LizTexto.ligado || this.browsingContext?.usePrivateBrowsing) {
      return undefined;
    }
    let t = LizTexto.textos.get(d.uid);
    // uma pagina so mexe em texto do proprio site
    if (t && !this.chave(t.url)) {
      return undefined;
    }
    switch (m.name) {
      case "salvar": {
        let k = this.chave(d.url);
        if (k && (!t || t.chave === k) && typeof d.valor === "string" && d.valor.length <= 500000) {
          LizTexto.textos.set(d.uid, { uid: d.uid, chave: k, url: d.url, titulo: d.titulo, campo: d.campo, base: d.base, valor: d.valor, quando: Date.now(), enviado: false, espaco: this.espaco });
          LizTexto.donos.set(d.uid, this.manager.innerWindowId);
          LizTexto.limpar();
          LizTexto.gravarLogo();
        }
        break;
      }
      case "dono":
        if (t) {
          LizTexto.donos.set(d.uid, this.manager.innerWindowId);
        }
        break;
      case "enviado":
        if (t) {
          t.enviado = true;
          t.quando = Date.now();
          LizTexto.gravarLogo();
        }
        break;
      case "apagar":
        LizTexto.textos.delete(d.uid);
        LizTexto.gravarLogo();
        break;
      case "voltou":
      case "espera":
        this.avisar(m.name, d.uids);
        break;
    }
    return undefined;
  }
}
