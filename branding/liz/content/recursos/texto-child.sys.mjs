/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Recurso "Texto digitado volta", parte que roda na pagina. So fala com o Liz quando a pessoa digita ou clica
// numa caixa de texto, e uma vez quando a pagina abre. Nunca le senha, cartao, codigo nem caixa de busca.
import { LizSensivel } from "chrome://branding/content/recursos/sensivel.sys.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  clearTimeout: "resource://gre/modules/Timer.sys.mjs",
  setTimeout: "resource://gre/modules/Timer.sys.mjs",
  PrivateBrowsingUtils: "resource://gre/modules/PrivateBrowsingUtils.sys.mjs",
});

const PROIBIDO = /senha|passw|passcode|passphrase|\bpwd\b|contrase|\bclave\b|\bpin\b|pin.?code|\bcvv|\bcvc|\bcsc\b|card.?(num|no\b|code|holder)|cart[aã]o|tarjeta|cc.?(num|name|exp|csc)|credit.?card|secur.{0,6}code|c[oó]digo|\botp\b|token|2fa|\bmfa\b|\biban\b|\bcpf\b|\bcnpj\b|\bssn\b|secret|segredo|mnemonic|seed.?phrase|private.?key|api.?key|chave/i;
const BUSCA = /^(q|query|s|search|busca|buscar|pesquisa|pesquisar|keywords?|k)$/i;
const MAX = 500000;

export class LizTextoChild extends JSWindowActorChild {
  campos = new Map(); // elemento -> { uid, url, valor, base, timer, desde }
  pendentes = [];
  vistos = new WeakSet();

  // a janela da pagina, ou null se ela ja foi embora (os relogios podem chegar depois)
  get win() {
    return this.morto ? null : this.contentWindow;
  }

  get liberado() {
    // a janela anonima e os sites de banco/login ficam de fora de tudo
    let w = this.win;
    return !!w && !lazy.PrivateBrowsingUtils.isContentWindowPrivate(w) && !LizSensivel.endereco(w.location.href);
  }

  handleEvent(e) {
    if (e.type === "pagehide") {
      this.saindo();
      return;
    }
    let alvo = e.composedTarget || e.target;
    switch (e.type) {
      case "DOMContentLoaded":
        if (e.target === this.document && this.browsingContext === this.browsingContext.top && this.liberado) {
          this.abriu();
        }
        break;
      case "input":
      case "beforeinput":
      case "paste":
        if (e.isTrusted) {
          this.digitou(this.caixa(alvo));
        }
        break;
      case "focusin":
        this.focou(this.caixa(alvo));
        break;
      case "submit":
        if (this.campos.size) {
          this.envio = { form: alvo, quando: Date.now() };
        }
        break;
      case "click":
      case "keydown":
        // alguns editores (Draft, Lexical) tratam a tecla sozinhos e a pagina nem gera "input"
        if (e.type === "keydown" && e.isTrusted && !e.ctrlKey && !e.metaKey && (e.key.length === 1 || /^(Backspace|Delete)$/.test(e.key)) && alvo.isContentEditable) {
          this.digitou(this.caixa(alvo));
        }
        if (this.campos.size && (e.type === "click" || e.key === "Enter")) {
          this.conferirDepois();
        }
        break;
    }
  }

  receiveMessage(m) {
    switch (m.name) {
      case "por": // botao "Colocar de volta"
        return this.porAgora(m.data);
      case "tirar": // botao "Desfazer"
        for (let [el, c] of this.campos) {
          if (m.data.uids.includes(c.uid) && el.isConnected) {
            this.escrever(el, c.antes ?? "");
            lazy.clearTimeout(c.timer);
            this.campos.delete(el);
          }
        }
        break;
      case "esquecer":
        for (let [el, c] of this.campos) {
          if (!m.data.uids || m.data.uids.includes(c.uid)) {
            lazy.clearTimeout(c.timer);
            this.campos.delete(el);
          }
        }
        this.pendentes = this.pendentes.filter(p => m.data.uids && !m.data.uids.includes(p.uid));
        break;
    }
    return undefined;
  }

  // ---------------------------------------------------------------- que caixas valem
  caixa(el) {
    if (!el || el.nodeType !== 1) {
      return null;
    }
    let tag = el.localName;
    if (tag === "textarea") {
      return el;
    }
    if (tag === "input") {
      return ["text", "email", "url", "tel"].includes(el.type) ? el : null;
    }
    if (el.isContentEditable) {
      let h = el;
      while (h.parentElement?.isContentEditable) {
        h = h.parentElement;
      }
      return h;
    }
    return null;
  }
  tipo(el) {
    return el.localName === "textarea" ? "t" : el.localName === "input" ? "i" : "c";
  }
  rotulo(el) {
    let r = el.getAttribute("aria-label") || el.getAttribute("placeholder") || el.getAttribute("aria-placeholder") || el.getAttribute("data-placeholder") ||
      el.labels?.[0]?.textContent || "";
    return r.trim().replace(/\s+/g, " ").slice(0, 120);
  }
  permitida(el) {
    if (el.readOnly || el.disabled || !this.liberado) {
      return false;
    }
    let i = this.tipo(el) === "i";
    if (el.hasBeenTypePassword || /cc-|password|one-time-code/i.test(el.getAttribute("autocomplete") || "")) {
      return false;
    }
    let nomes = [el.name, el.id, this.rotulo(el), el.getAttribute("data-testid"), i && el.labels?.[0]?.textContent].filter(Boolean)
      .map(s => String(s).replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " "));
    if (nomes.some(s => PROIBIDO.test(s))) {
      return false;
    }
    if (/^(searchbox|combobox)$/.test(el.getAttribute("role") || "") || BUSCA.test(el.name || "") || BUSCA.test(el.id || "") ||
        el.closest("[role=search], search") || i && /^search$/.test(el.inputMode || "")) {
      return false;
    }
    // formulario com campo de senha: nada dele e guardado (caixas soltas: vale a pagina toda)
    let raiz = el.form || (i ? this.document : null);
    if (raiz && [...raiz.querySelectorAll("input")].some(x => x.type === "password" || x.hasBeenTypePassword || /^cc-/.test(x.getAttribute("autocomplete") || ""))) {
      return false;
    }
    // caixa comum disfarcada de senha (bolinhas por CSS)
    let st = this.win.getComputedStyle(el);
    return !st || !st.webkitTextSecurity || st.webkitTextSecurity === "none";
  }
  ler(el) {
    return this.tipo(el) === "c" ? el.innerText.replace(/\u200b|\ufeff/g, "").replace(/\n+$/, "") : el.value;
  }
  retrato(el) {
    let k = this.tipo(el);
    // ids sorteados a cada visita nao servem para achar a caixa de novo
    let fixo = s => (s && !/:|\d{3,}|[0-9a-f]{8}/.test(s) ? s : "");
    return { k, id: fixo(el.id), nome: fixo(el.name || el.getAttribute("name")), rot: this.rotulo(el), n: this.todas(k).indexOf(el) };
  }
  todas(k) {
    let q = k === "t" ? "textarea" : k === "i" ? "input" : "[contenteditable]:not([contenteditable=false])";
    return [...this.document.querySelectorAll(q)].filter(x => this.caixa(x) === x);
  }
  // 0 = nao e a mesma caixa
  nota(p, el) {
    let r = this.retrato(el), c = p.campo;
    if (r.k !== c.k || (c.rot && r.rot && c.rot !== r.rot) || (c.nome && r.nome && c.nome !== r.nome)) {
      return 0;
    }
    return (c.id && c.id === r.id ? 8 : 0) + (c.nome && c.nome === r.nome ? 6 : 0) + (c.rot && c.rot === r.rot ? 4 : 0) + (c.n >= 0 && c.n === r.n ? 2 : 0);
  }
  numero(s) {
    let h = 5381;
    for (let i = 0; i < s.length; i++) {
      h = (h * 33 ^ s.charCodeAt(i)) >>> 0;
    }
    return h;
  }

  // ---------------------------------------------------------------- guardar
  digitou(el) {
    if (!el || this.escrevendo) {
      return;
    }
    let c = this.campos.get(el), url = LizSensivel.chave(this.win.location.href);
    if (c && c.url !== url) {
      // o site trocou de pagina reaproveitando a mesma caixa (ex.: outra conversa)
      lazy.clearTimeout(c.timer);
      c = null;
    }
    if (!c) {
      if (!this.permitida(el)) {
        return;
      }
      c = { uid: Services.uuid.generateUUID().toString().slice(1, -1), url, valor: null };
      if (this.tipo(el) !== "c" && el.defaultValue) {
        c.base = this.numero(el.defaultValue);
      }
      this.campos.set(el, c);
    }
    c.mexeu = true;
    let agora = Date.now();
    c.desde ||= agora;
    lazy.clearTimeout(c.timer);
    // 0,7 s depois da ultima tecla, e no maximo a cada 2,5 s para quem digita sem parar
    c.timer = lazy.setTimeout(() => this.guardar(el, c), Math.max(0, Math.min(700, c.desde + 2500 - agora)));
  }
  guardar(el, c) {
    lazy.clearTimeout(c.timer);
    c.timer = null;
    c.desde = 0;
    try {
      if (!this.win || LizSensivel.chave(this.win.location.href) !== c.url || !el.isConnected) {
        return;
      }
      let v = this.ler(el);
      if (v === c.valor) {
        return;
      }
      let vazio = !v.trim();
      if (vazio || v.trim().length < 3 || v.length > MAX || LizSensivel.temCartao(v) || !this.permitida(el)) {
        if (c.valor !== null) {
          this.sendAsyncMessage("apagar", { uid: c.uid });
          c.valor = null;
        }
        return;
      }
      c.valor = v;
      this.sendAsyncMessage("salvar", { uid: c.uid, url: c.url, titulo: this.document.title.slice(0, 200), campo: this.retrato(el), base: c.base, valor: v });
    } catch (e) {
      // pagina indo embora
    }
  }
  // depois de Enter ou clique: a caixa esvaziou ou sumiu, entao o texto foi enviado
  conferirDepois() {
    for (let c of this.campos.values()) {
      c.mexeu = true; // dali em diante, caixa vazia e escolha da pessoa
    }
    for (let ms of [500, 3000]) {
      lazy.setTimeout(() => {
        if (!this.win) {
          return;
        }
        let url = LizSensivel.chave(this.win.location.href);
        for (let [el, c] of this.campos) {
          if (c.url !== url) {
            this.campos.delete(el);
          } else if (c.valor !== null && (!el.isConnected || !this.ler(el).trim())) {
            this.sendAsyncMessage("enviado", { uid: c.uid });
            lazy.clearTimeout(c.timer);
            this.campos.delete(el);
          }
        }
      }, ms);
    }
  }
  saindo() {
    let env = this.envio && Date.now() - this.envio.quando < 15000 ? this.envio.form : null;
    for (let [el, c] of this.campos) {
      if (c.timer) {
        this.guardar(el, c);
      }
      if (env && c.valor !== null && (el.form === env || env.contains(el))) {
        this.sendAsyncMessage("enviado", { uid: c.uid });
      }
    }
    this.envio = null;
  }

  // ---------------------------------------------------------------- devolver
  async abriu() {
    let r;
    try {
      r = await this.sendQuery("pedir", { url: LizSensivel.chave(this.win.location.href) });
    } catch (e) {
      return;
    }
    if (!r?.length || !this.win) {
      return;
    }
    this.pendentes = r;
    // sites que montam a tela depois: tenta de novo algumas vezes, so quando ha texto guardado
    for (let ms of [300, 1500, 4000, 9000]) {
      lazy.setTimeout(() => this.win && this.tentar(ms === 9000), ms);
    }
  }
  tentar(ultima) {
    let voltou = [], espera = [];
    for (let [el, c] of this.campos) {
      // o site apagou o que voltou enquanto terminava de abrir: poe de novo
      if (c.voltou && !c.mexeu && c.refeito < 2 && el.isConnected && !this.ler(el).trim()) {
        c.refeito++;
        this.escrever(el, c.valor);
      }
    }
    for (let p of this.pendentes.slice()) {
      let el = this.melhor(p);
      if (!el) {
        continue;
      }
      if (p.campo.k === "c" && this.ler(el).trim() !== p.valor.trim() && this.document.activeElement !== el) {
        espera.push(p); // editores ricos so aceitam texto com o cursor dentro
        continue;
      }
      let r = this.devolver(el, p);
      if (r === "voltou") {
        voltou.push(p.uid);
      }
    }
    if (voltou.length) {
      this.sendAsyncMessage("voltou", { uids: voltou });
    } else if (espera.length && !this.avisou) {
      this.avisou = true;
      this.sendAsyncMessage("espera", { uids: espera.map(p => p.uid) });
    }
    if (ultima) {
      this.pendentes = this.pendentes.filter(p => p.campo.k === "c");
    }
  }
  melhor(p) {
    let bom = null, nota = 1;
    for (let el of this.todas(p.campo.k)) {
      if (this.campos.has(el) || !this.serve(el, p)) {
        continue;
      }
      let n = this.nota(p, el);
      if (n > nota) {
        nota = n;
        bom = el;
      }
    }
    return bom;
  }
  // so mexe em caixa vazia, ou que ainda esta com o texto original que a pessoa tinha comecado a editar
  serve(el, p) {
    if (!this.permitida(el)) {
      return false;
    }
    let v = this.ler(el);
    return !v.trim() || v.trim() === p.valor.trim() || p.base !== undefined && this.tipo(el) !== "c" && v === el.defaultValue && this.numero(v) === p.base;
  }
  devolver(el, p) {
    this.pendentes = this.pendentes.filter(x => x !== p);
    let antes = this.ler(el);
    let c = { uid: p.uid, url: LizSensivel.chave(this.win.location.href), valor: p.valor, base: p.base, voltou: true, refeito: 0, antes };
    this.campos.set(el, c);
    this.sendAsyncMessage("dono", { uid: p.uid });
    if (antes.trim() === p.valor.trim()) {
      return "igual"; // o proprio Firefox ja tinha devolvido
    }
    this.escrever(el, p.valor);
    return "voltou";
  }
  async escrever(el, v) {
    this.escrevendo = true;
    try {
      if (this.tipo(el) !== "c") {
        el.setUserInput(v);
        return;
      }
      el.focus();
      if (this.ler(el).trim()) {
        this.win.getSelection().selectAllChildren(el);
      }
      // os editores dos sites so percebem o cursor um instante depois
      await new Promise(ok => lazy.setTimeout(ok, 180));
      if (!this.win || !el.isConnected) {
        return;
      }
      if (!v) {
        this.document.execCommand("delete");
        return;
      }
      // colar de verdade: os editores (Discord, YouTube, Reddit...) tratam a colagem sozinhos
      let t = Cc["@mozilla.org/widget/transferable;1"].createInstance(Ci.nsITransferable);
      t.init(this.docShell.QueryInterface(Ci.nsILoadContext));
      t.addDataFlavor("text/plain");
      let s = Cc["@mozilla.org/supports-string;1"].createInstance(Ci.nsISupportsString);
      s.data = v;
      t.setTransferData("text/plain", s);
      this.win.windowUtils.sendContentCommandEvent("pasteTransferable", t);
    } catch (e) {
      console.error("Liz: devolver texto", e);
    } finally {
      this.escrevendo = false;
    }
  }
  porAgora({ uids }) {
    let voltou = [];
    for (let p of this.pendentes.filter(x => uids.includes(x.uid))) {
      let el = this.melhor(p);
      if (el) {
        el.scrollIntoView({ block: "center" });
        this.devolver(el, p);
        voltou.push(p.uid);
      }
    }
    return voltou;
  }
  // a pessoa clicou numa caixa vazia (inclusive as que o site cria depois): devolve o texto que era dela
  async focou(el) {
    if (!el || this.vistos.has(el) || this.campos.has(el) || this.escrevendo) {
      return;
    }
    this.vistos.add(el);
    let url = LizSensivel.chave(this.win.location.href);
    if (!this.permitida(el) || this.tipo(el) === "c" && this.ler(el).trim()) {
      return;
    }
    let r;
    try {
      r = await this.sendQuery("pedir", { url });
    } catch (e) {
      return;
    }
    if (!r?.length || !this.win || !el.isConnected || this.campos.has(el) || LizSensivel.chave(this.win.location.href) !== url) {
      return;
    }
    let p = r.map(x => [this.nota(x, el), x]).filter(x => x[0] > 1 && this.serve(el, x[1])).sort((a, b) => b[0] - a[0])[0]?.[1];
    if (!p) {
      return;
    }
    this.pendentes = this.pendentes.filter(x => x.uid !== p.uid);
    if (this.devolver(el, p) === "voltou") {
      this.sendAsyncMessage("voltou", { uids: [p.uid] });
    }
  }

  didDestroy() {
    this.morto = true;
    for (let c of this.campos.values()) {
      lazy.clearTimeout(c.timer);
    }
    this.campos.clear();
  }
}
