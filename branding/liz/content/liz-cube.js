/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Logo animado do Liz (1.4.5): um cubo magico 3x3 visto bem de frente, sem perspectiva, entao parece 2D.
// So giram as camadas de fora (R, U e F), 90 ou 180 graus por vez; durante o giro as pecas afinam e a
// face vizinha entra. A sequencia sai do logo resolvido e volta a ele, entao o loop nao tem corte.
// Desenhado num <canvas> de fundo transparente, nitido em qualquer tamanho.
// Sem "algs", cada volta e uma resolucao sorteada do CFOP completo (41 F2L, 57 OLL e 21 PLL).
// Uso: LizCubeAnim.mount(canvas, { colors, algs, loop: true, onDone })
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
  // CFOP completo (scripts/local/cfop-algs.js confere cada um na simulacao e acha o caso que ele resolve):
  // 41 casos de F2L, 57 de OLL e 21 de PLL, so com giros das camadas de fora
  const F2L = [
    "U R U' R'",
    "U' F' U F",
    "F' U' F",
    "R U R'",
    "U' R U R' U2 R U' R'",
    "U F' U' F U2 F' U F",
    "U' R U2 R' U2 R U' R'",
    "U F' U2 F U2 F' U F",
    "U' R U' R' U F' U' F",
    "F' U F U' R U R'",
    "U' R U2 R' U F' U' F",
    "R' U2 R2 U R2 U R",
    "U' R U' R' U R U R'",
    "U' F' U2 F U' F' U F",
    "R U2 R' U' R U R'",
    "F' U2 F U F' U' F",
    "R U' R' U2 R U R'",
    "F' L' U2 L F",
    "U R U2 R' U R U' R'",
    "U2 R2 U2 R' U' R U' R2",
    "U F' U' F U' R U R'",
    "U' R' F R F' R U R'",
    "R U' R' F R' F' R",
    "R U' R' U R U' R'",
    "F' U F U' F' U F",
    "R U R' U' R U R'",
    "R U' R' U' R U R' U' R U2 R'",
    "R U R' U' R U R' U' R U R'",
    "U' R U' R' U2 R U' R'",
    "F' U F U2 F' U F",
    "U' R U R' U F' U' F",
    "R2 U2 F R2 F' U2 R' U R'",
    "R U' R' U R U2 R' U R U' R'",
    "R U' R' U F' U F",
    "F' U F U2 R U R'",
    "R U' R' U2 F' U' F",
    "U F' U F U' F' U' F",
    "F U R U' R' F' R U' R'",
    "F' U' F U F' U' F",
    "R U R' U' R U' R' U2 F' U' F",
    "R U' R' F R U R' U' F' R U' R'",
  ];
  const OLL = [
    "R U2 R2 F R F' U2 R' F R F'",
    "L F L' U2 R U2 R' U2 L F' L'",
    "B U L U' L' B' U' F R U R' U' F'",
    "B U L U' L' B' U F R U R' U' F'",
    "R' F2 L F L' F R",
    "L F2 R' F' R F' L'",
    "L F R' F R F2 L'",
    "R' F' L F' L' F2 R",
    "R U R' U' R' F R2 U R' U' F'",
    "R U R' U R' F R F' R U2 R'",
    "L F R' F R' D R D' R F2 L'",
    "R' L R' F' R F' R' F2 R F' R L'",
    "F U R U' R2 F' R U R U' R'",
    "R' F R U R' F' R F U' F'",
    "R' F' R L' U' L U R' F R",
    "L F L' R U R' U' L F' L'",
    "R U R' U R' F R F' U2 R' F R F'",
    "L F R' F R F2 L2 B' R B' R' B2 L",
    "L' R B R B R' B' R' L R' F R F'",
    "L F R' F' R2 L2 B R B' R' B' R' L",
    "R U2 R' U' R U R' U' R U' R'",
    "R U2 R2 U' R2 U' R2 U2 R",
    "R2 D' R U2 R' D R U2 R",
    "L F R' F' L' F R F'",
    "F' L F R' F' L' F R",
    "R U2 R' U' R U' R'",
    "R U R' U R U2 R'",
    "L F R' F' R L' U R U' R'",
    "R U R' U' R U' R' F' U' F R U R'",
    "F R' F R2 U' R' U' R U R' F2",
    "R' U' F U R U' R' F' R",
    "L U F' U' L' U L F L'",
    "R U R' U' R' F R F'",
    "R U R2 U' R' F R U R U' F'",
    "R U2 R2 F R F' R U2 R'",
    "L' U' L U' L' U L U L F' L' F",
    "F R' F' R U R U' R'",
    "R U R' U R U' R' U' R' F R F'",
    "L F' L' U' L U F U' L'",
    "R' F R U R' U' F' U R",
    "R U R' U R U2 R' F R U R' U' F'",
    "R' U' R U' R' U2 R F R U R' U' F'",
    "F' U' L' U L F",
    "F U R U' R' F'",
    "F R U R' U' F'",
    "R' U' R' F R F' U R",
    "R' U' R' F R F' R' F R F' U R",
    "F R U R' U' R U R' U' F'",
    "L F' L2 B L2 F L2 B' L",
    "L' B L2 F' L2 B' L2 F L'",
    "F U R U' R' U R U' R' F'",
    "R U R' U R U' B U' B' R'",
    "R' F2 L F L' F' L F L' F R",
    "L F2 R' F' R F R' F' R F' L'",
    "R' F R U R U' R2 F' R2 U' R' U R U R'",
    "F R U R' U' R F' L F R' F' L'",
    "R U R' U' R' L F R F' L'",
  ];
  const PLL = [
    "R' F R' B2 R F' R' B2 R2",
    "R2 B2 R F R' B2 R F' R",
    "R B' R' F R B R' F' R B R' F R B' R' F'",
    "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R",
    "R2 U R' U R' U' R U' R2 U' D R' U R D'",
    "R' U' R U D' R2 U R' U R U' R U' R2 D",
    "R2 U' R U' R U R' U R2 U D' R U' R' D",
    "R U R' U' D R2 U' R U' R' U R' U R2 D'",
    "R2 L2 D R2 L2 U2 R2 L2 D R2 L2",
    "R' U L' U2 R U' R' U2 R L",
    "R U R' F' R U R' U' R' F R2 U' R'",
    "R U R' U' R' F R2 U' R' U' R U R' F'",
    "L U' R U2 L' U R' L U' R U2 L' U R'",
    "R' U L' U2 R U' L R' U L' U2 R U' L",
    "R U' R' U' R U R D R' U' R D' R' U2 R'",
    "R2 F R U R U' R' F' R U2 R' U2 R",
    "R U' R U R U R U' R' U' R2",
    "R2 U R U R' U' R' U' R' U R'",
    "R' U R' U' B' R' B2 U' B' U B' R B R",
    "F R U' R' U' R U R' F' R U R' U' R' F R F'",
    "R' L F R2 L2 B R2 L2 F R' L D2 R2 L2",
  ];
  const pick = (list, not) => {
    let a;
    do a = list[Math.floor(Math.random() * list.length)]; while (list.length > 1 && a === not);
    return a;
  };
  const invert = s => s.split(" ").reverse().map(w => (w.includes("2") ? w : w.includes("'") ? w[0] : w + "'"));
  // junta giros seguidos da mesma face (R R vira R2, R R' some)
  const merge = ws => {
    const out = [];
    const q = w => (w.includes("2") ? 2 : w.includes("'") ? 3 : 1);
    for (const w of ws) {
      const last = out[out.length - 1];
      if (last && last[0] === w[0]) {
        const k = (q(last) + q(w)) % 4;
        out.pop();
        if (k) out.push(w[0] + (k === 2 ? "2" : k === 3 ? "'" : ""));
      } else out.push(w);
    }
    return out;
  };
  // uma resolucao sorteada: embaralha no caso (o inverso das tres formulas, rapido) e resolve com F2L, OLL e PLL
  let lastRound = [];
  function round() {
    const [f, o, p] = [pick(F2L, lastRound[0]), pick(OLL, lastRound[1]), pick(PLL, lastRound[2])];
    lastRound = [f, o, p];
    return { scramble: merge(invert([f, o, p].join(" "))).join(" "), solve: [f, o, p] };
  }
  // eixo, camada e sentido de cada face (o sentido horario de cada face e o sinal da sua normal)
  const MOVES = { R: [0, 1, 1], L: [0, -1, -1], U: [1, -1, -1], D: [1, 1, 1], F: [2, 1, 1], B: [2, -1, -1] };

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
            // face e peca de origem (para os temas com textura) e os eixos da peca, que giram junto
            f: st.length / 9 | 0,
            i: r * 3 + c,
            ax: mul(F, [1, 0, 0]),
            ay: mul(F, [0, 1, 0]),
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
    return st.map(s => (inLayer(s, m) ? { ...s, q: s.q.map(p => mul(M, p)), ce: mul(M, s.ce), n: mul(M, s.n), ax: s.ax && mul(M, s.ax), ay: s.ay && mul(M, s.ay) } : s));
  }
  // depois de cada giro, arredonda centro e normal (sem acumular erro em 62 giros)
  const snap = st => st.map(s => ({ ...s, ce: s.ce.map(v => Math.round(v * 2) / 2), n: s.n.map(Math.round), ax: s.ax?.map(Math.round), ay: s.ay?.map(Math.round) }));
  const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2);

  function draw(ctx, st, size, look) {
    ctx.clearRect(0, 0, size, size);
    // a caixa do desenho e maior que o logo (92 x 64): a camada girando sai um pouco para fora sem ser cortada
    const k = size / BOX, o = size / 2;
    const vis = st.filter(s => s.n[2] > 0.02).sort((a, b) => a.ce[2] - b.ce[2]);
    const path = s => {
      ctx.beginPath();
      s.q.forEach(([x, y], i) => (i ? ctx.lineTo(o + x * k, o + y * k) : ctx.moveTo(o + x * k, o + y * k)));
      ctx.closePath();
    };
    if (look && look.tex) {
      // temas novos: cada peca e uma imagem (cromo, folha holografica, vidro), presa aos eixos da peca;
      // a peca de lado escurece um pouco, como nas outras
      const side = 18 * k;
      for (const s of vis) {
        const c = [s.ce[0] + s.n[0] * P / 2, s.ce[1] + s.n[1] * P / 2];
        ctx.save();
        ctx.transform(s.ax[0] * side, s.ax[1] * side, s.ay[0] * side, s.ay[1] * side, o + c[0] * k, o + c[1] * k);
        ctx.beginPath();
        if (look.path) look.path(ctx);
        else ctx.roundRect(-0.5, -0.5, 1, 1, look.radius ?? 0.2);
        ctx.clip();
        const t = look.tex(s.f, s.i, look.now || 0);
        if (Array.isArray(t)) ctx.drawImage(t[0], t[1], t[2], t[3], t[4], -0.5, -0.5, 1, 1);
        else if (t) ctx.drawImage(t, -0.5, -0.5, 1, 1);
        if (look.edge) {
          ctx.strokeStyle = look.edge;
          ctx.lineWidth = 0.09;
          ctx.stroke();
        }
        const d = 0.42 * (1 - s.n[2]);
        if (d > 0.01) {
          ctx.fillStyle = `rgba(${look.shade || "0, 0, 0"}, ${d})`;
          ctx.fillRect(-0.5, -0.5, 1, 1);
        }
        ctx.restore();
      }
      return;
    }
    if (look && look.neon) {
      // neon: miolo de vidro translucido, borda acesa e halo que pulsa (desenho proprio, so canvas)
      const glow = look.glow ?? 1;
      ctx.lineJoin = "round";
      for (const s of vis) {
        const f = 0.55 + 0.45 * s.n[2];
        const [r, g, b] = hexRgb(s.col);
        path(s);
        ctx.shadowBlur = 0;
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.16 + 0.14 * f})`;
        ctx.fill();
        ctx.shadowColor = `rgb(${r}, ${g}, ${b})`;
        ctx.shadowBlur = (6 + 6 * glow) * k * 0.5;
        ctx.strokeStyle = `rgba(${Math.min(255, r + 90)}, ${Math.min(255, g + 90)}, ${Math.min(255, b + 90)}, ${0.55 + 0.45 * f})`;
        ctx.lineWidth = 1.5 * k;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      return;
    }
    for (const s of vis) {
      // peca de lado fica um pouco mais escura, como no GIF (fundo transparente: escurece em vez de misturar)
      const f = 0.6 + 0.4 * s.n[2];
      const [r, g, b] = hexRgb(s.col);
      ctx.fillStyle = `rgb(${Math.round(r * f)}, ${Math.round(g * f)}, ${Math.round(b * f)})`;
      path(s);
      ctx.fill();
    }
  }
  // tempos do GIF: 30 ms por quadro, 7 quadros por giro de 90 graus e 10 por giro de 180, pausa entre algoritmos
  const T_QUARTER = 210, T_HALF = 300, T_HOLD = 30, T_ALG = 180, T_START = 480, T_LOOP = 900, T_FAST = 95, T_FAST_HALF = 130;

  function mount(canvas, opts = {}) {
    const win = canvas.ownerDocument.defaultView;
    const colors = opts.colors || CUBE;
    const random = !opts.algs;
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
    // linha do tempo: cada giro com seu inicio e duracao. No modo sorteado, cada volta e uma resolucao nova:
    // embaralha depressa e resolve com uma F2L, uma OLL e uma PLL, voltando ao logo.
    let plan = [], total = 0;
    const makePlan = () => {
      plan = [];
      let t = T_START;
      const add = (alg, fast) => {
        for (const w of alg.split(" ").filter(Boolean)) {
          const m = parse(w);
          const dur = fast ? (m.a > 2 ? T_FAST_HALF : T_FAST) : m.a > 2 ? T_HALF : T_QUARTER;
          plan.push({ m, at: t, dur });
          t += dur + (fast ? 0 : T_HOLD);
        }
      };
      if (random) {
        const r = round();
        add(r.scramble, true);
        t += T_ALG * 3;
        for (const a of r.solve) {
          add(a, false);
          t += T_ALG * 2;
        }
      } else {
        for (const a of opts.algs) {
          add(a, false);
          t += T_ALG;
        }
      }
      total = t + (opts.loop === false ? 0 : T_LOOP);
    };
    makePlan();
    let stopped = false, t0 = null, done = 0, raf = 0, timer = 0;
    // temas com textura: no maximo "fps" quadros por segundo; entre um e outro a janela nao pede quadro nenhum
    const next = () => {
      if (!opts.fps) return void (raf = win.requestAnimationFrame(frame));
      timer = win.setTimeout(() => (raf = win.requestAnimationFrame(frame)), 1000 / opts.fps - 8);
    };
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
          draw(ctx, home, size, opts.tex ? { ...opts.look, tex: opts.tex, now } : null);
          stopped = true;
          opts.onDone?.();
          return;
        }
        t0 = now;
        el = 0;
        st = home;
        done = 0;
        if (random) makePlan();
      }
      while (done < plan.length && el >= plan[done].at + plan[done].dur) {
        st = snap(turned(st, plan[done].m, plan[done].m.a));
        done++;
        opts.onTurn?.(done === plan.length);
      }
      const cur = plan[done];
      const look = opts.tex ? { ...opts.look, tex: opts.tex, now } : opts.neon ? { neon: true, glow: 0.65 + 0.35 * Math.sin(now / 520) } : null;
      if (cur && el > cur.at) {
        draw(ctx, turned(st, cur.m, cur.m.a * ease((el - cur.at) / cur.dur)), size, look);
      } else {
        draw(ctx, st, size, look);
      }
      next();
    };
    fit();
    draw(ctx, home, size, opts.tex ? { ...opts.look, tex: opts.tex, now: 0 } : opts.neon ? { neon: true } : null);
    raf = win.requestAnimationFrame(frame);
    return {
      get duration() { return total; },
      stop() {
        stopped = true;
        win.cancelAnimationFrame(raf);
        win.clearTimeout(timer);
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
  return { mount, solves, round, F2L, OLL, PLL, FULL, SHORT, CUBE, _sim: { build, parse, turned, snap, draw, ease, P, BOX }, count: algs => algs.reduce((n, a) => n + a.split(" ").length, 0) };
})();
