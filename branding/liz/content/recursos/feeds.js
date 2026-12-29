/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Recurso "Pasta que se enche sozinha": a tela. Aparece no "+" do rodape (logo abaixo de "Nova pasta"),
// no menu "..." do espaco e no menu de cada pasta. A busca fica em feeds.sys.mjs.
// A ideia vem das "Live Folders" do Zen Browser (MPL-2.0); o codigo daqui foi escrito para o Liz.
"use strict";
LizRecursos.modulos.feeds = {
  start(L, win) {
    if (PrivateBrowsingUtils.isWindowPrivate(win)) {
      return () => {};
    }
    const { LizFeeds } = ChromeUtils.importESModule("chrome://branding/content/recursos/feeds.sys.mjs");
    const doc = win.document, gBrowser = win.gBrowser, tx = LizRecursos.tx, el = L.el.bind(L);
    const ICONE = "chrome://branding/content/recursos/feeds.svg";
    let parado = false, alvo = null, espera = 0;

    const frase = codigo => ({
      rede: tx("Não consegui falar com o site. Confira a internet e o endereço.", "Couldn't reach the site. Check your connection and the address.", "No pude conectar con el sitio. Revisa la conexión y la dirección."),
      pausa: tx("O site pediu uma pausa nas buscas. O Liz tenta de novo mais tarde.", "The site asked for a break. Liz will try again later.", "El sitio pidió una pausa. Liz lo intentará más tarde."),
      404: tx("Esse endereço não existe (ou o projeto é privado).", "That address doesn't exist (or the project is private).", "Esa dirección no existe (o el proyecto es privado)."),
      site: tx("O site respondeu com erro. O Liz tenta de novo mais tarde.", "The site returned an error. Liz will try again later.", "El sitio respondió con un error. Liz lo intentará más tarde."),
      grande: tx("A lista de novidades desse site é grande demais.", "That site's news list is too big.", "La lista de novedades de ese sitio es demasiado grande."),
      formato: tx("O site não mandou uma lista de novidades que dê para ler.", "The site didn't send a readable news list.", "El sitio no envió una lista de novedades legible."),
      semfeed: tx("Esse site não oferece uma lista de novidades (RSS). Se você souber o endereço do RSS dele, cole aqui.", "This site doesn't offer a news feed (RSS). If you know its RSS address, paste it here.", "Este sitio no ofrece una lista de novedades (RSS). Si conoces la dirección de su RSS, pégala aquí."),
      endereco: tx("Escreva o endereço de um site, como exemplo.com.", "Type a site address, like example.com.", "Escribe la dirección de un sitio, como ejemplo.com."),
      repo: tx("Escreva dono/projeto ou cole o link do projeto no GitHub.", "Type owner/project or paste the GitHub project link.", "Escribe dueño/proyecto o pega el enlace del proyecto en GitHub."),
    })[codigo] || tx("Algo deu errado.", "Something went wrong.", "Algo salió mal.");

    // dica ao passar o mouse no nome da pasta: quando buscou e, se falhou, por que
    LizRecursos.feedsDica = (g, f) => {
      let r = g.querySelector(".tab-group-label-container");
      if (!f) {
        r?.removeAttribute("tooltiptext");
        return;
      }
      let h = f.ultima ? new Date(f.ultima).toLocaleTimeString(Services.locale.appLocaleAsBCP47, { hour: "2-digit", minute: "2-digit" }) : "";
      r?.setAttribute("tooltiptext", f.erro ? frase(f.erro) : tx(`Se enche sozinha. Última busca: ${h}`, `Fills itself. Last check: ${h}`, `Se llena sola. Última búsqueda: ${h}`));
    };

    // ------------------------------------------------------------ janelinha de criar e ajustar
    const fechar = () => doc.getElementById("liz-feeds-dlg")?.close();
    const abrir = (f = null) => {
      fechar();
      let est = { tipo: f?.tipo || "rss", oque: f?.oque || "releases", max: f?.max || 10, cada: f?.cada || 30 };
      let campo = el("html:input", { id: "liz-fd-campo", type: "text", spellcheck: "false", autocomplete: "off" });
      let rotulo = el("html:label", { for: "liz-fd-campo" });
      let aviso = el("html:p", { class: "liz-fd-aviso", role: "alert" });
      let grupos = [];
      const escolha = (chave, titulo, opcoes, aoMudar) => {
        let caixa = el("html:div", { class: "liz-fd-op", role: "radiogroup", "aria-label": titulo });
        let pintar = () => {
          for (let b of caixa.children) {
            let on = b.dataset.v === String(est[chave]);
            b.setAttribute("aria-checked", String(on));
            b.tabIndex = on ? 0 : -1;
          }
        };
        caixa.append(...opcoes.map(([v, nome]) => el("html:button", { type: "button", role: "radio", "data-v": v, text: nome, onclick: () => { est[chave] = v; pintar(); aoMudar?.(); } })));
        caixa.addEventListener("keydown", e => {
          let d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (d) {
            e.preventDefault();
            let l = [...caixa.children], n = l[(l.indexOf(doc.activeElement) + d + l.length) % l.length];
            n.click();
            n.focus();
          }
        });
        pintar();
        let linha = el("html:div", { class: "liz-fd-linha" }, el("html:span", { text: titulo }), caixa);
        grupos.push(linha);
        return linha;
      };
      let linhaOque = escolha("oque", tx("O que mostrar", "What to show", "Qué mostrar"), [["releases", tx("Versões", "Releases", "Versiones")], ["issues", "Issues"], ["pulls", "Pull requests"], ["commits", "Commits"]]);
      let trocar = () => {
        let gh = est.tipo === "github";
        rotulo.textContent = gh ? tx("Projeto no GitHub", "GitHub project", "Proyecto en GitHub") : tx("Endereço do site", "Site address", "Dirección del sitio");
        campo.placeholder = gh ? tx("dono/projeto", "owner/project", "dueño/proyecto") : tx("exemplo.com", "example.com", "ejemplo.com");
        linhaOque.hidden = !gh;
        aviso.textContent = "";
      };
      let linhaTipo = escolha("tipo", tx("De onde vêm", "Source", "De dónde vienen"), [["rss", tx("Site de notícias ou blog", "News site or blog", "Sitio de noticias o blog")], ["github", "GitHub"]], () => { trocar(); campo.focus(); });
      let linhaMax = escolha("max", tx("Novidades na pasta", "Items in the folder", "Novedades en la carpeta"), [5, 10, 20].map(n => [n, String(n)]));
      let linhaCada = escolha("cada", tx("Buscar a cada", "Check every", "Buscar cada"), [[15, "15 min"], [30, "30 min"], [60, "1 h"], [180, "3 h"], [720, "12 h"]]);
      let ok = el("html:button", { type: "submit", class: "liz-fd-bt liz-fd-pri" });
      let textoOk = f ? tx("Salvar", "Save", "Guardar") : tx("Criar pasta", "Create folder", "Crear carpeta");
      ok.textContent = textoOk;
      campo.value = f ? (f.tipo === "github" ? f.repo : f.url) : "";
      let form = el("html:form", { method: "dialog", onsubmit: async e => {
        e.preventDefault();
        if (ok.disabled) {
          return;
        }
        ok.disabled = true;
        ok.textContent = tx("Procurando…", "Looking…", "Buscando…");
        aviso.textContent = "";
        try {
          let r;
          // colou um link do GitHub no campo de site: entende que e um projeto
          let repo = est.tipo === "github" || /^(https?:\/\/)?(www\.)?github\.com\/[^/]+\/[^/]+\/?$/i.test(campo.value.trim()) ? LizFeeds.repoDe(campo.value) : "";
          if (est.tipo === "github" && !repo) {
            throw Object.assign(new Error(), { codigo: "repo" });
          }
          r = repo ? await LizFeeds.procurarGithub(repo, est.oque) : await LizFeeds.procurarSite(campo.value);
          if (parado || !dlg.open) {
            return;
          }
          let dados = { ...r, nome: r.nome.slice(0, 40), max: est.max, cada: est.cada };
          if (f) {
            LizFeeds.ajustar(f, dados);
          } else {
            LizFeeds.criar(win, dados);
          }
          fechar();
        } catch (err) {
          if (!err.codigo) {
            console.error("Liz: pasta automatica", err);
          }
          aviso.textContent = frase(err.codigo);
          campo.focus();
        } finally {
          ok.disabled = false;
          ok.textContent = textoOk;
        }
      } },
        linhaTipo,
        el("html:div", { class: "liz-fd-linha" }, rotulo, campo),
        linhaOque, linhaMax, linhaCada, aviso,
        el("html:div", { class: "liz-fd-pe" },
          el("html:p", { text: tx("O Liz busca direto no site, sem enviar seus cookies. As abas só carregam quando você clica.", "Liz checks the site directly, without sending your cookies. Tabs only load when you click them.", "Liz busca directamente en el sitio, sin enviar tus cookies. Las pestañas solo cargan cuando haces clic.") }),
          el("html:button", { type: "button", class: "liz-fd-bt", text: tx("Cancelar", "Cancel", "Cancelar"), onclick: fechar }), ok));
      let dlg = el("html:dialog", { id: "liz-feeds-dlg", "aria-labelledby": "liz-fd-t" },
        el("html:div", { class: "liz-fd-topo" }, el("html:img", { src: ICONE, alt: "" }),
          el("html:h2", { id: "liz-fd-t", text: f ? tx("Ajustar a pasta", "Edit the folder", "Ajustar la carpeta") : tx("Pasta que se enche sozinha", "Folder that fills itself", "Carpeta que se llena sola") }),
          el("html:button", { class: "liz-fd-x", title: tx("Fechar", "Close", "Cerrar"), text: "×", onclick: fechar })),
        form);
      trocar();
      dlg.addEventListener("close", () => dlg.remove());
      dlg.addEventListener("mousedown", e => e.target === dlg && fechar());
      dlg.addEventListener("keydown", e => e.stopPropagation());
      (doc.body || doc.documentElement).append(dlg);
      dlg.showModal();
      campo.focus();
    };

    // ------------------------------------------------------------ menus
    // o menu da pasta nao diz de qual pasta ele e: guarda a que recebeu o clique
    let clique = e => {
      let n = e.composedTarget || e.target;
      alvo = n?.closest?.("tab-group") || null;
    };
    let menus = e => {
      let p = e.target;
      let novo = () => ["liz-feeds-novo", tx("Nova pasta que se enche sozinha…", "New folder that fills itself…", "Nueva carpeta que se llena sola…")];
      if (p.id === "liz-plus-menu" || p.id === "liz-space-menu") {
        let [id, nome] = novo();
        let mi = L.menuItem(p, nome, () => abrir(), { id, class: "menuitem-iconic", image: ICONE });
        // logo abaixo de "Nova pasta"
        let ref = [...p.children].find(x => x.getAttribute("label") === "Nova pasta");
        ref?.after(mi);
      } else if (p.id === "liz-folder-menu") {
        let f = LizFeeds.daPasta(alvo), g = alvo;
        if (!f) {
          return;
        }
        let itens = [
          L.menuItem(p, tx("Buscar novidades agora", "Check for news now", "Buscar novedades ahora"), async () => {
            await LizFeeds.atualizar(f);
            if (f.erro) {
              L.toast(frase(f.erro));
            }
          }),
          L.menuItem(p, tx("Marcar tudo como visto", "Mark all as seen", "Marcar todo como visto"), () => g.tabs.forEach(t => LizFeeds.visto(t))),
          L.menuItem(p, tx("Ajustar a pasta…", "Edit the folder…", "Ajustar la carpeta…"), () => abrir(f)),
          L.menuItem(p, tx("Parar de encher sozinha", "Stop filling itself", "Dejar de llenarse sola"), () => LizFeeds.parar(f)),
          el("menuseparator"),
        ];
        p.prepend(...itens);
      }
    };
    win.addEventListener("mousedown", clique, true);
    win.addEventListener("popupshowing", menus, true);

    // ------------------------------------------------------------ abas
    let arrumar = () => {
      win.clearTimeout(espera);
      espera = win.setTimeout(() => !parado && LizFeeds.arrumar(), 400);
    };
    let aba = e => {
      switch (e.type) {
        case "TabSelect":
          LizFeeds.visto(e.target);
          break;
        case "TabUngrouped": {
          let t = e.detail;
          // saiu da pasta e continua aberta: vira aba comum (se foi so mudar de janela, a pasta vai junto)
          win.setTimeout(() => {
            if (!parado && t?.isConnected && !t.closing && !t.group) {
              LizFeeds.soltou(t);
            }
          }, 0);
          arrumar();
          break;
        }
        default:
          arrumar();
      }
    };
    const EVENTOS = ["TabSelect", "TabUngrouped", "TabGrouped", "TabGroupCreate", "TabGroupRemoved", "TabClose", "SSTabRestored"];
    let ouvindo = false;
    let ouvir = on => {
      if (on !== ouvindo) {
        ouvindo = on;
        EVENTOS.forEach(n => gBrowser.tabContainer[on ? "addEventListener" : "removeEventListener"](n, aba));
      }
    };
    LizRecursos.feedsNova = () => abrir();
    LizFeeds.entrar(win).then(() => !parado && ouvir(true));

    return motivo => {
      parado = true;
      win.clearTimeout(espera);
      LizFeeds.sair(win);
      ouvir(false);
      win.removeEventListener("mousedown", clique, true);
      win.removeEventListener("popupshowing", menus, true);
      delete LizRecursos.feedsNova;
      delete LizRecursos.feedsDica;
      if (motivo === "desligou") {
        // as pastas e as abas ficam, como pastas comuns; ligando de novo, voltam a se encher
        LizFeeds.despintar(win);
        fechar();
      }
    };
  },
};
