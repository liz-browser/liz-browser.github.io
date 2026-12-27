// Grava o videozinho que roda na pagina de novidades (como o video da pagina "What's new" do Zen).
// So no build de teste (perfil de teste, nunca o do usuario). Antes, tire o ponteiro de cima da janela
// (canto da tela); troque __HWND__ pelo identificador da janela de teste e rode com scripts/local/rodar-js.py.
// O ponteiro que aparece no video e desenhado aqui: ele anda ate cada botao e "clica" quando a acao acontece.
// Saida: branding/liz/content/liz-notes-demo.webm
let L = LizBrowser, w = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("media.navigator.permission.disabled", true);
let ease = x => 0.5 - Math.cos(Math.PI * Math.min(1, Math.max(0, x))) / 2;
let asb = document.getElementById("tabbrowser-arrowscrollbox");
let st = SidebarController._state, box = SidebarController.sidebarContainer;
st.expandedLauncherWidth = 280;
gBrowser.selectedTab = gBrowser.tabs.find(t => !t.pinned && !t.group && t.label.startsWith("Gato")) || gBrowser.selectedTab;
let proj = gBrowser.tabGroups.find(g => g.label === "Projetos");
if (proj) {
  proj.collapsed = false;
}
asb.scrollbox.scrollTop = 0;
await w(1500);

// ponteiro desenhado: pontos no tempo (ms desde o inicio) em pixels CSS da janela
let T0 = 0, path = [], clicks = [];
let now0 = () => performance.now() - T0;
let center = el => { let r = el.getBoundingClientRect(); return [r.left + Math.min(r.width / 2, 70), r.top + r.height / 2]; };
let cur = [900, 620];
let moveTo = async ([x, y], ms = 650) => {
  let [x0, y0] = cur, t0 = performance.now();
  for (;;) {
    let k = ease((performance.now() - t0) / ms);
    cur = [x0 + (x - x0) * k, y0 + (y - y0) * k];
    path.push({ at: now0(), x: cur[0], y: cur[1] });
    if (k >= 1) break;
    await w(16);
  }
};
let click = async () => { clicks.push(now0()); await w(120); };

let ws = await navigator.mediaDevices.getUserMedia({ video: { mediaSource: "window", deviceId: { exact: "__HWND__" }, frameRate: 30 } });
let raw = new MediaRecorder(ws, { mimeType: "video/webm;codecs=vp8", videoBitsPerSecond: 20e6 }), rawCh = [];
raw.ondataavailable = e => rawCh.push(e.data);
raw.start(1000);
T0 = performance.now();
path.push({ at: 0, x: cur[0], y: cur[1] });
await w(600);
// 1) abre uma aba de dentro da pasta e fecha a pasta: a aba aberta continua aparecendo
if (proj) {
  await moveTo(center(proj.tabs[0]));
  await click();
  gBrowser.selectedTab = proj.tabs[0];
  await w(500);
  await moveTo(center(proj.querySelector(".tab-group-label")));
  await click();
  proj.collapsed = true;
  await w(1100);
}
// 2) "Nova aba": a aba nova entra no topo, logo abaixo do botao
let ntBtn = document.getElementById("tabs-newtab-button");
await moveTo(center(ntBtn));
await click();
L._looseTabAt = performance.now();
let nt = gBrowser.addTrustedTab("https://pt.wikipedia.org/wiki/Le%C3%A3o", { inBackground: false });
L.setSpace(nt, L.activeSpaceId);
await w(1600);
// 3) arrasta a borda da barra: ela para na largura minima e nao some
let edge = () => { let r = box.getBoundingClientRect(); return [r.right - 1, r.top + r.height * 0.55]; };
await moveTo(edge(), 600);
await click();
let from = box.getBoundingClientRect().width;
let drag = async (a, b, ms) => {
  let t0 = performance.now(), y = cur[1];
  for (;;) {
    let k = ease((performance.now() - t0) / ms);
    let want = a + (b - a) * k;
    box.style.width = Math.round(want) + "px";
    cur = [box.getBoundingClientRect().left + want, y];
    path.push({ at: now0(), x: cur[0], y });
    if (k >= 1) break;
    await w(16);
  }
};
await drag(from, 90, 1200);
await w(450);
await drag(90, from, 900);
await w(400);
// 4) abre a pasta de novo
if (proj) {
  await moveTo(center(proj.querySelector(".tab-group-label")));
  await click();
  proj.collapsed = false;
}
await moveTo([cur[0] + 260, cur[1] + 120], 800);
await w(900);
let END = now0();
await new Promise(res => { raw.onstop = res; raw.stop(); });
ws.getTracks().forEach(t => t.stop());
gBrowser.removeTab(nt);
st.expandedLauncherWidth = 280;

// monta o video final: 1280 de largura, bitrate baixo (vai dentro do navegador), com o ponteiro
let rawBlob = new Blob(rawCh, { type: "video/webm" });
let vid = document.createElementNS("http://www.w3.org/1999/xhtml", "video");
vid.muted = true;
vid.src = URL.createObjectURL(rawBlob);
await new Promise(r => { vid.oncanplay = r; setTimeout(r, 4000); });
let W = 1280, H = Math.round(1280 * vid.videoHeight / vid.videoWidth / 2) * 2;
// pixels CSS da janela -> pixels do video
let offX = window.mozInnerScreenX - window.screenX, offY = window.mozInnerScreenY - window.screenY;
let sx = W / window.outerWidth, sy = H / window.outerHeight;
let c = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
c.width = W;
c.height = H;
c.style.cssText = "position:fixed;left:-5000px;top:0";
document.documentElement.append(c);
let x = c.getContext("2d");
let posAt = t => {
  let p = path[0];
  for (let q of path) {
    if (q.at > t) break;
    p = q;
  }
  return [(p.x + offX) * sx, (p.y + offY) * sy];
};
let arrow = new Path2D("M0 0 L0 17 L4.3 13 L7.2 19.6 L10 18.4 L7.2 12 L13 12 Z");
let drawCursor = t => {
  let [px, py] = posAt(t);
  for (let ck of clicks) {
    let k = (t - ck) / 450;
    if (k >= 0 && k < 1) {
      x.beginPath();
      x.arc(px, py, 6 + 18 * k, 0, Math.PI * 2);
      x.fillStyle = `rgba(192, 132, 252, ${0.45 * (1 - k)})`;
      x.fill();
    }
  }
  let down = clicks.some(ck => t - ck >= 0 && t - ck < 160);
  x.save();
  x.translate(px, py);
  x.scale(down ? 1.05 : 1.2, down ? 1.05 : 1.2);
  x.lineJoin = "round";
  x.lineWidth = 1.6;
  x.strokeStyle = "#111";
  x.fillStyle = "#fff";
  x.shadowColor = "rgba(0,0,0,.35)";
  x.shadowBlur = 4;
  x.shadowOffsetY = 1;
  x.fill(arrow);
  x.shadowColor = "transparent";
  x.stroke(arrow);
  x.restore();
};
let s = c.captureStream(0), rec = new MediaRecorder(s, { mimeType: "video/webm;codecs=vp8", videoBitsPerSecond: 2.6e6 }), ch = [];
rec.ondataavailable = e => ch.push(e.data);
rec.start(1000);
await vid.play();
let n = 0;
while (!vid.ended && vid.currentTime * 1000 < END) {
  x.drawImage(vid, 0, 0, W, H);
  drawCursor(vid.currentTime * 1000);
  s.requestFrame();
  n++;
  await w(1000 / 30);
}
vid.pause();
await new Promise(res => { rec.onstop = res; rec.stop(); });
c.remove();
let b = new Blob(ch, { type: "video/webm" });
let B = String.fromCharCode(92);
await IOUtils.write("C:/Users/Cleyder/Documents/liz-gecko/branding/liz/content/liz-notes-demo.webm".replaceAll("/", B), new Uint8Array(await b.arrayBuffer()));
return `frames=${n} secs=${Math.round(END / 100) / 10} size=${b.size} ${W}x${H} clicks=${clicks.length} pts=${path.length}`;
