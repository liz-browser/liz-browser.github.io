/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Temas novos do Liz (1.4.8): Vidro, Holo, Neon, Glitch e Y2K, no claro e no escuro.
// Este arquivo desenha so a aba vazia de cada um. A cena e montada quando a aba vazia aparece e sai inteira
// (com as animacoes CSS e o cubo) quando um site abre, quando se troca de aba ou quando a janela e minimizada.
// Sem WebGL: as texturas sao imagens paradas (branding/liz/content/temas) e o movimento e transform/opacity em CSS,
// que o compositor faz sem redesenhar a pagina. O cubo e o LizCubeAnim de verdade (CFOP sorteado, so R, U e F),
// com uma imagem em cada peca. Texturas feitas para o Liz; fontes OFL (THIRD-PARTY-temas.txt).
// Uso: LizTemas.mount(box, { theme, dark, info }) -> { stop(), update(info) }
"use strict";
var LizTemas = (() => {
  const NS = "http://www.w3.org/1999/xhtml";
  const A = "chrome://branding/content/temas/";
  const W = 1145, H = 882;
  const THEMES = ["vidro", "holo", "glitch", "y2k"];
  // Glitch: as faixas passam das bordas do desenho, para encher janelas mais largas
  const PADX = 420;

  // textos da aba vazia no idioma do Liz (os nomes proprios ficam iguais)
  const TXT = {
    pt: { tab: "NOVA ABA", space: "ESPAÇO", tabs: "ABAS", ok: "SISTEMA OK", ready: "PRONTO" },
    en: { tab: "NEW TAB", space: "SPACE", tabs: "TABS", ok: "SYSTEM OK", ready: "READY" },
    es: { tab: "NUEVA PESTAÑA", space: "ESPACIO", tabs: "PESTAÑAS", ok: "SISTEMA OK", ready: "LISTO" },
  };
  const lang = () => {
    let l = "pt";
    try {
      l = Services.locale.appLocaleAsBCP47.slice(0, 2);
    } catch (e) {}
    return TXT[l] || TXT.en;
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const up = s => String(s).toLocaleUpperCase();
  const pad = n => String(n).padStart(2, "0");

  // desenho fixo de cada cena: mesmo sorteio toda vez (a cena e igual de uma vez para outra)
  const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const star4 = (x, y, r, o = 1, c = "#fff", cls = "") =>
    `<path ${cls ? `class="${cls}" ` : ""}transform="translate(${x} ${y})" fill="${c}" opacity="${o}" d="M0 ${-r}Q${r * 0.09} ${-r * 0.09} ${r} 0Q${r * 0.09} ${r * 0.09} 0 ${r}Q${-r * 0.09} ${r * 0.09} ${-r} 0Q${-r * 0.09} ${-r * 0.09} 0 ${-r}Z"/>`;
  const bars = (rnd, x, y, w, h, c) => {
    let s = "", X = x;
    while (X < x + w) {
      const b = 1 + rnd() * 3.2;
      s += `<rect x="${X.toFixed(1)}" y="${y}" width="${Math.min(b, x + w - X).toFixed(1)}" height="${h}" fill="${c}"/>`;
      X += b + 1 + rnd() * 3;
    }
    return s;
  };
  const svg = (s, cls = "") => `<svg xmlns="http://www.w3.org/2000/svg" class="lt-svg ${cls}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${s}</svg>`;
  const parse = (doc, html) => {
    const d = new DOMParser().parseFromString(`<div xmlns="${NS}">${html}</div>`, "application/xhtml+xml");
    const root = d.documentElement;
    if (root.localName !== "div") {
      throw new Error("LizTemas: desenho invalido");
    }
    const frag = doc.createDocumentFragment();
    for (const n of [...root.childNodes]) frag.append(doc.importNode(n, true));
    return frag;
  };
  const image = (doc, name) => {
    const i = doc.createElementNS(NS, "img");
    i.src = A + name;
    return i;
  };
  const ready = i => i && i.complete && i.naturalWidth > 0;
  const tile = (doc, f) => {
    const c = doc.createElementNS(NS, "canvas");
    c.width = c.height = 90;
    f(c.getContext("2d"));
    return c;
  };
  const grad = (doc, stops, at, x0, y0, x1, y1, extra) =>
    tile(doc, x => {
      const l = x.createLinearGradient(x0, y0, x1, y1);
      stops.forEach((c, i) => l.addColorStop(at[i], c));
      x.fillStyle = l;
      x.fillRect(0, 0, 90, 90);
      extra?.(x);
    });

  // ------------------------------------------------------------------ cada tema: { html, cube: {x, y, base, ...}, after(stage) }
  const SCENES = {
    vidro(L, t, info) {
      const c = L ? "#23252e" : "#dfe6ff";
      const box = (x, y, w, h) =>
        `<path d="M${x + 10} ${y}H${x + w * 0.3}l5 5H${x + w * 0.7}l5 -5H${x + w - 10}L${x + w} ${y + 10}V${y + h * 0.6}l-5 6V${y + h - 22}L${x + w - 22} ${y + h}H${x + 10}L${x} ${y + h - 10}V${y + h * 0.4}l5 -6V${y + 10}Z" fill="${L ? "#ffffff70" : "#05070d99"}" stroke="${c}" stroke-opacity=".5"/><path d="M${x + 16} ${y + 30}V${y + 16}H${x + 30}M${x + w - 16} ${y + 30}V${y + 16}H${x + w - 30}" fill="none" stroke="${c}" stroke-opacity=".7"/>`;
      let s = "";
      for (let i = 0; i < 7; i++) {
        const k = 1 - i * 0.13;
        s += `<path d="M0 ${-72 * k}Q${7 * k} ${-7 * k} ${66 * k} 0Q${7 * k} ${7 * k} 0 ${72 * k}Q${-7 * k} ${7 * k} ${-66 * k} 0Q${-7 * k} ${-7 * k} 0 ${-72 * k}Z"/>`;
      }
      return {
        bg: `<div class="lt-lq"></div>`,
        html:
          `<img class="lt-st" src="${A}star${L ? "D" : "G"}.png"/>` +
          svg(
            box(44, 640, 196, 200) +
              box(920, 60, 180, 150) +
              `<g fill="none" stroke="${c}" stroke-width=".8" opacity=".85"><g transform="translate(1010 140) rotate(24) skewX(-14) scale(.72)"><g class="lt-flip">${s}</g></g><path id="lt-ln" d="M205 680L452 505" opacity=".7"/></g>` +
              `<text x="60" y="824" fill="${c}" class="lt-cha" font-size="11">● ${esc(t.tab)}</text>` +
              `<g class="lt-cha" fill="${c}" transform="translate(60 330) skewY(3)"><text class="lt-mic" font-size="21" fill="none" stroke="${c}" stroke-width=".7">LIZ BROWSER</text><text y="36" font-size="14" opacity=".8" data-lt="space">${esc(t.space)}: ${esc(up(info.space))}</text><text y="55" font-size="14" opacity=".8" data-lt="tabs">${esc(t.tabs)}: ${info.tabs}</text></g>`
          ) +
          `<i class="lt-dot" style="background:${L ? "#16181f" : "#fff"}"></i><i class="lt-bar" style="background:${c}"></i>`,
        cube: { x: 142, y: 736, base: 110, kind: "vidro", filter: L ? "drop-shadow(0 3px 5px #0004)" : "drop-shadow(0 0 5px #a9bfffb0)" },
      };
    },

    holo(L, t) {
      const shapes = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<b class="lt-k${i}"><i style="animation-delay:${-i * 0.5}s"></i></b>`).join("");
      const shine = s => `${esc(s)}<span class="lt-sh"><span>${esc(s)}</span></span>`;
      return {
        html: `<div class="lt-big">${shine(t.tab)}</div><div class="lt-big2">${shine("LIZ BROWSER")}</div><div class="lt-stk">${shapes}</div>`,
        cube: { x: 572, y: 441, base: 159, kind: "holo" },
      };
    },

    glitch(L, t, info) {
      const rnd = seeded(7);
      const ink = L ? "#111" : "#fff", K = L ? "#17141f" : "#dfe3ff";
      const card = (x, y, w, h, r, s, cls) => `<div class="lt-card ${cls}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;transform:rotate(${r}deg)">${s}<i class="lt-sheen"></i></div>`;
      const back = `<svg xmlns="http://www.w3.org/2000/svg" width="350" height="600"><g fill="none" stroke="${K}" stroke-width="1.4"><path d="M120 22H200L214 36V104H120M20 112H328M20 142H328M176 392H300L326 416V442H60M240 392L262 442"/><rect x="92" y="458" width="236" height="54" rx="8"/></g><path d="M262 402h32l12 12h-32zM282 422h32l12 12h-32z" fill="${K}"/>${bars(rnd, 96, 526, 224, 50, K)}<g class="lt-arc" font-weight="600" fill="${K}"><text x="130" y="134" font-size="17">LIZ ${esc(info.version)}</text><text x="200" y="426" font-size="16" text-anchor="end" data-lt="tabs">${esc(t.tabs)}: ${pad(info.tabs)}</text><text transform="translate(306 190) rotate(90)" font-size="16">${esc(t.tab)}</text></g>${[...Array(26)].map((_, i) => `<rect x="${(178 + Math.sin(i * 1.7) * 16 - 14 * (i % 3)).toFixed(1)}" y="${(463 + i * 1.75).toFixed(1)}" width="${60 + ((i * 37) % 46)}" height="1.7" fill="${["#3a49ff", "#22e9ff", "#ff5ad8", "#7b3cff"][i % 4]}" opacity=".85"/>`).join("")}${star4(286, 485, 22, 1, "#fff")}</svg>`;
      const front = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="698"><defs><linearGradient id="lt-sk" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${L ? "#a9c8f0" : "#11132a"}"/><stop offset=".55" stop-color="${L ? "#dfeefb" : "#0a0a14"}"/><stop offset="1" stop-color="${L ? "#b9d3f2" : "#1a1236"}"/></linearGradient><linearGradient id="lt-cr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#8d93ab"/><stop offset=".5" stop-color="#f7f4ff"/><stop offset=".7" stop-color="#7f86a6"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>
        <path d="M66 26H352Q374 26 374 48V250L360 268V400L374 418V600L334 672H48Q26 672 26 650V384L40 366V212L26 194V66Z" fill="url(#lt-sk)" stroke="${K}" stroke-width="1.5"/><path d="M66 26H352Q374 26 374 48V250L360 268V400L374 418V600L334 672H48Q26 672 26 650V384L40 366V212L26 194V66Z" fill="none" stroke="url(#lt-cr)" stroke-width="5" transform="translate(6 8) scale(.97 .977)"/>
        <path d="M18 118V60L58 18H128L116 32H66L32 68V104ZM382 576V638L342 680H266L280 666H334L368 630V590Z" fill="url(#lt-cr)" stroke="#6d7391" stroke-width="1"/>
        <g class="lt-arc" font-weight="600" fill="${K}" font-size="16"><text transform="translate(50 100) rotate(90)">${esc(t.tab)}</text><text transform="translate(50 520) rotate(90)">LIZ BROWSER</text><text transform="translate(338 420) rotate(90)">${esc(t.ok)}</text></g>
        <text transform="translate(306 66) rotate(90)" class="lt-mic" font-size="54" fill="url(#lt-cr)" stroke="#565d7c" stroke-width="1.3">LIZ</text></svg>`;
      const tw = [[520, 216, 34], [668, 650, 34], [494, 616, 26], [742, 112, 26], [408, 752, 18], [940, 236, 20]];
      return {
        html:
          `<canvas class="lt-bars" width="${W + 2 * PADX}" height="${H}"></canvas>` +
          card(610, 120, 350, 600, 8, back, "lt-back") +
          card(372, 92, 400, 698, 0, front, "lt-front") +
          `<div class="lt-lg">${esc(t.tab)}</div>`,
        top: svg(
          tw.map(([x, y, r], i) => `<g class="lt-tw" style="animation-delay:${-i * 0.9}s">${star4(x, y, r)}${star4(x, y, r * 0.55, 0.9)}</g>`).join("") +
            star4(62, 820, 17, 1, ink) +
            star4(1000, 56, 11, 1, ink) +
            star4(1024, 56, 11, 1, ink) +
            [...Array(10)].map((_, i) => `<path d="M${96 + i * 17} 825l7 -9h9l-7 9z" fill="${ink}"/>`).join("") +
            bars(seeded(11), 1046, 44, 74, 24, ink)
        ),
        cube: { x: 572, y: 437, base: 159, kind: "glitch" },
        after: (stage, win) => glitchBars(stage, win, L),
      };
    },

    y2k(L, t) {
      const ln = L ? "#5b57a8" : "#c9ccff";
      let torus = "", sphere = "";
      const n = 5, m = 11, cx = 1010, cy = 672, rx = 86, ry = 170;
      for (let i = 1; i <= n; i++) {
        const k = Math.cos((i / (n + 1)) * Math.PI / 2);
        sphere += `<ellipse cx="${cx}" cy="${cy}" rx="${(rx * k).toFixed(1)}" ry="${ry}"/>`;
      }
      sphere += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`;
      for (let i = 1; i < m; i++) {
        const a = -Math.PI / 2 + (i / m) * Math.PI, y = cy + ry * Math.sin(a) * 0.97, r = rx * Math.cos(a);
        sphere += `<ellipse cx="${cx}" cy="${y.toFixed(1)}" rx="${r.toFixed(1)}" ry="${(r * 0.2).toFixed(1)}"/>`;
      }
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * 6.283, x = 118 + 62 * Math.cos(a), y = 190 + 44 * Math.sin(a);
        torus += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="34" ry="26" transform="rotate(${(a * 57.3 * 0.5).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
      }
      const px = ["0010100", "0111110", "1101011", "1111111", "1011101", "1000001", "0111110"];
      const inv = ["1111111", "0100010", "0011100", "0001000", "0010100", "0101010", "1111111"];
      const hrt = ["0110110", "1111111", "1111111", "1111111", "0111110", "0011100", "0001000"];
      const pl = ["0011100", "0111110", "1111111", "1111111", "1111111", "0111110", "0011100"];
      const pic = (x, y, a, c) => a.map((r, j) => [...r].map((v, i) => (v === "1" ? `<rect x="${x + i * 5}" y="${y + j * 5}" width="5" height="5" fill="${c}"/>` : "")).join("")).join("");
      const fl = (x, y, s, c, d) => `<div class="lt-fl" style="left:${x - s}px;top:${y - s}px;width:${2 * s}px;height:${2 * s}px;--f:${c};animation-delay:${d}s"></div>`;
      const words = t.tab.split(" ");
      const ws = `<svg xmlns="http://www.w3.org/2000/svg" width="70" height="24" viewBox="0 0 70 24">${star4(12, 12, 12, 1, L ? "#3b3580" : "#fff")}<g fill="none" stroke="${L ? "#3b3580" : "#fff"}"><circle cx="52" cy="12" r="10"/><ellipse cx="52" cy="12" rx="4.5" ry="10"/><path d="M42 12h20"/></g></svg>`;
      return {
        html:
          svg(`<g fill="none" stroke="${ln}" stroke-width=".7" opacity="${L ? 0.5 : 0.42}"><g class="lt-torus">${torus}</g><g class="lt-sphere">${sphere}</g></g>`) +
          `<div class="lt-beam"><i></i></div><img class="lt-blob" src="${A}blob${L ? "L" : "D"}.png"/><i class="lt-glow"></i><img class="lt-st" src="${A}starC.png"/>` +
          `<div class="lt-win"><div class="lt-dots"><s></s><s></s><s class="o"></s><em>LIZ.EXE</em></div><div class="lt-wt">${words.map(esc).join("<br/>")}</div><div class="lt-wl"></div><div class="lt-ws">${ws}</div></div>` +
          `<div class="lt-pan"><em>PIXELS</em></div>` +
          svg(
            pic(38, 466, px, "#8d7bff") + pic(92, 466, inv, "#7fb2ff") + pic(146, 466, hrt, "#b98cf5") + pic(200, 466, pl, "#8fd0ea") +
              [...Array(14)].map((_, i) => `<rect class="lt-px" style="animation-delay:${((i / 14) * 8) / 3}s" x="${(38 + i * 14.2).toFixed(1)}" y="514" width="11" height="9" fill="hsl(${225 + i * 8} ${L ? 70 : 75}% ${L ? 62 + i : 52 + i * 2.2}%)"/>`).join(""),
            "lt-pixels"
          ) +
          (L ? "" : fl(262, 742, 95, "150,180,255", 0) + fl(372, 802, 46, "255,130,220", -1.3) + fl(620, 62, 70, "190,170,255", -2.6)) +
          svg([[590, 120], [330, 60], [822, 840], [420, 846], [1108, 440]].map(([x, y], i) => `<g class="lt-tw" style="animation-delay:${-i * 1.1}s">${star4(x, y, 10, 0.8, L ? "#6a63c9" : "#cfd2ff")}</g>`).join("")),
        cube: { x: 572, y: 441, base: 159, kind: "y2k", filter: "drop-shadow(0 5px 7px #2a12a088)" },
      };
    },
  };

  // ------------------------------------------------------------------ pecas do cubo de cada tema
  function cubeLook(doc, kind, L) {
    if (kind === "vidro") {
      // pecas de cromo recortadas da folha 3x3 (cuboG no escuro, cuboD no claro)
      const img = image(doc, L ? "cuboD.png" : "cuboG.png");
      const s = 480 / 1200, w = 262 * s;
      return {
        tex: (f, i) => {
          if (!ready(img)) return null;
          const j = (i * (f % 2 ? 5 : 1) + f * 2) % 9;
          return [img, 240 + ((j % 3) - 1) * 120 - w / 2, 240 + (Math.floor(j / 3) - 1) * 120 - w / 2, w, w];
        },
        look: { radius: 0.18 },
      };
    }
    if (kind === "holo") {
      // uma folha holografica so, continua nas 54 pecas, que corre devagar (8 s por volta)
      const fo = image(doc, "folb.jpg");
      const k = 0.8, w = 125 * k;
      return {
        tex: (f, i, now) => {
          if (!ready(fo)) return null;
          const a = (now / 8000) * 2 * Math.PI;
          const ox = (20 + 95 * ((1 + Math.cos(a)) / 2) * 1.6) * k, oy = (480 + 90 * Math.sin(a)) * k;
          return [fo, ox + (i % 3) * w * 1.155 + (f % 2) * 150 * k, oy + Math.floor(i / 3) * w * 1.155 - (f > 2 ? 300 * k : 0) - (f === 1 || f === 2 ? 80 * k : 0), w, w];
        },
        look: { radius: 0.2, edge: "#ffffff70" },
      };
    }
    if (kind === "neon") {
      const G = [["#fff", "#e3b8ff", "#a552ff"], ["#ffe6ff", "#a04df5", "#4a0fb0"], ["#d9b0ff", "#5c16cc", "#2d0a78"]];
      const T = G.map(g => grad(doc, g, [0, 0.25, 1], 20, 0, 60, 90));
      const fr = [0, 1, 1, 2, 0, 0, 1, 1, 2], sd = [1, 0, 2, 1, 1, 0, 2, 1, 0];
      return {
        tex: (f, i) => T[f ? sd[(i + f * 2) % 9] : fr[i]],
        look: {
          shade: "20, 0, 60",
          path: x => {
            x.moveTo(-0.3, -0.5);
            x.lineTo(0.5, -0.5);
            x.lineTo(0.5, 0.3);
            x.lineTo(0.3, 0.5);
            x.lineTo(-0.5, 0.5);
            x.lineTo(-0.5, -0.3);
            x.closePath();
          },
        },
      };
    }
    if (kind === "glitch") {
      const G = [["#fff", "#d9c4ff", "#9fd4f7", "#c7f5d9"], ["#b9a0ff", "#8f73f5", "#7a58f2", "#6d4bf0"], ["#3a3350", "#2a253c", "#1a1726", "#0f0d17"]];
      const T = G.map(g => grad(doc, g, [0, 0.3, 0.62, 1], 0, 0, 90, 90, x => {
        x.strokeStyle = "#fff";
        x.lineWidth = 6;
        x.beginPath();
        x.roundRect(0, 0, 90, 90, 16);
        x.stroke();
      }));
      const fr = [0, 1, 0, 2, 0, 1, 1, 0, 2], sd = [1, 0, 2, 0, 1, 0, 2, 1, 0];
      return { tex: (f, i) => T[f ? sd[(i * 2 + f) % 9] : fr[i]], look: { radius: 0.18 } };
    }
    // y2k: gotas de vidro coloridas com brilho em cima
    const G = [["#fff", "#c6b4ff", "#6d4bf0", "#3a9ff5"], ["#fff", "#a9e6ff", "#4a7bf5", "#5a2fe0"], ["#fff", "#ffc4f0", "#c063f0", "#6a4bf5"], ["#fff", "#ffeab0", "#f58fd0", "#7a4bf5"]];
    const T = G.map(g => grad(doc, g, [0, 0.22, 0.58, 1], 8, 0, 82, 90, x => {
      const m = x.createLinearGradient(0, 0, 0, 90);
      m.addColorStop(0, "#ffffff90");
      m.addColorStop(0.2, "#fff0");
      m.addColorStop(0.75, "#2a0f9a00");
      m.addColorStop(1, "#2a0f9a80");
      x.fillStyle = m;
      x.fillRect(0, 0, 90, 90);
      x.strokeStyle = "#ffffffc0";
      x.lineWidth = 4;
      x.beginPath();
      x.roundRect(0, 0, 90, 90, 20);
      x.stroke();
    }));
    const fr = [0, 1, 2, 0, 0, 1, 2, 0, 3], sd = [1, 0, 3, 2, 0, 1, 0, 2, 1];
    return { tex: (f, i) => T[f ? sd[(i * 2 + f) % 9] : fr[i]], look: { radius: 0.22, shade: "10, 5, 50" } };
  }

  // ------------------------------------------------------------------ Glitch: faixas coloridas e grade que se aproxima, 12 quadros por segundo
  function glitchBars(stage, win, L) {
    const cv = stage.querySelector(".lt-bars");
    const x = cv.getContext("2d");
    const rnd = seeded(7);
    const hue = ["#49ff2e", "#22e9ff", "#ff35d8", "#3a49ff", "#b9ff4a", "#8a5cff"];
    const R = [];
    const run = (x0, x1, n) => {
      for (let i = 0; i < n; i++) {
        const y = Math.floor(rnd() * 220) * 4;
        if ((y < 84 && (x0 < 100 || x1 > 1000)) || (x0 < 100 && y > 800 && y < 840)) continue;
        const k = x0 < 100 ? -1 : 1, w = 10 + Math.pow(rnd(), 2.2) * 190;
        const bx = k < 0 ? -10 + rnd() * (x1 - x0) * rnd() : x1 - rnd() * (x1 - x0) * rnd() - w * 0.5;
        const c = hue[Math.floor(rnd() * 6)], h = rnd() > 0.75 ? 7 : 3, o = 0.45 + rnd() * 0.55;
        const d = { x: bx, y, w, h, c, o, n: 1 + Math.floor(rnd() * 3), f: rnd(), d: Math.ceil(rnd() * 2) * (rnd() > 0.5 ? 1 : -1), v: [...Array(20)].map(() => rnd()), cs: [...Array(20)].map(() => hue[Math.floor(rnd() * 6)]) };
        R.push(d);
        if (rnd() > 0.6) R.push({ ...d, x: bx + w * 0.3, y: y + h, w: w * 0.5, h: 2, c: "#fff", o: 0.7, white: true });
      }
    };
    run(-PADX, 330, 260);
    run(820, W + PADX, 260);
    const ink = L ? "rgba(17,17,17,.3)" : "rgba(255,255,255,.3)";
    let raf = 0, timer = 0, t0 = 0, stopped = false;
    const draw = now => {
      if (stopped || !cv.isConnected) return;
      timer = win.setTimeout(() => (raf = win.requestAnimationFrame(draw)), 80);
      t0 ||= now;
      const p = ((now - t0) / 8000) % 1, A = p * 2 * Math.PI;
      const B = [0.16, 0.47, 0.83].some(q => p >= q && p < q + 0.055), step = Math.floor(p * 40 + 1e-6) % 20;
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, cv.width, H);
      x.setTransform(1, 0, 0, 1, PADX, 0);
      x.strokeStyle = ink;
      x.lineWidth = 0.8;
      x.beginPath();
      for (let i = -14; i <= 14; i++) {
        x.moveTo(572, 441);
        x.lineTo(572 + i * 130, 1010);
        x.moveTo(572, 441);
        x.lineTo(572 + i * 130, -130);
      }
      for (let i = -7; i <= 7; i++) {
        x.moveTo(572, 441);
        x.lineTo(-200, 441 + i * 120);
        x.moveTo(572, 441);
        x.lineTo(1345, 441 + i * 120);
      }
      const z = Math.pow(1.42, p);
      for (let k = 0.05 * z; k < 1.5; k *= 1.42) x.rect(572 - 600 * k, 441 - 450 * k, 1200 * k, 900 * k);
      x.stroke();
      for (const o of R) {
        const s = o.v[step];
        if (!B && ((p * o.n + o.f) % 1) >= 0.8) continue;
        x.globalAlpha = o.o;
        x.fillStyle = !o.white && s > 0.9 ? o.cs[step] : o.c;
        x.fillRect(o.x + (s > 0.72 ? (s - 0.86) * 160 : 0) + 18 * Math.sin(A * o.d + o.f * 6), o.y, o.w * (s < 0.25 ? 0.35 : B ? 1.5 : 1), o.h);
      }
      x.globalAlpha = 1;
      stage.toggleAttribute("lt-burst", B);
    };
    raf = win.requestAnimationFrame(draw);
    return () => {
      stopped = true;
      win.cancelAnimationFrame(raf);
      win.clearTimeout(timer);
    };
  }

  // Relogio dos enfeites: as animacoes de CSS ficam pausadas e andam 24 vezes por segundo,
  // em vez de a janela redesenhar 60 vezes por segundo. O movimento e o mesmo, so com menos quadros.
  function clock(box, win, fps = 24) {
    const list = box.getAnimations({ subtree: true }).filter(a => a.playState === "running");
    if (!list.length) return null;
    const base = list.map(a => +a.currentTime || 0);
    list.forEach(a => a.pause());
    const t0 = win.performance.now();
    const id = win.setInterval(() => {
      if (!box.isConnected) return win.clearInterval(id);
      const el = win.performance.now() - t0;
      list.forEach((a, i) => (a.currentTime = base[i] + el));
    }, 1000 / fps);
    return () => win.clearInterval(id);
  }

  // Animacao dentro de um SVG grande obriga a repintar o desenho todo a cada quadro.
  // Cada peca animada vai para um <svg> proprio, do tamanho dela: a placa de video so move a peca.
  const SVGNS = "http://www.w3.org/2000/svg";
  function lift(stage, win) {
    const live = [...stage.querySelectorAll("svg.lt-svg [class*='lt-']")].filter(e => {
      const n = win.getComputedStyle(e).animationName;
      return n && n !== "none" && n !== "lt-run";
    });
    for (const el of live) {
      const root = el.ownerSVGElement, m = el.parentNode.getCTM(), b = el.getBBox();
      const pts = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
      const pad = 6, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const x = Math.floor(Math.min(...xs) - pad), y = Math.floor(Math.min(...ys) - pad);
      const w = Math.ceil(Math.max(...xs) + pad) - x, h = Math.ceil(Math.max(...ys) + pad) - y;
      const cs = win.getComputedStyle(el);
      let op = 1;
      for (let a = el.parentNode; a && a !== root; a = a.parentNode) op *= +win.getComputedStyle(a).opacity;
      const s = el.ownerDocument.createElementNS(SVGNS, "svg");
      s.setAttribute("class", "lt-svg lt-lift " + el.getAttribute("class"));
      s.setAttribute("width", w);
      s.setAttribute("height", h);
      s.setAttribute("viewBox", `${x} ${y} ${w} ${h}`);
      s.setAttribute("style", `left:${x}px;top:${y}px;width:${w}px;height:${h}px;opacity:${op};${el.getAttribute("style") || ""}`);
      const g = el.ownerDocument.createElementNS(SVGNS, "g");
      g.setAttribute("transform", `matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`);
      for (const k of ["fill", "stroke", "stroke-width", "stroke-opacity", "fill-opacity", "stroke-linecap", "stroke-linejoin"]) g.setAttribute(k, cs.getPropertyValue(k));
      const c = el.cloneNode(true);
      c.removeAttribute("class");
      c.removeAttribute("style");
      g.append(c);
      s.append(g);
      // vira imagem: a placa de video so gira e escala a figura pronta, sem redesenhar os tracos
      s.setAttribute("xmlns", SVGNS);
      const img = el.ownerDocument.createElementNS(NS, "img");
      img.setAttribute("class", s.getAttribute("class"));
      img.setAttribute("style", s.getAttribute("style"));
      img.setAttribute("src", "data:image/svg+xml," + encodeURIComponent(new win.XMLSerializer().serializeToString(s)));
      root.after(img);
      el.remove();
    }
  }

  // ------------------------------------------------------------------ montar e desmontar
  function mount(box, { theme, dark, info, logo }) {
    const doc = box.ownerDocument, win = doc.defaultView;
    const L = !dark, t = lang();
    const sc = SCENES[theme](L, t, info);
    box.classList.add("lt-box", "lt-" + theme);
    box.toggleAttribute("lt-dark", !!dark);
    if (sc.bg) box.append(parse(doc, sc.bg));
    const stage = doc.createElementNS(NS, "div");
    stage.className = "lt-stage";
    stage.append(parse(doc, sc.html));
    box.append(stage);
    // o palco tem o tamanho do desenho (1145 x 882) e cabe inteiro na aba vazia
    const fit = () => {
      const r = box.getBoundingClientRect();
      if (r.width && r.height) stage.style.setProperty("--lt-k", Math.min(r.width / W, r.height / H).toFixed(4));
    };
    fit();
    const ro = new win.ResizeObserver(fit);
    ro.observe(box);

    let anim = null;
    const holder = doc.createElementNS(NS, "div");
    holder.className = "lt-cube";
    holder.style.left = sc.cube.x + "px";
    holder.style.top = sc.cube.y + "px";
    if (sc.cube.filter) holder.style.filter = sc.cube.filter;
    stage.append(holder);
    if (logo.img) {
      const i = doc.createElementNS(NS, "img");
      i.src = logo.img;
      i.style.width = i.style.height = sc.cube.base * 0.8 + "px";
      holder.append(i);
    } else {
      if (!win.LizCubeAnim) Services.scriptloader.loadSubScript("chrome://branding/content/liz-cube.js", win);
      const c = doc.createElementNS(NS, "canvas");
      c.width = c.height = sc.cube.base;
      holder.append(c);
      // bandeiras e orgulho: as cores delas; no cubo normal, as pecas do tema
      const o = logo.colors ? { colors: logo.colors } : cubeLook(doc, sc.cube.kind, L);
      anim = win.LizCubeAnim.mount(c, { ...o, fps: 24 });
      c.style.margin = "0";
    }
    if (sc.top) stage.append(parse(doc, sc.top));
    try { lift(stage, win); } catch (e) { console.error(e); }
    const stopAfter = sc.after?.(stage, win);
    const stopClock = clock(box, win);

    // textos que mudam: quantas abas, nome e numero do espaco
    const update = inf => {
      const set = (k, v) => stage.querySelectorAll(`[data-lt="${k}"]`).forEach(e => (e.textContent = v));
      set("space", `${t.space}: ${up(inf.space)}`);
      set("tabs", `${t.tabs}: ${theme === "glitch" ? pad(inf.tabs) : inf.tabs}`);
      set("spaceN", `${up(t.space)} ${pad(inf.spaceN)}`);
      set("tabsN", `${inf.tabs} ${t.tabs}`);
      set("spaceNum", pad(inf.spaceN));
      set("tabsNum", pad(inf.tabs));
      // texto com marcas: {S} nome do espaco, {N} numero do espaco, {T} abas com dois digitos, {t} abas
      const vals = { S: up(inf.space), N: pad(inf.spaceN), T: pad(inf.tabs), t: String(inf.tabs) };
      stage.querySelectorAll("[data-ltf]").forEach(e => (e.textContent = e.getAttribute("data-ltf").replace(/\{(\w)\}/g, (_, k) => vals[k] ?? "")));
    };
    update(info);
    update(info);
    return {
      update,
      stop() {
        ro.disconnect();
        anim?.stop();
        stopAfter?.();
        stopClock?.();
      },
    };
  }

  // tema que mora fora do Liz (no perfil): registra a cena com as mesmas ferramentas
  const add = (name, scene) => {
    SCENES[name] = scene;
    if (!THEMES.includes(name)) THEMES.push(name);
  };
  const kit = { W, H, A, NS, SVGNS, svg, esc, up, pad, seeded, star4 };
  return { THEMES, mount, TXT, add, kit };
})();
