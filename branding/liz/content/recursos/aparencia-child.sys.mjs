/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// "Mudar a cara dos sites", parte que roda dentro da pagina: aplica o que esta salvo para o site.
// Ideia dos Boosts do Zen (https://zen-browser.app); o codigo aqui e proprio. Nada e escrito no HTML da pagina:
// tudo entra como folha de estilo do navegador, entao desligar devolve o site como era.
// Sites sem nada salvo so custam uma consulta; as cores e o seletor de mouse carregam quando sao usados.

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  Cores: "chrome://branding/content/recursos/aparencia-cores.sys.mjs",
  Seletor: "chrome://branding/content/recursos/aparencia-seletor.sys.mjs",
});

// Shorts no YouTube: prateleiras, resultados de busca, menu lateral e a aba dos canais
export const SHORTS = [
  "ytd-reel-shelf-renderer", "ytd-rich-shelf-renderer[is-shorts]", "grid-shelf-view-model:has(a[href^='/shorts/'])",
  "ytd-rich-section-renderer:has(a[href^='/shorts/'])", "ytd-video-renderer:has(a[href^='/shorts/'])",
  "ytd-guide-entry-renderer:has(a[title='Shorts'])", "ytd-mini-guide-entry-renderer[aria-label='Shorts']",
  "yt-tab-shape[tab-title='Shorts']", "yt-chip-cloud-chip-renderer:has([title='Shorts'])",
];

// letra: icones feitos com fonte (Material, Font Awesome...) virariam texto solto se a fonte deles mudasse
const ICONES = [
  "i", "svg", "[class*='icon' i]", "[class*='symbol' i]", "[class*='glyph' i]", "[class*='fa-']", "[class*='material' i]",
  "[aria-hidden='true']:empty", "code", "pre", "kbd", "samp", "math", "[class*='katex' i]", "[class*='mathjax' i]", "[class*='monaco' i]", "[class*='codemirror' i]",
].join(",");

export class LizAparenciaChild extends JSWindowActorChild {
  folhas = new Map(); // parte -> endereco data: da folha carregada

  get chave() {
    let priv = this.browsingContext.usePrivateBrowsing;
    return priv ? "liz:aparencia-anonima" : "liz:aparencia";
  }

  // o iframe de outro site (propaganda, video embutido) fica como e
  get deFora() {
    let w = this.contentWindow;
    return !w || w !== w.top && Cc["@mozilla.org/thirdpartyutil;1"].getService(Ci.mozIThirdPartyUtil).isThirdPartyWindow(w);
  }

  get dados() {
    let host = "";
    try {
      host = this.document.documentURIObject.host.replace(/^www\./, "");
    } catch (e) {}
    let d = host && Services.cpmm.sharedData.get(this.chave)?.get(host);
    return d && !d.desligado ? d : null;
  }

  handleEvent(e) {
    if (e.type === "pageshow" && !e.persisted) {
      this.cores?.conferirFundo();
      return;
    }
    if (e.type === "DOMContentLoaded") {
      this.cores?.conferirFundo();
      return;
    }
    this.aplicar(this.deFora ? null : this.dados);
  }

  receiveMessage({ name, data }) {
    switch (name) {
      case "aplicar":
        // o dado vem junto porque o sharedData pode chegar depois
        this.aplicar(this.deFora || data?.desligado ? null : data);
        break;
      case "escolher":
        this.seletor ||= new lazy.Seletor(this);
        this.seletor.comecar();
        break;
      case "parar":
        this.seletor?.parar();
        this.seletor = null;
        break;
      case "contar":
        return this.contar(data);
      case "fim":
        this.seletor?.parar();
        this.aplicar(null);
        break;
    }
    return null;
  }

  didDestroy() {
    this.seletor?.parar(true);
    this.cores?.parar(true);
  }

  contar(seletores) {
    return seletores.map(s => {
      try {
        return this.document.querySelectorAll(s).length;
      } catch (e) {
        return 0;
      }
    });
  }

  // troca a folha de uma parte (esconder, letra) sem piscar: poe a nova antes de tirar a velha
  folha(parte, css) {
    let u = this.contentWindow?.windowUtils;
    let nova = css ? "data:text/css;charset=utf-8," + encodeURIComponent(css) : "";
    let velha = this.folhas.get(parte) || "";
    if (!u || nova === velha) {
      return;
    }
    if (nova) {
      u.loadSheetUsingURIString(nova, u.USER_SHEET);
      this.folhas.set(parte, nova);
    } else {
      this.folhas.delete(parte);
    }
    if (velha) {
      u.removeSheetUsingURIString(velha, u.USER_SHEET);
    }
  }

  aplicar(d) {
    let doc = this.document;
    if (!doc || !this.contentWindow) {
      return;
    }
    let esconder = (d?.esconder || []).filter(x => {
      try {
        doc.createDocumentFragment().querySelector(x.s);
        return true;
      } catch (e) {
        return false; // seletor que esta versao do Firefox nao aceita
      }
    }).map(x => x.s);
    if (d?.shorts) {
      esconder.push(...SHORTS);
    }
    this.folha("esconder", esconder.map(s => `${s}{display:none!important}`).join("\n"));
    this.folha("letra", d?.letra ? `*:not(:is(${ICONES}), :is(${ICONES}) *){font-family:${d.letra}!important}` : "");
    let querCor = d && (d.cor || d.fundo);
    if (querCor || this.cores) {
      this.cores ||= new lazy.Cores(this);
      this.cores.usar(querCor ? d : null);
      if (!querCor) {
        this.cores = null;
      }
    }
  }
}
