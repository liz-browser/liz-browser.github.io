/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Recurso "Modo Jogo": quando um jogo esta em tela cheia (o Windows avisa: SHQueryUserNotificationState) ou um
// programa marcado como jogo esta na frente, o Liz congela as abas de fundo (descarrega, elas voltam ao clicar),
// para as animacoes da propria interface e pede ao Gecko para soltar memoria. Abas com som (musica, live) ficam.
// Quando o jogo sai da frente, a interface volta ao normal e um aviso diz quantas abas foram congeladas.
// Olha a cada 4 s, so enquanto ligado; fora do Windows nao faz nada.
"use strict";
LizRecursos.modulos.jogo = {
  start(L, win) {
    if (AppConstants.platform !== "win") {
      return () => {};
    }
    const { ctypes } = ChromeUtils.importESModule("resource://gre/modules/ctypes.sys.mjs");
    let shell, user, kernel, api;
    try {
      shell = ctypes.open("shell32.dll");
      user = ctypes.open("user32.dll");
      kernel = ctypes.open("kernel32.dll");
      const DWORD = ctypes.uint32_t, HANDLE = ctypes.voidptr_t;
      api = {
        quns: shell.declare("SHQueryUserNotificationState", ctypes.winapi_abi, ctypes.int32_t, ctypes.int32_t.ptr),
        fg: user.declare("GetForegroundWindow", ctypes.winapi_abi, HANDLE),
        pidOf: user.declare("GetWindowThreadProcessId", ctypes.winapi_abi, DWORD, HANDLE, DWORD.ptr),
        open: kernel.declare("OpenProcess", ctypes.winapi_abi, HANDLE, DWORD, ctypes.int32_t, DWORD),
        name: kernel.declare("QueryFullProcessImageNameW", ctypes.winapi_abi, ctypes.int32_t, HANDLE, DWORD, ctypes.char16_t.ptr, DWORD.ptr),
        close: kernel.declare("CloseHandle", ctypes.winapi_abi, ctypes.int32_t, HANDLE),
      };
    } catch (e) {
      console.error("Liz: Modo Jogo sem acesso ao Windows", e);
      return () => {};
    }
    const DWORD = ctypes.uint32_t;

    // nome do executavel do programa que esta na frente (ex.: "valorant.exe")
    const frontExe = () => {
      try {
        let h = api.fg();
        if (h.isNull()) {
          return "";
        }
        let pid = new DWORD(0);
        api.pidOf(h, pid.address());
        let ph = api.open(0x1000 /* PROCESS_QUERY_LIMITED_INFORMATION */, 0, pid.value);
        if (ph.isNull()) {
          return "";
        }
        let buf = ctypes.char16_t.array(1024)(), len = new DWORD(1024);
        let ok = api.name(ph, 0, buf, len.address());
        api.close(ph);
        return ok ? buf.readString().split("\\").pop().toLowerCase() : "";
      } catch (e) {
        return "";
      }
    };
    const marked = () => Services.prefs.getStringPref("liz.jogo.lista", "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
    const IGNORE = ["liz.exe", "explorer.exe", "applicationframehost.exe", "searchhost.exe", "shellexperiencehost.exe"];
    const gameNow = () => {
      let exe = frontExe();
      if (IGNORE.includes(exe)) {
        return false;
      }
      if (exe && marked().includes(exe)) {
        return true;
      }
      // 3 = QUNS_RUNNING_D3D_FULL_SCREEN (jogo em tela cheia exclusiva); 2 = QUNS_BUSY (programa em tela cheia)
      let st = new ctypes.int32_t(0);
      try {
        if (api.quns(st.address()) !== 0) {
          return false;
        }
      } catch (e) {
        return false;
      }
      // (o proprio Liz na frente ja saiu acima, entao um video em tela cheia no Liz nao conta)
      return st.value === 3 || st.value === 2;
    };

    const root = win.document.documentElement, gBrowser = win.gBrowser;
    let on = false, frozen = 0, timer = 0;
    const enter = () => {
      on = true;
      frozen = 0;
      root.setAttribute("liz-jogo", "");
      L.stopEmptyCube?.();
      for (let tab of gBrowser.tabs) {
        if (tab.selected || tab.pinned && tab.hasAttribute("pending") || tab.hasAttribute("pending") || tab.soundPlaying || tab.closing) {
          continue;
        }
        try {
          gBrowser.discardBrowser(tab);
          if (tab.hasAttribute("pending")) {
            frozen++;
          }
        } catch (e) {}
      }
      try {
        Cc["@mozilla.org/memory-reporter-manager;1"].getService(Ci.nsIMemoryReporterManager).minimizeMemoryUsage(() => {});
      } catch (e) {}
    };
    const leave = () => {
      on = false;
      root.removeAttribute("liz-jogo");
      L.updateEmptyCube?.();
      if (frozen) {
        L.toast?.(LizRecursos.tx(`Modo Jogo: ${frozen} aba(s) ficaram congeladas e voltam quando você clicar nelas.`,
          `Game Mode: ${frozen} tab(s) were frozen and come back when you click them.`,
          `Modo Juego: ${frozen} pestaña(s) quedaron congeladas y vuelven al hacer clic.`));
      }
    };
    const tick = () => {
      timer = win.setTimeout(tick, 4000);
      let g = gameNow();
      if (g && !on) {
        enter();
      } else if (!g && on) {
        leave();
      }
    };
    timer = win.setTimeout(tick, 4000);

    // "Marcar jogo": a proxima janela que ficar na frente em ate 15 s (que nao seja o Liz) vira jogo
    LizRecursos.jogoMarcar = () => {
      L.toast?.(LizRecursos.tx("Abra o jogo agora: o Liz vai lembrar dele nos próximos 15 segundos.",
        "Switch to the game now: Liz will remember it within 15 seconds.",
        "Abre el juego ahora: Liz lo recordará en los próximos 15 segundos."));
      let t0 = Date.now();
      let look = () => {
        let exe = frontExe();
        if (exe && !IGNORE.includes(exe)) {
          let list = marked();
          if (!list.includes(exe)) {
            list.push(exe);
            Services.prefs.setStringPref("liz.jogo.lista", list.join(","));
          }
          L.toast?.(LizRecursos.tx(`Pronto: ${exe} agora liga o Modo Jogo.`, `Done: ${exe} now turns on Game Mode.`, `Listo: ${exe} ahora activa el Modo Juego.`));
        } else if (Date.now() - t0 < 15000) {
          win.setTimeout(look, 700);
        }
      };
      win.setTimeout(look, 1500);
    };

    return () => {
      win.clearTimeout(timer);
      if (on) {
        on = false;
        root.removeAttribute("liz-jogo");
      }
      delete LizRecursos.jogoMarcar;
      for (let lib of [shell, user, kernel]) {
        try {
          lib?.close();
        } catch (e) {}
      }
    };
  },
};
