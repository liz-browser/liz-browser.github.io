/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Recursos do Liz: funcoes opcionais, cada uma no seu arquivo (recursos/<id>.js e, se tiver, recursos/<id>.css).
// Desligada, a funcao nao carrega nada: nem o arquivo, nem o CSS, nem observadores.
// Ligar e desligar fica a vista: Biblioteca (botao no rodape da barra lateral) > Recursos.
//
// Formato de um modulo (recursos/<id>.js), carregado na janela com loadSubScript:
//   LizRecursos.modulos.<id> = {
//     start(L, win) { ...; return () => { /* desfaz tudo */ }; },
//   };
// L e o LizBrowser da janela. start roda uma vez por janela quando a funcao liga; o retorno roda quando desliga
// ou quando a janela fecha (o retorno recebe "desligou" ou "janela": prefs globais so voltam em "desligou"). Funcoes com trabalho fora da janela (disco, rede) usam Services/IOUtils com cuidado
// e so enquanto ligadas.
"use strict";
var LizRecursos = (window.LizRecursos ||= {
  modulos: {},
  ativos: new Map(),

  // id, pref padrao, textos (pt, en, es). O icone e um svg de chrome:// do Firefox.
  LISTA: [],

  t(r, campo) {
    let l = Services.locale.appLocaleAsBCP47 || "pt-BR";
    let k = l.startsWith("pt") ? "pt" : l.startsWith("es") ? "es" : "en";
    return r[campo]?.[k] || r[campo]?.pt || "";
  },
  // texto no idioma do Liz: LizRecursos.tx("Congelar", "Freeze", "Congelar")
  tx(pt, en, es) {
    let l = Services.locale.appLocaleAsBCP47 || "pt-BR";
    return l.startsWith("pt") ? pt : l.startsWith("es") ? (es || en) : en;
  },
  pref(r) {
    return "liz.recurso." + r.id;
  },
  ligado(r) {
    return Services.prefs.getBoolPref(this.pref(r), !!r.padrao);
  },

  registrar(r) {
    if (!this.LISTA.some(x => x.id === r.id)) {
      this.LISTA.push(r);
    }
  },

  init(L) {
    this.L = L;
    for (let r of this.LISTA) {
      if (this.ligado(r)) {
        this.ligar(r);
      }
    }
    this._obs = { observe: (s, topic, name) => {
      let r = this.LISTA.find(x => this.pref(x) === name);
      if (!r) {
        return;
      }
      if (this.ligado(r)) {
        this.ligar(r);
      } else {
        this.desligar(r);
      }
    } };
    Services.prefs.addObserver("liz.recurso.", this._obs);
    window.addEventListener("unload", () => {
      Services.prefs.removeObserver("liz.recurso.", this._obs);
      for (let r of this.LISTA) {
        this.desligar(r, "janela");
      }
    }, { once: true });
  },

  ligar(r) {
    if (this.ativos.has(r.id) || PrivateBrowsingUtils.isWindowPrivate(window) && r.semAnonima) {
      return;
    }
    try {
      if (!this.modulos[r.id]) {
        Services.scriptloader.loadSubScript(`chrome://branding/content/recursos/${r.id}.js`, window);
      }
      let css = null;
      if (r.css) {
        css = document.createProcessingInstruction("xml-stylesheet", `href="chrome://branding/content/recursos/${r.id}.css" type="text/css"`);
        document.insertBefore(css, document.documentElement);
      }
      let stop = this.modulos[r.id].start(this.L, window);
      this.ativos.set(r.id, { stop, css });
    } catch (e) {
      console.error("Liz: recurso " + r.id, e);
    }
  },

  desligar(r, motivo = "desligou") {
    let a = this.ativos.get(r.id);
    if (!a) {
      return;
    }
    this.ativos.delete(r.id);
    try {
      a.stop?.(motivo);
    } catch (e) {
      console.error("Liz: recurso " + r.id, e);
    }
    a.css?.remove();
  },

  // secao "Recursos" da Biblioteca: uma linha por funcao com o botao de ligar e desligar
  secao(L, body) {
    let list = L.el("html:div", { class: "liz-lib-list liz-rec-list" });
    body.append(L.el("html:div", { class: "liz-lib-head" },
      L.el("html:div", { class: "liz-lib-h", text: this.t({ x: { pt: "Recursos do Liz", en: "Liz features", es: "Funciones de Liz" } }, "x") })), list);
    // bloqueador de anuncios (uBlock Origin oficial, opcional desde a 1.4.5): fica aqui tambem, a vista.
    // Ligado = extensao instalada e ativa. Desligar so desativa (a extensao e as listas continuam la).
    let abSw = L.el("html:button", { class: "liz-rec-switch", role: "switch", "aria-checked": "false", title: this.tx("Ligar", "Turn on", "Activar") });
    let abRow = L.el("html:div", { class: "liz-rec-row", onclick: async () => {
      let a = await AddonManager.getAddonByID(L.UBLOCK_ID).catch(() => null);
      if (a?.isActive) {
        await a.disable();
        L.toast(this.tx("Bloqueador de anúncios desligado", "Ad blocker turned off", "Bloqueador de anuncios desactivado"));
        L.openLibrary("recursos");
      } else if (a) {
        await a.enable();
        L.toast(this.tx("Bloqueador de anúncios ligado", "Ad blocker turned on", "Bloqueador de anuncios activado"));
        L.openLibrary("recursos");
      } else {
        // nao instalado: o proprio Firefox mostra o pedido de permissao
        L.closeLibrary();
        L.installAdblock();
      }
    } },
      L.el("html:img", { class: "liz-rec-icon", src: "chrome://mozapps/skin/extensions/extension.svg" }),
      L.el("html:div", { class: "liz-lib-text" },
        L.el("html:div", { class: "liz-lib-title", text: this.tx("Bloqueador de anúncios", "Ad blocker", "Bloqueador de anuncios") }),
        L.el("html:div", { class: "liz-lib-sub", text: this.tx(
          "Instala o uBlock Origin oficial (addons.mozilla.org). Bloqueia quase todos os anúncios, mas usa um pouco mais de memória.",
          "Installs the official uBlock Origin (addons.mozilla.org). Blocks almost all ads, but uses a bit more memory.",
          "Instala el uBlock Origin oficial (addons.mozilla.org). Bloquea casi todos los anuncios, pero usa un poco más de memoria.") })),
      abSw);
    list.append(abRow);
    AddonManager.getAddonByID(L.UBLOCK_ID).then(a => {
      let on = !!a?.isActive;
      abSw.setAttribute("aria-checked", String(on));
      abSw.title = on ? this.tx("Desligar", "Turn off", "Desactivar") : this.tx("Ligar", "Turn on", "Activar");
      abRow.toggleAttribute("on", on);
    }, () => {});
    for (let r of this.LISTA) {
      let on = this.ligado(r);
      let sw = L.el("html:button", { class: "liz-rec-switch", role: "switch", "aria-checked": String(on), title: on ? "Desligar" : "Ligar" });
      let row = L.el("html:div", { class: "liz-rec-row", onclick: () => {
        Services.prefs.setBoolPref(this.pref(r), !this.ligado(r));
        L.openLibrary("recursos");
      } },
        L.el("html:img", { class: "liz-rec-icon", src: r.icone || "chrome://global/skin/icons/settings.svg" }),
        L.el("html:div", { class: "liz-lib-text" },
          L.el("html:div", { class: "liz-lib-title", text: this.t(r, "nome") }),
          L.el("html:div", { class: "liz-lib-sub", text: this.t(r, "desc") }),
          // botao extra da funcao (ex.: "Marcar um jogo"), so com ela ligada
          r.acao && on ? L.el("html:button", { class: "liz-rec-acao", text: this.t(r.acao, "nome"), onclick: e => {
            e.stopPropagation();
            L.closeLibrary();
            this[r.acao.fn]?.();
          } }) : ""),
        sw);
      row.toggleAttribute("on", on);
      list.append(row);
    }
  },
});
