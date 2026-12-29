/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Recurso "Quem tá pesando": a cada 10 s olha quanto processador e memoria cada aba usa (ChromeUtils.requestProcInfo,
// a mesma fonte do about:processes). Aba pesada ganha um aviso ao lado do nome com o botao "Congelar",
// que descarrega a aba (ela volta ao clicar). Abas com som tocando nunca sao marcadas.
"use strict";
LizRecursos.modulos.pesando = {
  CPU: 25, // % de um nucleo, na media dos ultimos 10 s
  MEM: 1500 * 1024 * 1024, // bytes

  start(L, win) {
    const doc = win.document, gBrowser = win.gBrowser;
    const prev = new Map(); // pid -> cpuTime (ns)
    let last = 0, timer = 0, stopped = false;

    const pidOf = tab => {
      try {
        return tab.linkedBrowser.frameLoader?.remoteTab?.osPid || 0;
      } catch (e) {
        return 0;
      }
    };
    const clear = tab => {
      tab.removeAttribute("liz-pesada");
      tab.querySelector(".liz-pesada-badge")?.remove();
    };
    const mark = (tab, why) => {
      if (tab.getAttribute("liz-pesada") === why) {
        return;
      }
      clear(tab);
      tab.setAttribute("liz-pesada", why);
      let b = doc.createElement("button");
      b.className = "liz-pesada-badge";
      b.textContent = LizRecursos.tx("Congelar", "Freeze", "Congelar");
      b.title = why + " — " + LizRecursos.tx("clique para congelar esta aba (ela volta quando você clicar nela)", "click to freeze this tab (it comes back when you click it)", "haz clic para congelar esta pestaña (vuelve al hacer clic en ella)");
      b.addEventListener("mousedown", e => e.stopPropagation(), true);
      b.addEventListener("click", e => {
        e.stopPropagation();
        e.preventDefault();
        clear(tab);
        if (tab.selected) {
          // a aba aberta nao pode ser descarregada: vai para a anterior antes
          let other = gBrowser.visibleTabs.find(t => t !== tab && !t.pinned) || gBrowser.visibleTabs.find(t => t !== tab);
          if (other) {
            gBrowser.selectedTab = other;
          }
        }
        L.unloadTab ? L.unloadTab(tab) : gBrowser.discardBrowser(tab);
      });
      (tab.querySelector(".tab-content") || tab).append(b);
    };

    const tick = async () => {
      if (stopped) {
        return;
      }
      timer = win.setTimeout(tick, 10000);
      let info;
      try {
        info = await ChromeUtils.requestProcInfo();
      } catch (e) {
        return;
      }
      let now = Date.now(), dt = last ? (now - last) * 1e6 : 0; // ns
      last = now;
      let byPid = new Map();
      for (let c of info.children) {
        let cpu = prev.has(c.pid) && dt ? (c.cpuTime - prev.get(c.pid)) / dt * 100 : 0;
        prev.set(c.pid, c.cpuTime);
        byPid.set(c.pid, { cpu, mem: c.memory || 0 });
      }
      for (let tab of gBrowser.tabs) {
        if (tab.hasAttribute("pending") || tab.soundPlaying || tab.closing) {
          clear(tab);
          continue;
        }
        let p = byPid.get(pidOf(tab));
        // processos com varias abas (mesmo site) nao sao culpa de uma so: so marca quando a aba e a unica do processo
        let alone = p && gBrowser.tabs.filter(t => pidOf(t) === pidOf(tab)).length === 1;
        if (p && alone && p.cpu >= this.CPU) {
          mark(tab, LizRecursos.tx(`Usando ${Math.round(p.cpu)}% do processador`, `Using ${Math.round(p.cpu)}% CPU`, `Usando ${Math.round(p.cpu)}% del procesador`));
        } else if (p && alone && p.mem >= this.MEM) {
          mark(tab, LizRecursos.tx(`Usando ${(p.mem / 1073741824).toFixed(1)} GB de memória`, `Using ${(p.mem / 1073741824).toFixed(1)} GB of memory`, `Usando ${(p.mem / 1073741824).toFixed(1)} GB de memoria`));
        } else {
          clear(tab);
        }
      }
    };
    timer = win.setTimeout(tick, 1000);

    return () => {
      stopped = true;
      win.clearTimeout(timer);
      for (let tab of gBrowser.tabs) {
        clear(tab);
      }
    };
  },
};
