/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Recurso "Onde foi que eu vi isso?": aba nova na Biblioteca que procura no texto das paginas que a pessoa ja abriu.
// A pagina e lida depois de 6 s na tela, aos poucos; a gravacao espera o PC ficar parado. Fica tudo no perfil, com
// limite de espaco (liz.ondevi.limiteMB). Fora: janela anonima, banco, pagamento, login, pagina com senha, e-mail e
// conversas. Apagar do historico apaga daqui; desligar apaga o indice inteiro.
"use strict";
LizRecursos.modulos.ondevi = {
  ICONE: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='context-fill' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M13.5 6V3A1.5 1.5 0 0 0 12 1.5H4A1.5 1.5 0 0 0 2.5 3v10A1.5 1.5 0 0 0 4 14.5h3'/%3E%3Cpath d='M5.2 4.8h5.6M5.2 7.5h2.3'/%3E%3Ccircle cx='10.8' cy='10.5' r='2.7'/%3E%3Cpath d='m12.8 12.5 1.7 1.8'/%3E%3C/svg%3E",

  start(L, win) {
    const { LizOndeVi } = ChromeUtils.importESModule("chrome://branding/content/recursos/ondevi-servico.sys.mjs");
    const { LizTrancados } = ChromeUtils.importESModule("chrome://branding/content/recursos/trancados.sys.mjs");
    const tx = LizRecursos.tx, gBrowser = win.gBrowser;
    LizOndeVi.ligar();

    // ---- ler a pagina: 6 s depois de aberta, so a que esta na tela
    let timer = 0;
    const marcar = () => {
      win.clearTimeout(timer);
      let b = gBrowser.selectedBrowser;
      const espaco = () => LizTrancados.de(L, gBrowser.selectedTab);
      if (LizOndeVi.podeLer(b, espaco())) {
        timer = win.setTimeout(() => {
          if (gBrowser.selectedBrowser !== b || win.windowState === win.STATE_MINIMIZED) {
            return;
          }
          if (b.webProgress?.isLoadingDocument) {
            marcar();
          } else {
            LizOndeVi.ler(b, espaco());
          }
        }, 6000);
      }
    };
    const progresso = { onLocationChange: (b, wp) => {
      if (wp.isTopLevel && b === gBrowser.selectedBrowser) {
        marcar();
      }
    } };
    gBrowser.addTabsProgressListener(progresso);
    gBrowser.tabContainer.addEventListener("TabSelect", marcar);
    win.addEventListener("sizemodechange", marcar);
    marcar();

    // ---- a busca, na Biblioteca
    const nome = tx("Onde eu vi", "Where I saw", "Dónde lo vi");
    L.LIB_SECTIONS.splice(Math.max(0, L.LIB_SECTIONS.findIndex(s => s[0] === "history") + 1), 0, ["ondevi", nome, this.ICONE]);

    const dia = ms => {
      let hoje = new Date().setHours(0, 0, 0, 0), l = Services.locale.appLocaleAsBCP47;
      let h = new Date(ms).toLocaleTimeString(l, { hour: "2-digit", minute: "2-digit" });
      return ms >= hoje ? tx("hoje, ", "today, ", "hoy, ") + h : ms >= hoje - 864e5 ? tx("ontem, ", "yesterday, ", "ayer, ") + h
        : new Date(ms).toLocaleDateString(l, { day: "numeric", month: "long", year: new Date(ms).getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
    };
    // texto com \x02 \x03 em volta do que foi achado -> <mark>
    const pintar = (el, s) => {
      el.textContent = "";
      for (let p of s.replace(/\s+/g, " ").split(/(\x02[^\x03]*\x03)/)) {
        el.append(p.startsWith("\x02") ? L.el("html:mark", { text: p.slice(1, -1) }) : p);
      }
      return el;
    };
    // abre a pagina ja rolada ate o trecho, pintado (recurso #:~:text= do proprio Firefox)
    const comTrecho = r => {
      let linha = r.trecho.split("\n").find(l => l.includes("\x02"));
      if (!linha) {
        return r.url;
      }
      // ate 6 palavras seguidas, no ponto da linha com mais acertos: assim o pulo cai no lugar certo da pagina
      let pal = linha.replace(/…/g, " ").trim().split(/\s+/), melhor = 0, i = 0;
      for (let k = 0; k < pal.length; k++) {
        let n = pal[k].includes("\x02") ? pal.slice(k, k + 6).filter(p => p.includes("\x02")).length : 0;
        if (n > melhor) {
          melhor = n;
          i = k;
        }
      }
      let alvo = pal.slice(i, i + 6).join(" ").replace(/[\x02\x03]/g, "").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
      return alvo ? r.url + (r.url.includes("#") ? "" : "#") + ":~:text=" + encodeURIComponent(alvo).replace(/-/g, "%2D") : r.url;
    };

    let filtro = "all";
    L.lib_ondevi = async body => {
      let input = L.el("html:input", { class: "liz-lib-search", type: "search", placeholder: tx("O que você lembra da página?", "What do you remember from the page?", "¿Qué recuerdas de la página?") });
      let filtros = [["today", tx("Hoje", "Today", "Hoy")], ["week", tx("Últimos 7 dias", "Last 7 days", "Últimos 7 días")], ["month", tx("Últimos 30 dias", "Last 30 days", "Últimos 30 días")], ["all", tx("Tudo", "All", "Todo")]];
      let rotulo = L.el("html:span", { text: filtros.find(f => f[0] === filtro)[1] });
      let btn = L.el("html:button", { class: "liz-lib-filter", onclick: e => {
        let m = win.document.getElementById("liz-lib-filter-menu") || L.el("menupopup", { id: "liz-lib-filter-menu" });
        win.document.getElementById("mainPopupSet").append(m);
        m.replaceChildren();
        for (let [id, t] of filtros) {
          L.menuItem(m, t, () => {
            filtro = id;
            rotulo.textContent = t;
            run();
          }, { type: "radio", checked: id === filtro });
        }
        m.openPopup(e.currentTarget, "after_end");
      } }, L.el("html:img", { src: "chrome://browser/skin/history.svg" }), rotulo);
      let list = L.el("html:div", { class: "liz-lib-list liz-ov-list" });
      let conta = L.el("html:span", {});
      let tudo = L.el("html:button", { class: "liz-ov-link", text: tx("Apagar tudo", "Delete all", "Borrar todo"), onclick: async () => {
        if (!tudo.hasAttribute("certeza")) {
          tudo.setAttribute("certeza", "");
          tudo.textContent = tx("Apagar mesmo?", "Really delete?", "¿Borrar de verdad?");
          return;
        }
        await LizOndeVi.apagarTudo();
        tudo.removeAttribute("certeza");
        tudo.textContent = tx("Apagar tudo", "Delete all", "Borrar todo");
        run();
      } });
      body.append(L.el("html:div", { class: "liz-lib-head" }, input, btn), list, L.el("html:div", { class: "liz-ov-pe" }, conta, tudo));

      let vez = 0, sel = -1, linhas = [];
      let escolher = n => {
        sel = Math.max(0, Math.min(linhas.length - 1, n));
        linhas.forEach((l, i) => l.row.toggleAttribute("selected", i === sel));
        linhas[sel]?.row.scrollIntoView({ block: "nearest" });
      };
      let abrir = (r, e) => {
        L.closeLibrary();
        win.openTrustedLinkIn(comTrecho(r), e?.ctrlKey || e?.button === 1 ? "tabshifted" : "tab");
      };
      let run = async () => {
        let minha = ++vez, q = input.value;
        let desde = { today: new Date().setHours(0, 0, 0, 0), week: Date.now() - 7 * 864e5, month: Date.now() - 30 * 864e5, all: 0 }[filtro];
        let rs, c, fora = LizTrancados.fechados(L);
        try {
          rs = await LizOndeVi.buscar(q, desde, fora);
          c = await LizOndeVi.contar(fora);
        } catch (e) {
          console.error("Liz: onde foi que eu vi", e);
          rs = [];
        }
        if (minha !== vez || !list.isConnected) {
          return;
        }
        if (c) {
          let mb = n => (n / 1048576).toLocaleString(Services.locale.appLocaleAsBCP47, { maximumFractionDigits: n < 10485760 ? 1 : 0 });
          conta.textContent = tx(`${c.paginas} página${c.paginas === 1 ? "" : "s"} · ${mb(c.bytes)} de ${mb(c.limite)} MB · só neste PC`, `${c.paginas} page${c.paginas === 1 ? "" : "s"} · ${mb(c.bytes)} of ${mb(c.limite)} MB · only on this PC`, `${c.paginas} página${c.paginas === 1 ? "" : "s"} · ${mb(c.bytes)} de ${mb(c.limite)} MB · solo en este PC`);
          tudo.hidden = !c.paginas && !fora.length;
          conta.title = conta.textContent;
          if (fora.length) {
            conta.textContent += " 🔒";
            conta.title = tx("Páginas de espaço trancado só aparecem com ele aberto.", "Pages from a locked space only show up while it is unlocked.", "Las páginas de un espacio bloqueado solo aparecen con él abierto.");
          }
        }
        list.replaceChildren();
        linhas = [];
        sel = -1;
        if (!rs.length) {
          L.libEmpty(list, q.trim() ? tx("Nada encontrado nas páginas que você já abriu.", "Nothing found in the pages you've opened.", "Nada encontrado en las páginas que abriste.")
            : tx("O Liz guarda o texto das páginas que você abrir a partir de agora. Depois é só escrever aqui o que você lembra.", "From now on, Liz keeps the text of the pages you open. Then just type here what you remember.", "Liz guarda el texto de las páginas que abras desde ahora. Luego escribe aquí lo que recuerdes."));
          return;
        }
        let grupo = null;
        for (let r of rs) {
          let g = !q.trim() ? tx("Guardadas por último", "Most recent", "Guardadas por último") : r.parcial ? tx("Com algumas das palavras", "With some of the words", "Con algunas de las palabras") : null;
          if (g && g !== grupo) {
            list.append(L.el("html:div", { class: "liz-lib-group", text: g }));
            grupo = g;
          }
          let bt = (icone, title, fn) => L.el("html:button", { class: "liz-lib-iconbtn", title, onclick: async e => {
            e.stopPropagation();
            await fn();
            run();
          } }, L.el("html:img", { src: icone }));
          let row = L.libRow({
            icon: "page-icon:" + r.url, title: " ", sub: `${r.site} · ${dia(r.quando)}`, onclick: e => abrir(r, e),
            actions: [
              bt("chrome://global/skin/icons/blocked.svg", tx(`Nunca guardar ${r.site}`, `Never save ${r.site}`, `No guardar nunca ${r.site}`), async () => {
                await LizOndeVi.nuncaMais(r.site);
                L.toast(tx(`O Liz não guarda mais nada de ${r.site}.`, `Liz won't save anything from ${r.site} anymore.`, `Liz ya no guarda nada de ${r.site}.`));
              }),
              bt("chrome://global/skin/icons/delete.svg", tx("Esquecer esta página", "Forget this page", "Olvidar esta página"), () => LizOndeVi.esquecer([r.url.replace(/#(?![/!]).*$/, "")])),
            ],
          });
          row.classList.add("liz-ov-row");
          pintar(row.querySelector(".liz-lib-title"), r.titulo || r.site);
          row.querySelector(".liz-lib-text").append(pintar(L.el("html:div", { class: "liz-ov-trecho" }), !q.trim() && r.titulo && r.trecho.startsWith(r.titulo) ? r.trecho.slice(r.titulo.length).trim() : r.trecho));
          list.append(row);
          linhas.push({ row, r });
        }
        if (q.trim()) {
          escolher(0);
        }
      };
      let espera;
      input.addEventListener("input", () => {
        win.clearTimeout(espera);
        espera = win.setTimeout(run, 180);
      });
      input.addEventListener("keydown", e => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          escolher(sel + (e.key === "ArrowDown" ? 1 : -1));
        } else if (e.key === "Enter" && linhas[sel]) {
          e.preventDefault();
          abrir(linhas[sel].r, e);
        } else if (e.key === "Escape" && !input.value) {
          L.closeLibrary();
        }
      });
      input.focus();
      await run();
    };
    LizRecursos.ondeviAbrir = () => L.openLibrary("ondevi");

    return motivo => {
      win.clearTimeout(timer);
      gBrowser.removeTabsProgressListener(progresso);
      gBrowser.tabContainer.removeEventListener("TabSelect", marcar);
      win.removeEventListener("sizemodechange", marcar);
      L.LIB_SECTIONS = L.LIB_SECTIONS.filter(s => s[0] !== "ondevi");
      delete L.lib_ondevi;
      delete LizRecursos.ondeviAbrir;
      if (motivo === "desligou") {
        if (L._libSection === "ondevi") {
          L._libSection = "recursos";
          win.document.querySelector("#liz-library[open]") && L.openLibrary("recursos");
        }
        LizOndeVi.desligar();
      }
    };
  },
};
