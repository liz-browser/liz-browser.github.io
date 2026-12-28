// Confere e converte os algoritmos do cubo animado (CFOP: F2L, OLL e PLL) com a simulacao do proprio liz-cube.js.
// Roda no contexto chrome do Liz de teste (scripts/local/rodar-js.py). Para cada algoritmo:
//  - troca giros do meio, giros largos e rotacoes (M, r, x, y...) por giros so das camadas de fora;
//  - confere que ele e mesmo do tipo dito (F2L: so mexe na camada de cima e no par da frente-direita;
//    OLL: nao mexe nas duas camadas de baixo; PLL: alem disso, a face de cima continua em cima);
//  - descobre qual caso ele resolve (contando os giros da camada de cima antes e depois como o mesmo caso).
// Os casos de F2L que faltarem sao achados por busca (so R e U, o menor numero de giros).
// Saida: JSON { f2l: [...], oll: [...], pll: [...], report }
const SRC = "C:\\Users\\Cleyder\\Documents\\liz-gecko\\branding\\liz\\content\\liz-cube.js";
const SB = Cu.Sandbox(Services.scriptSecurityManager.getSystemPrincipal());
Cu.evalInSandbox((await IOUtils.readUTF8(SRC)) + "\n;this.LizCubeAnim = LizCubeAnim;", SB, "latest", "chrome://branding/content/liz-cube.js", 1);
let scope = { LizCubeAnim: SB.LizCubeAnim };
const { build, parse, turned, snap, P } = scope.LizCubeAnim._sim;
const home = build(scope.LizCubeAnim.CUBE);
const key = s => s.ce.map(v => Math.round(v)).join(",") + "|" + s.n.map(Math.round).join(",");
const slotOf = new Map(home.map((s, i) => [key(s), i]));
const N = home.length;
const perm = {};
for (const f of "RLUDFB") {
  const m = parse(f);
  perm[f] = snap(turned(home, m, m.a)).map(s => slotOf.get(key(s)));
  if (perm[f].some(x => x === undefined) || new Set(perm[f]).size !== N) throw new Error("permutacao ruim " + f);
}
const I = () => [...Array(N).keys()];
const turns = t => (t.includes("2") ? 2 : t.includes("'") ? 3 : 1);
function apply(state, seq) {
  for (const t of seq) {
    const p = perm[t[0]];
    for (let k = turns(t); k > 0; k--) for (let i = 0; i < N; i++) state[i] = p[state[i]];
  }
  return state;
}
const inv = seq => seq.slice().reverse().map(t => (t.includes("2") ? t : t.includes("'") ? t[0] : t[0] + "'"));

// ---- conversao para giros so das camadas de fora
const NRM = { R: [1, 0, 0], L: [-1, 0, 0], U: [0, -1, 0], D: [0, 1, 0], F: [0, 0, 1], B: [0, 0, -1] };
const ROT = { x: [[1, 0, 0], [0, 0, -1], [0, 1, 0]], y: [[0, 0, -1], [0, 1, 0], [1, 0, 0]], z: [[0, -1, 0], [1, 0, 0], [0, 0, 1]] };
const mm = (A, B) => A.map((r, i) => B[0].map((_, j) => r.reduce((s, _, k) => s + A[i][k] * B[k][j], 0)));
const tv = (A, v) => [0, 1, 2].map(j => A[0][j] * v[0] + A[1][j] * v[1] + A[2][j] * v[2]);
const COMPOUND = {
  r: ["L", "x"], l: ["R", "x'"], u: ["D", "y"], d: ["U", "y'"], f: ["B", "z"], b: ["F", "z'"],
  M: ["R", "L'", "x'"], E: ["U", "D'", "y'"], S: ["F'", "B", "z"],
};
const flip = t => (t.endsWith("'") ? t.slice(0, -1) : t + "'");
function convert(alg) {
  let toks = [];
  for (let w of alg.trim().split(/\s+/)) {
    w = w.replace(/^([RLUDFB])w/, (_, c) => c.toLowerCase()).replace(/[()]/g, "");
    if (!w) continue;
    const base = w[0], suf = w.slice(1).replace("2'", "2");
    const parts = COMPOUND[base] || [base];
    for (const p of parts) toks.push(suf === "2" ? p[0] + "2" : suf === "'" ? flip(p) : p);
  }
  let Q = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const out = [];
  for (const t of toks) {
    const k = turns(t);
    if ("xyz".includes(t[0])) {
      for (let i = 0; i < k; i++) Q = mm(ROT[t[0]], Q);
      continue;
    }
    const m = tv(Q, NRM[t[0]]);
    const face = Object.keys(NRM).find(f => NRM[f].every((v, i) => v === m[i]));
    out.push(face + t.slice(1));
  }
  // se terminar com o cubo girado (rotacao no fim), o que vale sao os giros feitos: a simulacao confere se servem
  // junta giros seguidos da mesma face
  const res = [];
  for (const t of out) {
    const last = res[res.length - 1];
    if (last && last[0] === t[0]) {
      const k = (turns(last) + turns(t)) % 4;
      res.pop();
      if (k) res.push(t[0] + (k === 2 ? "2" : k === 3 ? "'" : ""));
    } else res.push(t);
  }
  return res;
}

// ---- tipos e casos
const cub = i => home[i].ce.map(v => Math.round(v / P));
const inU = i => cub(i)[1] === -1;
const uFace = i => Math.round(home[i].n[1]) === -1;
const SLOT = I().filter(i => { const c = cub(i); return c[0] === 1 && c[2] === 1 && c[1] >= 0; });
const AUF = [[], ["U"], ["U2"], ["U'"]];
function valid(kind, seq) {
  const s = apply(I(), seq);
  for (let i = 0; i < N; i++) {
    if (inU(i) || (kind === "f2l" && SLOT.includes(i))) continue;
    if (s[i] !== i) return false;
  }
  if (kind === "pll") return I().filter(uFace).every(i => uFace(s[i]));
  if (kind === "oll") return true;
  return true;
}
function caseKey(kind, seq) {
  let best = null;
  for (const a of AUF) for (const b of AUF) {
    const s = apply(apply(apply(I(), a), inv(seq)), b);
    let k;
    if (kind === "oll") k = I().filter(uFace).map(i => s[i]).sort((x, y) => x - y).join(",");
    else if (kind === "pll") k = I().filter(inU).map(i => s[i]).join(",");
    else k = SLOT.map(i => s[i]).join(",");
    if (best === null || k < best) best = k;
  }
  return best;
}
const solvedKey = kind => caseKey(kind, []);

function collect(kind, list) {
  const cases = new Map(), bad = [];
  const triv = solvedKey(kind);
  for (const alg0 of list) for (const pre of ["", "y ", "y2 ", "y' "]) {
    const alg = pre.replace("'", "'") + alg0;
    const seq = convert(alg);
    if (!seq || !valid(kind, seq)) { if (!pre) bad.push(alg0); continue; }
    const k = caseKey(kind, seq);
    if (k === triv) { bad.push("(nao muda nada) " + alg); continue; }
    if (!cases.has(k) || cases.get(k).length > seq.length) cases.set(k, seq);
  }
  return { cases, bad };
}

// ---- busca dos F2L que faltarem: so R e U, partindo do resolvido (estado do par e das pecas de baixo que R mexe)
function searchF2L(have) {
  const triv = solvedKey("f2l");
  // pecas de baixo que R e F mexem: o par da frente-direita fica livre, as outras tem que voltar ao lugar
  const track = I().filter(i => !inU(i) && (cub(i)[0] === 1 || cub(i)[2] === 1));
  const keepIdx = track.map((id, j) => (SLOT.includes(id) ? -1 : j)).filter(j => j >= 0);
  const gens = ["R", "R'", "R2", "U", "U'", "U2", "F", "F'", "F2"];
  const gp = gens.map(g => { const s = apply(I(), [g]); return s; });
  const start = Int8Array.from(track);
  const seen = new Set([start.join(",")]);
  let frontier = [{ s: start, path: [] }];
  const found = new Map();
  for (let depth = 0; depth < 10 && frontier.length && have.size + found.size < 41 && frontier.length < 6000000; depth++) {
    const next = [];
    for (const { s, path } of frontier) {
      if (path.length && keepIdx.every(j => s[j] === track[j])) {
        const sol = inv(path);
        if (valid("f2l", sol)) {
          const k = caseKey("f2l", sol);
          if (k !== triv && !have.has(k) && !found.has(k)) found.set(k, sol);
        }
      }
      const last = path.length ? path[path.length - 1][0] : "";
      for (let g = 0; g < gens.length; g++) {
        if (gens[g][0] === last) continue;
        const p = gp[g];
        const t = s.map(x => p[x]);
        const kk = t.join(",");
        if (seen.has(kk)) continue;
        seen.add(kk);
        next.push({ s: t, path: [...path, gens[g]] });
      }
    }
    frontier = next;
  }
  return found;
}
const LISTS = __LISTS__;
const out = { report: {} };
for (const kind of ["f2l", "oll", "pll"]) {
  const { cases, bad } = collect(kind, LISTS[kind]);
  out.report[kind] = { fromList: cases.size, bad };
  if (kind === "f2l") {
    const extra = searchF2L(cases);
    for (const [k, v] of extra) cases.set(k, v);
    out.report.f2l.searched = extra.size;
  }
  out[kind] = [...cases.values()].map(s => s.join(" "));
  out.report[kind].total = cases.size;
}
// prova final: cada algoritmo, aplicado depois do seu inverso, volta ao logo (giros do proprio liz-cube.js)
out.report.allSolve = ["f2l", "oll", "pll"].every(k => out[k].every(a => scope.LizCubeAnim.solves([inv(a.split(" ")).join(" "), a])));
return JSON.stringify(out);
