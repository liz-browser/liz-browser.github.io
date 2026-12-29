/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Escolher com o mouse o que esconder. O contorno e desenhado por cima da pagina (conteudo anonimo do navegador, que o
// site nao ve) e os cliques nao chegam no site enquanto isso.

const EVENTOS = ["mousemove", "mousedown", "mouseup", "click", "dblclick", "auxclick", "contextmenu", "pointerdown", "pointerup", "pointermove", "mouseover", "mouseout", "touchstart", "touchend", "keydown", "keyup", "keypress", "wheel"];
// classes que mudam com o estado (aberto, ativo) nao servem para achar o mesmo pedaco amanha
const ESTADO = /^(is-|has-)?(active|hover(ed)?|focus(ed)?|open(ed)?|selected|visible|show(n)?|hidden|loaded|loading|current|disabled|collapsed|expanded|animat\w*|lazy\w*)$/i;

export class Seletor {
  constructor(ator) {
    this.ator = ator;
    this.win = ator.contentWindow;
    this.doc = ator.document;
  }

  comecar() {
    if (this.alvo) {
      return;
    }
    this.alvo = this.ator.docShell.chromeEventHandler;
    this.ouvir = e => this.evento(e);
    for (let t of EVENTOS) {
      this.alvo.addEventListener(t, this.ouvir, { capture: true, passive: false });
    }
    this.anon = this.doc.insertAnonymousContent();
    let caixa = this.doc.createElement("div");
    caixa.setAttribute("style", "all:initial;position:fixed;pointer-events:none;display:none;box-sizing:border-box;border:2px solid #a855f7;border-radius:6px;background:rgba(168,85,247,.22);box-shadow:0 0 0 1px #fff;z-index:2147483647;");
    this.anon.root.append(caixa);
    this.caixa = caixa;
    // iframes de outros sites engoliriam o mouse: enquanto escolhe, eles nao recebem nada
    this.ator.folha("seletor", "iframe,frame,embed,object{pointer-events:none!important}");
    this.win.focus();
  }

  parar(fechando) {
    if (!this.alvo) {
      return;
    }
    for (let t of EVENTOS) {
      this.alvo.removeEventListener(t, this.ouvir, { capture: true });
    }
    this.alvo = null;
    if (!fechando) {
      this.ator.folha("seletor", "");
      try {
        this.doc.removeAnonymousContent(this.anon);
      } catch (e) {}
    }
  }

  evento(e) {
    if (e.type === "wheel") {
      return; // rolar a pagina continua funcionando
    }
    if (e.type === "keydown" && !["Escape", "ArrowUp", "ArrowDown", "Enter"].includes(e.key) || (e.type === "keyup" || e.type === "keypress")) {
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.type === "mousemove") {
      this.mirar(e.clientX, e.clientY);
    } else if (e.type === "click" && e.button === 0) {
      this.pegar();
    } else if (e.type === "keydown") {
      if (e.key === "Escape") {
        this.ator.sendAsyncMessage("terminou", {});
      } else if (e.key === "Enter") {
        this.pegar();
      } else {
        this.crescer(e.key === "ArrowUp");
      }
    }
  }

  mirar(x, y) {
    let el = this.doc.elementFromPoint(x, y), raiz;
    // dentro de componentes (shadow DOM)
    while ((raiz = el?.openOrClosedShadowRoot) && !/^(video|audio|input|textarea|select|details)$/.test(el.localName)) {
      let dentro = raiz.elementFromPoint(x, y);
      if (!dentro || dentro === el) {
        break;
      }
      el = dentro;
    }
    if (!el) {
      return;
    }
    let quadro = [...el.querySelectorAll("iframe,frame,embed,object")].find(f => {
      let r = f.getBoundingClientRect();
      return r.width && x >= r.left && x < r.right && y >= r.top && y < r.bottom && this.win.getComputedStyle(f).visibility === "visible";
    });
    el = quadro || el.closest("svg") || el;
    // letra dentro de um botao ou link: o botao inteiro
    let botao = el.closest("a, button");
    if (botao && botao.getBoundingClientRect().height < 80) {
      el = botao;
    }
    if (el !== this.ponta) {
      this.ponta = el;
      this.el = el;
      this.desenhar();
    }
  }

  pai(el) {
    return el.parentElement || el.getRootNode().host || null;
  }
  proibido(el) {
    return !el || el === this.doc.documentElement || el === this.doc.body;
  }

  crescer(mais) {
    if (!this.el) {
      return;
    }
    if (mais) {
      // pula pais do mesmo tamanho: apertar a seta sempre muda alguma coisa
      let antes = this.el.getBoundingClientRect(), p = this.pai(this.el);
      while (!this.proibido(p)) {
        let r = p.getBoundingClientRect();
        if (Math.abs(r.width - antes.width) > 3 || Math.abs(r.height - antes.height) > 3) {
          break;
        }
        p = this.pai(p);
      }
      if (!this.proibido(p)) {
        this.el = p;
      }
    } else {
      let el = this.ponta;
      while (el && el !== this.el && this.pai(el) !== this.el) {
        el = this.pai(el);
      }
      this.el = el || this.el;
    }
    this.desenhar();
  }

  desenhar() {
    let s = this.caixa.style;
    if (this.proibido(this.el)) {
      s.display = "none";
      return;
    }
    let r = this.el.getBoundingClientRect();
    s.display = "block";
    s.left = r.left - 2 + "px";
    s.top = r.top - 2 + "px";
    s.width = r.width + 4 + "px";
    s.height = r.height + 4 + "px";
  }

  pegar() {
    let el = this.el;
    if (this.proibido(el) || !el.isConnected) {
      return;
    }
    let s = this.seletor(el);
    if (!s) {
      return;
    }
    let iguais = this.iguais(el);
    this.ator.sendAsyncMessage("pegou", { s, t: iguais?.s || "", q: iguais?.q || 0, n: this.nome(el) });
    this.el = this.ponta = null;
    this.caixa.style.display = "none";
  }

  nome(el) {
    let t = (el.getAttribute("aria-label") || el.getAttribute("title") || el.innerText || el.getAttribute("alt") || "").trim().replace(/\s+/g, " ");
    return t.slice(0, 60) || `<${el.localName}>`;
  }

  firme(nome) {
    // descarta nomes gerados por programa (css-1x9ab2, _3fK2a), que mudam a cada versao do site
    return /^[a-z_][\w-]*$/i.test(nome) && nome.length > 1 && nome.length < 50 && !ESTADO.test(nome) && !/(^|[-_])(?=[a-z]*\d)(?=\d*[a-z])[a-z\d]{5,}$/i.test(nome) && !/\d{4,}/.test(nome) && !/^(css|sc|jsx|_)[-_]?\w{4,}$/.test(nome) && !/[a-z][A-Z][a-z]?[A-Z]|[A-Z]{2,}[a-z]+[A-Z]/.test(nome);
  }

  parte(el) {
    let esc = this.win.CSS.escape;
    let s = esc(el.localName);
    if (el.id && this.firme(el.id)) {
      s += "#" + esc(el.id);
    }
    for (let a of ["role", "aria-label", "data-testid", "name", "type"]) {
      let v = el.getAttribute(a);
      if (v && v.length < 60 && !/\d{3,}/.test(v)) {
        s += `[${a}="${esc(v)}"]`;
      }
    }
    return s + [...el.classList].filter(c => this.firme(c)).slice(0, 3).map(c => "." + esc(c)).join("");
  }

  // do pedaco para cima, ate so ele combinar; posicao (nth-of-type) so quando o nome nao basta
  seletor(el) {
    let raiz = el.getRootNode(), resto = "";
    let quantos = s => raiz.querySelectorAll(s).length;
    for (let p = el; p && p.nodeType === 1 && p !== this.doc.documentElement; p = p.parentElement) {
      let s = this.parte(p);
      if (quantos(s + resto) === 1) {
        return s + resto;
      }
      let irmaos = p.parentNode ? [...p.parentNode.children].filter(x => x.localName === p.localName) : [p];
      if (irmaos.length > 1) {
        s += `:nth-of-type(${irmaos.indexOf(p) + 1})`;
      }
      if (quantos(s + resto) === 1) {
        return s + resto;
      }
      resto = ">" + s + resto;
    }
    return resto.slice(1);
  }

  // os parecidos: mesmo tipo e classes, em qualquer lugar da pagina
  iguais(el) {
    let raiz = el.getRootNode();
    let s = this.win.CSS.escape(el.localName) + [...el.classList].filter(c => this.firme(c)).map(c => "." + this.win.CSS.escape(c)).join("");
    if (!/[.-]/.test(s)) {
      return null; // "div" ou "p" sozinho pegaria a pagina toda
    }
    let q = raiz.querySelectorAll(s).length;
    return q > 1 ? { s, q } : null;
  }
}
