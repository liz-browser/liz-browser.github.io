/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Recurso "Texto digitado volta": o que a pessoa digita numa pagina fica guardado (so neste PC) e volta sozinho se
// a pagina recarregar, cair ou for fechada sem querer. Nunca guarda senha, cartao, codigo, busca, banco, login nem
// janela anonima. Apaga sozinho em 7 dias (liz.texto.dias) e um dia depois de enviado; desligar apaga tudo.
// O trabalho fica em texto-servico.sys.mjs (guarda) e texto-child.sys.mjs (pagina); aqui ficam os avisos e a lista.
"use strict";
LizRecursos.modulos.texto = {
  start(L, win) {
    const { LizTexto } = ChromeUtils.importESModule("chrome://branding/content/recursos/texto-servico.sys.mjs");
    const tx = LizRecursos.tx, gBrowser = win.gBrowser;
    LizTexto.ligar();

    const quando = ms => {
      let m = Math.round((Date.now() - ms) / 6e4);
      let f = new Intl.RelativeTimeFormat(Services.locale.appLocaleAsBCP47, { numeric: "auto" });
      return m < 1 ? tx("agora há pouco", "just now", "hace un momento") : m < 60 ? f.format(-m, "minute") : m < 1440 ? f.format(-Math.round(m / 60), "hour") : f.format(-Math.round(m / 1440), "day");
    };
    const trecho = (s, n) => {
      s = s.trim().replace(/\s+/g, " ");
      return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
    };
    const ver = () => L.openLibrary("textos");

    // ---- aviso no canto: "Seu texto voltou" (com Desfazer) ou "Tem um texto seu aqui"
    const esperando = new WeakMap(); // aba de fundo -> aviso para quando a pessoa abrir
    const mostrar = (tipo, textos, ator) => {
      let uids = textos.map(t => t.uid);
      let resumo = "“" + trecho(textos[0].valor, 90) + "”" + (textos.length > 1 ? tx(` e mais ${textos.length - 1}`, ` and ${textos.length - 1} more`, ` y ${textos.length - 1} más`) : "");
      let mandar = (nome, d) => {
        try {
          return nome === "por" ? ator.sendQuery(nome, d) : ator.sendAsyncMessage(nome, d);
        } catch (e) {
          return null; // a pagina ja fechou
        }
      };
      if (tipo === "voltou") {
        L.cornerCard({ id: "liz-texto", title: tx("Seu texto voltou", "Your text is back", "Tu texto volvió"), text: resumo, timeout: 12000, buttons: [
          [tx("Ver textos guardados", "See saved text", "Ver textos guardados"), ver],
          [tx("Desfazer", "Undo", "Deshacer"), () => {
            mandar("tirar", { uids });
            for (let t of textos) {
              t.enviado = true; // continua na lista por um dia, mas nao volta mais sozinho
              t.quando = Date.now();
            }
            LizTexto.gravarLogo();
          }],
        ] });
      } else {
        L.cornerCard({ id: "liz-texto", title: tx("Tem um texto seu guardado aqui", "You have saved text here", "Tienes un texto guardado aquí"), text: resumo, timeout: 20000, buttons: [
          [tx("Colocar de volta", "Put it back", "Ponerlo de vuelta"), () => {
            gBrowser.selectedBrowser.focus();
            mandar("por", { uids });
          }, true],
          [tx("Ver textos guardados", "See saved text", "Ver textos guardados"), ver],
        ] });
      }
    };
    this.aviso = (tipo, browser, textos, ator) => {
      let tab = gBrowser.getTabForBrowser(browser);
      if (tab?.selected) {
        mostrar(tipo, textos, ator);
      } else if (tab) {
        esperando.set(tab, [tipo, textos, ator]);
      }
    };
    const trocou = e => {
      let a = esperando.get(e.target);
      if (a) {
        esperando.delete(e.target);
        if (a[2].browsingContext?.currentWindowGlobal === a[2].manager) {
          mostrar(...a);
        }
      }
    };
    gBrowser.tabContainer.addEventListener("TabSelect", trocou);

    // ---- lista na Biblioteca
    L.lib_textos = async body => {
      await LizTexto.pronto;
      let list = L.el("html:div", { class: "liz-lib-list" });
      let textos = LizTexto.lista(L);
      let botao = L.el("html:button", { class: "liz-lib-filter", text: tx("Apagar tudo", "Delete all", "Borrar todo"), onclick: () => {
        if (!botao.hasAttribute("certeza")) {
          botao.setAttribute("certeza", "");
          botao.textContent = tx("Apagar mesmo?", "Really delete?", "¿Borrar de verdad?");
          return;
        }
        LizTexto.apagar();
        L.openLibrary("textos");
      } });
      body.replaceChildren(L.el("html:div", { class: "liz-lib-head" },
        L.el("html:button", { class: "liz-lib-iconbtn", title: tx("Voltar", "Back", "Volver"), onclick: () => L.openLibrary("recursos") }, L.el("html:img", { src: "chrome://global/skin/icons/arrow-left.svg" })),
        L.el("html:div", { class: "liz-lib-h", text: tx("Textos guardados", "Saved text", "Textos guardados") }), textos.length ? botao : null),
        L.el("html:div", { class: "liz-texto-nota", text: tx(
          `Ficam só neste PC e somem sozinhos em ${LizTexto.dias} dias. Senha, cartão, banco, login e janela anônima nunca entram.`,
          `Stored only on this PC and deleted after ${LizTexto.dias} days. Passwords, cards, banks, logins and private windows are never saved.`,
          `Solo en este PC y se borran solos en ${LizTexto.dias} días. Contraseñas, tarjetas, bancos, inicios de sesión y ventanas privadas nunca se guardan.`) }), list);
      if (!textos.length) {
        L.libEmpty(list, tx("Nenhum texto guardado. O que você digitar nas páginas aparece aqui.", "No saved text. What you type on pages shows up here.", "Ningún texto guardado. Lo que escribas en las páginas aparece aquí."));
        return;
      }
      let img = src => L.el("html:img", { src });
      for (let t of textos) {
        let copiar = L.el("html:button", { class: "liz-lib-iconbtn", title: tx("Copiar o texto", "Copy text", "Copiar el texto"), onclick: e => {
          e.stopPropagation();
          Cc["@mozilla.org/widget/clipboardhelper;1"].getService(Ci.nsIClipboardHelper).copyString(t.valor);
          L.toast(tx("Texto copiado", "Text copied", "Texto copiado"));
        } }, img("chrome://global/skin/icons/edit-copy.svg"));
        let apagar = L.el("html:button", { class: "liz-lib-iconbtn", title: tx("Apagar", "Delete", "Borrar"), onclick: e => {
          e.stopPropagation();
          LizTexto.apagar([t.uid]);
          L.openLibrary("textos");
        } }, img("chrome://global/skin/icons/delete.svg"));
        let row = L.libRow({
          icon: "page-icon:" + t.url, title: trecho(t.valor, 400),
          sub: `${L.hostOf(t.url).replace(/^www\./, "")} · ${quando(t.quando)}${t.enviado ? " · " + tx("enviado", "sent", "enviado") : ""}`,
          onclick: () => {
            L.closeLibrary();
            // se a pagina ainda esta aberta com o texto, so vai ate ela
            let id = LizTexto.donos.get(t.uid), g = id && WindowGlobalParent.getByInnerWindowId(id);
            let aba = g?.isCurrentGlobal && !t.enviado && gBrowser.getTabForBrowser(g.browsingContext.top.embedderElement);
            if (aba) {
              let sid = aba.getAttribute("liz-space");
              if (sid && !aba.pinned && sid !== L.activeSpaceId) {
                L.switchSpace(sid);
              }
              gBrowser.selectedTab = aba;
              return;
            }
            LizTexto.reativar(t.uid);
            let ctx = Number(t.chave.match(/\^.*userContextId=(\d+)/)?.[1] || 0);
            win.openTrustedLinkIn(t.url, "tab", ctx ? { userContextId: ctx } : {});
          },
          actions: [copiar, apagar],
        });
        row.classList.add("liz-texto-row");
        row.title = tx("Abrir a página com este texto de volta", "Open the page with this text back", "Abrir la página con este texto de vuelta");
        list.append(row);
      }
    };
    LizRecursos.textoVer = ver;

    return motivo => {
      gBrowser.tabContainer.removeEventListener("TabSelect", trocou);
      win.document.querySelector('#liz-corner [cardid="liz-texto"]')?.remove();
      let aberta = L._libSection === "textos";
      delete L.lib_textos;
      delete LizRecursos.textoVer;
      delete this.aviso;
      if (motivo === "desligou") {
        if (aberta) {
          L._libSection = "recursos";
          win.document.querySelector("#liz-library[open]") && L.openLibrary("recursos");
        }
        LizTexto.desligar();
      }
    };
  },
};
