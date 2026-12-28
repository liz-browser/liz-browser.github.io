# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.
"""Secao "Tema retro" em Configuracoes > Aparencia (logo abaixo de "Cor do Liz").

Usado pelo apply.py (codigo do Firefox) e pelo aplicar-previa.py (omni.ja do Liz instalado).
Grava liz.ui.retro ("" = visual do Liz, "xp", "98", "blocos", "neon", "vidro", "holo", "glitch" ou "y2k") e liz.ui.emptyBg (imagem propria da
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
  ["98", "Windows 98", lizRetroThumb("#008080", "#c0c0c0", "#000080", "#c0c0c0")],
  ["neon", "Partículas", lizRetroThumb("#05030f", "#0b0a1f", "#22d3ee", "#1b1640", "<circle cx='60' cy='30' r='1.6' fill='#22d3ee'/><circle cx='84' cy='22' r='1.2' fill='#f472b6'/><circle cx='100' cy='50' r='1.8' fill='#facc15'/><circle cx='70' cy='60' r='1.3' fill='#a855f7'/><circle cx='108' cy='30' r='1' fill='#34d399'/>")],
  ["blocos", "Blocos", lizRetroThumb("#1f4fb8", "#c0c0c0", "#0000a8", "#c0c0c0", "<rect x='46' y='44' width='64' height='10' fill='#c0c0c0'/><rect x='48' y='46' width='9' height='6' fill='#12a8ff'/><rect x='59' y='46' width='9' height='6' fill='#12a8ff'/><rect x='70' y='46' width='9' height='6' fill='#ffd400'/><rect x='81' y='46' width='9' height='6' fill='#ff4fa0'/><rect x='92' y='46' width='9' height='6' fill='#3cd070'/>")],
  ["vidro", "Vidro", lizRetroThumb("#05060a", "#14161e", "#dfe6ff", "#2a2d38", "<path d='M54 18 Q60 38 96 40 Q60 42 54 64 Q48 42 14 40 Q48 38 54 18Z' transform='translate(18 0)' fill='#e8ecf8'/><path d='M30 70 Q70 20 120 30' stroke='#8fa6ff' stroke-width='1.5' fill='none' opacity='.6'/>")],
  ["holo", "Holo", lizRetroThumb("#000", "#111", "#e4e4e2", "#2a2a2a", "<defs><linearGradient id='h' x1='0' x2='1' y1='0' y2='1'><stop offset='0' stop-color='#b9a2ff'/><stop offset='.4' stop-color='#7cc8ff'/><stop offset='.7' stop-color='#9ff2dc'/><stop offset='1' stop-color='#ff9fd8'/></linearGradient></defs><rect x='56' y='14' width='48' height='7' fill='#e4e4e2'/><g fill='url(#h)'><rect x='66' y='28' width='8' height='8' rx='1.5'/><rect x='76' y='28' width='8' height='8' rx='1.5'/><rect x='86' y='28' width='8' height='8' rx='1.5'/><rect x='66' y='38' width='8' height='8' rx='1.5'/><rect x='76' y='38' width='8' height='8' rx='1.5'/><rect x='86' y='38' width='8' height='8' rx='1.5'/><rect x='66' y='48' width='8' height='8' rx='1.5'/><rect x='76' y='48' width='8' height='8' rx='1.5'/><rect x='86' y='48' width='8' height='8' rx='1.5'/></g>")],
  ["glitch", "Glitch", lizRetroThumb("#040406", "#0a0a12", "#eef0ff", "#2a2540", "<g opacity='.9'><rect x='38' y='14' width='22' height='2' fill='#49ff2e'/><rect x='42' y='24' width='16' height='2' fill='#22e9ff'/><rect x='36' y='50' width='20' height='2' fill='#ff35d8'/><rect x='100' y='20' width='16' height='2' fill='#3a49ff'/><rect x='104' y='44' width='12' height='2' fill='#b9ff4a'/><rect x='98' y='62' width='18' height='2' fill='#8a5cff'/></g><rect x='64' y='12' width='32' height='52' rx='4' fill='#151027' stroke='#cfd6ff' stroke-width='1.2'/><rect x='72' y='30' width='16' height='16' rx='2' fill='#b9a0ff'/>")],
  ["y2k", "Y2K", lizRetroThumb("#0b0a22", "#1b1850", "#c9ccff", "#3a2f7a", "<defs><linearGradient id='y' x1='0' x2='1'><stop offset='0' stop-color='#53b9ff'/><stop offset='.5' stop-color='#8f63ff'/><stop offset='1' stop-color='#ff9ee0'/></linearGradient></defs><rect x='54' y='22' width='50' height='34' rx='5' fill='url(#y)' opacity='.85'/><rect x='58' y='20' width='44' height='32' rx='5' fill='#ffffff30' stroke='#fff' stroke-opacity='.6'/><circle cx='108' cy='14' r='7' fill='#05050f' stroke='#c7b8ff'/><path d='M46 60 L50 66 L46 72 L42 66Z' fill='#e8e4ff'/>")],
];
// tema proprio do perfil: aparece so se existir <perfil>/chrome/liz-neon.js (nao vem no instalador)
try {
  const lizOwn = Services.dirsvc.get("ProfD", Ci.nsIFile);
  lizOwn.append("chrome");
  lizOwn.append("liz-neon.js");
  if (lizOwn.exists()) LIZ_RETRO.push(["neonliz", "Neon", lizRetroThumb("#07030f", "#1d1330", "#e9d2ff", "#4a2a7a", "<rect x='50' y='10' width='60' height='58' rx='4' fill='#110a22' stroke='#c26bff' stroke-width='1.5'/><g fill='#a552ff'><rect x='68' y='26' width='7' height='7' rx='1'/><rect x='77' y='26' width='7' height='7' rx='1'/><rect x='86' y='26' width='7' height='7' rx='1'/><rect x='68' y='35' width='7' height='7' rx='1'/><rect x='77' y='35' width='7' height='7' rx='1'/><rect x='86' y='35' width='7' height='7' rx='1'/><rect x='68' y='44' width='7' height='7' rx='1'/><rect x='77' y='44' width='7' height='7' rx='1'/><rect x='86' y='44' width='7' height='7' rx='1'/></g>")]);
} catch (e) {}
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
      description: "Visual do Windows XP, do Windows 98, de blocos coloridos, de partículas de luz, de vidro, holográfico, glitch ou Y2K. Relevos e barras adaptados do 98.css e do XP.css (licença MIT); fontes dos temas novos sob a licença OFL. Cada um tem claro e escuro, que seguem o do Liz.",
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
