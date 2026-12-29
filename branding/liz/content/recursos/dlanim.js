/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Recurso "Animação de download": quando um download comeca, uma setinha sai do meio da pagina e voa em arco
// ate o botao da Biblioteca (onde ficam os Downloads), que pulsa ao receber. So roda na janela da frente.
// Fica parado (so um ouvinte da lista de downloads) enquanto nada e baixado.
"use strict";
LizRecursos.modulos.dlanim = {
  start(L, win) {
    const doc = win.document;
    const { Downloads } = ChromeUtils.importESModule("resource://gre/modules/Downloads.sys.mjs");
    const started = Date.now();
    let list = null, stopped = false;

    const fly = () => {
      if (Services.focus.activeWindow !== win || win.windowState === win.STATE_MINIMIZED) {
        return;
      }
      let target = doc.getElementById("liz-library-button") || doc.querySelector(".liz-foot-btn") || doc.getElementById("downloads-button");
      let stack = win.gBrowser.selectedBrowser.closest(".browserStack") || doc.documentElement;
      let to = target?.getBoundingClientRect(), from = stack.getBoundingClientRect();
      if (!to || !to.width) {
        return;
      }
      let x0 = from.left + from.width / 2, y0 = from.top + from.height / 2;
      let x1 = to.left + to.width / 2, y1 = to.top + to.height / 2;
      let dot = doc.createElement("div");
      dot.className = "liz-dl-fly";
      dot.style.left = x0 + "px";
      dot.style.top = y0 + "px";
      doc.documentElement.append(dot);
      // arco: sobe primeiro e cai no botao (dois eixos com curvas diferentes)
      let dx = x1 - x0, dy = y1 - y0, up = Math.min(160, Math.abs(dx) * 0.35 + 60);
      let frames = [];
      for (let i = 0; i <= 20; i++) {
        let p = i / 20;
        frames.push({
          transform: `translate(${dx * p}px, ${dy * p - up * 4 * p * (1 - p)}px) scale(${1 - 0.45 * p})`,
          opacity: p > 0.92 ? (1 - p) / 0.08 : 1,
        });
      }
      let a = dot.animate(frames, { duration: 780, easing: "cubic-bezier(.45,.05,.55,.95)" });
      a.onfinish = a.oncancel = () => {
        dot.remove();
        target.classList.remove("liz-dl-hit");
        // reinicia a animacao do botao mesmo com downloads seguidos
        void target.offsetWidth;
        target.classList.add("liz-dl-hit");
        win.setTimeout(() => target.classList.remove("liz-dl-hit"), 600);
      };
    };

    // a lista tambem entrega os downloads antigos quando o ouvinte entra: so anima os que comecaram agora.
    // O download pode entrar na lista antes de comecar (startTime vazio), por isso olha tambem as mudancas.
    const seen = new WeakSet();
    const check = d => {
      if (stopped || seen.has(d) || !d.startTime) {
        return;
      }
      seen.add(d);
      let t = d.startTime.getTime();
      if (t >= started - 1000 && Date.now() - t < 5000) {
        fly();
      }
    };
    const view = { onDownloadAdded: check, onDownloadChanged: check };
    Downloads.getList(Downloads.ALL).then(l => {
      if (stopped) {
        return;
      }
      list = l;
      list.addView(view);
    });

    return () => {
      stopped = true;
      list?.removeView(view);
      doc.querySelectorAll(".liz-dl-fly").forEach(e => e.remove());
    };
  },
};
