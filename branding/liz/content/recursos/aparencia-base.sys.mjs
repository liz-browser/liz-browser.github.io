/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// "Mudar a cara dos sites", parte unica do navegador: guarda o que foi mudado em cada site (pref liz.aparencia.sites),
// entrega as paginas pelo sharedData e recebe do seletor de mouse o que esconder.
// Em janela anonima o que ja esta salvo vale, mas o que se muda ali some ao fechar a janela.

const ATOR = "LizAparencia";
const PREF = "liz.aparencia.sites";
const texto = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");

export class LizAparenciaParent extends JSWindowActorParent {
  receiveMessage({ name, data }) {
    let bc = this.browsingContext?.top;
    let nav = bc?.embedderElement;
    let win = nav?.ownerDocument?.defaultView;
    let host = LizAparencia.host(this.manager.documentPrincipal?.URI);
    if (!win || !host || !data) {
      return;
    }
    // vem de um processo de pagina: confere tudo antes de guardar
    if (name === "base") {
      let d = LizAparencia.ler(host, bc.usePrivateBrowsing);
      let esq = data.esquema === "escuro" ? "escuro" : "claro";
      if (d && d.base?.[esq] !== !!data.escura) {
        LizAparencia.guardar(host, { ...d, base: { ...d.base, [esq]: !!data.escura } }, bc.usePrivateBrowsing);
      }
      return;
    }
    if (LizAparencia.escolhendo !== nav) {
      return; // so com o seletor aberto por quem esta usando
    }
    if (name === "pegou") {
      LizAparencia.ouvinte?.pegou(host, { s: texto(data.s, 1000), t: texto(data.t, 500), q: Number(data.q) || 0, n: texto(data.n, 60) });
    } else if (name === "terminou") {
      LizAparencia.ouvinte?.terminou();
    }
  }
}

export const LizAparencia = {
  janelas: new Set(),
  registrado: false,
  sites: null,
  anonimos: {},
  escolhendo: null,
  ouvinte: null,

  host(uri) {
    try {
      return /^https?$/.test(uri.scheme) ? uri.host.replace(/^www\./, "") : "";
    } catch (e) {
      return "";
    }
  },

  entrar(win) {
    this.janelas.add(win);
    if (this.registrado) {
      return;
    }
    this.registrado = true;
    try {
      this.sites = JSON.parse(Services.prefs.getStringPref(PREF, "{}")) || {};
    } catch (e) {
      this.sites = {};
    }
    this.publicar();
    Services.obs.addObserver(this, "last-pb-context-exited");
    Services.obs.addObserver(this, "quit-application-granted");
    try {
      ChromeUtils.registerWindowActor(ATOR, {
        parent: { esModuleURI: "chrome://branding/content/recursos/aparencia-base.sys.mjs" },
        child: {
          esModuleURI: "chrome://branding/content/recursos/aparencia-child.sys.mjs",
          events: { DOMDocElementInserted: {}, DOMContentLoaded: { createActor: false }, pageshow: { createActor: false } },
        },
        allFrames: true,
        matches: ["http://*/*", "https://*/*"],
        messageManagerGroups: ["browsers"],
        // tudo o que a pagina manda e conferido em receiveMessage
        safeForUntrustedWebProcess: true,
      });
    } catch (e) {
      if (e.name !== "NotSupportedError") {
        throw e;
      }
    }
    for (let h of Object.keys(this.sites)) {
      this.avisar(h);
    }
  },

  sair(win, motivo) {
    this.janelas.delete(win);
    if (this.janelas.size) {
      return;
    }
    this.salvarJa();
    this.registrado = false;
    Services.obs.removeObserver(this, "last-pb-context-exited");
    Services.obs.removeObserver(this, "quit-application-granted");
    if (motivo === "desligou") {
      this.paraAbas(g => g.getActor(ATOR).sendAsyncMessage("fim"));
      Services.ppmm.sharedData.delete("liz:aparencia");
      Services.ppmm.sharedData.delete("liz:aparencia-anonima");
      ChromeUtils.unregisterWindowActor(ATOR);
    }
  },

  observe(s, topico) {
    if (topico === "last-pb-context-exited") {
      this.anonimos = {};
      this.publicar();
    } else {
      this.salvarJa();
    }
  },

  ler(host, anonima) {
    return (anonima && host in this.anonimos ? this.anonimos[host] : this.sites[host]) || null;
  },

  // o que nao muda nada nao fica guardado
  vazio(d) {
    return !d || !d.cor && !d.fundo && !d.letra && !d.shorts && !d.esconder?.length;
  },

  guardar(host, d, anonima) {
    if (anonima) {
      this.anonimos[host] = this.vazio(d) ? null : d;
    } else if (this.vazio(d)) {
      delete this.sites[host];
    } else {
      this.sites[host] = d;
    }
    this.publicar();
    if (!anonima && !this.timer) {
      // arrastar a barra muda dezenas de vezes por segundo: grava uma vez
      this.timer = Cc["@mozilla.org/timer;1"].createInstance(Ci.nsITimer);
      this.timer.initWithCallback(() => this.salvarJa(), 600, Ci.nsITimer.TYPE_ONE_SHOT);
    }
  },

  salvarJa() {
    if (this.timer) {
      this.timer.cancel();
      this.timer = null;
      Object.keys(this.sites).length ? Services.prefs.setStringPref(PREF, JSON.stringify(this.sites)) : Services.prefs.clearUserPref(PREF);
    }
  },

  publicar() {
    let anon = Object.entries(this.anonimos).filter(([, d]) => d);
    let sd = Services.ppmm.sharedData;
    sd.set("liz:aparencia", new Map(Object.entries(this.sites)));
    sd.set("liz:aparencia-anonima", new Map([...Object.entries(this.sites).filter(([h]) => !(h in this.anonimos)), ...anon]));
    sd.flush(); // senao uma pagina aberta logo em seguida ainda le o valor antigo
  },

  mudar(host, d, anonima) {
    this.guardar(host, d, anonima);
    this.avisar(host);
  },

  // em todas as janelas, tambem nas pequenas sem barras (janelinha rapida), onde os Recursos nao rodam
  paraAbas(fn) {
    for (let w of Services.wm.getEnumerator("navigator:browser")) {
      for (let b of w.gBrowser?.browsers || []) {
        for (let bc of b.browsingContext?.getAllBrowsingContextsInSubtree() || []) {
          try {
            bc.currentWindowGlobal && fn(bc.currentWindowGlobal);
          } catch (e) {
            // pagina interna do navegador
          }
        }
      }
    }
  },

  avisar(host) {
    this.paraAbas(g => {
      if (this.host(g.documentPrincipal?.URI) === host) {
        g.getActor(ATOR).sendAsyncMessage("aplicar", this.ler(host, g.browsingContext.usePrivateBrowsing));
      }
    });
  },

  ator(nav) {
    try {
      return nav.browsingContext.currentWindowGlobal.getActor(ATOR);
    } catch (e) {
      return null;
    }
  },
};
