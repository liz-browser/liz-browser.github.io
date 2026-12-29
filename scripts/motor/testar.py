#!/usr/bin/env python3
# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.
"""Testa o pacote final do Liz, do jeito que ele chega nas pessoas. So sai versao se tudo passar.

    python3 scripts/motor/testar.py --novo liz-gecko-1.4.9.1-linux-x86_64.tar.xz \
        --anterior liz-gecko-1.4.9-linux-x86_64.tar.xz --versao 1.4.9.1 --firefox 163.0 --saida relatorio

Parte 1, instalacao nova: abre, barra lateral, espacos, pastas, todos os temas, paginas, configuracoes,
senhas, novidades, video, e fecha e abre de novo.
Parte 2, atualizacao: instala a versao publicada hoje, usa (espaco, pasta, favorito, senha, tema, abas),
e atualiza pelo proprio atualizador do Liz. Confere que nada se perdeu.

Usa so a biblioteca padrao do Python e o Marionette (o controle remoto que ja vem no Firefox).
Funciona no Linux (.tar.xz) e no Windows (instalador .exe).
"""
import argparse
import base64
import functools
import glob
import http.server
import json
import os
import re
import shutil
import signal
import socket
import subprocess
import sys
import tempfile
import threading
import time

WIN = os.name == "nt"
TEMAS = {"": None, "xp": "liz-retro", "98": "liz-retro", "blocos": "liz-retro", "neon": "liz-retro",
         "vidro": "liz-tema", "holo": "liz-tema", "glitch": "liz-tema", "y2k": "liz-tema", "neonliz": "liz-tema"}
# erros do proprio Liz que so querem dizer "sem internet"
REDE = re.compile(r"NetworkError|icone do Essencial|procurar atualizacao no GitHub|NS_ERROR_(UNKNOWN_HOST|NET|CONNECTION|OFFLINE)", re.I)


class Falha(Exception):
    pass


class Marionette:
    def __init__(self, porta, espera=120):
        fim = time.time() + espera
        while True:
            try:
                self.s = socket.create_connection(("127.0.0.1", porta), 5)
                self.s.settimeout(120)
                self.b = b""
                self._ler()
                break
            except (OSError, Falha) as e:
                if time.time() > fim:
                    raise Falha(f"o Liz nao abriu em {espera} s ({e})")
                time.sleep(1)
        self.n = 0
        self.cmd("WebDriver:NewSession", {"capabilities": {"alwaysMatch": {"acceptInsecureCerts": False}}})
        self.cmd("WebDriver:SetTimeouts", {"script": 90000, "pageLoad": 60000})
        self.cmd("Marionette:SetContext", {"value": "chrome"})

    def _ler(self):
        while b":" not in self.b:
            d = self.s.recv(65536)
            if not d:
                raise Falha("o Liz fechou a conexao (travou?)")
            self.b += d
        t, _, resto = self.b.partition(b":")
        t = int(t)
        while len(resto) < t:
            d = self.s.recv(1 << 20)
            if not d:
                raise Falha("o Liz fechou a conexao (travou?)")
            resto += d
        self.b = resto[t:]
        return json.loads(resto[:t])

    def cmd(self, nome, params=None):
        self.n += 1
        m = json.dumps([0, self.n, nome, params or {}]).encode()
        self.s.sendall(str(len(m)).encode() + b":" + m)
        while True:
            r = self._ler()
            if isinstance(r, list) and r[0] == 1 and r[1] == self.n:
                break
        if r[2]:
            raise Falha(f"{r[2].get('error')}: {r[2].get('message')}")
        return r[3]

    def js(self, corpo, *args):
        """Roda codigo (pode usar await) na janela do Liz e devolve o valor do return."""
        script = ("let [args, done] = [Array.from(arguments).slice(0, -1), arguments[arguments.length - 1]];"
                  "(async () => {" + corpo + "})().then(v => done({v}), e => done({e: String(e) + ' ' + (e?.stack || '')}));")
        r = self.cmd("WebDriver:ExecuteAsyncScript", {"script": script, "args": list(args), "sandbox": "system", "newSandbox": False})
        r = r.get("value") or {}
        if r.get("e"):
            raise Falha(r["e"][:600])
        return r.get("v")

    def foto(self, arq):
        r = self.cmd("WebDriver:TakeScreenshot", {"full": False, "hash": False})
        with open(arq, "wb") as f:
            f.write(base64.b64decode(r["value"]))

    def fechar(self):
        try:
            self.cmd("Marionette:Quit", {"flags": ["eForceQuit"]})
        except (Falha, OSError):
            pass
        self.s.close()


ESPERA = """
  const espera = async (fn, oque, ms = 20000) => {
    let fim = Date.now() + ms, r;
    while (Date.now() < fim) { try { r = await fn(); if (r) return r; } catch (e) { r = e; } await new Promise(x => setTimeout(x, 150)); }
    throw new Error("nao aconteceu: " + oque + (r ? " (" + r + ")" : ""));
  };
"""


class Teste:
    def __init__(self, a):
        self.a = a
        self.saida = os.path.abspath(a.saida)
        os.makedirs(self.saida, exist_ok=True)
        self.tmp = os.path.realpath(tempfile.mkdtemp(prefix="liz-teste-"))  # caminho comprido no Windows
        self.res = []
        self.proc = None
        site = os.path.join(self.tmp, "site")
        os.makedirs(site)
        with open(os.path.join(site, "pagina.html"), "w", encoding="utf-8") as f:
            f.write("<!doctype html><meta charset=utf-8><title>Página de teste</title><h1 id=t>Olá, Liz</h1><script>"
                    "localStorage.x='1';document.cookie='c=1';document.title+=' '+[1,2,3].at(-1)</script>")
        self.site = site

        class H(http.server.SimpleHTTPRequestHandler):
            def log_message(self, *x):
                pass
        self.srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=site))
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.base = f"http://127.0.0.1:{self.srv.server_address[1]}"

    # ---------------------------------------------------------------- relatorio
    def item(self, nome, fn):
        t = time.time()
        try:
            det = fn()
            self.res.append((True, nome, str(det or "")))
            print(f"  ok     {nome} {'(' + str(det) + ')' if det else ''} [{time.time() - t:.1f}s]", flush=True)
            return True
        except Exception as e:  # qualquer erro vira item reprovado; os outros continuam
            self.res.append((False, nome, str(e)[:500]))
            print(f"  FALHOU {nome}: {str(e)[:500]}", flush=True)
            return False

    # ---------------------------------------------------------------- instalar, abrir e fechar
    def instalar(self, pacote, nome):
        d = os.path.join(self.tmp, nome)
        if WIN:
            ini = os.path.join(self.tmp, nome + ".ini")
            with open(ini, "w", encoding="utf-8") as f:
                f.write("\r\n".join(["[Install]", f"InstallDirectoryPath={d}", "TaskbarShortcut=false", "DesktopShortcut=false",
                                     "StartMenuShortcuts=false", "MaintenanceService=false", "OptionalExtensions=false", ""]))
            r = subprocess.run([os.path.abspath(pacote), "/INI=" + ini], timeout=600)
            exe = os.path.join(d, "liz.exe")
            if r.returncode or not os.path.exists(exe):
                raise Falha(f"o instalador terminou com {r.returncode} e {'com' if os.path.exists(exe) else 'sem'} liz.exe")
            return exe
        os.makedirs(d)
        subprocess.run(["tar", "-xf", os.path.abspath(pacote), "-C", d], check=True)
        exe = os.path.join(d, "liz", "liz")
        if not os.access(exe, os.X_OK):
            raise Falha("o pacote nao tem liz/liz")
        return exe

    def ambiente(self, casa):
        env = dict(os.environ, MOZ_LEGACY_PROFILES="1", MOZ_MARIONETTE="1", MOZ_REMOTE_ALLOW_SYSTEM_ACCESS="1", MOZ_CRASHREPORTER_DISABLE="1")
        os.makedirs(casa, exist_ok=True)
        if not WIN:
            env.update(HOME=casa, XDG_CONFIG_HOME=os.path.join(casa, ".config"), XDG_CACHE_HOME=os.path.join(casa, ".cache"))
            env.pop("WAYLAND_DISPLAY", None)
        return env

    def abrir(self, exe, casa, perfil):
        os.makedirs(perfil, exist_ok=True)
        uj = os.path.join(perfil, "user.js")
        if not os.path.exists(uj):
            with open(uj, "w", encoding="utf-8") as f:
                # sem isto uma pagina de teste do proprio navegador poderia pedir confirmacao ao fechar
                f.write('user_pref("browser.warnOnQuit", false);\nuser_pref("liz.update.auto", false);\n'
                        f'user_pref("marionette.port", {self.a.porta});\n')
        self.registrar_perfil(casa, perfil)
        log = open(os.path.join(self.saida, "liz.log"), "ab")
        self.proc = subprocess.Popen([exe, "--marionette"] + (["--wait-for-browser"] if WIN else []), env=self.ambiente(casa), stdout=log, stderr=log)
        m = Marionette(self.a.porta)
        m.js(ESPERA + "await espera(() => window.LizBrowser?._ready, 'o Liz terminar de abrir', 60000);")
        return m

    def registrar_perfil(self, casa, perfil):
        """Perfil padrao da pasta de testes: o atualizador reabre o Liz sem dizer qual perfil usar."""
        if WIN:
            # o Windows nao deixa trocar esta pasta por variavel de ambiente: so numa maquina descartavel
            if not os.environ.get("GITHUB_ACTIONS"):
                raise Falha("no Windows este teste troca o perfil padrao do Liz: rode so no GitHub Actions")
            raiz = os.path.join(os.environ["APPDATA"], "Mozilla", "Liz")
        else:
            raiz = None
            for c in (".mozilla/liz", ".liz", ".config/mozilla/liz"):
                if os.path.isdir(os.path.join(casa, c)):
                    raiz = os.path.join(casa, c)
            raiz = raiz or os.path.join(casa, ".mozilla", "liz")
        os.makedirs(raiz, exist_ok=True)
        ini = os.path.join(raiz, "profiles.ini")
        if WIN or not os.path.exists(ini):
            with open(ini, "w", encoding="utf-8") as f:
                f.write(f"[Profile0]\nName=default\nIsRelative=0\nPath={perfil}\nDefault=1\n\n[General]\nStartWithLastProfile=1\nVersion=2\n")

    def fim_processo(self, seg=60):
        fim = time.time() + seg
        while time.time() < fim:
            if self.proc is None or self.proc.poll() is not None:
                return
            time.sleep(.5)
        self.proc.kill()
        raise Falha("o Liz nao fechou sozinho")

    def fechar(self, m):
        m.fechar()
        self.fim_processo()

    # ---------------------------------------------------------------- verificacoes
    def erros_do_liz(self, m):
        lista = m.js("""
          let out = [];
          for (let e of Services.console.getMessageArray()) {
            if (e instanceof Ci.nsIScriptError && !(e.flags & Ci.nsIScriptError.warningFlag) && /branding\\/content\\//.test(e.sourceName || "")) {
              out.push(e.errorMessage + " @ " + e.sourceName + ":" + e.lineNumber);
            }
          }
          let st = Cc["@mozilla.org/consoleAPI-storage;1"]?.getService(Ci.nsIConsoleAPIStorage);
          for (let e of st?.getEvents() || []) {
            let t = (e.arguments || []).map(x => { try { return typeof x === "string" ? x : (x?.message || String(x)); } catch (_) { return "?"; } }).join(" ");
            if (e.level === "error" && /^Liz:/.test(t)) { out.push(t); }
          }
          return [...new Set(out)];""")
        lista = [x for x in lista if not REDE.search(x)]
        if lista:
            raise Falha("; ".join(lista)[:500])

    def versoes(self, m):
        v = m.js("return {liz: LizBrowser.VERSION, ff: Services.appinfo.version, ua: navigator.userAgent, loc: Services.locale.appLocaleAsBCP47}")
        ff = self.a.firefox.replace("esr", "")
        if v["liz"] != self.a.versao:
            raise Falha(f"o Liz diz {v['liz']}, era para ser {self.a.versao}")
        if v["ff"].replace("esr", "") != ff:
            raise Falha(f"o motor diz {v['ff']}, era para ser {ff}")
        if f"Firefox/{ff.split('.')[0]}." not in v["ua"]:
            raise Falha("os sites nao veem o Firefox novo: " + v["ua"])
        if v["loc"] != "pt-BR":
            raise Falha("idioma " + v["loc"])
        return f"Liz {v['liz']}, Firefox {v['ff']}"

    def barra(self, m):
        return m.js(ESPERA + """
          Services.prefs.setBoolPref("liz.onboarded", true);
          document.getElementById("liz-intro")?.remove();
          for (let id of ["liz-space-header", "liz-space-footer", "liz-library-button", "liz-account-switch", "urlbar"]) {
            await espera(() => { let r = document.getElementById(id)?.getBoundingClientRect(); return r && r.width > 4 && r.height > 4; }, "aparecer " + id);
          }
          if (document.documentElement.getAttribute("liz") !== "true") throw new Error("visual do Liz desligado");
          let css = [...document.styleSheets].some(s => /liz\\.css/.test(s.href || ""));
          if (!css) throw new Error("liz.css nao carregou");
          return gBrowser.tabs.filter(t => t.pinned).length + " essenciais";""")

    def espaco_e_pasta(self, m, nome="Teste do motor"):
        return m.js(ESPERA + """
          let L = LizBrowser, id = L.newSpaceId();
          L.spaces = [...L.spaces, { id, name: args[0], color: "#22c55e" }];
          L.switchSpace(id);
          await espera(() => L.activeSpaceId === id, "trocar de espaco");
          let g = L.newFolder("Pasta do teste");
          await espera(() => gBrowser.tabGroups.some(x => x.label === "Pasta do teste"), "criar pasta");
          let outro = L.spaces[0].id;
          L.switchSpace(outro);
          await espera(() => L.activeSpaceId === outro, "voltar de espaco");
          return L.spaces.length + " espacos";""", nome)

    def temas(self, m):
        m.js("window._t0 = gBrowser.selectedTab; let t = gBrowser.addTrustedTab('about:blank'); gBrowser.selectedTab = t; window._tv = t;")
        ruins = []
        # so os temas que este pacote tem (o teste vem do main, que pode ter temas ainda nao lancados)
        tem = m.js("let c = LizBrowser.initRetro.toString(); return args.filter(t => !t || c.includes('\"' + t + '\"'))", *TEMAS)
        if len(tem) < 5:
            raise Falha(f"so achei os temas {tem}")
        for t, attr in ((t, TEMAS[t]) for t in tem):
            try:
                m.js(ESPERA + """
                  Services.prefs.setStringPref("liz.ui.retro", args[0]);
                  let r = document.documentElement;
                  await espera(() => args[1] ? r.getAttribute(args[1]) === args[0] : !r.hasAttribute("liz-retro") && !r.hasAttribute("liz-tema"), "ligar o tema", 5000);
                  let b = await espera(() => document.getElementById("liz-empty-cube"), "cena da aba vazia", 8000);
                  await espera(() => b.childElementCount > 0 && b.getBoundingClientRect().width > 40, "desenhar a cena", 8000);
                """, t, attr)
                m.foto(os.path.join(self.saida, f"tema-{t or 'liz'}.png"))
            except Falha as e:
                ruins.append(f"{t or 'liz'}: {str(e)[:150]}")
        m.js("Services.prefs.clearUserPref('liz.ui.retro'); gBrowser.removeTab(window._tv);")
        if ruins:
            raise Falha("; ".join(ruins))
        return f"{len(tem)} temas"

    def abrir_pagina(self, m, url, condicao, oque, seg=30):
        """Abre numa aba nova e espera a condicao, que roda dentro da propria pagina."""
        m.cmd("Marionette:SetContext", {"value": "content"})
        antiga = m.cmd("WebDriver:GetWindowHandle")["value"]
        try:
            aba = m.cmd("WebDriver:NewWindow", {"type": "tab", "focus": True})["handle"]
            m.cmd("WebDriver:SwitchToWindow", {"handle": aba, "focus": True})
            m.cmd("Marionette:SetContext", {"value": "chrome"})
            m.js("gBrowser.selectedBrowser.loadURI(Services.io.newURI(args[0]), "
                 "{ triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() })", url)
            m.cmd("Marionette:SetContext", {"value": "content"})
            fim, ult = time.time() + seg, None
            while time.time() < fim:
                try:
                    ult = m.cmd("WebDriver:ExecuteScript", {"script": f"return document.readyState === 'complete' && ({condicao})", "args": []})["value"]
                    if ult is True:
                        return None
                except Falha as e:
                    ult = e  # a pagina ainda esta trocando
                time.sleep(.2)
            onde = m.cmd("WebDriver:GetCurrentURL")["value"]
            raise Falha(f"nao aconteceu: {oque} (em {onde}: {ult})")
        finally:
            m.cmd("Marionette:SetContext", {"value": "content"})
            if m.cmd("WebDriver:GetWindowHandle")["value"] != antiga:
                m.cmd("WebDriver:CloseWindow")
            m.cmd("WebDriver:SwitchToWindow", {"handle": antiga, "focus": True})
            m.cmd("Marionette:SetContext", {"value": "chrome"})

    def site_abre(self, m):
        self.abrir_pagina(m, self.base + "/pagina.html", "document.title === 'Página de teste 3' && localStorage.x === '1' && document.cookie === 'c=1'", "abrir uma pagina e rodar o JavaScript dela")
        if self.a.internet:
            self.abrir_pagina(m, "https://www.mozilla.org/robots.txt", "location.protocol === 'https:' && /User-agent/i.test(document.documentElement.textContent)", "abrir um site https")
            self.abrir_pagina(m, "https://example.com/", "document.title === 'Example Domain'", "abrir example.com")
        return "com internet" if self.a.internet else "so local"

    def video(self, m):
        return m.js(ESPERA + """
          let v = document.createElementNS("http://www.w3.org/1999/xhtml", "video");
          v.muted = true;
          let html = await (await fetch("chrome://branding/content/liz-notes.js")).text();
          let nomes = [...html.matchAll(/^ *\\['([a-z0-9-]+)', '/gm)].map(x => x[1]);
          if (!nomes.length) throw new Error("nenhum video nas novidades");
          v.src = `chrome://branding/content/liz-notes-${nomes[0]}.webm`;
          document.documentElement.append(v);
          try { v.play().catch(() => {}); await espera(() => v.currentTime > 0.3 && v.videoWidth > 0, "tocar video"); return v.videoWidth + "x" + v.videoHeight; }
          finally { v.remove(); }""")

    def menus(self, m):
        return m.js(ESPERA + """
          LizBrowser.openSpaceMenu(document.getElementById("liz-space-header"));
          let p = await espera(() => { let x = document.getElementById("liz-space-menu"); return x?.childElementCount && x; }, "abrir o menu do espaco");
          let n = p.childElementCount; p.hidePopup();
          return n + " itens";""")

    # ---------------------------------------------------------------- partes
    def parte_nova(self):
        print("== Instalacao nova", flush=True)
        casa, perfil = os.path.join(self.tmp, "casa-nova"), os.path.join(self.tmp, "perfil-novo")
        guarda = {}
        if not self.item("Instalar o pacote", lambda: guarda.update(exe=self.instalar(self.a.novo, "nova"))):
            return
        if not self.item("Abrir pela primeira vez", lambda: guarda.update(m=self.abrir(guarda["exe"], casa, perfil))):
            return
        m = guarda["m"]
        self.item("Versao do Liz e do motor", lambda: self.versoes(m))
        self.item("Barra lateral do Liz", lambda: self.barra(m))
        self.item("Criar espaco e pasta", lambda: self.espaco_e_pasta(m))
        self.item("Menu do espaco", lambda: self.menus(m))
        self.item("Todos os temas na aba vazia", lambda: self.temas(m))
        self.item("Abrir sites", lambda: self.site_abre(m))
        self.item("Tocar video", lambda: self.video(m))
        self.item("Configuracoes, Aparencia (tema e cor do Liz)", lambda: self.abrir_pagina(
            m, "about:preferences#appearance", "!!document.querySelector('[groupid=lizColor]') && !!document.querySelector('moz-visual-picker')", "aparecer a Cor do Liz"))
        self.item("Pagina de senhas", lambda: self.abrir_pagina(m, "about:logins", "!!document.querySelector('login-list')", "abrir as senhas"))
        self.item("Pagina de novidades", lambda: self.abrir_pagina(
            m, "chrome://branding/content/liz-notes.html", f"document.getElementById('ver').textContent === {json.dumps(self.a.versao)} && document.querySelectorAll('#items li').length > 0", "mostrar as novidades desta versao"))
        self.item("Nenhum erro do Liz", lambda: self.erros_do_liz(m))
        self.item("Tirar foto", lambda: m.foto(os.path.join(self.saida, "instalacao-nova.png")))
        self.item("Fechar", lambda: self.fechar(m))

        def reabrir():
            m2 = self.abrir(guarda["exe"], casa, perfil)
            try:
                m2.js("if (!LizBrowser.spaces.some(s => s.name === 'Teste do motor')) throw new Error('o espaco criado sumiu');")
            finally:
                self.fechar(m2)
        self.item("Abrir de novo com tudo salvo", reabrir)

    def parte_atualizar(self):
        print("== Atualizar por cima da versao publicada", flush=True)
        casa, perfil = os.path.join(self.tmp, "casa-usada"), os.path.join(self.tmp, "perfil-usado")
        guarda = {}
        if not self.item("Instalar a versao publicada hoje", lambda: guarda.update(exe=self.instalar(self.a.anterior, "usada"))):
            return
        if not self.item("Abrir a versao publicada", lambda: guarda.update(m=self.abrir(guarda["exe"], casa, perfil))):
            return
        m = guarda["m"]
        antes = {}

        def usar():
            self.barra(m)
            self.espaco_e_pasta(m, "Espaço antigo")
            antes.update(m.js(ESPERA + """
              Services.prefs.setStringPref("liz.ui.retro", "vidro");
              Services.prefs.setStringPref("liz.ui.color", "#22c55e");
              await PlacesUtils.bookmarks.insert({ parentGuid: PlacesUtils.bookmarks.unfiledGuid, title: "Favorito antigo", url: "https://example.com/antigo" });
              await PlacesUtils.history.insert({ url: "https://example.com/historico", visits: [{ date: new Date() }] });
              let li = Cc["@mozilla.org/login-manager/loginInfo;1"].createInstance(Ci.nsILoginInfo);
              li.init("https://example.com", "https://example.com", null, "pessoa", "senha-antiga", "", "");
              await Services.logins.addLoginAsync(li);
              Services.cookies.add("example.com", "/", "antigo", "1", true, false, false, Date.now() + 864e5, {}, Ci.nsICookie.SAMESITE_LAX, Ci.nsICookie.SCHEME_HTTPS);
              let t = gBrowser.addTrustedTab(args[0]); gBrowser.selectedTab = t;
              await espera(() => t.linkedBrowser.contentTitle === "Página de teste 3", "abrir a pagina");
              await new Promise(r => setTimeout(r, 1500));
              return { ff: Services.appinfo.version, liz: LizBrowser.VERSION, espacos: LizBrowser.spaces.length, dir: PathUtils.profileDir };
            """, self.base + "/pagina.html"))
            return f"Liz {antes['liz']}, Firefox {antes['ff']}"
        if not self.item("Usar: espaco, pasta, tema, favorito, senha, abas", usar):
            return

        def atualizar():
            # o arquivo chega pela rede, como na casa das pessoas; quem instala e o atualizador da versao antiga
            nome = "liz-gecko-novo-windows-x64-setup.exe" if WIN else "liz-gecko-novo-linux-x86_64.tar.xz"
            shutil.copyfile(self.a.novo, os.path.join(self.site, nome))
            ok = m.js("return LizBrowser.versionNewer(args[0], LizBrowser.VERSION)", self.a.versao)
            if not ok:
                raise Falha(f"o Liz {antes['liz']} nao acha que {self.a.versao} e mais nova: ninguem receberia o aviso")
            try:
                m.cmd("WebDriver:ExecuteScript", {"script": "window.setTimeout(() => LizBrowser.applyUpdate(arguments[0]), 200)",
                                                  "args": [{"ver": self.a.versao, "url": f"{self.base}/{nome}", "remote": True}], "sandbox": "system"})
            except Falha:
                pass
            self.fim_processo(180)
            m.s.close()
            guarda["m2"] = Marionette(self.a.porta, 300)
            guarda["m2"].js(ESPERA + "await espera(() => window.LizBrowser?._ready, 'o Liz novo terminar de abrir', 90000);")
        if not self.item("Baixar, instalar e reabrir pelo atualizador do Liz", atualizar):
            for f in glob.glob(os.path.join(tempfile.gettempdir(), "**", "atualizar.log"), recursive=True):
                shutil.copy(f, self.saida)
            return
        m2 = guarda["m2"]
        self.item("Ficou na versao nova", lambda: self.versoes(m2))

        def conferir():
            f = m2.js(ESPERA + """
              let falta = [];
              if (PathUtils.profileDir !== args[0].dir) falta.push("abriu outro perfil: " + PathUtils.profileDir);
              if (LizBrowser.spaces.length !== args[0].espacos || !LizBrowser.spaces.some(s => s.name === "Espaço antigo")) falta.push("espacos");
              if (Services.prefs.getStringPref("liz.ui.retro", "") !== "vidro") falta.push("tema");
              if (Services.prefs.getStringPref("liz.ui.color", "") !== "#22c55e") falta.push("cor");
              if (!(await PlacesUtils.bookmarks.fetch({ url: "https://example.com/antigo" }))) falta.push("favorito");
              if (!(await PlacesUtils.history.fetch("https://example.com/historico"))) falta.push("historico");
              let ls = await Services.logins.searchLoginsAsync({ origin: "https://example.com" });
              if (ls[0]?.password !== "senha-antiga") falta.push("senha");
              if (!Services.cookies.getCookiesFromHost("example.com", {}).some(c => c.name === "antigo")) falta.push("cookie");
              await espera(() => gBrowser.tabGroups.some(g => g.label === "Pasta do teste"), "x").catch(() => falta.push("pasta"));
              await espera(() => gBrowser.tabs.some(t => /pagina\\.html/.test(LizBrowser.tabUrl(t))), "x").catch(() => falta.push("aba aberta"));
              return falta;
            """, antes)
            if f:
                raise Falha("sumiu ou mudou: " + ", ".join(f))
        self.item("Espacos, pasta, tema, favorito, historico, senha, cookie e abas continuam", conferir)
        self.item("Barra lateral depois de atualizar", lambda: self.barra(m2))
        self.item("Nenhum erro do Liz depois de atualizar", lambda: self.erros_do_liz(m2))
        self.item("Tirar foto depois de atualizar", lambda: m2.foto(os.path.join(self.saida, "depois-de-atualizar.png")))
        if WIN:
            self.item("Uma entrada so em Aplicativos instalados", self.entradas_windows)
        self.item("Fechar depois de atualizar", m2.fechar)

    def entradas_windows(self):
        import winreg
        achou = []
        for raiz in (winreg.HKEY_CURRENT_USER, winreg.HKEY_LOCAL_MACHINE):
            try:
                k = winreg.OpenKey(raiz, r"Software\Microsoft\Windows\CurrentVersion\Uninstall")
            except OSError:
                continue
            for i in range(winreg.QueryInfoKey(k)[0]):
                s = winreg.EnumKey(k, i)
                try:
                    loc = winreg.QueryValueEx(winreg.OpenKey(k, s), "InstallLocation")[0]
                except OSError:
                    continue
                if os.path.normcase(loc.rstrip("\\")) == os.path.normcase(os.path.join(self.tmp, "usada")):
                    achou.append(s)
        if len(achou) != 1:
            raise Falha(f"{len(achou)} entradas: {achou}")
        return achou[0]

    def rodar(self):
        try:
            if self.a.parte != "atualizar":
                self.parte_nova()
            if self.a.parte != "nova":
                self.parte_atualizar()
        finally:
            if self.proc and self.proc.poll() is None:
                self.proc.kill()
            if WIN:
                subprocess.run(["taskkill", "/F", "/IM", "liz.exe"], check=False, capture_output=True)
            else:  # o Liz reaberto pelo atualizador nao e filho deste processo
                subprocess.run(["pkill", "-9", "-f", self.tmp], check=False)
        ruins = [r for r in self.res if not r[0]]
        # minimo de itens de uma rodada inteira: rodada que parou no meio nunca passa
        completo = len(self.res) >= {"nova": 14, "atualizar": 10, "tudo": 24}[self.a.parte]
        with open(os.path.join(self.saida, "resumo.md"), "w", encoding="utf-8") as f:
            f.write(f"### {'Windows' if WIN else 'Linux'}: {len(self.res) - len(ruins)} de {len(self.res)} testes passaram\n\n")
            for ok, nome, det in self.res:
                f.write(f"- {'✅' if ok else '❌'} {nome}{': ' + det if det else ''}\n")
        print(f"{len(self.res) - len(ruins)} de {len(self.res)} passaram", flush=True)
        shutil.rmtree(self.tmp, ignore_errors=True)
        return 0 if completo and not ruins else 1


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--novo", required=True, help="pacote novo (.tar.xz ou instalador .exe)")
    ap.add_argument("--anterior", required=True, help="pacote da versao publicada hoje")
    ap.add_argument("--versao", required=True)
    ap.add_argument("--firefox", required=True)
    ap.add_argument("--parte", choices=["tudo", "nova", "atualizar"], default="tudo")
    ap.add_argument("--porta", type=int, default=2828)
    ap.add_argument("--saida", default="relatorio")
    ap.add_argument("--sem-internet", dest="internet", action="store_false")
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.exit(Teste(ap.parse_args()).rodar())
