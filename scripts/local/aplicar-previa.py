# Previa sem compilar: troca liz.js, liz.css e a pagina de novidades dentro do omni.ja do Liz instalado.
# Uso (com o Liz fechado): python aplicar-previa.py
# Com um caminho de omni.ja como argumento, aplica nele (ex.: a versao de teste em obj-liz).
import shutil, zipfile, os, sys
APP = sys.argv[1] if len(sys.argv) > 1 else os.path.expandvars(r"%LOCALAPPDATA%\Programs\Liz Browser Gecko\browser\omni.ja")
BASE = os.path.join(os.path.dirname(__file__), "..", "..", "branding", "liz", "content")
rep = {"chrome/browser/content/branding/" + n: os.path.join(BASE, n) for n in ["liz.js", "liz.css", "liz-notes.js", "liz-notes.html", "liz-notes-print.png", "liz-cube.js", "liz-temas.js", "liz-recursos.js", "liz-retro-xp.jpg"] + [n for n in os.listdir(BASE) if n.startswith("liz-notes-") and n.endswith((".webm", ".jpg"))]}
# temas novos: texturas e fontes em temas/
for d, _, fs in [w for sub in ("temas", "recursos") for w in os.walk(os.path.join(BASE, sub))]:
    for f in fs:
        rel = os.path.relpath(os.path.join(d, f), BASE).replace(os.sep, "/")
        rep["chrome/browser/content/branding/" + rel] = os.path.join(d, f)
rep["defaults/preferences/firefox-branding.js"] = os.path.join(BASE, "..", "pref", "firefox-branding.js")
# pagina de senhas: o CSS do Liz (branding/liz/logins) entra no fim do CSS original do Firefox
LOGINS = os.path.join(BASE, "..", "logins")
MARK = b"\n/* liz-logins */\n"
add = {}
for d, _, fs in os.walk(LOGINS):
    for f in fs:
        rel = os.path.relpath(os.path.join(d, f), LOGINS).replace(os.sep, "/")
        add["chrome/browser/content/browser/aboutlogins/" + rel] = open(os.path.join(d, f), "rb").read()
# secao Bandeiras em Configuracoes > Aparencia > Mais icones
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import liz_flags_pane
import liz_retro_pane
PATCH = {
    "chrome/browser/content/browser/preferences/config/browser-icon.mjs": liz_flags_pane.patch_browser_icon,
    "chrome/browser/content/browser/preferences/config/appearance.mjs": liz_retro_pane.patch_appearance,
    "chrome/browser/content/browser/preferences/preferences.js": lambda t: liz_retro_pane.patch_preferences(liz_flags_pane.patch_preferences(t)),
}
tmp = APP + ".new"
zi = zipfile.ZipFile(APP)
zo = zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED)
for info in zi.infolist():
    if info.filename in rep:
        zo.writestr(info.filename, open(rep[info.filename], "rb").read(), zipfile.ZIP_DEFLATED)
    elif info.filename in PATCH:
        zo.writestr(info.filename, PATCH[info.filename](zi.read(info.filename).decode("utf-8")).encode("utf-8"), zipfile.ZIP_DEFLATED)
    elif info.filename in add:
        orig = zi.read(info.filename).split(MARK)[0]
        zo.writestr(info.filename, orig + MARK + add[info.filename], zipfile.ZIP_DEFLATED)
    else:
        zo.writestr(info, zi.read(info.filename))
# arquivos novos (que ainda nao existem no omni.ja) entram tambem
for name in set(rep) - set(zi.namelist()):
    zo.writestr(name, open(rep[name], "rb").read(), zipfile.ZIP_DEFLATED)
zi.close()
zo.close()
shutil.move(tmp, APP)
cache = os.path.expandvars(r"%LOCALAPPDATA%\Mozilla\Liz\Profiles\i7sqfyhh.default-default\startupCache")
if len(sys.argv) == 1:
    shutil.rmtree(cache, ignore_errors=True)
print("previa aplicada")
