/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Volume por aba, parte unica do navegador (vale para todas as janelas): registra o ator, guarda o volume de cada aba
// e avisa as paginas. O volume fica na sessao (SessionStore), entao volta quando o Liz reinicia.

const ATOR = "LizVolume";
const CHAVE = "liz-volume";

export const LizVolume = {
  janelas: new Map(), // janela -> funcao que redesenha o botao de uma aba
  ligado: false,

  entrar(win, pintar) {
    this.janelas.set(win, pintar);
    if (!this.ligado) {
      this.ligado = true;
      try {
        ChromeUtils.registerWindowActor(ATOR, {
          child: {
            esModuleURI: "chrome://branding/content/recursos/volume-child.sys.mjs",
            events: { DOMDocElementInserted: {} },
          },
          allFrames: true,
          matchAboutBlank: true,
          matches: ["http://*/*", "https://*/*", "file:///*", "about:blank"],
          messageManagerGroups: ["browsers"],
          // a pagina nao pede nada ao navegador por aqui: so responde quantos sons achou (conferido em mandar)
          safeForUntrustedWebProcess: true,
        });
      } catch (e) {
        // ligou de novo antes de terminar de desligar: o ator ainda esta registrado
        if (e.name !== "NotSupportedError") {
          throw e;
        }
      }
    }
  },

  // todas, tambem as pequenas sem barras (janelinha rapida, popups), onde os Recursos nao rodam
  todas() {
    return [...Services.wm.getEnumerator("navigator:browser")].filter(w => w.gBrowser?.tabs && !w.closed);
  },

  // motivo "desligou": a ultima janela devolve o som de todas as paginas; "janela": so sai da lista
  sair(win, motivo) {
    this.janelas.delete(win);
    if (this.janelas.size) {
      this.publicar();
      return;
    }
    this.ligado = false;
    if (motivo === "desligou") {
      this.todas().forEach(w => [...w.gBrowser.tabs].forEach(t => this.mandar(t, "fim")));
      Services.ppmm.sharedData.delete("liz:volume");
      ChromeUtils.unregisterWindowActor(ATOR);
    }
  },

  // (pega o SessionStore da propria janela: o endereco do modulo muda entre versoes do Firefox)
  ler(tab) {
    let v = parseFloat(tab.ownerDocument.defaultView.SessionStore.getCustomTabValue(tab, CHAVE));
    return v >= 0 && v < 1 ? v : 1;
  },

  publicar() {
    let mapa = new Map();
    for (let w of this.todas()) {
      for (let t of w.gBrowser.tabs) {
        let v = this.ler(t), id = t.linkedBrowser?.browserId;
        if (v !== 1 && id) {
          mapa.set(id, v);
        }
      }
    }
    Services.ppmm.sharedData.set("liz:volume", mapa);
    Services.ppmm.sharedData.flush();
  },

  // manda para a pagina e todos os iframes; devolve quantas fontes de som foram achadas
  async mandar(tab, nome, dados) {
    let bc = tab.linkedPanel && tab.linkedBrowser?.browsingContext;
    let respostas = (bc?.getAllBrowsingContextsInSubtree() || []).map(async c => {
      try {
        let a = c.currentWindowGlobal?.getActor(ATOR);
        if (nome === "fim") {
          a?.sendAsyncMessage(nome);
          return 0;
        }
        return Number((await a?.sendQuery(nome, dados))?.achou) || 0;
      } catch (e) {
        return 0; // pagina interna do navegador ou ja fechada
      }
    });
    return (await Promise.all(respostas)).reduce((a, b) => a + b, 0);
  },

  mudar(tab, v) {
    v = Math.min(1, Math.max(0, Math.round(v * 100) / 100));
    if (v === 1) {
      tab.ownerDocument.defaultView.SessionStore.deleteCustomTabValue(tab, CHAVE);
    } else {
      tab.ownerDocument.defaultView.SessionStore.setCustomTabValue(tab, CHAVE, String(v));
    }
    this.publicar();
    this.janelas.get(tab.ownerDocument.defaultView)?.(tab);
    return this.mandar(tab, "volume", v);
  },
};
