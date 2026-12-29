/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Recurso "Máquina do tempo dos espaços": o reloginho ao lado do nome do espaco abre as copias guardadas
// (maquina.sys.mjs). Da para ver como o espaco estava e voltar, ou abrir a copia como um espaco novo.
// Voltar guarda antes uma copia de como esta agora e oferece "Desfazer". Aba que ja esta aberta com o mesmo
// endereco e reaproveitada (nao recarrega nem perde o que foi digitado); as outras voltam descarregadas.
// Tela dividida nao entra na copia: os sites dela voltam como abas normais.
"use strict";
LizRecursos.modulos.maquina = {
  start(L, win) {
    if (PrivateBrowsingUtils.isWindowPrivate(win)) {
      return () => {};
    }
    const { LizMaquina, chaveDe } = ChromeUtils.importESModule("chrome://branding/content/recursos/maquina.sys.mjs");
    const doc = win.document, gBrowser = win.gBrowser, tx = LizRecursos.tx, el = L.el.bind(L);
    const lingua = Services.locale.appLocaleAsBCP47;
    const RELOGIO = "chrome://browser/skin/history.svg";
    let parado = false, ocupado = false;

    const hora = t => new Date(t).toLocaleTimeString(lingua, { hour: "2-digit", minute: "2-digit" });
    const dia = t => {
      let d = new Date(t), h = new Date(), o = new Date();
      o.setDate(h.getDate() - 1);
      if (d.toDateString() === h.toDateString()) {
        return tx("Hoje", "Today", "Hoy");
      }
      if (d.toDateString() === o.toDateString()) {
        return tx("Ontem", "Yesterday", "Ayer");
      }
      let s = d.toLocaleDateString(lingua, { weekday: "long", day: "numeric", month: "long" });
      return s[0].toLocaleUpperCase(lingua) + s.slice(1);
    };
    const contar = esp => {
      let pastas = esp.itens.filter(i => i.abas), abas = esp.itens.length - pastas.length + pastas.reduce((n, p) => n + p.abas.length, 0);
      return `${abas} ${abas === 1 ? tx("aba", "tab", "pestaña") : tx("abas", "tabs", "pestañas")}` +
        (pastas.length ? `, ${pastas.length} ${pastas.length === 1 ? tx("pasta", "folder", "carpeta") : tx("pastas", "folders", "carpetas")}` : "");
    };

    // ------------------------------------------------------------ espaco trancado
    // Um espaco trancado so mostra as copias depois da senha (ou do Windows Hello). Vale a tranca de agora;
    // se o espaco foi excluido, vale a que estava na copia mais nova dele.
    let abertos = new Set(); // excluidos ja destrancados enquanto a janelinha esta aberta
    const trancado = e => (e.excluido ? !!e.lock && !abertos.has(e.id) : !!L.spaceLockedNow?.(e.id));
    const destrancar = async e => {
      if (!e.excluido) {
        return !!(await L.requestUnlock(e.id));
      }
      let ok = false;
      if (e.lock.type === "os") {
        let { OSKeyStore } = ChromeUtils.importESModule("resource://gre/modules/OSKeyStore.sys.mjs");
        ok = !!(await OSKeyStore.ensureLoggedIn(tx(`Destrancar o espaço "${e.name}" no Liz Browser`, `Unlock the space "${e.name}" in Liz Browser`, `Desbloquear el espacio "${e.name}" en Liz Browser`), "Liz Browser", win, false).catch(() => null))?.authenticated;
      } else {
        let pw = { value: "" };
        if (Services.prompt.promptPassword(win, tx("Espaço trancado", "Locked space", "Espacio bloqueado"), tx(`Senha do espaço "${e.name}":`, `Password for the space "${e.name}":`, `Contraseña del espacio "${e.name}":`), pw, null, {})) {
          ok = (await L.lockHash(pw.value, e.lock.salt)) === e.lock.hash;
          if (!ok) {
            Services.prompt.alert(win, tx("Espaço trancado", "Locked space", "Espacio bloqueado"), tx("Senha errada.", "Wrong password.", "Contraseña incorrecta."));
          }
        }
      }
      if (ok) {
        abertos.add(e.id);
      }
      return ok;
    };

    // ------------------------------------------------------------ voltar
    const tabsDo = (w, id) => w.gBrowser.tabs.filter(t => !t.pinned && !t.closing && w.LizBrowser.spaceOf(t) === id);

    const novaAba = (a, id) => {
      let perfil = a.perfil && ContextualIdentityService.getPublicIdentityFromId(a.perfil) ? a.perfil : 0;
      let t = gBrowser.addTrustedTab(a.url, { inBackground: true, createLazyBrowser: true, skipAnimation: true, lazyTabTitle: a.titulo, userContextId: perfil });
      t._lizRoute = false; // uma regra de direcionamento nao pode levar a aba para outro espaco quando ela carregar
      L.setSpace(t, id);
      PlacesUtils.favicons.getFaviconForPage(Services.io.newURI(a.url)).then(f => {
        if (f && !t.closing && t.hasAttribute("pending") && !t.getAttribute("image")) {
          gBrowser.setIcon(t, f.dataURI.spec);
        }
      }).catch(() => {});
      return t;
    };
    const extras = (t, a) => {
      for (let k of LizMaquina.EXTRAS) {
        let v = a.extras?.[k];
        if (v) {
          SessionStore.setCustomTabValue(t, k, v);
        } else {
          SessionStore.deleteCustomTabValue(t, k);
        }
      }
      t.toggleAttribute("liz-space-pin", !!a.extras?.["liz-space-pin"]);
      if ((a.extras?.["liz-title"] || "") !== L.customTitle(t)) {
        L.setCustomTitle(t, a.extras?.["liz-title"] || "");
      }
      if (a.extras?.["liz-icon"]) {
        gBrowser.setIcon(t, L.tabIconSvg(a.extras["liz-icon"]));
      }
    };

    // monta o espaco "id" com os itens da copia. Aproveita as abas de "livres" que tiverem o mesmo endereco
    const montar = (esp, id, livres) => {
      let pegar = a => {
        let i = livres.findIndex(t => (t.userContextId || 0) === (a.perfil || 0) && (SessionStore.getLazyTabValue(t, "url") || L.tabUrl(t)) === a.url);
        if (i < 0) {
          return novaAba(a, id);
        }
        let [t] = livres.splice(i, 1);
        if (t.group) {
          gBrowser.ungroupTab(t);
        }
        gBrowser.moveTabToEnd(t);
        return t;
      };
      for (let item of esp.itens) {
        if (!item.abas) {
          extras(pegar(item), item);
          continue;
        }
        let abas = item.abas.map(a => [pegar(a), a]);
        let tabs = abas.map(([t]) => t);
        let g;
        if (tabs.length) {
          g = gBrowser.addTabGroup(tabs, { label: item.pasta, color: item.cor || "purple" });
        } else {
          // pasta vazia: segura com a aba escondida, como em newFolder
          let ph = gBrowser.addTrustedTab("about:blank", { inBackground: true, createLazyBrowser: true, skipAnimation: true, lazyTabTitle: item.pasta });
          ph.setAttribute("liz-folder-empty", "true");
          SessionStore.setCustomTabValue(ph, "liz-folder-empty", "1");
          L.setSpace(ph, id);
          if (item.feed) {
            SessionStore.setCustomTabValue(ph, "liz-feed", item.feed);
          }
          g = gBrowser.addTabGroup([ph], { label: item.pasta, color: item.cor || "purple" });
          gBrowser.hideTab(ph, "liz-folder");
        }
        abas.forEach(([t, a]) => extras(t, a));
        g.classList.add("liz-folder");
        g.collapsed = !tabs.length || !!item.fechada;
      }
      L.refreshSubfolders?.();
    };

    // volta o espaco para a copia. Devolve a hora da copia "antes" (para o Desfazer), ou 0 se o espaco nao existia
    const voltar = async esp => {
      let existia = L.spaces.some(s => s.id === esp.id);
      let antes = await LizMaquina.salvar("antes"); // se nao gravar, para aqui: nada e mexido
      let { itens, ...dados } = esp;
      let lista = L.spaces, i = lista.findIndex(s => s.id === esp.id);
      if (i < 0) {
        lista.push(dados);
        (L._unlocked ||= new Map()).set(esp.id, Infinity); // a senha ja foi pedida para ver a copia
      } else {
        // voltar no tempo nunca tira nem troca a tranca
        delete dados.lock;
        if (lista[i].lock) {
          dados.lock = lista[i].lock;
        }
        lista[i] = dados;
      }
      L.spaces = lista;

      let janelas = [...LizMaquina.janelas].filter(w => !w.closed && w.LizBrowser?._ready);
      let aqui = tabsDo(win, esp.id);
      let grupos = new Set(janelas.flatMap(w => tabsDo(w, esp.id).map(t => t.group)).filter(Boolean));
      grupos.forEach(g => (g._lizRemoving = true)); // pasta que esvaziar some, em vez de virar pasta vazia
      let livres = aqui.filter(t => !L.isFolderKeeper(t) && !t.splitview);
      let naTela = gBrowser.selectedTab;
      montar(esp, esp.id, livres);
      let usadas = new Set(aqui.filter(t => !livres.includes(t) && !L.isFolderKeeper(t) && !t.splitview));
      if (aqui.includes(naTela) && !usadas.has(naTela)) {
        let t = gBrowser.addTrustedTab(win.BROWSER_NEW_TAB_URL, { inBackground: false });
        L.setSpace(t, esp.id);
        gBrowser.selectedTab = t;
      }
      for (let w of janelas) {
        let fora = w === win ? aqui.filter(t => !usadas.has(t)) : tabsDo(w, esp.id);
        if (!fora.length) {
          continue;
        }
        let WL = w.LizBrowser;
        WL._lizClosingAll = true; // senao a aba fixada no espaco so descarrega em vez de fechar
        try {
          w.gBrowser.removeTabs(fora, { animate: false, closeWindowWithLastTab: false });
        } finally {
          WL._lizClosingAll = false;
        }
      }
      win.setTimeout(() => grupos.forEach(g => g.isConnected && (g._lizRemoving = false)), 2000);
      L.switchSpace(esp.id);
      return existia ? antes : 0;
    };
    const comoNovo = async (esp, t) => {
      let { itens, ...dados } = esp;
      dados.id = L.newSpaceId();
      dados.name = `${esp.name} (${new Date(t).toLocaleDateString(lingua, { day: "numeric", month: "short" })})`;
      // as regras de direcionamento e as pastas automaticas continuam so no espaco original
      delete dados.sites;
      // copia de espaco trancado continua trancada, com a mesma senha
      let atual = L.spaces.find(s => s.id === esp.id);
      if (atual) {
        delete dados.lock;
        if (atual.lock) {
          dados.lock = atual.lock;
        }
      }
      if (dados.lock) {
        (L._unlocked ||= new Map()).set(dados.id, Infinity);
      }
      let copia = structuredClone(esp);
      for (let i of copia.itens) {
        delete i.feed;
        for (let a of i.abas || [i]) {
          for (let k of ["liz-feed", "liz-feed-item", "liz-feed-novo"]) {
            delete a.extras?.[k];
          }
        }
      }
      L.spaces = [...L.spaces, dados];
      montar(copia, dados.id, []);
      L.switchSpace(dados.id);
    };

    const executar = async (fn, texto) => {
      if (ocupado) {
        return;
      }
      ocupado = true;
      fechar();
      try {
        let antes = await fn();
        let desfazer = antes && (async () => {
          let d = await LizMaquina.ler({ arquivo: PathUtils.join(LizMaquina.pasta, `${antes.t}-antes.json`) });
          let e = d?.espacos.find(x => x.id === antes.id);
          if (e) {
            await executar(async () => void (await voltar(e)), tx("Pronto, o espaço está como antes.", "Done, the space is back as it was.", "Listo, el espacio está como antes."));
          }
        });
        L.cornerCard({ id: "liz-maquina", text: texto, timeout: desfazer ? 20000 : 6000, buttons: desfazer ? [[tx("Desfazer", "Undo", "Deshacer"), () => void desfazer()]] : [] });
      } catch (e) {
        console.error("Liz: maquina do tempo", e);
        L.cornerCard({ id: "liz-maquina", title: tx("Não deu para voltar o espaço", "Couldn't bring the space back", "No se pudo recuperar el espacio"),
          text: tx("Não consegui guardar uma cópia de como ele está agora, então não mexi em nada.", "I couldn't save a copy of how it is now, so nothing was changed.", "No pude guardar una copia de cómo está ahora, así que no cambié nada.") });
      } finally {
        ocupado = false;
      }
    };

    // ------------------------------------------------------------ tela
    const fechar = () => doc.getElementById("liz-maquina")?.close();
    const linhaAba = a => el("html:div", { class: "liz-mq-aba", title: a.url },
      Object.assign(el("html:img", { src: a.extras?.["liz-icon"] ? L.tabIconSvg(a.extras["liz-icon"]) : "page-icon:" + a.url }), { alt: "" }),
      el("html:span", { text: a.extras?.["liz-title"] || a.titulo }));

    const abrir = async (idEspaco = L.activeSpaceId) => {
      fechar();
      abertos.clear();
      let copias = await LizMaquina.lerTudo();
      let agora = LizMaquina.fotografar();
      if (parado || !agora) {
        return;
      }
      // espacos de agora primeiro; depois os que so existem nas copias (foram excluidos)
      let espacos = agora.map(e => ({ id: e.id, name: e.name, color: e.color, color2: e.color2, icon: e.icon }));
      for (let c of copias.toReversed()) {
        for (let e of c.espacos) {
          if (e.itens.length && !espacos.some(x => x.id === e.id)) {
            espacos.push({ id: e.id, name: e.name, color: e.color, color2: e.color2, icon: e.icon, lock: e.lock, excluido: true });
          }
        }
      }
      let sel = espacos.find(e => e.id === idEspaco) || espacos[0], escolhida = null;

      let seletor = el("html:div", { class: "liz-mq-espacos", role: "tablist" });
      let tempo = el("html:div", { class: "liz-mq-tempo", role: "listbox", "aria-label": tx("Cópias guardadas", "Saved copies", "Copias guardadas") });
      let nome = el("html:div", { class: "liz-mq-nome" });
      let abas = el("html:div", { class: "liz-mq-abas" });
      let bNovo = el("html:button", { class: "liz-mq-bt", text: tx("Abrir como espaço novo", "Open as a new space", "Abrir como espacio nuevo"),
        onclick: () => { let c = escolhida; executar(() => comoNovo(c.esp, c.t), tx("A cópia abriu num espaço novo.", "The copy opened in a new space.", "La copia se abrió en un espacio nuevo.")); } });
      let bVoltar = el("html:button", { class: "liz-mq-bt liz-mq-pri", text: tx("Voltar para este momento", "Go back to this moment", "Volver a este momento"),
        onclick: () => {
          let c = escolhida;
          executar(async () => {
            let t = await voltar(c.esp);
            return t && { t, id: c.esp.id };
          }, tx(`"${c.esp.name}" voltou para como estava: ${dia(c.t).toLocaleLowerCase(lingua)}, ${hora(c.t)}.`, `"${c.esp.name}" is back to how it was: ${dia(c.t)}, ${hora(c.t)}.`, `"${c.esp.name}" volvió a como estaba: ${dia(c.t).toLocaleLowerCase(lingua)}, ${hora(c.t)}.`));
        } });
      let apagar = el("html:button", { class: "liz-mq-link", text: tx("Apagar todas as cópias", "Delete all copies", "Borrar todas las copias"), onclick: async () => {
        if (Services.prompt.confirm(win, tx("Apagar todas as cópias", "Delete all copies", "Borrar todas las copias"),
          tx("As abas e os espaços de agora ficam como estão. Só as cópias antigas são apagadas, e isso não tem volta.", "Your current tabs and spaces stay as they are. Only the old copies are deleted, and this can't be undone.", "Tus pestañas y espacios actuales quedan como están. Solo se borran las copias antiguas, y no se puede deshacer."))) {
          await LizMaquina.apagarTudo();
          abrir(sel.id);
        }
      } });

      const mostrar = (v, linha) => {
        escolhida = v;
        for (let x of tempo.querySelectorAll("[role=option]")) {
          x.setAttribute("aria-selected", String(x === linha));
          x.tabIndex = x === linha ? 0 : -1;
        }
        nome.replaceChildren(el("html:b", { text: v.agora ? tx("Agora", "Now", "Ahora") : `${dia(v.t)}, ${hora(v.t)}` }), el("html:span", { text: contar(v.esp) }));
        abas.replaceChildren(...v.esp.itens.map(i => i.abas
          ? el("html:div", { class: "liz-mq-pasta" },
            el("html:div", { class: "liz-mq-ptit" }, el("html:img", { src: L.pxIcon("folder"), alt: "" }), el("html:span", { text: i.pasta || tx("Pasta", "Folder", "Carpeta") })),
            i.abas.flatMap((a, n) => {
              // titulo da subpasta (abas seguidas com a mesma marca)
              let sub = a.extras?.["liz-sub"], linha = linhaAba(a);
              linha.toggleAttribute("sub", !!sub);
              return sub && sub !== i.abas[n - 1]?.extras?.["liz-sub"] ? [el("html:div", { class: "liz-mq-sub", text: sub }), linha] : [linha];
            }))
          : linhaAba(i)));
        if (!v.esp.itens.length) {
          abas.append(el("html:div", { class: "liz-mq-vazio", text: tx("Nenhuma aba neste momento.", "No tabs at this moment.", "Ninguna pestaña en este momento.") }));
        }
        abas.scrollTop = 0;
        bVoltar.disabled = !!v.agora;
        bNovo.disabled = !!v.agora || !v.esp.itens.length;
      };
      const desenhar = () => {
        seletor.replaceChildren(...espacos.map(e => {
          let b = el("html:button", { class: "liz-mq-esp", role: "tab", "aria-selected": String(e === sel), onclick: () => { sel = e; desenhar(); } },
            e.icon ? el("html:em", { text: e.icon }) : el("html:i", { style: `background:${e.color2 ? `linear-gradient(135deg, ${e.color}, ${e.color2})` : e.color}` }), el("html:span", { text: e.name }),
            trancado(e) ? el("html:small", { text: "🔒" }) : null,
            e.excluido ? el("html:small", { text: tx("excluído", "deleted", "eliminado") }) : null);
          return b;
        }));
        if (trancado(sel)) {
          escolhida = null;
          bVoltar.disabled = bNovo.disabled = true;
          nome.replaceChildren();
          tempo.replaceChildren();
          let e = sel;
          abas.replaceChildren(el("html:div", { class: "liz-mq-vazio" },
            el("html:p", { text: tx("Este espaço está trancado. Destranque para ver as cópias dele.", "This space is locked. Unlock it to see its copies.", "Este espacio está bloqueado. Desbloquéalo para ver sus copias.") }),
            el("html:button", { class: "liz-mq-bt", text: tx("Destrancar", "Unlock", "Desbloquear"), onclick: async () => {
              if ((await destrancar(e)) && d.open) {
                desenhar();
              }
            } })));
          return;
        }
        // so os momentos em que ESTE espaco mudou. A hora mostrada e a da ultima copia que ainda estava assim
        let versoes = [], atual = agora.find(e => e.id === sel.id), ant = atual ? chaveDe(atual.itens) : "";
        if (atual) {
          versoes.push({ agora: true, t: Date.now(), esp: atual });
        }
        for (let c of copias.toReversed()) {
          let e = c.espacos.find(x => x.id === sel.id);
          let k = e ? chaveDe(e.itens) : "";
          if (e && k !== ant) {
            versoes.push({ t: c.t, esp: e, antes: c.tipo === "antes" });
          }
          ant = k;
        }
        tempo.replaceChildren();
        let ultimoDia = "", primeira = null;
        for (let v of versoes) {
          let d = v.agora ? "" : dia(v.t);
          if (d !== ultimoDia) {
            tempo.append(el("html:div", { class: "liz-mq-dia", role: "presentation", text: d }));
            ultimoDia = d;
          }
          let linha = el("html:div", { class: "liz-mq-hora", role: "option", onclick: () => { mostrar(v, linha); linha.focus(); } },
            el("html:b", { text: v.agora ? tx("Agora", "Now", "Ahora") : hora(v.t) }),
            el("html:span", { text: contar(v.esp) + (v.antes ? tx(" · antes de voltar", " · before going back", " · antes de volver") : "") }));
          tempo.append(linha);
          primeira ||= [v, linha];
          if (!v.agora && primeira[0].agora) {
            primeira = [v, linha];
          }
        }
        if (!versoes.some(v => !v.agora)) {
          tempo.append(el("html:div", { class: "liz-mq-vazio", text: tx("Ainda não há outro momento guardado deste espaço. O Liz olha a cada 10 minutos e guarda quando algo muda.", "No other moment of this space has been saved yet. Liz checks every 10 minutes and saves when something changes.", "Todavía no hay otro momento guardado de este espacio. Liz revisa cada 10 minutos y guarda cuando algo cambia.") }));
        }
        if (primeira) {
          mostrar(...primeira);
        }
      };
      tempo.addEventListener("keydown", e => {
        let l = [...tempo.querySelectorAll("[role=option]")], i = l.indexOf(doc.activeElement);
        let n = e.key === "ArrowDown" ? l[i + 1] : e.key === "ArrowUp" ? l[i - 1] : null;
        if (n) {
          e.preventDefault();
          n.click();
        }
      });

      let d = el("html:dialog", { id: "liz-maquina", "aria-labelledby": "liz-mq-t" },
        el("html:div", { class: "liz-mq-topo" },
          el("html:img", { src: RELOGIO, alt: "" }),
          el("html:h2", { id: "liz-mq-t", text: tx("Voltar no tempo", "Go back in time", "Volver en el tiempo") }),
          el("html:button", { class: "liz-mq-x", title: tx("Fechar", "Close", "Cerrar"), text: "×", onclick: fechar })),
        seletor,
        el("html:div", { class: "liz-mq-meio" }, tempo, el("html:div", { class: "liz-mq-ver" }, nome, abas)),
        el("html:div", { class: "liz-mq-pe" },
          el("html:p", {}, el("html:span", { text: tx("Guardado só neste computador, por até 30 dias. O estado de agora é salvo antes de voltar. ", "Kept only on this computer, for up to 30 days. The current state is saved before going back. ", "Guardado solo en este ordenador, hasta 30 días. El estado actual se guarda antes de volver. ") }), apagar),
          bNovo, bVoltar));
      d.addEventListener("close", () => d.remove());
      d.addEventListener("click", e => e.target === d && fechar());
      d.addEventListener("keydown", e => e.stopPropagation());
      desenhar();
      (doc.body || doc.documentElement).append(d);
      d.showModal();
      tempo.querySelector("[aria-selected=true]")?.focus();
    };

    // ------------------------------------------------------------ onde aparece
    let botao = el("html:button", { id: "liz-maquina-botao", class: "liz-btn", title: tx("Voltar este espaço no tempo", "Take this space back in time", "Volver este espacio en el tiempo"),
      onclick: e => { e.stopPropagation(); abrir(); } }, el("html:img", { src: RELOGIO, alt: "" }));
    botao.addEventListener("dblclick", e => e.stopPropagation());
    doc.getElementById("liz-space-more")?.before(botao);
    let noMenu = e => {
      if (e.target.id === "liz-space-menu") {
        L.sep(e.target);
        L.menuItem(e.target, tx("Voltar no tempo…", "Go back in time…", "Volver en el tiempo…"), () => abrir(), { class: "menuitem-iconic", image: RELOGIO });
      }
    };
    win.addEventListener("popupshowing", noMenu, true);
    LizRecursos.maquinaAbrir = abrir;
    LizMaquina.entrar(win);

    return () => {
      parado = true;
      LizMaquina.sair(win);
      win.removeEventListener("popupshowing", noMenu, true);
      delete LizRecursos.maquinaAbrir;
      botao.remove();
      fechar();
    };
  },
};
