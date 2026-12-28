// Grava os videos da 1.4.8 (sem o tema 2000; Blocos com a janela de carregando) para a pagina de novidades (temas). So no build de teste, com perfil de teste.
// Troque __HWND__ pelo identificador da janela de teste e rode com scripts/local/rodar-js.py.
let L = LizBrowser, w = ms => new Promise(r => setTimeout(r, ms));
let OUT = "C:\\Users\\Cleyder\\Documents\\liz-gecko\\branding\\liz\\content\\";
let ONLY = "__ONLY__".split(",").filter(Boolean);
Services.prefs.setBoolPref("media.navigator.permission.disabled", true);
Services.prefs.setIntPref("ui.prefersReducedMotion", 0);
let root = document.documentElement;
root.removeAttribute("remotecontrol");
new MutationObserver(() => root.hasAttribute("remotecontrol") && root.removeAttribute("remotecontrol")).observe(root, { attributes: true });
let clean = () => document.querySelectorAll("#liz-corner > *, #liz-intro").forEach(c => c.remove());
clean();
window.resizeTo(1280 + (outerWidth - innerWidth), 830 + (outerHeight - innerHeight)); await w(600);
Services.prefs.clearUserPref("liz.ui.retro"); Services.prefs.clearUserPref("liz.ui.emptyBg");
let empty = () => gBrowser.tabs.find(t => L.isEmptyTab(t)) || gBrowser.addTrustedTab("about:blank");
let site = () => gBrowser.tabs.find(t => /wikipedia/.test(t.linkedBrowser.currentURI.spec));
gBrowser.selectedTab = site(); await w(1500);

let stream = await navigator.mediaDevices.getUserMedia({ video: { mediaSource: "window", deviceId: { exact: "__HWND__" }, frameRate: 30, cursor: "never" } });
let out = [];
async function clip(name, scene) {
  if (ONLY.length && !ONLY.includes(name)) return;
  clean();
  await w(400);
  let rec = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp8", videoBitsPerSecond: 2.4e6 }), ch = [];
  rec.ondataavailable = e => ch.push(e.data);
  rec.start(500);
  await w(500);
  await scene();
  await w(400);
  await new Promise(r => { rec.onstop = r; rec.stop(); });
  let b = new Blob(ch, { type: "video/webm" });
  await IOUtils.write(OUT + "liz-notes-" + name + ".webm", new Uint8Array(await b.arrayBuffer()));
  out.push(name + "=" + Math.round(b.size / 1024) + "KB");
}
async function prefsTheme() {
  let tab = gBrowser.addTrustedTab("about:preferences#paneAppearance"); gBrowser.selectedTab = tab;
  let d = null;
  for (let k = 0; k < 40 && !(d = tab.linkedBrowser.contentDocument)?.querySelector('setting-group[groupid="lizRetro"]'); k++) await w(200);
  await w(700);
  let g = d.querySelector('setting-group[groupid="lizRetro"]');
  g?.scrollIntoView({ block: "center", behavior: "smooth" }); await w(1300);
  return { tab, items: g ? [...g.querySelectorAll("moz-visual-picker-item")] : [] };
}

// Temas do Windows: Configuracoes > Aparencia > Tema, escolhe XP, 2000 e 98 e mostra a aba vazia
await clip("tema-windows", async () => {
  let { tab, items } = await prefsTheme();
  for (let k of ["xp", "98", "xp"]) { items.find(i => i.value === k)?.click(); await w(1300); }
  gBrowser.selectedTab = empty(); await w(2600);
  gBrowser.removeTab(tab);
});

// Blocos: escolhe o tema e abre uma pagina, a barra de bloquinhos enche
await clip("tema-blocos", async () => {
  let { tab, items } = await prefsTheme();
  items.find(i => i.value === "blocos")?.click(); await w(1300);
  gBrowser.selectedTab = empty(); await w(6500);
  let s = site(); gBrowser.selectedTab = s; s.setAttribute("busy", "true"); await w(2500);
  s.removeAttribute("busy"); await w(1200);
  gBrowser.removeTab(tab);
});

// Particulas: escolhe o tema, a aba vazia ganha as luzes e o cubo neon; o "mouse" passa e as luzes fogem
await clip("tema-particulas", async () => {
  let { tab, items } = await prefsTheme();
  items.find(i => i.value === "neon")?.click(); await w(1300);
  gBrowser.selectedTab = empty(); await w(1200);
  let pc = document.querySelector("#liz-empty-cube canvas.liz-particles");
  let r = pc?.getBoundingClientRect();
  for (let i = 0; pc && i < 70; i++) {
    pc.dispatchEvent(new MouseEvent("mousemove", { clientX: r.left + r.width * (0.2 + i / 110), clientY: r.top + r.height * (0.5 + Math.sin(i / 8) * 0.2), bubbles: true }));
    await w(60);
  }
  await w(1500);
  gBrowser.removeTab(tab);
});

// Espaco recolhido: com a aba de uma pasta aberta, clicar no nome do espaco deixa so ela
await clip("espaco-recolhido", async () => {
  Services.prefs.clearUserPref("liz.ui.retro"); await w(600);
  gBrowser.selectedTab = site(); await w(1200);
  let hd = document.getElementById("liz-space-header");
  for (let k = 0; k < 2; k++) { hd?.click(); await w(2000); hd?.click(); await w(1600); }
});

Services.prefs.clearUserPref("liz.ui.retro");
gBrowser.selectedTab = site();
stream.getTracks().forEach(t => t.stop());
return out.join(" | ");