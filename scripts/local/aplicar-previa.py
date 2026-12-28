# Previa sem compilar: troca liz.js, liz.css e a pagina de novidades dentro do omni.ja do Liz instalado.
# Uso (com o Liz fechado): python aplicar-previa.py
# Com um caminho de omni.ja como argumento, aplica nele (ex.: a versao de teste em obj-liz).
import shutil, zipfile, os, sys
APP = sys.argv[1] if len(sys.argv) > 1 else os.path.expandvars(r"%LOCALAPPDATA%\Programs\Liz Browser Gecko\browser\omni.ja")
BASE = os.path.join(os.path.dirname(__file__), "..", "..", "branding", "liz", "content")
rep = {"chrome/browser/content/branding/" + n: os.path.join(BASE, n) for n in ["liz.js", "liz.css", "liz-notes.js", "liz-notes.html", "liz-notes-print.png", "liz-notes-demo.webm", "liz-cube.js"]}
rep["defaults/preferences/firefox-branding.js"] = os.path.join(BASE, "..", "pref", "firefox-branding.js")
# pagina de senhas: o CSS do Liz (branding/liz/logins) entra no fim do CSS original do Firefox
LOGINS = os.path.join(BASE, "..", "logins")
MARK = b"\n/* liz-logins */\n"
add = {}
for d, _, fs in os.walk(LOGINS):
    for f in fs:
        rel = os.path.relpath(os.path.join(d, f), LOGINS).replace(os.sep, "/")
        add["chrome/browser/content/browser/aboutlogins/" + rel] = open(os.path.join(d, f), "rb").read()
tmp = APP + ".new"
zi = zipfile.ZipFile(APP)
zo = zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED)
for info in zi.infolist():
    if info.filename in rep:
        zo.writestr(info.filename, open(rep[info.filename], "rb").read(), zipfile.ZIP_DEFLATED)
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
