/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Recurso "Onde foi que eu vi isso?", parte unica do navegador: o indice de busca (SQLite com FTS5, que ja vem no
// Firefox) em liz-ondevi.sqlite no perfil. Nada sai do PC. So entra pagina que esta no historico, e o que sai do
// historico sai daqui tambem. Desligar a funcao apaga o arquivo.
import { LizSensivel } from "chrome://branding/content/recursos/sensivel.sys.mjs";
import { LizTrancados } from "chrome://branding/content/recursos/trancados.sys.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  AsyncShutdown: "resource://gre/modules/AsyncShutdown.sys.mjs",
  PlacesUtils: "resource://gre/modules/PlacesUtils.sys.mjs",
  Sqlite: "resource://gre/modules/Sqlite.sys.mjs",
});
ChromeUtils.defineLazyGetter(lazy, "parado", () => Cc["@mozilla.org/widget/useridleservice;1"].getService(Ci.nsIUserIdleService));

const NOME = "LizOndeVi";
const PARADO = 15; // segundos sem mexer no PC para gravar o que esta na fila
const FILA = 25; // com a fila cheia grava mesmo sem parar
const MAX_LETRAS = 40000; // por pagina
const REPETE = 6 * 36e5; // a mesma pagina so e lida de novo depois de 6 h
const VAZIAS = new Set(("a o e as os um uma de do da dos das em no na nos nas por para pra com sem que se eu foi era onde isso esse essa aquele aquela sobre como mais " +
  "the an of in on at to for and or is was it that this what where with about el la los las un una del y en con por que se lo su").split(" "));

export const LizOndeVi = {
  ligado: false,
  fila: new Map(), // chave + espaco -> { url, chave, espaco, titulo, texto, quando }
  lidas: new Map(), // chave + espaco -> quando foi lida nesta sessao
  trava: Promise.resolve(),

  get arquivo() {
    return PathUtils.join(PathUtils.profileDir, "liz-ondevi.sqlite");
  },
  get limite() {
    return Math.max(5, Services.prefs.getIntPref("liz.ondevi.limiteMB", 100)) * 1048576;
  },
  get nunca() {
    return Services.prefs.getStringPref("liz.ondevi.nunca", "").split(",").filter(Boolean);
  },

  ligar() {
    if (this.ligado) {
      return;
    }
    this.ligado = true;
    ChromeUtils.registerWindowActor(NOME, {
      child: { esModuleURI: "chrome://branding/content/recursos/ondevi-child.sys.mjs" },
      matches: ["http://*/*", "https://*/*"],
      messageManagerGroups: ["browsers"],
      // roda em pagina comum: ler() confere o endereco e o tamanho do que volta
      safeForUntrustedWebProcess: true,
    });
    this.ouvir = evs => this.historico(evs);
    PlacesObservers.addListener(["page-removed", "history-cleared"], this.ouvir);
    lazy.parado.addIdleObserver(this, PARADO);
    this.sumiu ||= ids => this.apagarEspacos(ids);
    LizTrancados.ouvir(this.sumiu);
    this.fim ||= () => this.fechar();
    lazy.AsyncShutdown.profileBeforeChange.addBlocker("Liz: onde foi que eu vi", this.fim);
  },
  async desligar() {
    if (!this.ligado) {
      return;
    }
    this.ligado = false;
    ChromeUtils.unregisterWindowActor(NOME);
    PlacesObservers.removeListener(["page-removed", "history-cleared"], this.ouvir);
    lazy.parado.removeIdleObserver(this, PARADO);
    LizTrancados.parar(this.sumiu);
    lazy.AsyncShutdown.profileBeforeChange.removeBlocker(this.fim);
    this.fila.clear();
    this.lidas.clear();
    await this.vez(() => !this.ligado && this.zerar());
  },
  observe(s, topico) {
    if (topico === "idle") {
      this.gravar();
    }
  },

  // uma operacao no banco de cada vez
  vez(fn) {
    let p = this.trava.then(fn);
    this.trava = p.catch(e => console.error("Liz: onde foi que eu vi", e));
    return p;
  },
  async abrir() {
    if (this.db) {
      return this.db;
    }
    try {
      this.db = await this.montar();
    } catch (e) {
      // arquivo estragado: comeca de novo (o indice se refaz sozinho)
      console.error("Liz: indice refeito", e);
      await this.apagarArquivos();
      this.db = await this.montar();
    }
    return this.db;
  },
  async montar() {
    let db = await lazy.Sqlite.openConnection({ path: this.arquivo, extensions: ["fts5"] });
    try {
      await db.execute("PRAGMA auto_vacuum = INCREMENTAL");
      await db.execute("PRAGMA journal_mode = WAL");
      await db.execute("PRAGMA journal_size_limit = 1048576");
      await db.execute("PRAGMA synchronous = NORMAL");
      await db.execute("PRAGMA secure_delete = ON");
      await db.execute("PRAGMA cache_size = -2048");
      await db.execute("CREATE TABLE IF NOT EXISTS paginas (id INTEGER PRIMARY KEY, chave TEXT NOT NULL, espaco TEXT NOT NULL, url TEXT NOT NULL, site TEXT NOT NULL, quando INTEGER NOT NULL, resumo INTEGER NOT NULL, UNIQUE (chave, espaco))");
      await db.execute("CREATE INDEX IF NOT EXISTS por_quando ON paginas (quando)");
      await db.execute("CREATE VIRTUAL TABLE IF NOT EXISTS busca USING fts5(titulo, texto, tokenize = \"unicode61 remove_diacritics 2\")");
      await db.execute("SELECT count(*) FROM paginas");
      return db;
    } catch (e) {
      await db.close();
      throw e;
    }
  },
  async apagarArquivos() {
    for (let f of ["", "-wal", "-shm", "-journal"]) {
      await IOUtils.remove(this.arquivo + f, { ignoreAbsent: true });
    }
  },
  async zerar() {
    if (this.db) {
      let db = this.db;
      this.db = null;
      await db.close();
    }
    await this.apagarArquivos();
  },
  async fechar() {
    await this.gravar();
    await this.vez(async () => {
      let db = this.db;
      this.db = null;
      await db?.close();
    });
  },

  // ---------------------------------------------------------------- guardar
  site(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch (e) {
      return "";
    }
  },
  podeLer(browser, espaco = "") {
    let url = browser.currentURI?.spec || "";
    if (!this.ligado || !/^https?:/.test(url) || browser.browsingContext?.usePrivateBrowsing || !Services.prefs.getBoolPref("places.history.enabled", true)) {
      return null;
    }
    let chave = LizSensivel.chave(url), site = this.site(url);
    if (LizSensivel.endereco(url) || this.correio(site) || this.nunca.some(s => site === s || site.endsWith("." + s)) || Date.now() - (this.lidas.get(chave + "\n" + espaco) || 0) < REPETE) {
      return null;
    }
    return chave;
  },
  // conversas e e-mails sao particulares: ficam de fora
  correio(site) {
    return /^(mail|webmail|outlook|inbox|messages|web\.whatsapp|web\.telegram)\./.test(site) || /^(outlook\.(live|office|office365)\.com|messenger\.com|proton\.me)$/.test(site) || /^discord\.com$/.test(site);
  },
  async ler(browser, espaco = "") {
    let chave = this.podeLer(browser, espaco);
    if (!chave) {
      return false;
    }
    let r;
    try {
      r = await browser.browsingContext.currentWindowGlobal.getActor(NOME).sendQuery("ler", { max: MAX_LETRAS });
    } catch (e) {
      return false; // a pagina foi embora
    }
    if (!r?.texto || !this.ligado || r.texto.length < 80 || LizSensivel.chave(r.url) !== chave || LizSensivel.chave(browser.currentURI?.spec || "") !== chave) {
      return false;
    }
    if (this.lidas.size > 2000) {
      this.lidas.clear();
    }
    this.lidas.set(chave + "\n" + espaco, Date.now());
    this.fila.set(chave + "\n" + espaco, { url: r.url.replace(/#?:~:.*$/, ""), chave, espaco, titulo: String(r.titulo).slice(0, 300), texto: String(r.texto).slice(0, MAX_LETRAS * 2), quando: Date.now() });
    if (this.fila.size >= FILA) {
      this.gravar();
    }
    return true;
  },
  numero(s) {
    let h = 5381;
    for (let i = 0; i < s.length; i++) {
      h = (h * 33 ^ s.charCodeAt(i)) >>> 0;
    }
    return h;
  },
  gravar() {
    if (!this.fila.size) {
      return this.trava;
    }
    return this.vez(async () => {
      let db = await this.abrir(), itens = [];
      for (let [k, p] of [...this.fila]) {
        // so o que esta mesmo no historico
        let h = await lazy.PlacesUtils.history.fetch(p.url).catch(() => null) || await lazy.PlacesUtils.history.fetch(p.chave).catch(() => null);
        if (h && this.fila.get(k) === p) {
          itens.push(p);
        }
        if (!h) {
          this.fila.delete(k);
          this.lidas.delete(k);
        }
      }
      await db.executeTransaction(async () => {
        for (let p of itens) {
          if (this.fila.get(p.chave + "\n" + p.espaco) !== p) {
            continue; // apagada do historico neste meio tempo
          }
          let resumo = this.numero(p.titulo + "\n" + p.texto);
          let [v] = await db.executeCached("SELECT id, resumo FROM paginas WHERE chave = :c AND espaco = :e", { c: p.chave, e: p.espaco });
          if (v && v.getResultByName("resumo") === resumo) {
            await db.executeCached("UPDATE paginas SET quando = :q, url = :u WHERE id = :id", { q: p.quando, u: p.url, id: v.getResultByName("id") });
            continue;
          }
          if (v) {
            await this.tirar(db, [v.getResultByName("id")]);
          }
          await db.executeCached("INSERT INTO paginas (chave, espaco, url, site, quando, resumo) VALUES (:c, :e, :u, :s, :q, :r)", { c: p.chave, e: p.espaco, u: p.url, s: this.site(p.url), q: p.quando, r: resumo });
          await db.executeCached("INSERT INTO busca (rowid, titulo, texto) VALUES ((SELECT id FROM paginas WHERE chave = :c AND espaco = :e), :t, :x)", { c: p.chave, e: p.espaco, t: p.titulo, x: p.texto });
        }
      });
      // apagada enquanto gravava: sai tambem
      let na = p => this.fila.get(p.chave + "\n" + p.espaco);
      let sumiu = itens.filter(p => !na(p)).map(p => p.chave);
      for (let p of itens) {
        if (na(p) === p) {
          this.fila.delete(p.chave + "\n" + p.espaco);
        }
      }
      if (sumiu.length) {
        await this.tirarOnde(db, "chave IN (SELECT value FROM json_each(:v))", { v: JSON.stringify(sumiu) });
      }
      await this.caber(db);
    });
  },
  async tirar(db, ids) {
    for (let id of ids) {
      await db.executeCached("DELETE FROM busca WHERE rowid = :id", { id });
      await db.executeCached("DELETE FROM paginas WHERE id = :id", { id });
    }
  },
  // apaga sem deixar restos no arquivo: uma a uma quando sao poucas, ou refazendo o indice quando sao muitas
  async tirarOnde(db, onde, params) {
    let ids = (await db.execute("SELECT id FROM paginas WHERE " + onde, params)).map(r => r.getResultByIndex(0));
    if (ids.length) {
      let poucas = ids.length <= 20;
      await db.execute("INSERT INTO busca(busca, rank) VALUES('secure-delete', :v)", { v: poucas ? 1 : 0 });
      await db.executeTransaction(() => this.tirar(db, ids));
      if (poucas) {
        await db.execute("INSERT INTO busca(busca, rank) VALUES('secure-delete', 0)");
      } else {
        await db.execute("INSERT INTO busca(busca) VALUES('optimize')");
      }
      await db.execute("PRAGMA incremental_vacuum");
    }
    return ids.length;
  },
  async tamanho(db) {
    let um = async s => (await db.execute("PRAGMA " + s))[0].getResultByIndex(0);
    return (await um("page_count") - await um("freelist_count")) * await um("page_size");
  },
  // passou do limite: as mais antigas saem, ate sobrar uns 10% de folga (assim isto roda so de vez em quando)
  async caber(db) {
    for (let i = 0; i < 4; i++) {
      let tem = await this.tamanho(db);
      if (tem <= this.limite) {
        break;
      }
      let n = Math.ceil((await db.execute("SELECT count(*) FROM paginas"))[0].getResultByIndex(0) * (1 - this.limite * 0.9 / tem));
      if (!await this.tirarOnde(db, "id IN (SELECT id FROM paginas ORDER BY quando LIMIT :n)", { n: Math.max(n, 21) })) {
        break;
      }
    }
  },

  // ---------------------------------------------------------------- apagar junto com o historico
  historico(evs) {
    let chaves = new Set();
    for (let ev of evs) {
      if (ev.type === "history-cleared") {
        this.apagarTudo();
        return;
      }
      // o Firefox tira visitas velhas sozinho; ai so sai daqui quando a pagina inteira sai do historico
      if (ev.reason === PlacesVisitRemoved.REASON_EXPIRED && ev.isPartialVisistsRemoval) {
        continue;
      }
      chaves.add(LizSensivel.chave(ev.url));
    }
    if (chaves.size) {
      this.esquecer([...chaves]);
    }
  },
  apagarTudo() {
    this.fila.clear();
    this.lidas.clear();
    return this.vez(() => this.zerar());
  },
  esquecer(chaves) {
    for (let m of [this.fila, this.lidas]) {
      for (let k of [...m.keys()]) {
        if (chaves.includes(k.split("\n")[0])) {
          m.delete(k);
        }
      }
    }
    return this.vez(async () => {
      if (this.db || await IOUtils.exists(this.arquivo)) {
        await this.tirarOnde(await this.abrir(), "chave IN (SELECT value FROM json_each(:v))", { v: JSON.stringify(chaves) });
      }
    });
  },
  apagarEspacos(ids) {
    for (let [k, p] of [...this.fila]) {
      if (ids.includes(p.espaco)) {
        this.fila.delete(k);
      }
    }
    return this.vez(async () => {
      if (this.db || await IOUtils.exists(this.arquivo)) {
        await this.tirarOnde(await this.abrir(), "espaco IN (SELECT value FROM json_each(:v))", { v: JSON.stringify(ids) });
      }
    });
  },
  nuncaMais(site) {
    let l = this.nunca;
    if (!l.includes(site)) {
      Services.prefs.setStringPref("liz.ondevi.nunca", [...l, site].join(","));
    }
    for (let [c, p] of this.fila) {
      if (this.site(p.url) === site) {
        this.fila.delete(c);
      }
    }
    return this.vez(async () => this.tirarOnde(await this.abrir(), "site = :s", { s: site }));
  },

  // ---------------------------------------------------------------- buscar
  // "frase exata" entre aspas; as outras palavras valem pelo comeco (recei acha receita); acento nao importa
  consulta(q) {
    let frases = [], resto = q.replace(/"([^"]+)"/g, (m, f) => {
      let p = f.match(/[\p{L}\p{N}\p{M}]+/gu);
      if (p) {
        frases.push(`"${p.join(" ")}"`);
      }
      return " ";
    });
    let todas = resto.match(/[\p{L}\p{N}\p{M}]+/gu) || [];
    let boas = todas.filter(p => !VAZIAS.has(p.toLowerCase()));
    let termos = [...frases, ...(boas.length || frases.length ? boas : todas).map(p => `"${p}"*`)];
    return termos.length ? [termos.join(" AND "), termos.length > 1 ? termos.join(" OR ") : null] : null;
  },
  // fora: espacos trancados agora; nada deles aparece nem e contado
  async buscar(q, desde = 0, fora = []) {
    await this.gravar();
    return this.vez(async () => {
      let db = await this.abrir(), achados = [], vistas = new Set(), f = JSON.stringify(fora);
      let c = q.trim() ? this.consulta(q) : null;
      if (!q.trim()) {
        let rs = await db.executeCached("SELECT p.url, p.site, p.quando, b.titulo, substr(b.texto, 1, 220) FROM paginas p JOIN busca b ON b.rowid = p.id WHERE p.quando >= :d AND p.espaco NOT IN (SELECT value FROM json_each(:f)) ORDER BY p.quando DESC LIMIT 40", { d: desde, f });
        return rs.filter(r => !vistas.has(r.getResultByIndex(0)) && vistas.add(r.getResultByIndex(0))).map(r => ({ url: r.getResultByIndex(0), site: r.getResultByIndex(1), quando: r.getResultByIndex(2), titulo: r.getResultByIndex(3), trecho: r.getResultByIndex(4) }));
      }
      for (let m of c || []) {
        if (!m || achados.length >= 5) {
          break;
        }
        // titulo vale mais que o texto; entre parecidas, a mais recente vem antes
        let rs = await db.executeCached(`SELECT p.chave, p.url, p.site, p.quando, highlight(busca, 0, char(2), char(3)), snippet(busca, 1, char(2), char(3), '…', 28)
          FROM busca JOIN paginas p ON p.id = busca.rowid WHERE busca MATCH :m AND p.quando >= :d AND p.espaco NOT IN (SELECT value FROM json_each(:f))
          ORDER BY bm25(busca, 6.0, 1.0) / (1.0 + (:agora - p.quando) / 2592000000.0 * 0.15) LIMIT 60`, { m, d: desde, f, agora: Date.now() });
        for (let r of rs) {
          // a mesma pagina vista em dois espacos aparece uma vez so
          let c1 = r.getResultByIndex(0);
          if (!vistas.has(c1)) {
            vistas.add(c1);
            achados.push({ url: r.getResultByIndex(1), site: r.getResultByIndex(2), quando: r.getResultByIndex(3), titulo: r.getResultByIndex(4), trecho: r.getResultByIndex(5), parcial: m === c[1] });
          }
        }
      }
      return achados;
    });
  },
  async contar(fora = []) {
    return this.vez(async () => {
      let db = await this.abrir();
      return { paginas: (await db.execute("SELECT count(DISTINCT chave) FROM paginas WHERE espaco NOT IN (SELECT value FROM json_each(:f))", { f: JSON.stringify(fora) }))[0].getResultByIndex(0), bytes: await this.tamanho(db), limite: this.limite };
    });
  },
};
