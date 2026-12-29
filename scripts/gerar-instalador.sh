#!/bin/bash
# Recompila a parte do Liz (marca, JS, CSS), embute os idiomas (os mesmos 41 do Zen), gera o instalador
# com as telas em portugues e publica em dist\ para o atualizador automatico:
# liz-gecko-setup.exe + liz-gecko-versao.txt (escrito por ultimo).
# Os idiomas vem de C:\mozilla-source\l10n (firefox-l10n com sparse checkout destas pastas).
set -e
G="$(cd "$(dirname "$0")/.." && pwd)"
LOCALES="ar bg bs ca cs cy da de el en-GB es-ES et fa fi fr ga-IE he hu id is it ja ko lt nb-NO nl nn-NO pl pt-BR pt-PT ro ru sk sv-SE th tr uk vi zh-CN zh-TW"
OBJ=/c/mozilla-source/firefox/obj-liz
# a versao e lida antes de compilar (o liz.js pode mudar enquanto compila)
VER=$(grep -o 'VERSION: "[0-9.]*"' $G/branding/liz/content/liz.js | grep -o '[0-9.]*')
# versao do motor (Firefox) usada no nome do pacote: vem do FIREFOX_VERSION, nao fica fixa aqui
FXV=$(tr -d '[:space:]' < $G/FIREFOX_VERSION)
mb() { powershell -NoProfile -ExecutionPolicy Bypass -File C:/mozilla-source/mb.ps1 -Cmd "$1" | tee /c/mozilla-source/inst.log | tail -1; grep -q "EXIT=0" /c/mozilla-source/inst.log || iconv -f utf-16 -t utf-8 /c/mozilla-source/inst.log | grep -q "EXIT=0"; }
# o repack.sh esconde a saida do aplicar.ps1: roda antes aqui para parar se ele falhar
powershell -NoProfile -ExecutionPolicy Bypass -File "$(cygpath -w "$G/scripts/aplicar.ps1")" > /c/mozilla-source/aplicar.log 2>&1 || { echo "aplicar.ps1 falhou (veja C:/mozilla-source/aplicar.log)"; exit 1; }
# extensoes que ja vem com o Liz (o "build faster" nao le moz.build novo)
mkdir -p $OBJ/dist/bin/distribution
rm -rf $OBJ/dist/bin/distribution/extensions
cp -f $G/branding/liz/distribution/liz.txt $OBJ/dist/bin/distribution/
bash /c/mozilla-source/repack.sh
# icones das bandeiras dentro do liz.exe (o build local nao recompila o exe)
/c/mozilla-build/python3/python.exe -I $G/scripts/local/icones-exe.py "$(cygpath -w $OBJ/dist/bin/liz.exe)"
# pacote com todos os idiomas (o padrao continua pt-BR pelo intl.locale.requested)
mb "cd /c/mozilla-source/firefox && ./mach package-multi-locale --locales $LOCALES > /c/mozilla-source/multi.log 2>&1; echo EXIT=\$?"
# instalador em portugues feito a partir desse pacote
mb "cd $OBJ/browser/installer/windows && /c/Users/Cleyder/.mozbuild/mozmake/mozmake.exe ZIP_IN=$OBJ/dist/liz-$FXV.en-US.win64.zip AB_CD=pt-BR REAL_LOCALE_MERGEDIR=$OBJ/browser/locales/merge-dir/pt-BR installer > /c/mozilla-source/inst-multi.log 2>&1; echo EXIT=\$?"
cp $OBJ/dist/liz-*.pt-BR.win64.installer.exe "$G/dist/liz-gecko-setup.exe.tmp"
mv -f "$G/dist/liz-gecko-setup.exe.tmp" "$G/dist/liz-gecko-setup.exe"
printf '%s' "$VER" > "$G/dist/liz-gecko-versao.txt"
echo "Instalador $VER pronto em $G/dist"
