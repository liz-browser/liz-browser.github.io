/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Cores de "Mudar a cara dos sites". Um filtro por cima da pagina estragaria fotos e videos; aqui cada cor escrita no CSS
// do site e convertida, e so ela: para cada folha do site entra uma folha igual, depois dela, so com as declaracoes de cor
// ja convertidas (mesmos seletores, mesma ordem, mesmos @media/@layer), entao quem ganhava continua ganhando.
// Cores no atributo style="" ganham uma regra [style="..."] propria. O HTML da pagina nao e tocado.

const FAMILIAS = /^(background|border(?!-(radius|spacing|collapse|.*-radius))|outline|color$|fill$|stroke$|caret-color|text-decoration|text-emphasis|column-rule|scrollbar-color|stop-color|flood-color|lighting-color|--)/;
const TOKEN = /url\((?:"[^"]*"|'[^']*'|[^)]*)\)|"[^"]*"|'[^']*'|--[\w-]+|#[0-9a-f]{3,8}\b|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)|[a-z][\w-]*\(?/gi;
const TRIPLA = /^\s*(\d{1,3})(\s*,\s*|\s+)(\d{1,3})(?:\s*,\s*|\s+)(\d{1,3})\s*$/;
const TRIPLA_HSL = /^\s*([\d.]+)(?:deg)?(\s*,\s*|\s+)([\d.]+)%(?:\s*,\s*|\s+)([\d.]+)%\s*$/;
const MEDIDA = /space|pad|margin|inset|offset|gap|size|width|height|radius|shadow|scale|translate|transform/i;
const FORA = new Set(["transparent", "currentcolor", "inherit", "initial", "unset", "revert", "revert-layer", "none", "auto"]);

const lin = c => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gama = c => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

// sRGB <-> OKLCH (https://bottosson.github.io/posts/oklab/, dominio publico): nele, "clarear" ou "girar" uma cor
// da o mesmo resultado para qualquer cor
export function paraLch(r, g, b) {
  r = lin(r);
  g = lin(g);
  b = lin(b);
  let l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  let m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  let s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  let A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  let B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
}
function cru(L, C, h) {
  let A = C * Math.cos(h * Math.PI / 180), B = C * Math.sin(h * Math.PI / 180);
  let l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  let m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  let s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
// a cor que nao existe na tela perde saturacao, nunca claridade (o contraste fica)
export function deLch(L, C, h) {
  let cabe = c => cru(L, c, h).every(x => x >= -0.0005 && x <= 1.0005);
  if (!cabe(C)) {
    let a = 0, b = C;
    for (let i = 0; i < 8; i++) {
      let m = (a + b) / 2;
      cabe(m) ? a = m : b = m;
    }
    C = a;
  }
  return cru(L, C, h).map(x => Math.round(gama(Math.min(1, Math.max(0, x)))));
}

export class Cores {
  modelos = new WeakMap(); // folha do site -> { n, partes }
  aplicadas = []; // [{ folha, uri }] na ordem do site
  memo = new Map();
  volta = new Map(); // cor convertida -> cor original
  estilos = new Map(); // texto do style="" -> regra
  paginaEscura = null;

  constructor(ator) {
    this.ator = ator;
    this.doc = ator.document;
    this.win = ator.contentWindow;
    this.u = this.win.windowUtils;
  }

  usar(d) {
    if (!d) {
      this.parar();
      return;
    }
    let receita = JSON.stringify([d.cor, d.fundo]);
    if (receita === this.receita) {
      return;
    }
    this.receita = receita;
    this.cor = d.cor || null;
    this.fundo = d.fundo || "";
    // de outra visita ja se sabe se o site e escuro: evita um clarao ate a pagina carregar
    this.paginaEscura ??= d.base?.[this.esquema()] ?? null;
    if (!this.vigia) {
      this.vigiar();
    }
    this.recalcular();
    if (this.doc.readyState !== "loading") {
      this.conferirFundo();
    }
  }

  esquema() {
    return this.win.matchMedia("(prefers-color-scheme: dark)").matches ? "escuro" : "claro";
  }

  recalcular() {
    this.memo.clear();
    this.volta.clear();
    this.estilos.clear();
    this.inverte = !!this.fundo && (this.paginaEscura ?? this.esquema() === "escuro") !== (this.fundo === "escuro");
    this.refazerTudo = true;
    this.montar();
    this.lerEstilos(this.doc.querySelectorAll?.("[style]") || []);
  }

  // ---- a conversao: a mesma para fundo, letra e borda, porque uma variavel do site pode servir para tudo
  converter(r, g, b, a = 1) {
    let k = r + "," + g + "," + b + "," + a;
    let s = this.memo.get(k);
    if (s) {
      return s;
    }
    let [L, C, h] = paraLch(r, g, b);
    if (this.inverte) {
      // cinzas viram o oposto; cores vivas (botoes, links) quase ficam onde estao
      let viva = Math.min(1, Math.max(0, C - 0.04) / 0.1) * 0.8;
      // cor viva e clara (amarelo, laranja) costuma ter letra escura em cima, que agora e clara: ela escurece
      let q = Math.min(1, Math.max(0, L - 0.66) / 0.1);
      let daViva = (L + 0.1 * (1 - Math.abs(2 * L - 1))) * (1 - q) + (0.86 - 0.5 * L) * q;
      L = (0.19 + (1 - L) ** 0.75 * 0.76) * (1 - viva) + daViva * viva;
    }
    if (this.cor) {
      let f = this.cor.f / 100;
      if (this.cor.h < 0) {
        C *= 1 - f;
      } else {
        let neutra = 1 - Math.min(1, C / 0.07);
        // tira o branco e o preto puros do extremo, senao nao cabe cor neles
        L += neutra * f * (0.06 * (1 - L) ** 3 - 0.055 * L ** 3);
        let giro = ((this.cor.h - h + 540) % 360) - 180;
        h = neutra > 0.5 ? this.cor.h : (h + giro * f + 360) % 360;
        C += neutra * f * (0.028 + 0.07 * (1 - Math.abs(2 * L - 1)));
      }
    }
    let [R, G, B] = deLch(Math.min(1, Math.max(0, L)), C, h);
    s = a === 1 ? `rgb(${R}, ${G}, ${B})` : `rgba(${R}, ${G}, ${B}, ${Math.round(a * 1000) / 1000})`;
    this.memo.set(k, s);
    this.volta.set(`${R},${G},${B}`, [r, g, b]);
    return s;
  }

  static nomes = new Map();
  lerCor(txt) {
    let c = Cores.nomes.get(txt);
    if (c === undefined) {
      c = null;
      if (!FORA.has(txt.toLowerCase())) {
        try {
          let x = InspectorUtils.colorToRGBA(txt, this.doc);
          c = x ? [x.r, x.g, x.b, x.a].map((v, i) => (i < 3 ? Math.round(v) : v)) : null;
        } catch (e) {}
      }
      if (Cores.nomes.size > 5000) {
        Cores.nomes.clear();
      }
      Cores.nomes.set(txt, c);
    }
    return c;
  }

  // "linear-gradient(red, #fff)" -> ["linear-gradient(", [255,0,0,1], ", ", [255,255,255,1], ")"]
  quebrar(nome, valor, partes) {
    let m;
    if (nome.startsWith("--") && !MEDIDA.test(nome)) {
      // variaveis como --cor: 255, 255, 255 (usadas em rgb(var(--cor))) e --fundo: 222 84% 5% (em hsl(...))
      if ((m = TRIPLA.exec(valor)) && [m[1], m[3], m[4]].every(x => +x < 256)) {
        partes.push({ t: "rgb", c: [+m[1], +m[3], +m[4], 1], sep: m[2] });
        return;
      }
      if ((m = TRIPLA_HSL.exec(valor))) {
        let c = this.lerCor(`hsl(${m[1]}, ${m[3]}%, ${m[4]}%)`);
        if (c) {
          partes.push({ t: "hsl", c, sep: m[2] });
          return;
        }
      }
    }
    let i = 0;
    TOKEN.lastIndex = 0;
    while ((m = TOKEN.exec(valor))) {
      let t = m[0], ch = t.at(-1);
      if (t.startsWith("--") || ch === "(" || ch === '"' || ch === "'" || /^url\(/i.test(t)) {
        continue;
      }
      let c = this.lerCor(t);
      if (c) {
        partes.push(valor.slice(i, m.index), c);
        i = m.index + t.length;
      }
    }
    partes.push(valor.slice(i));
  }

  escrever(partes) {
    let s = "";
    for (let p of partes) {
      if (typeof p === "string") {
        s += p;
      } else if (Array.isArray(p)) {
        s += this.converter(...p);
      } else {
        let [r, g, b] = this.converter(...p.c).match(/[\d.]+/g).map(Number);
        if (p.t === "rgb") {
          s += [r, g, b].join(p.sep);
        } else {
          let M = Math.max(r, g, b) / 255, m = Math.min(r, g, b) / 255, d = M - m, l = (M + m) / 2;
          let h = !d ? 0 : M === r / 255 ? ((g - b) / 255 / d + 6) % 6 : M === g / 255 ? (b - r) / 255 / d + 2 : (r - g) / 255 / d + 4;
          let sat = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
          s += [(h * 60).toFixed(1), (sat * 100).toFixed(1) + "%", (l * 100).toFixed(1) + "%"].join(p.sep);
        }
      }
    }
    return s;
  }

  // ---- le uma folha do site uma vez so; trocar a cor depois so reescreve as cores
  // (pelo texto inteiro do bloco: perguntar propriedade por propriedade e 10 vezes mais lento em folhas grandes)
  declaracoes(st, partes, forte) {
    let txt = st.cssText, tem = false, ini = 0, dois = -1, fundo = 0;
    for (let i = 0; i <= txt.length; i++) {
      let ch = i < txt.length ? txt.charCodeAt(i) : 59;
      if (ch === 92) {
        i++; // barra invertida: pula o proximo
      } else if (ch === 34 || ch === 39) {
        // "texto" ou 'texto'
        for (i++; i < txt.length && txt.charCodeAt(i) !== ch; i++) {
          if (txt.charCodeAt(i) === 92) {
            i++;
          }
        }
      } else if (ch === 40 || ch === 91 || ch === 123) {
        fundo++;
      } else if (ch === 41 || ch === 93 || ch === 125) {
        fundo--;
      } else if (ch === 58 && dois < 0) {
        dois = i;
      } else if (ch === 59 && fundo <= 0) {
        if (dois > 0) {
          let n = txt.slice(ini, dois).trim(), v = txt.slice(dois + 1, i).trim();
          if (FAMILIAS.test(n)) {
            tem = true;
            let imp = /\s*!\s*important$/i.test(v);
            partes.push(n + ":");
            this.quebrar(n, imp ? v.replace(/\s*!\s*important$/i, "") : v, partes);
            partes.push(imp || forte ? "!important;" : ";");
          }
        }
        ini = i + 1;
        dois = -1;
        fundo = 0;
      }
    }
    return tem;
  }

  regras(lista, partes) {
    for (let r of lista) {
      let ini = partes.length;
      if (r.styleSheet) {
        // @import: o que vem dentro entra no lugar dele
        let m = r.media?.mediaText;
        partes.push(m ? `@media ${m}{` : "");
        let sub = this.lerRegras(r.styleSheet);
        sub && this.regras(sub, partes);
        partes.push(m ? "}" : "");
      } else if (r.selectorText !== undefined && r.style) {
        partes.push(r.selectorText + "{");
        let tem = this.declaracoes(r.style, partes);
        if (r.cssRules?.length) {
          let n = partes.length;
          this.regras(r.cssRules, partes);
          tem ||= partes.length > n;
        }
        partes.push("}\n");
        if (!tem) {
          partes.length = ini;
        }
      } else if (this.win.CSSKeyframesRule.isInstance(r)) {
        let cor = false;
        partes.push(`@keyframes ${this.win.CSS.escape(r.name)}{`);
        for (let k of r.cssRules) {
          partes.push(k.keyText + "{");
          for (let i = 0; i < k.style.length; i++) {
            let n = k.style[i], v = k.style.getPropertyValue(n), antes = partes.length;
            partes.push(n + ":");
            FAMILIAS.test(n) ? this.quebrar(n, v, partes) : partes.push(v);
            cor ||= partes.slice(antes).some(p => typeof p !== "string");
            partes.push(";");
          }
          partes.push("}");
        }
        partes.push("}\n");
        if (!cor) {
          partes.length = ini;
        }
      } else if (r.style && r.cssRules === undefined && /^CSSNestedDeclarations$/.test(ChromeUtils.getClassName(r))) {
        this.declaracoes(r.style, partes);
      } else if (r.cssRules) {
        // @media, @supports, @layer, @container, @scope...: repete o comeco
        partes.push(r.cssText.slice(0, r.cssText.indexOf("{") + 1));
        let n = partes.length;
        this.regras(r.cssRules, partes);
        partes.push("}\n");
        if (partes.length === n + 1 && !/^@layer/.test(partes[ini])) {
          partes.length = ini;
        }
      } else if (/^@layer/.test(r.cssText)) {
        partes.push(r.cssText);
      }
    }
  }

  lerRegras(folha) {
    try {
      return folha.cssRules;
    } catch (e) {
      return null; // ainda carregando
    }
  }

  folhasDoSite() {
    let todas = InspectorUtils.getAllStyleSheets(this.doc, true);
    return todas.filter(f => !f.disabled && !/^(chrome|resource|moz-src|about):/.test(f.href || "") && !this.nossa(f));
  }
  nossa(f) {
    return !!f.href?.startsWith("data:text/css;liz");
  }

  montar() {
    this.agendado = false;
    if (!this.u || this.morto) {
      return;
    }
    let novas = [];
    if (this.inverte || this.cor) {
      novas.push({ folha: null, css: this.base() });
      for (let f of this.folhasDoSite()) {
        let lista = this.lerRegras(f);
        if (!lista) {
          continue;
        }
        let m = this.modelos.get(f);
        if (!m || m.n !== lista.length || m.suja) {
          let partes = [];
          this.regras(lista, partes);
          m = { n: lista.length, partes, css: null };
          this.modelos.set(f, m);
        }
        if (!m.partes.length) {
          continue;
        }
        if (this.refazerTudo || m.css === null) {
          let midia = f.media?.mediaText;
          m.css = (midia ? `@media ${midia}{` : "") + this.escrever(m.partes) + (midia ? "}" : "");
        }
        novas.push({ folha: f, css: m.css });
      }
    }
    this.refazerTudo = false;
    // mexe so do primeiro ponto que mudou em diante
    let i = 0;
    while (i < novas.length && i < this.aplicadas.length && novas[i].css === this.aplicadas[i].css) {
      i++;
    }
    let velhas = this.aplicadas.slice(i);
    for (let n of novas.slice(i)) {
      // numero no endereco: duas folhas iguais nao podem ter o mesmo, senao tirar uma tira a outra
      n.uri = `data:text/css;liz=${++Cores.serie};charset=utf-8,` + encodeURIComponent(n.css);
      this.u.loadSheetUsingURIString(n.uri, this.u.AUTHOR_SHEET);
    }
    for (let v of velhas) {
      this.u.removeSheetUsingURIString(v.uri, this.u.AUTHOR_SHEET);
    }
    this.aplicadas = [...this.aplicadas.slice(0, i), ...novas.slice(i)];
  }
  static serie = 0;

  // fundo e letra de quem nao escolheu cor nenhuma; :where nao pesa, qualquer regra do site ganha
  base() {
    let escura = this.inverte ? !this.paginaEscura : this.paginaEscura;
    let css = "";
    if (this.inverte) {
      css += `:root{color-scheme:${escura ? "dark" : "light"}!important}`;
    }
    if (this.semFundo) {
      css += `:where(:root){background-color:${this.paginaEscura ? this.converter(28, 27, 34) : this.converter(255, 255, 255)}}`;
    }
    css += `:where(:root){color:${this.paginaEscura ? this.converter(251, 251, 254) : this.converter(0, 0, 0)}}`;
    if (this.cor?.h >= 0) {
      css += `:where(:root){accent-color:${this.converter(...deLch(0.6, 0.16, this.cor.h))}}`;
    }
    return css;
  }

  // o site e claro ou escuro de verdade? olha o fundo no meio e nas bordas da janela
  conferirFundo() {
    let d = this.doc, w = this.win;
    if (!d?.body || this.morto) {
      return;
    }
    let orig = el => {
      let c = this.lerCor(w.getComputedStyle(el).backgroundColor);
      return c && c[3] > 0.5 ? this.volta.get(c.slice(0, 3).join(",")) || c : null;
    };
    // sem nada pintado no ponto, aparece o fundo da janela: o do html ou, se ele nao tem, o do body
    let tela = (this.semFundo ? null : orig(d.documentElement)) || orig(d.body);
    let votos = [];
    for (let [x, y] of [[0.5, 0.5], [0.03, 0.5], [0.97, 0.5], [0.5, 0.9]]) {
      let c = null;
      for (let el of d.elementsFromPoint(w.innerWidth * x, w.innerHeight * y)) {
        c = el === d.documentElement && this.semFundo ? null : orig(el);
        if (c) {
          break;
        }
      }
      c ||= tela;
      votos.push(c ? paraLch(...c)[0] < 0.5 : this.escuroPadrao());
    }
    let escura = votos.filter(Boolean).length >= 2;
    let html = this.semFundo ? null : orig(d.documentElement);
    let semFundo = !html && !orig(d.body);
    if (w === w.top && escura !== this.salvouBase) {
      this.salvouBase = escura;
      this.ator.sendAsyncMessage("base", { esquema: this.esquema(), escura });
    }
    if (escura !== this.paginaEscura || semFundo !== this.semFundo) {
      this.paginaEscura = escura;
      this.semFundo = semFundo;
      this.recalcular();
    }
  }
  escuroPadrao() {
    let cs = this.win.getComputedStyle(this.doc.documentElement).colorScheme;
    if (this.inverte) {
      return !!this.paginaEscura;
    }
    return /dark/.test(cs) && (!/light/.test(cs) || this.esquema() === "escuro");
  }

  // ---- mudancas depois de carregar
  agendar() {
    if (!this.agendado && !this.morto) {
      this.agendado = true;
      this.win.setTimeout(() => this.montar(), 120);
    }
  }

  vigiar() {
    this.doc.styleSheetChangeEventsEnabled = true;
    this.vigia = this.ator.docShell.chromeEventHandler;
    this.naFolha = e => {
      if (e.target !== this.doc || this.nossa(e.stylesheet || {})) {
        return;
      }
      // enquanto a pagina carrega, na hora: a primeira pintura ja sai com a cor certa
      this.doc.readyState === "loading" ? this.montar() : this.agendar();
    };
    for (let t of ["StyleSheetApplicableStateChanged", "StyleSheetRemoved"]) {
      this.vigia.addEventListener(t, this.naFolha, true);
    }
    this.obs = new this.win.MutationObserver(lista => {
      let els = new Set(), novos = false;
      for (let m of lista) {
        if (m.type === "attributes") {
          els.add(m.target);
          continue;
        }
        for (let n of m.addedNodes) {
          if (n.nodeType === 1) {
            novos = true;
            n.hasAttribute("style") && els.add(n);
            n.firstElementChild && n.querySelectorAll("[style]").forEach(x => els.add(x));
          }
        }
      }
      els.size && this.lerEstilos(els);
      // bibliotecas que poem regras por script (insertRule) nao avisam: confere a contagem quando a pagina muda
      if (novos && !this.confere) {
        this.confere = this.win.setTimeout(() => {
          this.confere = 0;
          if (this.folhasDoSite().some(f => this.lerRegras(f) && this.modelos.get(f)?.n !== f.cssRules.length)) {
            this.montar();
          }
        }, 200);
      }
    });
    this.obs.observe(this.doc, { subtree: true, childList: true, attributes: true, attributeFilter: ["style"] });
  }

  // cores no atributo style="": uma regra por texto diferente
  lerEstilos(els) {
    let mudou = false;
    for (let el of els) {
      let txt = el.getAttribute("style");
      if (!txt || txt.length > 2000 || this.estilos.has(txt) || !/color|background|border|fill|stroke|--|outline/i.test(txt)) {
        continue;
      }
      let partes = [];
      this.declaracoes(el.style, partes, true);
      if (!partes.some(p => typeof p !== "string")) {
        continue;
      }
      if (this.estilos.size > 1500) {
        this.estilos.clear(); // pagina que anima cor sem parar
      }
      let css = this.escrever(partes);
      this.estilos.set(txt, `[style="${this.win.CSS.escape(txt)}"]{${css}}`);
      mudou = true;
    }
    if (mudou || !this.estilos.size) {
      this.ator.folha("estilos", [...this.estilos.values()].join("\n"));
    }
  }

  parar(fechando) {
    this.morto = true;
    if (!fechando) {
      this.obs?.disconnect(); // com a pagina fechando ele ja morreu junto
    }
    if (this.vigia) {
      for (let t of ["StyleSheetApplicableStateChanged", "StyleSheetRemoved"]) {
        this.vigia.removeEventListener(t, this.naFolha, true);
      }
    }
    if (fechando) {
      return;
    }
    for (let v of this.aplicadas) {
      this.u.removeSheetUsingURIString(v.uri, this.u.AUTHOR_SHEET);
    }
    this.aplicadas = [];
    this.ator.folha("estilos", "");
  }
}
