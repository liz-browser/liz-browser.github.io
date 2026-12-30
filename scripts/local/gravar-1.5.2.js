// Grava os videos das novidades da 1.5.2 (pagina de novidades e site). So no build de teste, com perfil de teste e
// site neutro. Troque __HWND__ (janela do Liz de teste) e __OUT__ (pasta de saida, com barra no fim).
let L = LizBrowser, w = ms => new Promise(r => setTimeout(r, ms));
let OUT = "__OUT__";
let ONLY = "__ONLY__".split(",").filter(Boolean);
Services.prefs.setBoolPref("media.navigator.permission.disabled", true);
Services.prefs.setIntPref("ui.prefersReducedMotion", 0);
Services.prefs.setBoolPref("liz.adblock.offered", true);
let root = document.documentElement;
root.removeAttribute("remotecontrol");
new MutationObserver(() => root.hasAttribute("remotecontrol") && root.removeAttribute("remotecontrol")).observe(root, { attributes: true });
let clean = () => document.querySelectorAll("#liz-corner > *, #liz-intro, .liz-qa-pop").forEach(c => c.remove());
window.resizeTo(1280 + (outerWidth - innerWidth), 800 + (outerHeight - innerHeight)); await w(600);
window.focus();
let open = (u, bg = true) => { let t = gBrowser.addTrustedTab(u, { inBackground: bg }); L.setSpace(t, L.activeSpaceId); return t; };
let site = () => gBrowser.tabs.find(t => /wikipedia\.org\/wiki\/Gato/.test(L.tabUrl(t))) || open("https://pt.wikipedia.org/wiki/Gato", false);
gBrowser.selectedTab = site(); await w(3000);
clean();

// a gravacao da janela nao pega menus e paineis (sao janelas separadas no Windows): mostra uma copia no mesmo lugar
const H = "http://www.w3.org/1999/xhtml";
function showPopupCopy(popup, x0, y0) {
  let r = popup.state === "open" && popup.getOuterScreenRect ? popup.getOuterScreenRect() : null;
  if (r && !r.width) r = null;
  let x = x0 ?? (r ? r.left - window.mozInnerScreenX : 16), y = y0 ?? (r ? r.top - window.mozInnerScreenY : 40);
  let box = document.createElementNS(H, "div");
  box.className = "liz-qa-pop";
  box.style.cssText = `position:fixed;z-index:2147483646;left:${x}px;top:${y}px;width:${r ? Math.max(r.width, 260) : 300}px;max-height:${innerHeight - y - 8}px;` +
    "background:var(--arrowpanel-background,#2b2a33);color:var(--arrowpanel-color,#fbfbfe);border:1px solid var(--arrowpanel-border-color,#555);" +
    "border-radius:8px;box-shadow:0 8px 24px #0007;overflow:hidden;padding:4px;font:menu;font-size:13px";
  if (popup.localName === "menupopup") {
    // menu: uma linha por item visivel, com o texto e a setinha dos submenus
    for (let ch of popup.children) {
      if (ch.hidden || ch.collapsed) continue;
      if (ch.localName === "menuseparator") {
        let s = document.createElementNS(H, "div");
        s.style.cssText = "height:1px;margin:4px 8px;background:var(--panel-separator-color,#ffffff26)";
        box.append(s);
        continue;
      }
      let label = ch.getAttribute("label");
      if (!label) continue;
      let it = document.createElementNS(H, "div");
      it.setAttribute("label", label);
      it.style.cssText = "display:flex;justify-content:space-between;padding:3px 12px;border-radius:6px;white-space:nowrap;line-height:17px" + (ch.disabled ? ";opacity:.5" : "");
      it.textContent = label;
      if (ch.localName === "menu") {
        let a = document.createElementNS(H, "span");
        a.textContent = "›";
        it.append(a);
      }
      box.append(it);
    }
  } else {
    // painel: copia o conteudo como esta
    let inner = document.createXULElement("vbox");
    inner.className = popup.className;
    for (let ch of popup.children) inner.append(ch.cloneNode(true));
    box.append(inner);
  }
  root.append(box);
  popup.hidePopup();
  return box;
}
// destaca uma linha da copia, como se o mouse estivesse em cima
function hi(box, label) {
  box.querySelectorAll("[data-hi]").forEach(x => { x.style.background = ""; x.removeAttribute("data-hi"); });
  let it = [...box.querySelectorAll("[label], menuitem, menu, button")].find(x => (x.getAttribute("label") || x.title || x.textContent || "").includes(label));
  if (it) {
    it.setAttribute("data-hi", "1");
    it.style.background = "color-mix(in srgb, var(--liz-space-color, #a855f7) 35%, transparent)";
    it.style.borderRadius = "6px";
  }
  return it;
}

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
  // quadros de conferencia (so para quem grava ver se saiu certo; nao vao para o Liz)
  let snaps = [], busy = false;
  let tm = setInterval(async () => {
    if (busy || snaps.length >= 8) return;
    busy = true;
    try { snaps.push(await window.browsingContext.currentWindowGlobal.drawSnapshot(null, 0.25, "white")); } catch (e) {}
    busy = false;
  }, 1200);
  try {
    await scene();
  } catch (e) {
    out.push(name + " ERRO " + e);
  }
  clearInterval(tm);
  if (snaps.length) {
    let c = document.createElementNS(H, "canvas");
    c.width = snaps[0].width * 4; c.height = snaps[0].height * Math.ceil(snaps.length / 4);
    let g = c.getContext("2d");
    snaps.forEach((b, i) => g.drawImage(b, (i % 4) * b.width, Math.floor(i / 4) * b.height));
    let d = c.toDataURL("image/png").split(",")[1];
    await IOUtils.write(OUT + name + "-quadros.png", Uint8Array.from(atob(d), ch => ch.charCodeAt(0)));
  }
  await w(500);
  await new Promise(r => { rec.onstop = r; rec.stop(); });
  clean();
  let b = new Blob(ch, { type: "video/webm" });
  await IOUtils.write(OUT + "liz-notes-" + name + ".webm", new Uint8Array(await b.arrayBuffer()));
  out.push(name + "=" + Math.round(b.size / 1024) + "KB");
}
let popupShown = p => new Promise(r => { if (p.state === "open") r(); else p.addEventListener("popupshown", r, { once: true }); setTimeout(r, 1500); });

// um Zen de exemplo (nunca as pastas de ninguem): espaco, pastas com sites publicos e essenciais
let zenSample = {
  spaces: [{ id: "z1", name: "Estudos", theme: null }],
  folders: [
    { id: "f1", name: "Gatos", space: "z1", collapsed: false },
    { id: "f2", name: "Ciência", space: "z1", collapsed: true },
    { id: "f3", name: "Música", space: "z1", collapsed: true },
  ],
  tabs: [
    { id: "e1", url: "https://www.wikipedia.org/", title: "Wikipédia", essential: true, pinned: true },
    { id: "e2", url: "https://www.mozilla.org/pt-BR/", title: "Mozilla", essential: true, pinned: true },
    { id: "t1", url: "https://pt.wikipedia.org/wiki/Gato", title: "Gato – Wikipédia", pinned: true, space: "z1", folder: "f1" },
    { id: "t2", url: "https://pt.wikipedia.org/wiki/Gato-persa", title: "Gato-persa – Wikipédia", pinned: true, space: "z1", folder: "f1" },
    { id: "t3", url: "https://pt.wikipedia.org/wiki/Siam%C3%AAs_(gato)", title: "Siamês – Wikipédia", pinned: true, space: "z1", folder: "f1" },
    { id: "t4", url: "https://pt.wikipedia.org/wiki/Astronomia", title: "Astronomia – Wikipédia", pinned: true, space: "z1", folder: "f2" },
    { id: "t5", url: "https://pt.wikipedia.org/wiki/F%C3%ADsica", title: "Física – Wikipédia", pinned: true, space: "z1", folder: "f2" },
    { id: "t6", url: "https://pt.wikipedia.org/wiki/Samba", title: "Samba – Wikipédia", pinned: true, space: "z1", folder: "f3" },
    { id: "t7", url: "https://pt.wikipedia.org/wiki/Bossa_nova", title: "Bossa nova – Wikipédia", pinned: true, space: "z1", folder: "f3" },
  ],
  source: "arquivo",
};
L.zenProfileFiles = async () => [{ file: "exemplo", time: Date.now() }];
L.zenReadAccount = async () => null;
L.zenRead = async () => JSON.parse(JSON.stringify(zenSample));

// 1. Trazer do Zen: o aviso aparece, um clique traz o espaco, as pastas e os essenciais
await clip("v152-zen", async () => {
  gBrowser.selectedTab = site(); await w(800);
  Services.prefs.clearUserPref("liz.zen.offered");
  Services.prefs.clearUserPref("liz.zen.map");
  await L.offerZen(); await w(2600);
  let btn = [...document.querySelectorAll('[cardid="liz-zen-offer"] button')].find(b => /Trazer/.test(b.textContent));
  if (btn) { btn.style.outline = "2px solid #fff"; await w(700); btn.click(); } else { await L.importFromZen(); }
  await w(2500);
  let sp = L.spaces.find(s => s.name === "Estudos");
  if (sp) { L.switchSpace(sp.id); }
  await w(1500);
  for (let g of gBrowser.tabGroups) { if (g.label === "Ciência") { g.collapsed = false; } }
  await w(2500);
});

// 2. fechar todas as abas do espaco: fica o "+ Nova aba" e o cubo
await clip("v152-ultima", async () => {
  let l = L.spaces; let id = L.newSpaceId(); l.push({ id, name: "Lazer", color: "#22c55e" }); L.spaces = l;
  L.switchSpace(id); await w(600);
  for (let u of ["https://pt.wikipedia.org/wiki/Gato", "https://pt.wikipedia.org/wiki/Cachorro", "https://www.mozilla.org/pt-BR/"]) { open(u, false); await w(500); }
  for (let t of gBrowser.tabs.filter(t => !t.pinned && !t.group && L.spaceOf(t) === id && L.isEmptyTab(t))) gBrowser.removeTab(t, { animate: false });
  await w(2200);
  for (let i = 0; i < 6; i++) {
    let loose = gBrowser.visibleTabs.filter(t => !t.pinned && !t.group && !t.hasAttribute("liz-lone-empty"));
    if (!loose.length) break;
    gBrowser.selectedTab = loose[loose.length - 1]; await w(500);
    document.getElementById("cmd_close").doCommand(); await w(1100);
  }
  await w(3000);
});

// 3. extensoes sempre a mao: o painel abre ate na aba vazia; num site, os 5 botoes numa linha so
await clip("v152-extensoes", async () => {
  await w(800);
  await L.openSitePanel();
  let p = document.getElementById("liz-site-panel"); await popupShown(p); await w(300);
  showPopupCopy(p); await w(2600);
  clean(); await w(300);
  let sp = L.spaces.find(s => s.name === "Estudos") || L.spaces[0];
  L.switchSpace(L.spaces[0].id); await w(600);
  gBrowser.selectedTab = site(); await w(1200);
  await L.openSitePanel();
  await popupShown(p); await w(300);
  let box = showPopupCopy(p); hi(box, "Compartilhar"); await w(2800);
});

stream.getTracks().forEach(t => t.stop());
return out.join("\n");