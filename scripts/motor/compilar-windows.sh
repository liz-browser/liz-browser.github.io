#!/bin/bash
# Compila o instalador do Windows no GitHub Actions, com os 41 idiomas, igual ao scripts/gerar-instalador.sh do PC.
# Roda dentro do MozillaBuild:
#   C:\mozilla-build\start-shell.bat -no-start -defterm -c "/d/a/.../compilar-windows.sh <etapa> <pasta do liz> <pasta de trabalho>"
set -eo pipefail
ETAPA="$1"; LIZ="$(cygpath -u "$2")"; B="$(cygpath -u "$3")"
: "${LIZ_LOCALES:?}" "${VER:?}"
F="$B/firefox"
case "$ETAPA" in
  preparar)
    cd "$LIZ"
    python3 scripts/fetch-source.py --dest "$(cygpath -m "$B")" --git-init --locales "$LIZ_LOCALES"
    python3 scripts/apply.py --src "$(cygpath -m "$F")" --platform windows --l10n-base "$(cygpath -m "$B/l10n")"
    cd "$F"
    ./mach --no-interactive bootstrap --application-choice browser
    ;;
  compilar)
    cd "$F"
    ./mach build
    ;;
  instalador)
    cd "$F"
    ./mach package
    ./mach package-multi-locale --locales $LIZ_LOCALES
    # telas do instalador em portugues, feitas a partir do pacote com todos os idiomas
    ./mach build merge-pt-BR
    OBJ="$F/obj-liz"
    ZIP=$(ls -t "$OBJ"/dist/liz-*.en-US.win64.zip | head -n 1)
    MK=$(ls "$HOME"/.mozbuild/mozmake/mozmake.exe "$(cygpath -u "$USERPROFILE")"/.mozbuild/mozmake/mozmake.exe 2>/dev/null | head -n 1 || true)
    [ -n "$MK" ] || MK=$(command -v mozmake || command -v mozmake.exe)
    cd "$OBJ/browser/installer/windows"
    "$MK" ZIP_IN="$(cygpath -m "$ZIP")" AB_CD=pt-BR REAL_LOCALE_MERGEDIR="$(cygpath -m "$OBJ/browser/locales/merge-dir/pt-BR")" installer
    SETUP=$(ls -t "$OBJ"/dist/install/sea/liz-*.pt-BR.win64.installer.exe "$OBJ"/dist/liz-*.pt-BR.win64.installer.exe 2>/dev/null | head -n 1 || true)
    [ -n "$SETUP" ] || { echo "ERRO: o instalador nao apareceu em $OBJ/dist"; ls "$OBJ/dist"; exit 1; }
    cp "$SETUP" "$LIZ/liz-gecko-$VER-windows-x64-setup.exe"
    ;;
  *) echo "etapa desconhecida: $ETAPA"; exit 2 ;;
esac
