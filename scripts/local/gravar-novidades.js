// Grava o videozinho que roda na pagina de novidades (como o video da pagina "What's new" do Zen).
// So no build de teste (perfil de teste, nunca o do usuario). Troque __HWND__ pelo identificador da
// janela de teste e rode com scripts/local/rodar-js.py. Saida: branding/liz/content/liz-notes-demo.webm
let L = LizBrowser, w = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("media.navigator.permission.disabled", true);
let ease = x => 0.5 - Math.cos(Math.PI * Math.min(1, Math.max(0, x))) / 2;
let asb = document.getElementById("tabbrowser-arrowscrollbox");
let st = SidebarController._state, box = SidebarController.sidebarContainer;
st.expandedLauncherWidth = 280;
gBrowser.selectedTab = gBrowser.tabs.find(t => !t.pinned && !t.group && t.label.startsWith("Gato")) || gBrowser.selectedTab;
asb.scrollbox.scrollTop = 0;
await w(1500);

let ws = await navigator.mediaDevices.getUserMedia({ video: { mediaSource: "window", deviceId: { exact: "__HWND__" }, frameRate: 30 } });
let raw = new MediaRecorder(ws, { mimeType: "video/webm;codecs=vp8", videoBitsPerSecond: 20e6 }), rawCh = [];
raw.ondataavailable = e => rawCh.push(e.data);
raw.start(1000);
let T0 = performance.now();
await w(1400);
// 1) pasta fechada continua mostrando a aba aberta dentro dela
let proj = gBrowser.tabGroups.find(g => g.label === "Projetos");
if (proj) {
  gBrowser.selectedTab = proj.tabs[0];
  await w(900);
  proj.collapsed = true;
  await w(1500);
}
// 2) aba nova entra no topo, logo abaixo do "Nova aba"
L._looseTabAt = performance.now();
let nt = gBrowser.addTrustedTab("https://pt.wikipedia.org/wiki/Le%C3%A3o", { inBackground: false });
L.setSpace(nt, L.activeSpaceId);
await w(2200);
// 3) arrastar a borda: a barra para na largura minima
let from = box.getBoundingClientRect().width;
let anim = async (a, b, ms) => { let t0 = performance.now(); for (;;) { let k = (performance.now() - t0) / ms; box.style.width = Math.round(a + (b - a) * ease(k)) + "px"; if (k >= 1) break; await w(16); } };
await anim(from, 90, 1300);
await w(500);
await anim(90, from, 1000);
await w(600);
// 4) abre a pasta de novo
if (proj) {
  proj.collapsed = false;
}
await w(1600);
let END = performance.now() - T0;
await new Promise(res => { raw.onstop = res; raw.stop(); });
ws.getTracks().forEach(t => t.stop());
gBrowser.removeTab(nt);
st.expandedLauncherWidth = 280;

// reduz para 1280 de largura com bitrate baixo (vai dentro do navegador)
let rawBlob = new Blob(rawCh, { type: "video/webm" });
let vid = document.createElementNS("http://www.w3.org/1999/xhtml", "video");
vid.muted = true;
vid.src = URL.createObjectURL(rawBlob);
await new Promise(r => { vid.oncanplay = r; setTimeout(r, 4000); });
let W = 1280, H = Math.round(1280 * vid.videoHeight / vid.videoWidth / 2) * 2;
let c = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
c.width = W;
c.height = H;
c.style.cssText = "position:fixed;left:-5000px;top:0";
document.documentElement.append(c);
let x = c.getContext("2d");
let s = c.captureStream(0), rec = new MediaRecorder(s, { mimeType: "video/webm;codecs=vp8", videoBitsPerSecond: 2.6e6 }), ch = [];
rec.ondataavailable = e => ch.push(e.data);
rec.start(1000);
await vid.play();
let P0 = performance.now(), n = 0;
while (performance.now() - P0 < END && !vid.ended) {
  x.drawImage(vid, 0, 0, W, H);
  s.requestFrame();
  n++;
  let d = P0 + n * 1000 / 30 - performance.now();
  await w(d > 0 ? d : 0);
}
vid.pause();
await new Promise(res => { rec.onstop = res; rec.stop(); });
c.remove();
let b = new Blob(ch, { type: "video/webm" });
let B = String.fromCharCode(92);
await IOUtils.write("C:/Users/Cleyder/Documents/liz-gecko/branding/liz/content/liz-notes-demo.webm".replaceAll("/", B), new Uint8Array(await b.arrayBuffer()));
return `frames=${n} secs=${Math.round(END / 100) / 10} size=${b.size} ${W}x${H}`;
