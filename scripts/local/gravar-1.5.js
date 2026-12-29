// Grava as previas das funcoes novas da 1.5 (branch funcoes-novas). So no build de teste, com perfil de teste.
// Troque __HWND__ pelo identificador da janela de teste e __OUT__ pela pasta de saida; rode com scripts/local/rodar-js.py.
let L = LizBrowser, w = ms => new Promise(r => setTimeout(r, ms));
let OUT = "__OUT__";
let ONLY = "__ONLY__".split(",").filter(Boolean);
Services.prefs.setBoolPref("media.navigator.permission.disabled", true);
Services.prefs.setIntPref("ui.prefersReducedMotion", 0);
let root = document.documentElement;
root.removeAttribute("remotecontrol");
new MutationObserver(() => root.hasAttribute("remotecontrol") && root.removeAttribute("remotecontrol")).observe(root, { attributes: true });
let clean = () => document.querySelectorAll("#liz-corner > *, #liz-intro").forEach(c => c.remove());
clean();
window.resizeTo(1280 + (outerWidth - innerWidth), 800 + (outerHeight - innerHeight)); await w(600);
// so abas de teste: tira as sobras dos testes anteriores
for (let t of gBrowser.tabs.filter(t => !t.pinned && /example\.|iana\.org|youtube\.com\/\?v|renomeada|terra\.com/.test(L.tabUrl(t)))) gBrowser.removeTab(t);
for (let g of [...gBrowser.tabGroups].filter(g => /Trabalho|PastaQA/.test(g.label))) gBrowser.removeTabGroup(g);
let site = () => gBrowser.tabs.find(t => /wikipedia/.test(L.tabUrl(t))) || gBrowser.addTrustedTab("https://pt.wikipedia.org/wiki/Gato");
let open = (u, bg = true) => { let t = gBrowser.addTrustedTab(u, { inBackground: bg }); L.setSpace(t, L.activeSpaceId); return t; };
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
  try {
    await scene();
  } catch (e) {
    out.push(name + " ERRO " + e);
  }
  await w(500);
  await new Promise(r => { rec.onstop = r; rec.stop(); });
  let b = new Blob(ch, { type: "video/webm" });
  await IOUtils.write(OUT + "liz-1.5-" + name + ".webm", new Uint8Array(await b.arrayBuffer()));
  out.push(name + "=" + Math.round(b.size / 1024) + "KB");
}
async function typeUrl(text) {
  window.focus();
  await w(300);
  gURLBar.focus();
  gURLBar.value = "";
  for (let i = 1; i <= text.length; i++) {
    gURLBar.search(text.slice(0, i));
    await w(170);
  }
}

// Tela dividida com 4 sites: as abas entram uma por uma (como arrastar para a pagina)
await clip("tela-dividida", async () => {
  let tabs = ["https://pt.wikipedia.org/wiki/Gato", "https://pt.wikipedia.org/wiki/Cachorro", "https://pt.wikipedia.org/wiki/Coelho", "https://pt.wikipedia.org/wiki/Papagaio"].map(u => open(u));
  await w(3500);
  gBrowser.selectedTab = tabs[0]; await w(900);
  let zone = document.getElementById("liz-split-drop");
  for (let t of tabs.slice(1)) {
    zone.hidden = false; zone.setAttribute("over", ""); zone.querySelector("span").textContent = gBrowser.selectedTab.splitview ? "Solte para juntar na tela dividida" : "Solte para dividir a tela";
    await w(900);
    zone.hidden = true; zone.removeAttribute("over");
    L.splitAdd(t); await w(1500);
  }
  await w(1500);
  gBrowser.selectedTab = site(); await w(600);
  for (let t of tabs) gBrowser.removeTab(t);
});

// Emoji e degrade por espaco
await clip("espaco-emoji", async () => {
  let s = L.activeSpace;
  let steps = [["icon", "🎮"], ["color2", "#3b82f6"], ["color2", "#ec4899"], ["icon", "🐱"], ["color2", "#22c55e"]];
  for (let [k, v] of steps) { L.setSpaceField(s.id, k, v); L.renderSpaceUI(); await w(1300); }
  await w(800);
  L.setSpaceField(s.id, "icon", ""); L.setSpaceField(s.id, "color2", ""); L.renderSpaceUI(); await w(600);
});

// Pesquisar direto num site: "you" + Tab
await clip("pesquisa-tab", async () => {
  await typeUrl("you"); await w(1400);
  let { SearchService } = ChromeUtils.importESModule("moz-src:///toolkit/components/search/SearchService.sys.mjs");
  let yt = (await SearchService.getEngines()).find(e => e.name === "YouTube");
  gURLBar.searchMode = { engineName: yt.name, entry: "tabtosearch" };
  gURLBar.value = ""; await w(700);
  for (let ch of "gato fofo") { gURLBar.value += ch; gURLBar.inputField?.dispatchEvent?.(new Event("input")); await w(140); }
  await w(1600);
  gURLBar.searchMode = null; gURLBar.view.close(); gURLBar.handleRevert(); gBrowser.selectedBrowser.focus(); await w(400);
});

// Animacao de download
await clip("download", async () => {
  Services.prefs.setBoolPref("liz.recurso.dlanim", true); await w(300);
  let { Downloads } = ChromeUtils.importESModule("resource://gre/modules/Downloads.sys.mjs");
  let list = await Downloads.getList(Downloads.ALL);
  for (let i = 0; i < 2; i++) {
    let d = await Downloads.createDownload({ source: "https://pt.wikipedia.org/wiki/Gato", target: PathUtils.join(PathUtils.tempDir, "liz-previa-" + i + ".html") });
    await list.add(d); d.start().catch(() => {});
    await w(1800);
    await list.remove(d); await d.finalize(true).catch(() => {});
  }
  await w(600);
});

// Pasta dentro de pasta
await clip("subpasta", async () => {
  let tabs = ["https://pt.wikipedia.org/wiki/Gato", "https://pt.wikipedia.org/wiki/Le%C3%A3o", "https://pt.wikipedia.org/wiki/Tigre", "https://pt.wikipedia.org/wiki/Cachorro"].map(u => open(u));
  await w(2500);
  let g = gBrowser.addTabGroup(tabs, { label: "Animais", color: "purple" }); g.classList.add("liz-folder"); g.collapsed = false; await w(1200);
  for (let t of [tabs[1], tabs[2]]) SessionStore.setCustomTabValue(t, "liz-sub", "Felinos");
  // junta Gato na subpasta tambem
  L.refreshSubfolders(); await w(1600);
  SessionStore.setCustomTabValue(tabs[1], "liz-sub-closed", "1"); L.refreshSubfolders(); await w(1500);
  SessionStore.deleteCustomTabValue(tabs[1], "liz-sub-closed"); L.refreshSubfolders(); await w(1500);
  gBrowser.removeTabGroup(g); await w(400);
});

// Tela de atalhos
await clip("atalhos", async () => {
  L.openLibrary("atalhos"); await w(3200);
  let body = document.querySelector("#liz-library .liz-lib-body") || document.querySelector("#liz-library");
  let sc = [...document.querySelectorAll("#liz-library *")].find(e => e.scrollHeight > e.clientHeight + 40 && getComputedStyle(e).overflowY !== "visible");
  if (sc) { for (let i = 0; i < 20; i++) { sc.scrollTop += 22; await w(60); } await w(1200); }
  L.closeLibrary(); await w(800);
});

// Espaco trancado: a bolinha com cadeado; ao destrancar, as abas aparecem
await clip("espaco-trancado", async () => {
  let list = L.spaces; let id = L.newSpaceId(); list.push({ id, name: "Privado", color: "#ef4444", icon: "🔒" }); L.spaces = list;
  let home = L.activeSpaceId;
  L.switchSpace(id); await w(300);
  let t = open("https://pt.wikipedia.org/wiki/Cofre", false); gBrowser.selectedTab = t; await w(2500);
  L.setSpaceField(id, "lock", { type: "pw", salt: "AAAAAAAAAAAAAAAAAAAAAA==", hash: "x" });
  L.lockSpaceNow(id); await w(2200);
  let orig = L.requestUnlock;
  L.requestUnlock = async x => { await w(900); L._unlocked.set(x, Infinity); return true; };
  L.switchSpace(id); await w(3800);
  L.requestUnlock = orig;
  L.switchSpace(home); await w(500);
  L.setSpaceField(id, "lock", "");
  for (let x of gBrowser.tabs.filter(x => !x.pinned && L.spaceOf(x) === id)) gBrowser.removeTab(x);
  L.deleteSpace(id); await w(500);
});

// Introducao: passo de trazer favoritos
await clip("intro-favoritos", async () => {
  let ob = Services.prefs.getBoolPref("liz.onboarded", false);
  L.showIntro(); await w(1800);
  L._introStep = 1; L.renderIntro(true); await w(3000);
  document.getElementById("liz-intro")?.remove(); Services.prefs.setBoolPref("liz.onboarded", ob); await w(300);
});

// Painel Recursos
await clip("recursos", async () => {
  L.openLibrary("recursos"); await w(3800);
  L.closeLibrary(); await w(700);
});

stream.getTracks().forEach(t => t.stop());
return out.join("\n");
