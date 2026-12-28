# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.
"""Secao "Tema retro" em Configuracoes > Aparencia (logo abaixo de "Cor do Liz").

Usado pelo apply.py (codigo do Firefox) e pelo aplicar-previa.py (omni.ja do Liz instalado).
Grava liz.ui.retro ("" = visual do Liz, "xp", "2000" ou "98") e liz.ui.emptyBg (imagem propria da
aba vazia, copiada para a pasta do perfil). O claro/escuro de cada tema segue o do Liz. Os temas sao
desenho proprio em CSS (liz.css); a foto do XP e livre (CC0, branding/liz/content/liz-retro-xp.jpg).
"""

MARK = "\n// liz-retro-pane\n"

JS = r"""
function lizRetroThumb(desk, side, title, tab, deskImg) {
  let svg = `<svg xmlns='http://www.w3.org/2000/svg' width='120' height='76'>` +
    `<rect width='120' height='76' rx='6' fill='${desk}'/>` + (deskImg || "") +
    `<rect x='0' y='0' width='34' height='76' rx='6' fill='${side}'/><rect x='28' y='0' width='6' height='76' fill='${side}'/>` +
    `<rect x='4' y='8' width='26' height='7' fill='${title}'/>` +
    `<rect x='4' y='20' width='26' height='6' fill='${tab}' stroke='#0005' stroke-width='.6'/><rect x='4' y='29' width='26' height='6' fill='${tab}' stroke='#0005' stroke-width='.6'/>` +
    `<rect x='.5' y='.5' width='119' height='75' rx='6' fill='none' stroke='#fff' stroke-opacity='.18'/></svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}
const LIZ_RETRO = [
  ["", "Liz (padrão)", lizRetroThumb("#2a2136", "#1b1524", "#a855f7", "#3a2f4a")],
  ["xp", "Windows XP", lizRetroThumb("#4a90e2", "#6f8ee0", "#0058ee", "#3c81f3", "<path d='M34 60 Q70 38 120 54 V76 H34 Z' fill='#4c9a2a'/>")],
  ["2000", "Windows 2000", lizRetroThumb("#3a6ea5", "#d4d0c8", "#0a246a", "#d4d0c8")],
  ["98", "Windows 98", lizRetroThumb("#008080", "#c0c0c0", "#000080", "#c0c0c0")],
  ["neon", "Partículas", lizRetroThumb("#05030f", "#0b0a1f", "#22d3ee", "#1b1640", "<circle cx='60' cy='30' r='1.6' fill='#22d3ee'/><circle cx='84' cy='22' r='1.2' fill='#f472b6'/><circle cx='100' cy='50' r='1.8' fill='#facc15'/><circle cx='70' cy='60' r='1.3' fill='#a855f7'/><circle cx='108' cy='30' r='1' fill='#34d399'/>")],
  ["blocos", "Blocos", lizRetroThumb("#1f4fb8", "#c0c0c0", "#0000a8", "#c0c0c0", "<rect x='46' y='44' width='64' height='10' fill='#c0c0c0'/><rect x='48' y='46' width='9' height='6' fill='#12a8ff'/><rect x='59' y='46' width='9' height='6' fill='#12a8ff'/><rect x='70' y='46' width='9' height='6' fill='#ffd400'/><rect x='81' y='46' width='9' height='6' fill='#ff4fa0'/><rect x='92' y='46' width='9' height='6' fill='#3cd070'/>")],
];
Preferences.addAll([{ id: "liz.ui.retro", type: "string" }]);
Preferences.addSetting({
  id: "liz-retro-chooser",
  pref: "liz.ui.retro",
  get: val => val || "",
  set: val => val,
});
Preferences.addSetting({
  id: "liz-empty-bg-pick",
  onUserClick: async e => {
    e.preventDefault();
    let fp = Cc["@mozilla.org/filepicker;1"].createInstance(Ci.nsIFilePicker);
    fp.init(window.browsingContext, "Imagem da aba vazia", Ci.nsIFilePicker.modeOpen);
    fp.appendFilters(Ci.nsIFilePicker.filterImages);
    let res = await new Promise(r => fp.open(r));
    if (res !== Ci.nsIFilePicker.returnOK || !fp.file) {
      return;
    }
    // copia para a pasta do perfil: a imagem fica so neste PC e nao quebra se o arquivo original sumir
    let ext = (fp.file.leafName.match(/\.[a-z0-9]{2,5}$/i) || [".img"])[0].toLowerCase();
    let dest = PathUtils.join(PathUtils.profileDir, "liz-aba-vazia" + ext);
    await IOUtils.copy(fp.file.path, dest);
    Services.prefs.setStringPref("liz.ui.emptyBg", PathUtils.toFileURI(dest) + "?" + Date.now());
  },
});
Preferences.addSetting({
  id: "liz-empty-bg-clear",
  visible: () => !!Services.prefs.getStringPref("liz.ui.emptyBg", ""),
  setup(emitChange) {
    let o = () => emitChange();
    Services.prefs.addObserver("liz.ui.emptyBg", o);
    return () => Services.prefs.removeObserver("liz.ui.emptyBg", o);
  },
  onUserClick: e => {
    e.preventDefault();
    Services.prefs.clearUserPref("liz.ui.emptyBg");
  },
});
Preferences.addSetting({ id: "liz-empty-bg-group" });
SettingGroupManager.registerGroups({
  lizRetro: {
    headingLevel: 2,
    iconSrc: "chrome://global/skin/icons/highlights.svg",
    controlAttrs: {
      label: "Tema",
      description: "Visual do Windows XP, 2000, 98, de blocos coloridos ou de partículas de luz. Relevos e barras adaptados do 98.css e do XP.css (licença MIT) na barra lateral, nas abas, nos botões e na aba vazia. Cada um tem claro e escuro, que seguem o do Liz.",
    },
    items: [
      {
        id: "liz-retro-chooser",
        control: "moz-visual-picker",
        options: LIZ_RETRO.map(([value, label, img]) => ({ value, key: value || "liz", controlAttrs: { imagesrc: img, label } })),
      },
      {
        id: "liz-empty-bg-group",
        control: "moz-box-group",
        items: [
          {
            id: "liz-empty-bg-pick",
            control: "moz-box-button",
            controlAttrs: { label: "Escolher uma imagem para a aba vazia…", description: "Fica só neste computador." },
          },
          {
            id: "liz-empty-bg-clear",
            control: "moz-box-button",
            controlAttrs: { label: "Tirar a imagem da aba vazia" },
          },
        ],
      },
    ],
  },
});
"""


def patch_appearance(text):
    """Acrescenta a secao no fim do appearance.mjs (troca a versao anterior, se houver)."""
    base = text.split(MARK)[0].rstrip("\n") + "\n"
    return base + MARK + JS.lstrip("\n")


def patch_preferences(text):
    """A pagina Aparencia mostra o Tema logo abaixo da Cor do Liz."""
    if '"lizRetro"' in text:
        return text
    if '"lizColor",' in text:
        return text.replace('"lizColor",', '"lizColor",\n      "lizRetro",', 1)
    return text.replace('      "browserTheme",', '      "lizRetro",\n      "browserTheme",', 1)
