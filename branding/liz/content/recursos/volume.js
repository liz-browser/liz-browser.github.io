/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Recurso "Volume por aba": aba que toca som ganha um botao com a porcentagem ao lado do nome. Clicar abre um painel com
// o volume de todas as abas que estao com som; girar a roda do mouse em cima do botao muda direto.
// O som em si e mudado em volume-child.sys.mjs; volume-base.sys.mjs guarda os valores.
"use strict";
LizRecursos.modulos.volume = {
  start(L, win) {
    const { LizVolume } = ChromeUtils.importESModule("chrome://branding/content/recursos/volume-base.sys.mjs");
    const doc = win.document, gBrowser = win.gBrowser, tx = LizRecursos.tx;
    const caixa = gBrowser.tabContainer;
    let painel = null;
    const pct = v => Math.round(v * 100) + "%";
    const comSom = t => t.soundPlaying || t.muted || LizVolume.ler(t) !== 1;

    const mudar = async (tab, v) => {
      let achou = LizVolume.mudar(tab, v);
      // toca, mas a pagina ja estava aberta quando a funcao ligou e o som nao foi achado: so recarregando
      let faltou = tab.soundPlaying && !(await achou);
      if (tab._lizVolRecarrega !== faltou) {
        tab._lizVolRecarrega = faltou;
        linhas();
      }
    };

    // ---- botao na aba
    const pintar = tab => {
      if (tab.closing) {
        return;
      }
      let b = tab.querySelector(".liz-vol"), v = LizVolume.ler(tab);
      tab.toggleAttribute("liz-volume", v !== 1);
      if (!comSom(tab)) {
        b?.remove();
        return;
      }
      if (!b) {
        b = L.el("html:button", { class: "liz-vol", tabindex: "-1" });
        for (let ev of ["mousedown", "mouseup", "dblclick"]) {
          b.addEventListener(ev, e => e.stopPropagation());
        }
        b.addEventListener("click", e => {
          e.stopPropagation();
          e.preventDefault();
          abrir(tab, b);
        });
        b.addEventListener("wheel", e => {
          e.stopPropagation();
          e.preventDefault();
          mudar(tab, LizVolume.ler(tab) - Math.sign(e.deltaY) * 0.05);
          linhas();
        });
        // junto do icone de som: do outro lado, o botao de repouso aparece com o mouse e empurraria este
        tab.querySelector(".tab-label-container").before(b);
      }
      b.textContent = pct(v);
      b.title = tx("Volume desta aba: clique para mudar, ou gire a roda do mouse aqui", "Volume of this tab: click to change it, or scroll here", "Volumen de esta pestaña: haz clic para cambiarlo o gira la rueda aquí");
    };

    LizVolume.entrar(win, pintar);

    // ---- painel com todas as abas com som
    let abaClicada = null;
    const linha = tab => {
      let v = LizVolume.ler(tab);
      let num = L.el("html:span", { class: "liz-vol-num", text: pct(v) });
      let barra = L.el("html:input", { type: "range", min: "0", max: "100", step: "1", "aria-label": tab.label });
      barra.value = Math.round(v * 100);
      barra.style.setProperty("--v", barra.value + "%");
      barra.addEventListener("input", () => {
        num.textContent = barra.value + "%";
        barra.style.setProperty("--v", barra.value + "%");
        mudar(tab, barra.value / 100);
      });
      let mudo = L.el("html:button", { class: "liz-vol-mudo", "aria-pressed": String(tab.muted), title: tab.muted ? tx("Ativar som", "Unmute", "Activar sonido") : tx("Silenciar", "Mute", "Silenciar"), onclick: () => tab.toggleMuteAudio() },
        L.el("html:img", { src: `chrome://browser/skin/tabbrowser/tab-audio-${tab.muted ? "muted" : "playing"}-small.svg` }));
      let l = L.el("html:div", { class: "liz-vol-linha", mudo: tab.muted },
        L.el("html:div", { class: "liz-vol-nome", title: tab.label, onclick: () => {
          painel.hidePopup();
          let w = tab.ownerDocument.defaultView, sid = tab.getAttribute("liz-space");
          if (sid && w.LizBrowser?.activeSpaceId && sid !== w.LizBrowser.activeSpaceId) {
            w.LizBrowser.switchSpace(sid);
          }
          w.gBrowser.selectedTab = tab;
          w.focus();
        } },
          L.el("html:img", { src: tab.getAttribute("image") || "chrome://global/skin/icons/defaultFavicon.svg" }),
          L.el("html:span", { text: tab.label })),
        L.el("html:div", { class: "liz-vol-barra" }, mudo, barra, num),
        tab._lizVolRecarrega ? L.el("html:button", { class: "liz-vol-recarregar", text: tx("Recarregue a aba para o volume valer", "Reload the tab to apply the volume", "Recarga la pestaña para aplicar el volumen"), onclick: () => {
          tab._lizVolRecarrega = false;
          tab.ownerDocument.defaultView.gBrowser.reloadTab(tab);
          painel.hidePopup();
        } }) : "");
      l._tab = tab;
      return l;
    };
    // com a barra sendo arrastada, refazer as linhas soltaria o mouse: so as outras partes mudam
    const linhas = () => {
      if (!painel || !["open", "showing"].includes(painel.state)) {
        return;
      }
      if (painel.querySelector("input:active")) {
        return;
      }
      montar();
    };
    const montar = () => {
      let foco = doc.activeElement?.closest?.(".liz-vol-linha")?._tab;
      // todas as janelas do mesmo tipo: a janelinha rapida nao tem barra de abas para mostrar o botao
      let janelas = [win, ...LizVolume.todas().filter(w => w !== win && PrivateBrowsingUtils.isWindowPrivate(w) === PrivateBrowsingUtils.isWindowPrivate(win))];
      let abas = janelas.flatMap(w => w.gBrowser.tabs.filter(t => !t.closing && (comSom(t) || t === abaClicada)));
      abas.sort((a, b) => (b === abaClicada) - (a === abaClicada));
      let lista = L.el("html:div", { class: "liz-vol-lista" }, abas.map(linha));
      if (!abas.length) {
        lista.append(L.el("html:div", { class: "liz-vol-vazio", text: tx("Nenhuma aba está tocando som agora.", "No tab is playing sound right now.", "Ninguna pestaña está reproduciendo sonido.") }));
      }
      let mexidas = abas.some(t => LizVolume.ler(t) !== 1);
      painel.replaceChildren(L.el("html:div", { class: "liz-vol-painel" },
        L.el("html:div", { class: "liz-vol-topo" },
          L.el("html:b", { text: tx("Volume das abas", "Tab volume", "Volumen de las pestañas") }),
          mexidas ? L.el("html:button", { class: "liz-vol-normal", text: tx("Tudo em 100%", "All to 100%", "Todo al 100%"), onclick: () => {
            abas.forEach(t => mudar(t, 1));
            montar();
          } }) : ""),
        lista));
      if (foco) {
        [...painel.querySelectorAll(".liz-vol-linha")].find(l => l._tab === foco)?.querySelector("input").focus();
      }
    };
    const abrir = (tab, ancora) => {
      if (!painel) {
        painel = L.el("panel", { id: "liz-vol-popup", type: "arrow", role: "dialog" });
        doc.getElementById("mainPopupSet").append(painel);
      }
      abaClicada = tab;
      montar();
      painel.openPopup(ancora, "bottomright topright", 0, 4);
    };
    // botao "Abrir" na lista de Recursos
    LizRecursos.volumeAbrir = () => abrir(gBrowser.selectedTab, doc.getElementById("liz-library-button") || caixa);

    // ---- abas que tocam, abrem, fecham, voltam da sessao
    const mudou = e => {
      let c = e.detail?.changed || [];
      if (c.includes("soundplaying") || c.includes("muted") || c.includes("pictureinpicture")) {
        pintar(e.target);
        linhas();
      }
    };
    const refazer = e => {
      let tab = e.target;
      if (e.type === "TabClose") {
        // aba levada para outra janela: o volume vai junto (depois da troca, quando ela ja tem a pagina)
        let nova = e.detail?.adoptedBy, v = LizVolume.ler(tab);
        if (nova && v !== 1) {
          Services.tm.dispatchToMainThread(() => LizVolume.mudar(nova, v));
        }
        linhas();
        return;
      }
      if (LizVolume.ler(tab) !== 1) {
        LizVolume.publicar();
      }
      pintar(tab);
    };
    const eventos = ["TabOpen", "TabClose", "SSTabRestoring", "TabBrowserInserted"];
    caixa.addEventListener("TabAttrModified", mudou);
    eventos.forEach(t => caixa.addEventListener(t, refazer));
    for (let t of gBrowser.tabs) {
      pintar(t);
      if (LizVolume.ler(t) !== 1) {
        mudar(t, LizVolume.ler(t));
      }
    }

    return motivo => {
      LizVolume.sair(win, motivo);
      caixa.removeEventListener("TabAttrModified", mudou);
      eventos.forEach(t => caixa.removeEventListener(t, refazer));
      delete LizRecursos.volumeAbrir;
      painel?.hidePopup();
      painel?.remove();
      for (let t of gBrowser.tabs) {
        t.querySelector(".liz-vol")?.remove();
        t.removeAttribute("liz-volume");
        delete t._lizVolRecarrega;
      }
    };
  },
};
