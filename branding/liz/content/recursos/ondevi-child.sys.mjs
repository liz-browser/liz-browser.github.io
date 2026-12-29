/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Recurso "Onde foi que eu vi isso?", parte que roda na pagina: devolve o texto quando o Liz pede.
// Nao escuta nada; sem pedido, nem chega a existir. Le aos poucos, so nas folgas da pagina.
import { LizSensivel } from "chrome://branding/content/recursos/sensivel.sys.mjs";

const PULA = new Set(["script", "style", "noscript", "template", "svg", "math", "nav", "footer", "button", "select", "textarea", "input", "iframe", "object", "video", "audio", "canvas", "dialog", "menu"]);
const BLOCO = new Set(["p", "div", "section", "article", "main", "header", "aside", "li", "ul", "ol", "dl", "dt", "dd", "table", "tr", "td", "th", "h1", "h2", "h3", "h4", "h5", "h6", "pre", "blockquote", "figure", "figcaption", "br", "hr", "details", "summary", "form", "fieldset"]);
const MAX_NOS = 60000;

export class LizOndeViChild extends JSWindowActorChild {
  async receiveMessage(m) {
    if (m.name !== "ler") {
      return undefined;
    }
    let doc = this.document, win = this.contentWindow;
    if (!doc?.body || doc.contentType !== "text/html" && doc.contentType !== "application/xhtml+xml" && doc.contentType !== "text/plain" || this.privada(doc)) {
      return null;
    }
    let max = m.data.max, url = win.location.href, partes = [], letras = 0, nos = 0;
    let andar = doc.createTreeWalker(doc.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, n => {
      if (n.nodeType === 3) {
        return NodeFilter.FILTER_ACCEPT;
      }
      return PULA.has(n.localName) || n.hidden || n.isContentEditable || n.getAttribute("aria-hidden") === "true" || /^(navigation|search|menu|menubar|dialog|alertdialog)$/.test(n.getAttribute("role"))
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    });
    let folga = () => new Promise(r => win.requestIdleCallback(r, { timeout: 3000 }));
    let fim = false;
    while (!fim) {
      await folga();
      if (this.contentWindow !== win || win.location.href !== url) {
        return null;
      }
      let t0 = ChromeUtils.now();
      // no maximo 4 ms por vez, para nao atrapalhar a rolagem
      while (ChromeUtils.now() - t0 < 4) {
        let n = andar.nextNode();
        if (!n || letras >= max || ++nos > MAX_NOS) {
          fim = true;
          break;
        }
        if (n.nodeType === 1) {
          if (BLOCO.has(n.localName)) {
            partes.push("\n");
          }
        } else if (n.data.trim()) {
          // texto escondido por CSS nao foi visto por ninguem
          if (n.parentElement.checkVisibility({ visibilityProperty: true })) {
            let s = n.data.slice(0, max - letras);
            partes.push(s);
            letras += s.length;
          }
        } else if (n.data) {
          partes.push(" ");
        }
      }
    }
    if (this.privada(doc)) {
      return null;
    }
    let texto = partes.join("").replace(/[^\S\n]+/g, " ").replace(/ ?\n[\n ]*/g, "\n").trim();
    return { url, titulo: doc.title.trim().slice(0, 300), texto };
  }

  // pagina com senha, cartao ou codigo na tela nao e lida
  privada(doc) {
    return LizSensivel.endereco(doc.location.href) || [...doc.querySelectorAll("input")].some(i =>
      (i.type === "password" || i.hasBeenTypePassword || /cc-|one-time-code/.test(i.getAttribute("autocomplete") || "")) && i.checkVisibility({ visibilityProperty: true }));
  }
}
