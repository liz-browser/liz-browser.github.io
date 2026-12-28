# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.
"""Secao "Bandeiras" em Configuracoes > Aparencia > Mais icones.

Usado pelo apply.py (codigo do Firefox, para compilar) e pelo aplicar-previa.py (omni.ja do Liz
instalado). Os cubos vem do bloco FLAGS do liz.js. Escolher um cubo grava liz.ui.logo (logo da
barra lateral) e, quando o liz.exe ja traz o icone (catalogo do CustomIconManager), troca tambem o
icone da barra de tarefas, area de trabalho e menu Iniciar.
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MARK = "\n// liz-flags-pane\n"


def flags():
    js = open(os.path.join(ROOT, "branding", "liz", "content", "liz.js"), encoding="utf-8").read()
    m = re.search(r"// liz-flags\s*\n\s*FLAGS: (\{.*?\n\s*\}),\s*\n\s*// /liz-flags", js, re.S)
    return json.loads(m.group(1))


JS = r"""
const LIZ_FLAGS = __FLAGS__;
function lizFlagSvg(colors) {
  let r = colors.map((c, k) => `<rect x="${2 + (k % 3) * 21}" y="${2 + Math.floor(k / 3) * 21}" width="18" height="18" rx="4" fill="${c}" stroke="rgba(255,255,255,.25)" stroke-width="1"/>`).join("");
  return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${r}</svg>`);
}
Preferences.addSetting({
  id: "lizBrowserIconFlags",
  deps: ["customIconIdPref"],
  get() {
    let k = Services.prefs.getStringPref("liz.ui.logo", "cube");
    return LIZ_FLAGS[k] ? k : "";
  },
  async set(val) {
    if (lazy.ICON_CATALOG[val]) {
      await lazy.CustomIconManager.apply(val);
    }
    Services.prefs.setStringPref("liz.ui.logo", val);
  },
  setup(emitChange) {
    let o = () => emitChange();
    Services.prefs.addObserver("liz.ui.logo", o);
    return () => Services.prefs.removeObserver("liz.ui.logo", o);
  },
});
SettingGroupManager.registerGroups({
  lizBrowserIconFlags: {
    headingLevel: 2,
    controlAttrs: { label: __TITLE__ },
    items: [
      {
        id: "lizBrowserIconFlags",
        control: "moz-visual-picker",
        controlAttrs: { orientation: "vertical" },
        options: Object.entries(LIZ_FLAGS).map(([k, f]) => ({
          value: k,
          key: k,
          controlAttrs: { class: "browser-icon-item", imagesrc: lizFlagSvg(f.colors), label: f.name },
        })),
      },
    ],
  },
});
"""


def patch_browser_icon(text):
    """Acrescenta a secao no fim do browser-icon.mjs (troca a versao anterior, se houver)."""
    base = text.split(MARK)[0].rstrip("\n") + "\n"
    js = JS.replace("__FLAGS__", json.dumps(flags(), ensure_ascii=False)).replace("__TITLE__", json.dumps("Bandeiras"))
    return base + MARK + js.lstrip("\n")


def patch_preferences(text):
    """A pagina Mais icones passa a mostrar a secao das bandeiras logo abaixo de Normais."""
    if "lizBrowserIconFlags" in text:
        return text
    return text.replace('groupIds: ["browserIconBasic"],', 'groupIds: ["browserIconBasic", "lizBrowserIconFlags"],', 1)
