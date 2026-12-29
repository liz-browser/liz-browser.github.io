/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Recurso "Pasta que se enche sozinha": a parte que busca. Uma so para o Liz inteiro; a tela fica em feeds.js.
// A ideia vem das "Live Folders" do Zen Browser (https://github.com/zen-browser/desktop, MPL-2.0);
// o codigo daqui foi escrito para o Liz.
//
// Cada pasta fala direto com o site dela (RSS/Atom, ou o GitHub publico), sem cookies e sem passar por
// nenhum servidor do Liz. Um relogio so, marcado para a proxima busca; se o site falha, a espera dobra (ate 6 h).
// As novidades entram como abas descarregadas: nada da pagina e baixado ate a pessoa clicar.
// Uma aba ja vista nunca e fechada pelo Liz; so as nao vistas saem quando passam do limite da pasta.
// Configuracao em <perfil>/liz-feeds.json. Cada aba leva "liz-feed" (pasta), "liz-feed-item" e "liz-feed-novo".

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  PlacesUtils: "resource://gre/modules/PlacesUtils.sys.mjs",
  SessionStore: "moz-src:///browser/components/sessionstore/SessionStore.sys.mjs",
  clearTimeout: "resource://gre/modules/Timer.sys.mjs",
  setTimeout: "resource://gre/modules/Timer.sys.mjs",
});

const MINUTO = 60000, HORA = 60 * MINUTO, DIA = 24 * HORA;
const MAX_BYTES = 5 * 1024 * 1024;

const valor = (tab, chave) => {
  try {
    return lazy.SessionStore.getCustomTabValue(tab, chave) || "";
  } catch (e) {
    return "";
  }
};
const marcar = (tab, chave, v) => {
  try {
    if (v) {
      lazy.SessionStore.setCustomTabValue(tab, chave, v);
    } else {
      lazy.SessionStore.deleteCustomTabValue(tab, chave);
    }
  } catch (e) {}
};
// erros com codigo; a frase no idioma da pessoa fica em feeds.js
const erro = codigo => Object.assign(new Error(codigo), { codigo });

const limpo = s => {
  s = String(s || "").trim();
  if (/[<&]/.test(s)) {
    // titulo com HTML dentro ("&lt;b&gt;"): fica so o texto
    s = new DOMParser().parseFromString(s, "text/html").documentElement.textContent;
  }
  return s.replace(/\s+/g, " ").trim().slice(0, 300);
};
const web = (url, base) => {
  let u = URL.parse(url, base);
  return u && /^https?:$/.test(u.protocol) ? u.href : "";
};

export const LizFeeds = {
  janelas: new Set(),
  lista: [],
  _timer: null,
  _carregou: null,
  _buscando: new Set(),
  _vez: 0, // muda quando liga ou desliga: uma busca que terminou depois de desligar nao mexe em nada

  get arquivo() {
    return PathUtils.join(PathUtils.profileDir, "liz-feeds.json");
  },

  // ---------------------------------------------------------------- ligar e desligar
  entrar(win) {
    this.janelas.add(win);
    if (this.janelas.size === 1) {
      this._vez++;
      this._carregou = this._ler();
    }
    let vez = this._vez;
    return this._carregou.then(async () => {
      await lazy.SessionStore.promiseAllWindowsRestored;
      if (vez === this._vez && !win.closed) {
        this.arrumar();
        this._agendar(30000);
      }
    });
  },
  sair(win) {
    if (!this.janelas.delete(win) || this.janelas.size) {
      return;
    }
    this._vez++;
    this._timer?.cancel();
    this._timer = null;
  },
  async _ler() {
    this.lista = [];
    try {
      if (await IOUtils.exists(this.arquivo)) {
        let d = await IOUtils.readJSON(this.arquivo);
        this.lista = (d?.pastas || []).filter(f => f?.id && web(f.url));
      }
    } catch (e) {
      console.error("Liz: liz-feeds.json ilegivel", e);
    }
  },
  _gravar() {
    return IOUtils.writeJSON(this.arquivo, { v: 1, pastas: this.lista }, { tmpPath: this.arquivo + ".tmp" })
      .catch(e => console.error("Liz: liz-feeds.json", e));
  },
  _proxima(f) {
    // cada falha seguida dobra a espera
    return (f.ultima || 0) + Math.min(f.cada * MINUTO * 2 ** (f.falhas || 0), Math.max(6 * HORA, f.cada * MINUTO));
  },
  _agendar(minimo = 5000) {
    this._timer?.cancel();
    this._timer = null;
    let ativos = this.lista.filter(f => !f.semPasta);
    if (!ativos.length || !this.janelas.size) {
      return;
    }
    let ms = Math.max(minimo, Math.min(HORA, Math.min(...ativos.map(f => this._proxima(f))) - Date.now()));
    this._timer = Cc["@mozilla.org/timer;1"].createInstance(Ci.nsITimer);
    this._timer.initWithCallback(() => this._rodada(), ms, Ci.nsITimer.TYPE_ONE_SHOT);
  },
  async _rodada() {
    // sem internet ou com o Modo Jogo ligado: tenta mais tarde
    let jogando = [...this.janelas].some(w => w.document?.documentElement.hasAttribute("liz-jogo"));
    if (Services.io.offline || jogando) {
      this._agendar(5 * MINUTO);
      return;
    }
    this.arrumar();
    for (let f of [...this.lista]) {
      if (!f.semPasta && this._proxima(f) <= Date.now()) {
        await this.atualizar(f);
      }
    }
    this._agendar();
  },

  // ---------------------------------------------------------------- pastas e abas
  achar(f) {
    let porAba = null;
    for (let win of this.janelas) {
      if (win.closed) {
        continue;
      }
      for (let g of win.gBrowser.tabGroups) {
        if (g.id === f.grupo) {
          return g;
        }
        // a pasta pode ter voltado com outro id (maquina do tempo, reabrir pasta): as abas dizem de quem ela e
        porAba ||= g.tabs.some(t => valor(t, "liz-feed") === f.id) ? g : null;
      }
    }
    return porAba;
  },
  daPasta(g) {
    return g && this.lista.find(f => !f.semPasta && this.achar(f) === g);
  },
  // liga cada configuracao a sua pasta e refaz as marcas na barra lateral
  arrumar() {
    let mudou = false;
    for (let f of [...this.lista]) {
      let g = this.achar(f);
      if (!g) {
        // a pasta foi excluida (ou esta numa janela fechada): para de buscar; esquece depois de 7 dias
        if (!f.semPasta) {
          f.semPasta = Date.now();
          mudou = true;
        } else if (Date.now() - f.semPasta > 7 * DIA) {
          this.lista.splice(this.lista.indexOf(f), 1);
          mudou = true;
        }
        continue;
      }
      if (f.semPasta || f.grupo !== g.id) {
        delete f.semPasta;
        f.grupo = g.id;
        mudou = true;
      }
      for (let t of g.tabs) {
        // a aba escondida da pasta vazia tambem leva a marca, para a pasta ser achada depois
        if (g.ownerDocument.defaultView.LizBrowser.isFolderKeeper(t) && valor(t, "liz-feed") !== f.id) {
          marcar(t, "liz-feed", f.id);
        }
        t.toggleAttribute("liz-feed-novo", !!valor(t, "liz-feed-novo"));
        // aba que nunca carregou volta sem icone depois de reiniciar
        if (t.hasAttribute("pending") && !t.getAttribute("image") && valor(t, "liz-feed") === f.id) {
          this._icone(t, f, g.ownerDocument.defaultView.gBrowser);
        }
      }
      this.pintar(g, f);
    }
    if (mudou) {
      this._gravar();
    }
  },
  pintar(g, f) {
    let rotulo = g.querySelector(".tab-group-label-container");
    let n = g.tabs.filter(t => t.hasAttribute("liz-feed-novo")).length;
    g.setAttribute("liz-feed", f.erro ? "erro" : "ok");
    let conta = rotulo?.querySelector(".liz-fd-n");
    let texto = f.erro ? "!" : n > 99 ? "99+" : n ? String(n) : "";
    if (!texto) {
      conta?.remove();
    } else if (rotulo) {
      if (!conta) {
        conta = g.ownerDocument.createElement("span");
        conta.className = "liz-fd-n";
        rotulo.append(conta);
      }
      if (conta.textContent !== texto) {
        conta.textContent = texto;
      }
    }
    g.ownerDocument.defaultView.LizRecursos?.feedsDica?.(g, f);
  },
  despintar(win) {
    for (let g of win.gBrowser?.tabGroups || []) {
      g.removeAttribute("liz-feed");
      g.querySelector(".liz-fd-n")?.remove();
    }
    for (let t of win.gBrowser?.tabs || []) {
      t.removeAttribute("liz-feed-novo");
    }
  },
  visto(tab) {
    if (!tab.hasAttribute("liz-feed-novo")) {
      return;
    }
    tab.removeAttribute("liz-feed-novo");
    marcar(tab, "liz-feed-novo", "");
    let f = this.daPasta(tab.group);
    if (f) {
      this.pintar(tab.group, f);
    }
  },
  // a pessoa tirou a aba da pasta: vira uma aba comum
  soltou(tab) {
    if (!valor(tab, "liz-feed")) {
      return;
    }
    tab.removeAttribute("liz-feed-novo");
    for (let k of ["liz-feed", "liz-feed-item", "liz-feed-novo"]) {
      marcar(tab, k, "");
    }
  },

  criar(win, dados) {
    let L = win.LizBrowser;
    let g = L.newFolder(dados.nome);
    let f = { ...dados, id: "f" + Services.uuid.generateUUID().toString().slice(1, 9), grupo: g.id, vistos: [], ultima: 0 };
    delete f.itens;
    this.lista.push(f);
    this._por(f, g, dados.itens);
    f.ultima = Date.now();
    g.collapsed = false;
    this.arrumar();
    this._gravar();
    this._agendar();
    return f;
  },
  ajustar(f, dados) {
    let outroEndereco = dados.url !== f.url;
    let g = this.achar(f);
    for (let k of ["tipo", "url", "repo", "oque", "site", "nome", "max", "cada"]) {
      f[k] = dados[k];
    }
    if (g) {
      if (outroEndereco) {
        g.label = f.nome;
        f.vistos = [];
      }
      delete f.erro;
      delete f.falhas;
      this._por(f, g, dados.itens);
      f.ultima = Date.now();
      this.pintar(g, f);
    }
    this._gravar();
    this._agendar();
  },
  parar(f) {
    let g = this.achar(f);
    this.lista = this.lista.filter(x => x !== f);
    if (g) {
      g.tabs.forEach(t => this.soltou(t));
      g.removeAttribute("liz-feed");
      g.querySelector(".liz-fd-n")?.remove();
      g.ownerDocument.defaultView.LizRecursos?.feedsDica?.(g, null);
    }
    this._gravar();
    this._agendar();
  },

  async atualizar(f) {
    if (this._buscando.has(f.id)) {
      return;
    }
    this._buscando.add(f.id);
    let vez = this._vez, url = f.url;
    try {
      let itens, falha = "";
      try {
        ({ itens } = await this.buscar(f));
      } catch (e) {
        falha = e.codigo || "rede";
      }
      if (vez !== this._vez || !this.lista.includes(f) || f.url !== url) {
        return;
      }
      f.ultima = Date.now();
      let g = this.achar(f);
      if (falha) {
        // as abas que ja estao na pasta ficam
        f.erro = falha;
        f.falhas = Math.min((f.falhas || 0) + 1, 8);
      } else {
        delete f.erro;
        delete f.falhas;
        if (g) {
          this._por(f, g, itens);
        }
      }
      if (g) {
        this.pintar(g, f);
      }
      this._gravar();
    } finally {
      this._buscando.delete(f.id);
    }
  },
  // poe na pasta o que ainda nao passou por ela
  _por(f, g, itens) {
    let win = g.ownerDocument.defaultView, { gBrowser, LizBrowser: L } = win;
    let esp = L.spaceOf(g.tabs[0]);
    let vistos = new Set(f.vistos);
    let novos = itens.filter(i => !vistos.has(i.id)).slice(0, f.max);
    let fechada = g.collapsed;
    for (let i of novos.toReversed()) {
      // principal nulo: o endereco veio de fora, entao abre como um link de pagina, sem poderes do navegador
      let t = gBrowser.addWebTab(i.url, { inBackground: true, createLazyBrowser: true, skipAnimation: true, lazyTabTitle: i.titulo });
      t._lizRoute = false;
      L.setSpace(t, esp);
      gBrowser.moveTabToExistingGroup(t, g);
      let primeira = g.tabs.find(x => x !== t && !L.isFolderKeeper(x));
      if (primeira) {
        gBrowser.moveTabBefore(t, primeira);
      }
      marcar(t, "liz-feed", f.id);
      marcar(t, "liz-feed-item", i.id);
      marcar(t, "liz-feed-novo", "1");
      t.setAttribute("liz-feed-novo", "");
      if (esp !== L.activeSpaceId) {
        gBrowser.hideTab(t, "liz-space");
      }
      this._icone(t, f, gBrowser);
    }
    if (g.collapsed !== fechada) {
      g.collapsed = fechada;
    }
    f.vistos = [...new Set([...itens.map(i => i.id), ...f.vistos])].slice(0, 500);
    // passou do limite: saem as mais antigas que ninguem abriu
    let naoVistas = g.tabs.filter(t => t.hasAttribute("liz-feed-novo") && valor(t, "liz-feed") === f.id);
    let sobra = naoVistas.slice(f.max).filter(t => !t.selected && !t.multiselected);
    if (sobra.length) {
      gBrowser.removeTabs(sobra, { animate: false, skipPermitUnload: true, skipSessionStore: true });
    }
  },
  async _icone(tab, f, gBrowser) {
    try {
      let fav = await lazy.PlacesUtils.favicons.getFaviconForPage(Services.io.newURI(f.site || f.url));
      let src = fav?.dataURI?.spec || (f.tipo === "github" ? "chrome://branding/content/recursos/feeds-github.svg" : "chrome://branding/content/recursos/feeds.svg");
      if (!tab.closing && !tab.getAttribute("image")) {
        gBrowser.setIcon(tab, src);
      }
    } catch (e) {}
  },

  // ---------------------------------------------------------------- busca
  async _pegar(url, accept) {
    // desiste em 20 s (AbortSignal.timeout nao existe fora de uma janela)
    let corta = new AbortController(), relogio = lazy.setTimeout(() => corta.abort(), 20000);
    try {
      return await this._pegarJa(url, accept, corta.signal);
    } finally {
      lazy.clearTimeout(relogio);
    }
  },
  async _pegarJa(url, accept, signal) {
    let r;
    try {
      r = await fetch(url, { credentials: "omit", cache: "no-cache", redirect: "follow", referrerPolicy: "no-referrer", headers: { Accept: accept }, signal });
    } catch (e) {
      throw erro("rede");
    }
    if (r.status === 429 || (r.status === 403 && r.headers.get("x-ratelimit-remaining") === "0")) {
      throw erro("pausa");
    }
    if (!r.ok) {
      throw erro(r.status === 404 ? "404" : "site");
    }
    if (Number(r.headers.get("content-length")) > MAX_BYTES) {
      throw erro("grande");
    }
    let texto = await r.text().catch(() => {
      throw erro("rede");
    });
    if (texto.length > MAX_BYTES) {
      throw erro("grande");
    }
    return { texto, url: r.url || url };
  },
  // { itens: [{ id, url, titulo }], nome, site } do mais novo para o mais antigo
  async buscar(f) {
    if (f.tipo === "github" && (f.oque === "issues" || f.oque === "pulls")) {
      let { texto } = await this._pegar(f.url, "application/vnd.github+json");
      let d;
      try {
        d = JSON.parse(texto);
      } catch (e) {}
      if (!Array.isArray(d)) {
        throw erro("formato");
      }
      // a lista de "issues" do GitHub traz junto os pull requests
      return { itens: d.filter(x => f.oque === "pulls" || !x.pull_request).map(x => ({ id: String(x.id), url: web(x.html_url), titulo: limpo(`#${x.number} ${x.title}`) })).filter(x => x.url) };
    }
    let r = await this._pegar(f.url, "application/atom+xml, application/rss+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5");
    let d = this.lerFeed(r.texto, r.url);
    if (!d) {
      throw erro("formato");
    }
    return d;
  },
  // null se nao for RSS nem Atom
  lerFeed(texto, base) {
    let doc = new DOMParser().parseFromString(texto.trimStart(), "text/xml");
    let raiz = doc.documentElement;
    if (!["rss", "feed", "RDF"].includes(raiz?.localName)) {
      return null;
    }
    let atom = raiz.localName === "feed";
    let filho = (no, nome) => [...no.children].find(c => c.localName === nome && !/itunes|mrss|media/.test(c.namespaceURI || ""));
    let link = no => {
      if (!atom) {
        let g = filho(no, "guid");
        return [...no.children].find(c => c.localName === "link" && !c.getAttribute("href"))?.textContent.trim() || (g && g.getAttribute("isPermaLink") !== "false" ? g.textContent.trim() : "");
      }
      let ls = [...no.children].filter(c => c.localName === "link");
      return (ls.find(l => (l.getAttribute("rel") || "alternate") === "alternate") || ls[0])?.getAttribute("href") || "";
    };
    let canal = atom ? raiz : [...raiz.children].find(c => c.localName === "channel");
    let itens = [...doc.getElementsByTagNameNS("*", atom ? "entry" : "item")].map(no => {
      let url = web(link(no), base);
      let quando = Date.parse((filho(no, "published") || filho(no, "pubDate") || filho(no, "updated") || filho(no, "date"))?.textContent.trim() || "");
      return { id: (filho(no, atom ? "id" : "guid")?.textContent.trim() || url).slice(0, 400), url, titulo: limpo(filho(no, "title")?.textContent) || url, quando };
    }).filter(i => i.url);
    // alguns sites mandam fora de ordem; sem data em todos, vale a ordem do site
    if (itens.every(i => i.quando)) {
      itens.sort((a, b) => b.quando - a.quando);
    }
    return { itens: itens.map(({ id, url, titulo }) => ({ id, url, titulo })), nome: limpo(canal && filho(canal, "title")?.textContent), site: canal ? web(link(canal), base) : "" };
  },
  // o que a pessoa digitou no GitHub: "dono/projeto" ou o link do projeto
  repoDe(texto) {
    let m = texto.trim().match(/^(?:https?:\/\/)?(?:www\.)?(?:github\.com\/)?([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/?#].*)?$/i);
    return m && !/^github\.com$/i.test(m[1]) ? `${m[1]}/${m[2]}` : "";
  },
  async procurarGithub(repo, oque) {
    let url = oque === "issues" || oque === "pulls"
      ? `https://api.github.com/repos/${repo}/${oque}?state=open&sort=created&direction=desc&per_page=50`
      : `https://github.com/${repo}/${oque}.atom`;
    let f = { tipo: "github", repo, oque, url, site: `https://github.com/${repo}` };
    let { itens } = await this.buscar(f);
    return { ...f, itens, nome: repo.split("/")[1] };
  },
  // aceita o endereco do feed ou do site: na pagina, acha o feed que ela anuncia; senao tenta os lugares de costume
  async procurarSite(texto) {
    texto = texto.trim();
    let url = web(/^https?:\/\//i.test(texto) ? texto : "https://" + texto);
    if (!url || !URL.parse(url).hostname.match(/\.|^localhost$|:/)) {
      throw erro("endereco");
    }
    let tipos = "text/html, application/rss+xml, application/atom+xml, */*;q=0.5";
    let r = await this._pegar(url, tipos).catch(e => {
      // a pessoa nao disse https:// e o site so tem http://
      if (e.codigo === "rede" && !/^https?:/i.test(texto)) {
        return this._pegar("http://" + texto, tipos);
      }
      if (e.codigo === "site") {
        // a pagina inicial recusou, mas o RSS costuma continuar aberto
        return { texto: "", url, recusou: e };
      }
      throw e;
    });
    let achou = (d, u) => ({ tipo: "rss", url: u, itens: d.itens, nome: d.nome || URL.parse(u).hostname.replace(/^www\./, ""), site: d.site || url });
    let d = this.lerFeed(r.texto, r.url);
    if (d) {
      return achou(d, r.url);
    }
    let doc = new DOMParser().parseFromString(r.texto, "text/html");
    let candidatos = [...doc.querySelectorAll('link[rel~="alternate"][href]')].filter(l => /^application\/(rss|atom)\+xml/i.test(l.getAttribute("type") || "")).map(l => web(l.getAttribute("href"), r.url));
    let anunciados = candidatos.filter(Boolean).slice(0, 3);
    for (let u of anunciados.length ? anunciados : ["/feed", "/rss.xml", "/feed.xml", "/atom.xml", "/rss", "/latest.rss"].map(p => web(p, r.url))) {
      try {
        let x = await this._pegar(u, "application/atom+xml, application/rss+xml, */*;q=0.5");
        d = this.lerFeed(x.texto, x.url);
      } catch (e) {
        d = null;
      }
      if (d) {
        return achou(d, u);
      }
    }
    throw r.recusou || erro("semfeed");
  },
};
