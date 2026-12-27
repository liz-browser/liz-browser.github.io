/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Logo animado do Liz (1.4.5): um cubo magico 3x3 visto bem de frente, sem perspectiva, entao parece 2D.
// So giram as camadas de fora (R, U e F), 90 ou 180 graus por vez; durante o giro as pecas afinam e a
// face vizinha entra. A sequencia sai do logo resolvido e volta a ele, entao o loop nao tem corte.
// Desenhado num <canvas> de fundo transparente, nitido em qualquer tamanho.
// Uso: LizCubeAnim.mount(canvas, { colors, algs: LizCubeAnim.FULL, loop: true, onDone })
"use strict";
var LizCubeAnim = (() => {
  const P = 21, H = 31.5, BOX = 92;
  const CUBE = ["#c48cff", "#a971ec", "#8f56da", "#a971ec", "#8f56da", "#753bc8", "#8f56da", "#753bc8", "#5b21b6"];
  // logo completo: 62 giros, uns 17 s
  const FULL = [
    "R U R' U R U2 R'", // Sune
    "F R U R' U' F'", // OLL 45
    "R U R' U' R' F R2 U' R' U' R U R' F'", // T-perm
    "U' R U2 R' U' R U' R'", // Anti-Sune
    "U2 F R U' R' U' R U R' F' R U R' U' R' F R F'", // Y-perm
    "U R U R' U' R' F R F'", // OLL 33
  ];
  // versao curta para a abertura depois de atualizar (uns 4 s): Sune e o Sune ao contrario (termina no logo)
  const SHORT = ["R U R' U R U2 R'", "R U2 R' U' R U' R'"];
  const MOVES = { R: [0, 1, 1], U: [1, -1, -1], F: [2, 1, 1] };

  // canto arredondado de cada quadradinho (mesma forma do logo: 18 de lado, raio 4)
  const corner = [];
  for (const [cx, cy, a0] of [[5, 5, 0], [-5, 5, 90], [-5, -5, 180], [5, -5, 270]]) {
    for (let i = 0; i < 9; i++) {
      const a = (a0 + i * 11.25) * Math.PI / 180;
      corner.push([cx + 4 * Math.cos(a), cy + 4 * Math.sin(a)]);
    }
  }
  const rot = (ax, t) => {
    const c = Math.cos(t), s = Math.sin(t);
    if (ax === 0) return [[1, 0, 0], [0, c, -s], [0, s, c]];
    if (ax === 1) return [[c, 0, s], [0, 1, 0], [-s, 0, c]];
    return [[c, -s, 0], [s, c, 0], [0, 0, 1]];
  };
  const mul = (M, v) => [M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]];
  const ID = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

  function build(colors) {
    const faces = [[ID, 0], [rot(1, Math.PI / 2), 1], [rot(1, -Math.PI / 2), 1], [rot(1, Math.PI), 2], [rot(0, Math.PI / 2), 1], [rot(0, -Math.PI / 2), 1]];
    const st = [];
    for (const [F, kind] of faces) {
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          // a frente e o logo; as vizinhas tem as mesmas cores em outra ordem
          const idx = kind === 0 ? r * 3 + c : kind === 1 ? r * 3 + (2 - c) : (2 - r) * 3 + (2 - c);
          st.push({
            q: corner.map(([x, y]) => mul(F, [(c - 1) * P + x, (r - 1) * P + y, H])),
            ce: mul(F, [(c - 1) * P, (r - 1) * P, H - P / 2]),
            n: mul(F, [0, 0, 1]),
            col: colors[idx],
          });
        }
      }
    }
    return st;
  }
  const parse = w => {
    const [ax, l, d] = MOVES[w[0]];
    return { ax, l, d: w.includes("'") ? -d : d, a: Math.PI * (w.includes("2") ? 1 : 0.5) };
  };
  const inLayer = (s, m) => Math.round(s.ce[m.ax] / P) === m.l;
  function turned(st, m, t) {
    const M = rot(m.ax, m.d * t);
    return st.map(s => (inLayer(s, m) ? { q: s.q.map(p => mul(M, p)), ce: mul(M, s.ce), n: mul(M, s.n), col: s.col } : s));
  }
  // depois de cada giro, arredonda centro e normal (sem acumular erro em 62 giros)
  const snap = st => st.map(s => ({ ...s, ce: s.ce.map(v => Math.round(v * 2) / 2), n: s.n.map(Math.round) }));
  const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2);

  function draw(ctx, st, size) {
    ctx.clearRect(0, 0, size, size);
    // a caixa do desenho e maior que o logo (92 x 64): a camada girando sai um pouco para fora sem ser cortada
    const k = size / BOX, o = size / 2;
    const vis = st.filter(s => s.n[2] > 0.02).sort((a, b) => a.ce[2] - b.ce[2]);
    for (const s of vis) {
      // peca de lado fica um pouco mais escura, como no GIF (fundo transparente: escurece em vez de misturar)
      const f = 0.6 + 0.4 * s.n[2];
      const [r, g, b] = hexRgb(s.col);
      ctx.fillStyle = `rgb(${Math.round(r * f)}, ${Math.round(g * f)}, ${Math.round(b * f)})`;
      ctx.beginPath();
      s.q.forEach(([x, y], i) => (i ? ctx.lineTo(o + x * k, o + y * k) : ctx.moveTo(o + x * k, o + y * k)));
      ctx.closePath();
      ctx.fill();
    }
  }

  // tempos do GIF: 30 ms por quadro, 7 quadros por giro de 90 graus e 10 por giro de 180, pausa entre algoritmos
  const T_QUARTER = 210, T_HALF = 300, T_HOLD = 30, T_ALG = 180, T_START = 480, T_LOOP = 900;

  function mount(canvas, opts = {}) {
    const win = canvas.ownerDocument.defaultView;
    const colors = opts.colors || CUBE;
    const algs = (opts.algs || FULL).map(a => a.split(" ").map(parse));
    const ctx = canvas.getContext("2d");
    let size = 0;
    // o canvas fica do tamanho do logo no layout, mas desenha numa area maior (margem negativa), para o giro nao ser cortado
    const base = +canvas.dataset.lizBase || canvas.clientWidth || parseFloat(canvas.getAttribute("width")) || 64;
    canvas.dataset.lizBase = base;
    const css = base * BOX / 64;
    canvas.style.width = canvas.style.height = css + "px";
    canvas.style.margin = -(css - base) / 2 + "px";
    const fit = () => {
      const px = Math.max(16, Math.round(css * (win.devicePixelRatio || 1)));
      if (px !== size) {
        size = canvas.width = canvas.height = px;
      }
    };
    const home = build(colors);
    let st = home;
    // linha do tempo: cada giro com seu inicio e duracao
    const plan = [];
    let t = T_START;
    for (const alg of algs) {
      for (const m of alg) {
        const dur = m.a > 2 ? T_HALF : T_QUARTER;
        plan.push({ m, at: t, dur });
        t += dur + T_HOLD;
      }
      t += T_ALG;
    }
    const total = t + (opts.loop === false ? 0 : T_LOOP);
    let stopped = false, t0 = null, done = 0, raf = 0;
    const frame = now => {
      if (stopped || !canvas.isConnected && t0 !== null) {
        stopped = true;
        return;
      }
      if (t0 === null) t0 = now;
      fit();
      let el = now - t0;
      if (el >= total) {
        if (opts.loop === false) {
          draw(ctx, home, size);
          stopped = true;
          opts.onDone?.();
          return;
        }
        t0 = now;
        el = 0;
        st = home;
        done = 0;
      }
      while (done < plan.length && el >= plan[done].at + plan[done].dur) {
        st = snap(turned(st, plan[done].m, plan[done].m.a));
        done++;
      }
      const cur = plan[done];
      if (cur && el > cur.at) {
        draw(ctx, turned(st, cur.m, cur.m.a * ease((el - cur.at) / cur.dur)), size);
      } else {
        draw(ctx, st, size);
      }
      raf = win.requestAnimationFrame(frame);
    };
    fit();
    draw(ctx, home, size);
    raf = win.requestAnimationFrame(frame);
    return {
      duration: total,
      stop() {
        stopped = true;
        win.cancelAnimationFrame(raf);
      },
    };
  }
  // confere que a sequencia volta ao logo resolvido (usado nos testes)
  function solves(algs = FULL) {
    let st = build(CUBE);
    const home = st;
    for (const alg of algs) for (const w of alg.split(" ")) { const m = parse(w); st = snap(turned(st, m, m.a)); }
    return st.every((s, i) => s.ce.every((v, j) => Math.abs(v - home[i].ce[j]) < 1e-6) && s.n.every((v, j) => v === Math.round(home[i].n[j])));
  }
  return { mount, solves, FULL, SHORT, CUBE, count: algs => algs.reduce((n, a) => n + a.split(" ").length, 0) };
})();
