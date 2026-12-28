// Grava os videos curtos da pagina de novidades (cartoes no estilo da pagina de boas-vindas do Zen).
// So no build de teste, com um perfil de teste (nunca o do usuario). Troque 984718 pelo identificador
// da janela de teste e rode com scripts/local/rodar-js.py. Para gravar so alguns: troque  por
// "bandeiras,senhas" (ou deixe vazio para todos). Saida: branding/liz/content/liz-notes-<nome>.webm
let L = LizBrowser, w = ms => new Promise(r => setTimeout(r, ms));
let OUT = "C:\\Users\\Cleyder\\Documents\\liz-gecko\\branding\\liz\\content\\";
let ONLY = "__ONLY__".split(",").filter(Boolean);
let W = "https://pt.wikipedia.org/wiki/";
Services.prefs.setBoolPref("media.navigator.permission.disabled", true);
let root = document.documentElement;
root.removeAttribute("remotecontrol");
let clean = () => document.querySelectorAll("#liz-corner .liz-card, #liz-intro").forEach(c => c.remove());
clean();

// ---------- preparo: espacos, abas, favoritos e senhas de teste ----------
let spaces = [
  { id: "pessoal", name: "Pessoal", color: "#a855f7" },
  { id: "trabalho", name: "Trabalho", color: "#3b82f6" },
  { id: "estudos", name: "Estudos", color: "#22c55e" },
];
if (!L.spaces.some(s => s.id === "trabalho")) {
  L.spaces = spaces;
  L.switchSpace("pessoal");
}
let sel0 = () => { let t = gBrowser.tabs.find(t => !t.pinned && t.linkedBrowser.currentURI.spec.includes("wikipedia")); if (t) gBrowser.selectedTab = t; };
let open = (url, sp) => { let t = gBrowser.addTrustedTab(url, { inBackground: true }); L.setSpace(t, sp); return t; };
if (!gBrowser.tabs.some(t => t.linkedBrowser.currentURI.spec.includes("wikipedia"))) {
  let old = gBrowser.tabs.filter(t => !t.pinned);
  for (let [u, sp] of [["Gato", "pessoal"], ["Lisboa", "pessoal"], ["Rio_de_Janeiro", "pessoal"], ["Planilha_eletrônica", "trabalho"], ["Correio_eletrônico", "trabalho"], ["Fotossíntese", "estudos"], ["Sistema_Solar", "estudos"]]) {
    open(W + u, sp);
  }
  sel0();
  old.forEach(t => gBrowser.removeTab(t));
}
let bmCount = (await PlacesUtils.bookmarks.fetch({ parentGuid: PlacesUtils.bookmarks.toolbarGuid, index: 0 })) ? 1 : 0;
if (!bmCount) {
  for (let [t, u] of [["Wikipédia", "https://pt.wikipedia.org/"], ["Notícias", "https://example.org/"], ["Receitas", "https://example.net/"], ["Música", "https://example.com/m"], ["Jogos", "https://example.com/j"], ["Viagens", "https://example.com/v"], ["Estudos", "https://example.com/e"]]) {
    await PlacesUtils.bookmarks.insert({ parentGuid: PlacesUtils.bookmarks.toolbarGuid, url: u, title: t });
  }
}
if (!(await Services.logins.getAllLogins()).length) {
  for (let [o, u] of [["https://liz.exemplo", "gato.curioso"], ["https://loja.exemplo", "teste@exemplo.com"], ["https://jogos.exemplo", "jogador.teste"], ["https://musica.exemplo", "ouvinte.teste"]]) {
    let li = Cc["@mozilla.org/login-manager/loginInfo;1"].createInstance(Ci.nsILoginInfo);
    li.init(o, o, null, u, "SenhaDeTeste123", "", "");
    await Services.logins.addLoginAsync(li);
  }
}
let sel = s => { let t = gBrowser.tabs.find(t => !t.pinned && t.label.startsWith(s)); if (t) gBrowser.selectedTab = t; return t; };
L.switchSpace("pessoal"); sel("Gato");
await w(6000);

// ---------- gravacao ----------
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

// 1.4.6: cubos das bandeiras em Mais icones
await clip("bandeiras", async () => {
  let tab = gBrowser.addTrustedTab("about:preferences#paneBrowserIcon"); gBrowser.selectedTab = tab;
  let d = null;
  for (let k = 0; k < 40 && !(d = tab.linkedBrowser.contentDocument)?.querySelector("setting-group"); k++) await w(200);
  await w(800);
  let g = d.querySelector('setting-group[groupid="lizBrowserIconFlags"]');
  g?.scrollIntoView({ block: "start", behavior: "smooth" }); await w(1200);
  let items = g ? [...g.querySelectorAll("moz-visual-picker-item")] : [];
  for (let k of ["progress", "trans", "bi", "pan", "enby", "lesbian"]) {
    items.find(i => i.value === k)?.click(); await w(850);
  }
  await w(600);
  sel("Gato"); gBrowser.removeTab(tab);
  L.setLogo("cube");
});

// 1.4.6: barra de favoritos escondida, como no Zen
await clip("favoritos", async () => {
  sel("Rio");
  Services.prefs.setBoolPref("liz.compact", true); await w(1400);
  for (let k = 0; k < 2; k++) {
    root.setAttribute("liz-bm-hold", "true"); await w(1900);
    root.removeAttribute("liz-bm-hold"); await w(1100);
  }
  Services.prefs.setBoolPref("liz.compact", false); await w(900);
});

// 1.4.6: pagina de senhas
await clip("senhas", async () => {
  let tab = gBrowser.addTrustedTab("about:logins"); gBrowser.selectedTab = tab;
  await w(2600);
  // about:logins roda num processo de conteudo: os cliques vao por um script dentro da aba
  tab.linkedBrowser.messageManager.loadFrameScript("data:application/javascript," + encodeURIComponent(`
    let k = 1;
    let go = () => {
      let list = content.document.querySelector("login-list");
      let items = [...(list?.shadowRoot?.querySelectorAll("login-list-item, .list-item, [role=option]") || [])].filter(e => e.offsetHeight);
      items[k]?.click();
      if (++k < 4) content.setTimeout(go, 1300);
    };
    go();
  `), false);
  await w(4200);
  await w(500);
  sel("Gato"); gBrowser.removeTab(tab);
});

// 1.4.6: icone na introducao
await clip("introducao", async () => {
  L.showIntro(); await w(300);
  L._introStep = 4; L.renderIntro(true); await w(1300);
  let box = document.getElementById("liz-intro");
  for (let k of [1, 5, 9, 2]) {
    let b = box?.querySelectorAll(".choices.flags .liz-ch")[k];
    b?.click(); await w(900);
  }
  box?.querySelectorAll(".choices.icons:not(.flags) .liz-ch")[0]?.click(); await w(900);
  document.getElementById("liz-intro")?.remove();
  L.setLogo("cube");
});

// Para comecar: espacos
await clip("espacos", async () => {
  await w(600);
  for (let k = 0; k < 3; k++) { L.stepSpace(1); await w(1500); }
});

// Para comecar: modo compacto
await clip("compacto", async () => {
  sel("Lisboa"); await w(700);
  L.toggleCompact(); await w(2300);
  L.toggleCompact(); await w(1400);
});

// Para comecar: espiada
await clip("espiada", async () => {
  sel("Gato"); await w(800);
  L.openGlance(W + "Leão").catch(() => {}); await w(3600);
  L.closeGlance(); await w(1000);
});

// Para comecar: tela dividida
await clip("dividida", async () => {
  sel("Lisboa"); await w(700);
  L.splitWithNext(); await w(3200);
});

stream.getTracks().forEach(t => t.stop());
return out.join(" | ");

