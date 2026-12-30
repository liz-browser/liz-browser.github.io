// Grava os videos das novidades da 1.5.1 (pagina de novidades e site). So no build de teste, com perfil de teste e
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

// 1. bloqueador: menu do cubo, Biblioteca > Recursos e Extensoes e temas
await clip("v151-bloqueador", async () => {
  gBrowser.selectedTab = site(); await w(600);
  L.openMainMenu(document.getElementById("liz-menu-button"));
  let p = document.getElementById("liz-main-menu"); await popupShown(p); await w(200);
  let mb = document.getElementById("liz-menu-button").getBoundingClientRect();
  let box = showPopupCopy(p, mb.left, mb.bottom + 4); await w(900);
  hi(box, "Bloqueador de anúncios"); await w(2200);
  clean(); await w(300);
  L.openLibrary("recursos"); await w(800);
  let row = document.querySelector(".liz-rec-list .liz-rec-row");
  if (row) row.style.outline = "2px solid color-mix(in srgb, var(--liz-space-color, #a855f7) 80%, transparent)";
  await w(2600);
  L.closeLibrary(); await w(400);
  BrowserAddonUI.openAddonsMgr("addons://list/extension"); await w(3800);
  gBrowser.removeTab(gBrowser.selectedTab); gBrowser.selectedTab = site(); await w(500);
});

// 2. so o dominio na barra de endereco
await clip("v151-dominio", async () => {
  gBrowser.selectedTab = site(); gBrowser.selectedBrowser.focus();
  let ub = document.getElementById("urlbar"); ub.style.outline = "2px solid color-mix(in srgb, var(--liz-space-color, #a855f7) 85%, transparent)"; ub.style.borderRadius = "8px";
  await w(2200);
  gURLBar.focus(); await w(2200);
  gURLBar.blur(); gBrowser.selectedBrowser.focus(); await w(2200);
  ub.style.outline = "";
});

// 3. painel do site com o pincel, e o painel de mudar a cara do site
await clip("v151-painel", async () => {
  gBrowser.selectedTab = site(); await w(500);
  await L.openSitePanel();
  let p = document.getElementById("liz-site-panel"); await popupShown(p); await w(300);
  let box = showPopupCopy(p); await w(1400);
  hi(box, "Mudar a cara"); await w(1800);
  clean(); await w(300);
  if (!LizRecursos.aparenciaAbrir) Services.prefs.setBoolPref("liz.recurso.aparencia", true);
  await w(300);
  LizRecursos.aparenciaAbrir?.();
  let a = document.getElementById("liz-aparencia-popup");
  if (a) { await popupShown(a); await w(300); showPopupCopy(a); }
  await w(3000);
});

// 4. menu do cubo completo
await clip("v151-menu", async () => {
  gBrowser.selectedTab = site(); await w(400);
  L.openMainMenu(document.getElementById("liz-menu-button"));
  let p = document.getElementById("liz-main-menu"); await popupShown(p); await w(200);
  let mb = document.getElementById("liz-menu-button").getBoundingClientRect();
  let box = showPopupCopy(p, mb.left, mb.bottom + 4); await w(800);
  for (let l of ["Nova janela em branco", "Nova janelinha", "Imprimir", "Salvar página", "Traduzir", "Procurar na página", "Zoom", "Mais ferramentas", "Ajuda", "Sair"]) {
    box.querySelectorAll("[style*='background']").forEach(x => { if (x !== box) x.style.background = ""; });
    hi(box, l); await w(550);
  }
  await w(800);
});

// 5. nova aba com o link copiado
await clip("v151-novaaba", async () => {
  gBrowser.selectedTab = site(); await w(400);
  Cc["@mozilla.org/widget/clipboardhelper;1"].getService(Ci.nsIClipboardHelper).copyString("https://www.mozilla.org/pt-BR/");
  await w(600);
  L.openPalette("new"); await w(2800);
  L.runResult(L._pal?.results?.[0]); await w(3500);
  if (/mozilla\.org/.test(L.tabUrl(gBrowser.selectedTab))) gBrowser.removeTab(gBrowser.selectedTab);
  gBrowser.selectedTab = site(); await w(400);
});

// 6. botao direito na barra lateral
await clip("v151-direito", async () => {
  gBrowser.selectedTab = site(); await w(400);
  let menu = document.getElementById("toolbar-context-menu");
  let el = document.getElementById("tabbrowser-arrowscrollbox") || document.getElementById("tabbrowser-tabs");
  let r = el.getBoundingClientRect();
  let ev = new MouseEvent("click", { bubbles: false, button: 2, clientX: r.x + 20, clientY: r.bottom - 20 });
  el.dispatchEvent(ev);
  menu.openPopup(null, "", r.x + 20, r.bottom - 20, true, false, ev);
  await popupShown(menu); await w(200);
  let box = showPopupCopy(menu, r.x + 30, Math.max(40, r.bottom - 470)); await w(900);
  for (let l of ["Nova pasta que se enche", "Tema", "Definir perfil", "Abas à direita"]) {
    box.querySelectorAll("[style*='background']").forEach(x => { if (x !== box) x.style.background = ""; });
    hi(box, l); await w(900);
  }
  await w(800);
});

stream.getTracks().forEach(t => t.stop());
return out.join("\n");
