/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Recurso "Mudar a cara dos sites": pincel na barra de endereço que abre um painel para trocar as cores e a letra do site
// aberto e esconder partes dele apontando com o mouse. Vale na hora e fica salvo por site.
// Ideia dos Boosts do Zen (https://zen-browser.app), com codigo proprio. Aqui fica so o painel; ver aparencia-base,
// aparencia-child, aparencia-cores e aparencia-seletor.
"use strict";
LizRecursos.modulos.aparencia = {
  CORES: [265, 235, 195, 150, 95, 55, 25, 350, 305],
  LETRAS: [
    ["system-ui", { pt: "Do computador", en: "System", es: "Del sistema" }],
    ["sans-serif", { pt: "Sem serifa", en: "Sans serif", es: "Sin serifa" }],
    ["serif", { pt: "Com serifa (livro)", en: "Serif (book)", es: "Con serifa (libro)" }],
    ["monospace", { pt: "Máquina de escrever", en: "Typewriter", es: "Máquina de escribir" }],
  ],

  start(L, win) {
    const { LizAparencia: base } = ChromeUtils.importESModule("chrome://branding/content/recursos/aparencia-base.sys.mjs");
    const doc = win.document, gBrowser = win.gBrowser, tx = LizRecursos.tx;
    const anonima = PrivateBrowsingUtils.isWindowPrivate(win);
    base.entrar(win);
    let painel = null, faixa = null, host = "";

    const hostAtual = () => base.host(gBrowser.selectedBrowser.contentPrincipal?.URI) && base.host(gBrowser.selectedBrowser.currentURI);
    const ler = () => base.ler(host, anonima) || {};
    const mudar = campos => {
      let d = { ...ler(), ...campos };
      for (let k of Object.keys(d)) {
        if (d[k] === null || d[k] === "" || d[k] === false) {
          delete d[k];
        }
      }
      base.mudar(host, d, anonima);
      pintar();
    };

    // ---- botao na barra de endereco
    let botao = L.el("hbox", { id: "liz-aparencia-button", class: "urlbar-page-action liz-url-action", role: "button" }, L.el("image", { class: "urlbar-icon" }));
    botao.addEventListener("mousedown", e => e.stopPropagation());
    botao.addEventListener("click", e => {
      if (e.button === 0) {
        e.stopPropagation();
        abrir();
      }
    });
    let vizinho = doc.getElementById("liz-site-panel-button");
    vizinho ? vizinho.before(botao) : doc.getElementById("page-action-buttons").append(botao);
    const pintar = () => {
      let h = hostAtual(), d = h && base.ler(h, anonima);
      botao.hidden = !h;
      botao.toggleAttribute("mudado", !!d && !d.desligado);
      botao.setAttribute("tooltiptext", tx("Mudar a cara deste site: cores, letra e esconder partes", "Restyle this site: colors, font and hide parts", "Cambiar el aspecto de este sitio: colores, letra y ocultar partes"));
    };

    // ---- painel
    const secao = (nome, ...filhos) => L.el("html:div", { class: "liz-ap-secao" }, L.el("html:div", { class: "liz-ap-h", text: nome }), ...filhos);
    const barra = (classe, max, valor, nome, fn) => {
      let b = L.el("html:input", { type: "range", class: "liz-ap-barra " + classe, min: "0", max: String(max), "aria-label": nome, title: nome });
      b.value = valor;
      b.addEventListener("input", () => fn(+b.value));
      return b;
    };

    // pedaco sem texto nenhum chega como "<img>"
    const nome = n => {
      let m = /^<(\w+)>$/.exec(n);
      return !m ? n : { iframe: tx("Quadro de outro site", "Embedded frame", "Marco de otro sitio"), img: tx("Imagem", "Image", "Imagen"), svg: tx("Desenho", "Drawing", "Dibujo"), video: tx("Vídeo", "Video", "Vídeo") }[m[1]] || tx("Parte da página", "Part of the page", "Parte de la página");
    };

    const montar = () => {
      let d = ler(), rolagem = painel.querySelector(".liz-ap")?.scrollTop || 0;
      let corpo = L.el("html:div", { class: "liz-ap", desligado: !!d.desligado });
      let mexido = !base.vazio(d);
      corpo.append(L.el("html:div", { class: "liz-ap-topo" },
        L.el("html:div", {},
          L.el("html:b", { text: tx("Mudar a cara do site", "Restyle this site", "Cambiar el aspecto") }),
          L.el("html:small", { text: host })),
        mexido ? L.el("html:button", { class: "liz-ap-chave", role: "switch", "aria-checked": String(!d.desligado), title: d.desligado ? tx("Mostrar com as suas mudanças", "Show with your changes", "Mostrar con tus cambios") : tx("Ver o site original", "See the original site", "Ver el sitio original"), onclick: () => {
          mudar({ desligado: !d.desligado });
          montar();
        } }) : ""));

      // cores
      let bolas = L.el("html:div", { class: "liz-ap-bolas" });
      let bola = (h, titulo, classe = "") => {
        let on = h === null ? !d.cor : d.cor && (h < 0 ? d.cor.h < 0 : d.cor.h === h);
        let b = L.el("html:button", { class: "liz-ap-bola " + classe, title: titulo, "aria-label": titulo, "aria-pressed": String(!!on), onclick: () => {
          mudar({ cor: h === null ? null : { h, f: d.cor?.f ?? 70 }, desligado: null });
          montar();
        } });
        if (h !== null && h >= 0) {
          b.style.background = `oklch(0.66 0.17 ${h})`;
        }
        return b;
      };
      bolas.append(bola(null, tx("Cores do site", "Site colors", "Colores del sitio"), "original"), ...this.CORES.map(h => bola(h, tx("Pintar com esta cor", "Tint with this color", "Teñir con este color"))), bola(-1, tx("Preto e branco", "Black and white", "Blanco y negro"), "cinza"));
      let cores = secao(tx("Cor", "Color", "Color"), bolas);
      if (d.cor) {
        if (d.cor.h >= 0) {
          cores.append(barra("arco", 360, d.cor.h, tx("Outra cor", "Another color", "Otro color"), h => {
            mudar({ cor: { ...ler().cor, h } });
            bolas.querySelectorAll("[aria-pressed=true]").forEach(b => b.setAttribute("aria-pressed", "false"));
          }));
        }
        let forca = barra("forca", 100, d.cor.f, tx("Força da cor", "Color strength", "Intensidad del color"), f => mudar({ cor: { ...ler().cor, f: Math.max(5, f) } }));
        cores.append(L.el("html:label", { class: "liz-ap-linha" }, L.el("html:span", { text: tx("Força", "Strength", "Intensidad") }), forca));
      }
      let modos = L.el("html:div", { class: "liz-ap-modos", role: "radiogroup" }, [["", tx("Original", "Original", "Original")], ["claro", tx("Claro", "Light", "Claro")], ["escuro", tx("Escuro", "Dark", "Oscuro")]].map(([v, nome]) =>
        L.el("html:button", { role: "radio", "aria-checked": String((d.fundo || "") === v), text: nome, onclick: () => {
          mudar({ fundo: v, desligado: null });
          montar();
        } })));
      corpo.append(cores, secao(tx("Fundo", "Background", "Fondo"), modos));

      // letra
      let menu = L.el("menulist", { class: "liz-ap-letra", native: "false" });
      let pop = L.el("menupopup");
      let item = (v, nome) => {
        let i = L.el("menuitem", { label: nome, value: v });
        if (v) {
          i.style.fontFamily = v;
        }
        return i;
      };
      pop.append(item("", tx("Letra do site", "Site font", "Letra del sitio")), ...this.LETRAS.map(([v, n]) => item(v, LizRecursos.t({ n }, "n"))), L.el("menuseparator"));
      if (d.letra && !this.LETRAS.some(([v]) => v === d.letra)) {
        pop.append(item(d.letra, d.letra.replace(/"/g, "")));
      }
      // as fontes do computador so entram quando a lista abre
      pop.addEventListener("popupshowing", () => {
        if (pop._cheio) {
          return;
        }
        pop._cheio = true;
        let nomes = [];
        try {
          nomes = Cc["@mozilla.org/gfx/fontenumerator;1"].createInstance(Ci.nsIFontEnumerator).EnumerateFonts("x-western", "");
        } catch (e) {}
        for (let n of nomes) {
          let v = `"${n.replace(/["\\]/g, "")}"`;
          if (v !== d.letra && !/^[.@]|emoji|symbol|wingding|webding|marlett|icon/i.test(n)) {
            pop.append(item(v, n));
          }
        }
      });
      menu.append(pop);
      menu.addEventListener("command", () => mudar({ letra: menu.value, desligado: null }));
      corpo.append(secao(tx("Letra", "Font", "Letra"), menu));

      // esconder
      let lista = L.el("html:div", { class: "liz-ap-lista" });
      (d.esconder || []).forEach((x, i) => {
        let tirar = campos => {
          let nova = [...ler().esconder];
          campos ? nova[i] = { ...nova[i], ...campos } : nova.splice(i, 1);
          mudar({ esconder: nova.length ? nova : null });
          montar();
        };
        lista.append(L.el("html:div", { class: "liz-ap-item" },
          L.el("html:span", { text: nome(x.n), title: nome(x.n) }),
          x.t && x.t !== x.s ? L.el("html:button", { class: "liz-ap-iguais", text: tx(`Todos iguais (${x.q})`, `All alike (${x.q})`, `Todos iguales (${x.q})`), title: tx("Esconder todos os parecidos com este", "Hide everything like this", "Ocultar todos los parecidos"), onclick: () => tirar({ s: x.t }) }) : "",
          L.el("html:button", { class: "liz-ap-volta", text: tx("Mostrar", "Show", "Mostrar"), title: tx("Mostrar de novo", "Show again", "Mostrar de nuevo"), onclick: () => tirar(null) })));
      });
      corpo.append(secao(tx("Esconder", "Hide", "Ocultar"),
        L.el("html:button", { class: "liz-ap-escolher", onclick: () => escolher() },
          L.el("html:span", { class: "liz-ap-mira" }), tx("Escolher com o mouse", "Pick with the mouse", "Elegir con el ratón")),
        /(^|\.)youtube\.com$/.test(host) ? L.el("html:label", { class: "liz-ap-linha liz-ap-shorts" }, L.el("html:span", { text: tx("Esconder os Shorts", "Hide Shorts", "Ocultar los Shorts") }),
          L.el("html:button", { class: "liz-ap-chave", role: "switch", "aria-checked": String(!!d.shorts), onclick: () => {
            mudar({ shorts: !d.shorts, desligado: null });
            montar();
          } })) : "",
        lista));

      if (mexido) {
        corpo.append(L.el("html:button", { class: "liz-ap-normal", text: tx("Voltar ao normal", "Back to normal", "Volver a lo normal"), onclick: () => {
          base.mudar(host, null, anonima);
          pintar();
          montar();
        } }));
      }
      painel.replaceChildren(corpo);
      menu.value = d.letra || "";
      corpo.scrollTop = rolagem;
    };

    const abrir = () => {
      host = hostAtual();
      if (!host) {
        L.toast?.(tx("Abra um site primeiro: esta função muda a cara de sites.", "Open a site first: this feature restyles sites.", "Abre un sitio primero: esta función cambia el aspecto de los sitios."));
        return;
      }
      parar();
      if (!painel) {
        painel = L.el("panel", { id: "liz-aparencia-popup", type: "arrow", role: "dialog" });
        doc.getElementById("mainPopupSet").append(painel);
      }
      montar();
      // no modo compacto a barra de endereco pode estar escondida: abre no canto da pagina
      let r = botao.getBoundingClientRect();
      r.width && r.right > 0 ? painel.openPopup(botao, "bottomright topright", 0, 4) : painel.openPopup(gBrowser.selectedBrowser, "overlap", 12, 12);
    };
    LizRecursos.aparenciaAbrir = abrir;

    // ---- escolher com o mouse
    const escolher = () => {
      painel.hidePopup();
      let nav = gBrowser.selectedBrowser, ator = base.ator(nav);
      if (!ator) {
        return;
      }
      if (ler().desligado) {
        mudar({ desligado: null });
      }
      let feitos = 0;
      base.escolhendo = nav;
      base.ouvinte = {
        pegou: (h, x) => {
          if (h !== host) {
            return;
          }
          let lista = ler().esconder || [];
          if (!lista.some(y => y.s === x.s) && lista.length < 200) {
            mudar({ esconder: [...lista, x] });
            feitos++;
            faixa.querySelector(".liz-ap-desfazer").disabled = false;
          }
        },
        terminou: () => {
          parar();
          abrir();
        },
      };
      faixa = L.el("html:div", { id: "liz-aparencia-faixa" },
        L.el("html:span", {}, L.el("html:b", { text: tx("Clique no que quer esconder", "Click what you want to hide", "Haz clic en lo que quieras ocultar") }),
          L.el("html:small", { text: tx("Setas ↑ ↓ pegam um pedaço maior ou menor", "Arrow keys ↑ ↓ pick a larger or smaller part", "Las flechas ↑ ↓ eligen una parte mayor o menor") })),
        L.el("html:button", { class: "liz-ap-desfazer", disabled: true, text: tx("Desfazer", "Undo", "Deshacer"), onclick: e => {
          let lista = (ler().esconder || []).slice(0, -1);
          mudar({ esconder: lista.length ? lista : null });
          e.currentTarget.disabled = --feitos < 1;
          nav.focus();
        } }),
        L.el("html:button", { class: "liz-ap-pronto", text: tx("Pronto", "Done", "Listo"), onclick: () => base.ouvinte.terminou() }));
      nav.closest(".browserStack").append(faixa);
      nav.focus();
      ator.sendAsyncMessage("escolher");
    };
    const parar = () => {
      faixa?.remove();
      faixa = null;
      if (base.escolhendo && gBrowser.browsers.includes(base.escolhendo)) {
        base.ator(base.escolhendo)?.sendAsyncMessage("parar");
        base.escolhendo = base.ouvinte = null;
      }
    };

    // trocar de aba ou de pagina termina a escolha
    const ouvinte = {
      QueryInterface: ChromeUtils.generateQI(["nsIWebProgressListener", "nsISupportsWeakReference"]),
      onLocationChange: (wp, req, uri, flags) => {
        if (wp.isTopLevel) {
          if (faixa && !(flags & Ci.nsIWebProgressListener.LOCATION_CHANGE_SAME_DOCUMENT)) {
            parar();
          }
          if (painel?.state === "open" && hostAtual() !== host) {
            painel.hidePopup();
          }
          pintar();
        }
      },
    };
    gBrowser.addProgressListener(ouvinte);
    pintar();

    return motivo => {
      parar();
      gBrowser.removeProgressListener(ouvinte);
      base.sair(win, motivo);
      delete LizRecursos.aparenciaAbrir;
      painel?.hidePopup();
      painel?.remove();
      botao.remove();
    };
  },
};
