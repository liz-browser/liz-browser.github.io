// Grava as previas das funcoes feitas em paralelo (texto, ondevi, maquina, feeds, extdono, volume, aparencia).
// So no build de teste, com perfil de teste e paginas de teste. Troque __HWND__, __OUT__ e __SITE__ (servidor local de teste).
let L = LizBrowser, w = ms => new Promise(r => setTimeout(r, ms));
let OUT = "__OUT__", SITE = "__SITE__";
let ONLY = "__ONLY__".split(",").filter(Boolean);
Services.prefs.setBoolPref("media.navigator.permission.disabled", true);
Services.prefs.setIntPref("ui.prefersReducedMotion", 0);
for (let id of ["texto", "ondevi", "maquina", "feeds", "extdono", "aparencia", "volume"]) Services.prefs.setBoolPref("liz.recurso." + id, true);
let root = document.documentElement;
root.removeAttribute("remotecontrol");
new MutationObserver(() => root.hasAttribute("remotecontrol") && root.removeAttribute("remotecontrol")).observe(root, { attributes: true });
let clean = () => document.querySelectorAll("#liz-corner > *, #liz-intro, .liz-qa-pop").forEach(c => c.remove());
window.resizeTo(1280 + (outerWidth - innerWidth), 800 + (outerHeight - innerHeight)); await w(600);
window.focus();
let open = (u, bg = true) => { let t = gBrowser.addTrustedTab(u, { inBackground: bg }); L.setSpace(t, L.activeSpaceId); return t; };
let site = () => gBrowser.tabs.find(t => /wikipedia\.org\/wiki\/Gato/.test(L.tabUrl(t))) || open("https://pt.wikipedia.org/wiki/Gato", false);
gBrowser.selectedTab = site(); await w(1500);
let tip = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor);
tip.beginInputTransaction(window, () => {});
async function typeKeys(s, ms = 55) {
  for (let ch of s) {
    let ev = new KeyboardEvent("", { key: ch });
    tip.keydown(ev);
    tip.keyup(ev);
    await w(ms);
  }
}
async function inPage(t, code) {
  return new Promise(res => {
    let mm = t.linkedBrowser.messageManager, id = "qa" + Math.random().toString(36).slice(2);
    mm.addMessageListener(id, m => res(m.data), { once: true });
    mm.loadFrameScript("data:," + encodeURIComponent("(async () => { let r; try { r = await (async () => {" + code + "})(); } catch (e) { r = 'ERR ' + e; } sendAsyncMessage('" + id + "', r); })()"), false);
    setTimeout(() => res("timeout"), 8000);
  });
}
// a gravacao da janela nao pega os paineis que abrem por cima (sao janelas separadas no Windows): mostra uma copia
// do painel no mesmo lugar, dentro da janela, so para o video
function showPopupCopy(popup) {
  let r = popup.getOuterScreenRect ? popup.getOuterScreenRect() : null;
  let x = r ? r.left - window.mozInnerScreenX : 200, y = r ? r.top - window.mozInnerScreenY : 80;
  let box = document.createElementNS("http://www.w3.org/1999/xhtml", "div");
  box.className = "liz-qa-pop";
  box.style.cssText = `position:fixed;z-index:2147483646;left:${x}px;top:${y}px;width:${r ? r.width : 320}px;min-height:${r ? r.height : 100}px;` +
    "background:var(--arrowpanel-background,#2b2a33);color:var(--arrowpanel-color,#fbfbfe);border:1px solid var(--arrowpanel-border-color,#555);border-radius:8px;box-shadow:0 8px 24px #0007;overflow:hidden;padding:0";
  let inner = document.createXULElement("vbox");
  inner.id = popup.id;
  inner.className = popup.className;
  for (let ch of popup.children) inner.append(ch.cloneNode(true));
  box.append(inner);
  root.append(box);
  popup.hidePopup();
  return box;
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
  try {
    await scene();
  } catch (e) {
    out.push(name + " ERRO " + e);
  }
  await w(500);
  await new Promise(r => { rec.onstop = r; rec.stop(); });
  clean();
  let b = new Blob(ch, { type: "video/webm" });
  await IOUtils.write(OUT + "liz-1.5-" + name + ".webm", new Uint8Array(await b.arrayBuffer()));
  out.push(name + "=" + Math.round(b.size / 1024) + "KB");
}

// Texto digitado volta: escreve, fecha a aba sem querer, abre de novo e o texto volta
await clip("texto-volta", async () => {
  let t = open(SITE + "msg.html", false); await w(2200);
  await inPage(t, "content.document.getElementById('msg').focus(); return 1;"); await w(400);
  await typeKeys("Adorei a receita! Vou fazer no domingo com a minha avó.");
  await w(1500);
  gBrowser.removeTab(t); await w(1300);
  t = open(SITE + "msg.html", false); await w(2200);
  await inPage(t, "content.document.getElementById('msg').focus(); return 1;"); await w(2600);
  // tira o texto guardado para nao ficar de sobra nos testes
  await inPage(t, "let e = content.document.getElementById('msg'); e.value = ''; e.dispatchEvent(new content.Event('input', { bubbles: true })); return 1;");
  gBrowser.selectedTab = site(); gBrowser.removeTab(t); await w(400);
});

// Onde foi que eu vi isso?: busca por uma palavra da pagina e acha
await clip("onde-vi", async () => {
  let { LizOndeVi: O } = ChromeUtils.importESModule("chrome://branding/content/recursos/ondevi-servico.sys.mjs");
  await O.ler(site().linkedBrowser, L.activeSpaceId).catch(() => {}); await O.gravar(); await w(300);
  LizRecursos.ondeviAbrir(); await w(2800);
  let input = document.querySelector("#liz-library input[type=search], #liz-library input");
  input?.focus(); await w(300);
  await typeKeys("felino domesticado", 90); await w(2500);
  L.closeLibrary(); await w(600);
});

// Voltar espacos no tempo: o painel com os dias guardados
await clip("maquina", async () => {
  LizRecursos.maquinaAbrir(); await w(3500);
  document.querySelectorAll("dialog[open]").forEach(d => d.close()); await w(500);
});

// Pasta que se enche sozinha: o painel de criar
await clip("feeds", async () => {
  LizRecursos.feedsNova(); await w(1500);
  let input = document.querySelector("dialog[open] input");
  let alvo = "github.com/liz-browser/liz-browser.github.io";
  for (let i = 1; input && i <= alvo.length; i++) { input.value = alvo.slice(0, i); input.dispatchEvent(new Event("input", { bubbles: true })); await w(45); }
  await w(2500);
  document.querySelectorAll("dialog[open]").forEach(d => d.close()); await w(500);
});

// Aviso de extensao que mudou de dono: a lista de extensoes e donos
await clip("extdono", async () => {
  LizRecursos.extdonoVer(); await w(3500);
  document.querySelectorAll("dialog[open]").forEach(d => d.close()); await w(500);
});

// Volume por aba
await clip("volume", async () => {
  let t = open(SITE + "som.html", false); await w(2500);
  LizRecursos.volumeAbrir(); await w(1500);
  let p = document.getElementById("liz-vol-popup");
  out.push("vol estado=" + p?.state);
  if (p) {
    let box = showPopupCopy(p);
    let range = box.querySelector("input[type=range], html\\:input");
    for (let v = 100; range && v >= 30; v -= 5) { range.value = v; await w(60); }
  }
  await w(2200);
  gBrowser.selectedTab = site(); gBrowser.removeTab(t); await w(400);
});

// Mudar a cara do site
await clip("aparencia", async () => {
  gBrowser.selectedTab = site(); await w(800);
  LizRecursos.aparenciaAbrir(); await w(1500);
  let p = document.getElementById("liz-aparencia-popup");
  out.push("apar estado=" + p?.state);
  if (p) showPopupCopy(p);
  await w(3000);
});

stream.getTracks().forEach(t => t.stop());
return out.join("\n");
