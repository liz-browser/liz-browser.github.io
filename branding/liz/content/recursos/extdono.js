/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Recurso "Aviso de extensão que mudou de dono": o aviso no canto e a lista "Ver as extensões".
// Quem confere e segura a atualizacao e extdono.sys.mjs (la esta escrito o que da e o que nao da para saber).
"use strict";
LizRecursos.modulos.extdono = {
  start(L, win) {
    const { LizExtDono } = ChromeUtils.importESModule("chrome://branding/content/recursos/extdono.sys.mjs");
    const doc = win.document, tx = LizRecursos.tx, el = L.el.bind(L), lingua = Services.locale.appLocaleAsBCP47;
    const nomes = l => new Intl.ListFormat(lingua, { type: "conjunction" }).format(l);
    const cartao = id => [...doc.querySelectorAll("#liz-corner [cardid]")].find(c => c.getAttribute("cardid") === "liz-extdono-" + id);
    const fechar = () => doc.getElementById("liz-extdono-dlg")?.close();
    let parado = false;

    const frase = d => {
      let al = d.alerta, antes = nomes(d.a.map(x => x[1])), novos = nomes(al.entrou);
      let s = al.total
        ? tx(`Era de ${antes} e agora é de ${novos}.`, `It belonged to ${antes} and now belongs to ${novos}.`, `Era de ${antes} y ahora es de ${novos}.`)
        : tx(`${novos} entrou na equipe, junto com quem já estava.`, `${novos} joined the team, alongside the existing developers.`, `${novos} entró en el equipo, junto a quienes ya estaban.`);
      return s + " " + (al.versao
        ? tx(`Segurei a atualização ${al.versao} até você decidir.`, `Update ${al.versao} is on hold until you decide.`, `Retuve la actualización ${al.versao} hasta que decidas.`)
        : tx("As próximas atualizações ficam seguradas até você decidir.", "Its next updates are on hold until you decide.", "Las próximas actualizaciones quedan retenidas hasta que decidas."));
    };
    const botoes = id => [
      [tx("Continuar usando", "Keep using it", "Seguir usándola"), () => LizExtDono.confiar(id)],
      [tx("Desativar", "Turn off", "Desactivar"), () => LizExtDono.desativar(id)],
      [tx("Remover", "Remove", "Quitar"), () => LizExtDono.remover(id)],
    ];

    const avisar = async id => {
      let d = LizExtDono.dados[id];
      if (doc.getElementById("liz-extdono-dlg")) {
        lista();
      }
      if (!d?.alerta) {
        cartao(id)?.remove();
        return;
      }
      // o cartao aparece so na janela em uso, uma vez; fechado no "x", continua na lista e volta ao reabrir o Liz
      if (Services.wm.getMostRecentWindow("navigator:browser") !== win) {
        return;
      }
      let a = await AddonManager.getAddonByID(id);
      if (parado || !a || !LizExtDono.dados[id]?.alerta || a.userDisabled) {
        return;
      }
      cartao(id)?.remove();
      let c = L.cornerCard({ id: "liz-extdono-" + id, title: d.alerta.total ? tx(`${a.name} mudou de dono`, `${a.name} changed owner`, `${a.name} cambió de dueño`) : tx(`${a.name} tem gente nova na equipe`, `${a.name} has new people on its team`, `${a.name} tiene gente nueva en el equipo`),
        text: frase(d), buttons: botoes(id).map(([n, fn]) => [n, () => void fn()]) });
      c.prepend(el("html:img", { class: "logo liz-xd-logo", src: a.iconURL || "chrome://mozapps/skin/extensions/extensionGeneric.svg", alt: "" }));
      c.setAttribute("role", "alert");
    };

    // ------------------------------------------------------------ lista
    const lista = async (conferindo = false, falhou = false) => {
      let exts = (await LizExtDono.instaladas()).sort((a, b) => !!LizExtDono.dados[b.id]?.alerta - !!LizExtDono.dados[a.id]?.alerta || a.name.localeCompare(b.name));
      if (parado) {
        return;
      }
      let linhas = exts.map(a => {
        let d = LizExtDono.dados[a.id] || {};
        let sub = d.alerta ? frase(d)
          : d.a ? tx(`De ${nomes(d.a.map(x => x[1]))}`, `By ${nomes(d.a.map(x => x[1]))}`, `De ${nomes(d.a.map(x => x[1]))}`) + (d.fora ? tx(". Saiu da loja, então não dá mais para conferir.", ". No longer in the store, so it can't be checked.", ". Ya no está en la tienda, así que no se puede comprobar.") : "")
          : d.fora ? tx("Não está na loja da Mozilla: não dá para saber se muda de dono.", "Not in Mozilla's store: owner changes can't be detected.", "No está en la tienda de Mozilla: no se puede saber si cambia de dueño.")
          : tx("Ainda não conferida.", "Not checked yet.", "Aún sin comprobar.");
        return el("html:div", { class: "liz-xd-ext", alerta: !!d.alerta },
          el("html:img", { src: a.iconURL || "chrome://mozapps/skin/extensions/extensionGeneric.svg", alt: "" }),
          el("html:div", { class: "liz-xd-txt" }, el("html:b", { text: a.name + (a.userDisabled ? tx(" (desativada)", " (off)", " (desactivada)") : "") }), el("html:span", { text: sub }),
            d.alerta ? el("html:div", { class: "liz-xd-bts" }, botoes(a.id).filter((b, i) => i !== 1 || !a.userDisabled).map(([n, fn]) => el("html:button", { class: "liz-xd-bt", text: n, onclick: () => fn() }))) : null));
      });
      let t = LizExtDono.ultima;
      let quando = conferindo ? tx("Conferindo…", "Checking…", "Comprobando…")
        : falhou ? tx("A loja não respondeu agora. O Liz tenta de novo sozinho.", "The store didn't answer. Liz will try again by itself.", "La tienda no respondió. Liz lo intentará de nuevo solo.")
        : t ? tx("Última conferência: ", "Last check: ", "Última comprobación: ") + new Date(t).toLocaleString(lingua, { dateStyle: "medium", timeStyle: "short" }) : "";
      let d = doc.getElementById("liz-extdono-dlg");
      if (!d) {
        d = el("html:dialog", { id: "liz-extdono-dlg", tabindex: "-1", "aria-labelledby": "liz-xd-t" });
        d.addEventListener("close", () => d.remove());
        d.addEventListener("mousedown", e => e.target === d && fechar());
        d.addEventListener("keydown", e => e.stopPropagation());
        (doc.body || doc.documentElement).append(d);
      }
      d.replaceChildren(
        el("html:div", { class: "liz-xd-topo" }, el("html:img", { src: "chrome://mozapps/skin/extensions/extensionGeneric.svg", alt: "" }),
          el("html:h2", { id: "liz-xd-t", text: tx("Quem é o dono das suas extensões", "Who owns your extensions", "Quién es el dueño de tus extensiones") }),
          el("html:button", { class: "liz-xd-x", title: tx("Fechar", "Close", "Cerrar"), text: "×", onclick: fechar })),
        el("html:div", { class: "liz-xd-lista" }, linhas.length ? linhas : el("html:p", { text: tx("Você não tem extensões instaladas.", "You have no extensions installed.", "No tienes extensiones instaladas.") })),
        el("html:div", { class: "liz-xd-pe" },
          el("html:div", {},
            el("html:p", { text: quando }),
            el("html:p", { text: tx("Para conferir, o Liz envia à loja da Mozilla só a lista das suas extensões, como o Firefox já faz. Se a conta do dono for vendida com a senha, a loja não mostra e não dá para avisar.",
              "To check, Liz sends Mozilla's store only the list of your extensions, as Firefox already does. If the owner's account itself is sold, the store doesn't show it and no warning is possible.",
              "Para comprobar, Liz envía a la tienda de Mozilla solo la lista de tus extensiones, como Firefox ya hace. Si se vende la cuenta del dueño con su contraseña, la tienda no lo muestra y no se puede avisar.") })),
          el("html:button", { class: "liz-xd-bt liz-xd-pri", disabled: conferindo || !linhas.length, text: tx("Conferir agora", "Check now", "Comprobar ahora"), onclick: async () => {
            await lista(true);
            let ok = await LizExtDono.conferir().then(() => true, () => false);
            if (doc.getElementById("liz-extdono-dlg")) {
              lista(false, !ok);
            }
          } })));
      if (!d.open) {
        d.showModal();
        d.focus();
      }
    };

    LizRecursos.extdonoVer = () => lista();
    LizRecursos.extdonoMudou = avisar;
    LizExtDono.entrar(win);
    // avisos que ficaram sem resposta da outra vez
    let volta = win.setTimeout(() => Object.keys(LizExtDono.dados).forEach(id => LizExtDono.dados[id].alerta && avisar(id)), 6000);

    return () => {
      parado = true;
      win.clearTimeout(volta);
      LizExtDono.sair(win);
      delete LizRecursos.extdonoVer;
      delete LizRecursos.extdonoMudou;
      doc.querySelectorAll('#liz-corner [cardid^="liz-extdono-"]').forEach(c => c.remove());
      fechar();
    };
  },
};
