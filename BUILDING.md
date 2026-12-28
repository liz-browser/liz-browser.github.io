# Compilar o Liz / Building Liz

> English: run `scripts/fetch-source.py` → `scripts/apply.py` → `./mach build`. Windows builds run inside MozillaBuild. Details below (in Portuguese).

## Compilar

Precisa de ~40 GB livres, 16 GB de RAM e algumas horas na primeira vez.

```sh
# 1. baixa o Firefox (versão em FIREFOX_VERSION) e a tradução pt-BR (revisão em L10N_REVISION)
python3 scripts/fetch-source.py --dest ../b            # no Windows, acrescente --git-init
# 2. aplica o Liz no código do Firefox e gera o mozconfig
python3 scripts/apply.py --src ../b/firefox --platform linux --l10n-base ../b/l10n   # ou --platform windows
# 3. compila e empacota
cd ../b/firefox
./mach --no-interactive bootstrap --application-choice browser
./mach build
./mach package && ./mach build merge-pt-BR && ./mach build installers-pt-BR
```

- **Windows**: rode tudo no shell do [MozillaBuild](https://firefox-source-docs.mozilla.org/setup/windows_build.html). O instalador sai em `obj-liz/dist/install/sea/`.
- **Linux**: o pacote sai em `obj-liz/dist/`; `scripts/package-linux.sh` junta o atalho e o `install.sh`.
- Depois da primeira compilação, mudanças só em `branding/liz` (JS/CSS) recompilam rápido: `apply.py` de novo e `./mach build faster && ./mach package`.

### Onde mexer

| O quê | Arquivo |
|---|---|
| Toda a interface do Liz (espaços, barra lateral, biblioteca, paleta, atualizador...) | `branding/liz/content/liz.js` |
| Visual | `branding/liz/content/liz.css` |
| Sync de espaços | `branding/liz/content/LizSync.sys.mjs` |
| Ajustes padrão (`liz.*` e do Firefox) | `branding/liz/pref/firefox-branding.js` |
| Página de novidades | `branding/liz/content/liz-notes.html` / `.js` |
| Opções de compilação | `mozconfigs/` |
| Como o Liz entra no código do Firefox | `scripts/apply.py` |

O Liz não mexe no código C++/Rust do Firefox: ele entra como uma marca (`browser/branding/liz`) e um script carregado em cada janela. Isso deixa fácil acompanhar versões novas do Firefox: troque `FIREFOX_VERSION`, rode `apply.py` e teste.

## Lançar uma versão

1. Aumente `VERSION` em `branding/liz/content/liz.js` e escreva a seção da versão no `CHANGELOG.md` e em `liz-notes.js`.
2. Compile o instalador do Windows (`scripts/gerar-instalador.sh`, com os 41 idiomas) e publique a Release `vX.Y.Z` com ele e o `SHA256SUMS.txt`.
3. A tag dispara o GitHub Actions (`.github/workflows/release.yml`), que compila o Linux (cerca de 1 hora) e anexa o `.tar.xz` e o `SHA256SUMS-linux.txt` na mesma Release. O build do Windows no Actions roda só quando chamado à mão.
4. Os Liz instalados encontram a versão nova pelo ajuste `liz.update.repo` (preenchido no build com o nome do repositório).

Se o build no Actions passar do limite de 6 h, defina as variáveis `LIZ_WINDOWS_RUNNER` / `LIZ_LINUX_RUNNER` com um runner maior ou próprio.

## Assinatura de código (Code signing policy)

O Liz pediu assinatura de código gratuita ao programa de código aberto da SignPath Foundation. Quando aprovado: *Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org).* Até lá, o Windows pode mostrar o aviso do SmartScreen ao abrir o instalador (*Mais informações › Executar assim mesmo*).

Só o instalador do Windows compilado pelo GitHub Actions a partir deste repositório é assinado, e cada assinatura é aprovada à mão. Papéis da equipe, regras e privacidade: **[Code signing policy](CODE_SIGNING_POLICY.md)** · **[Política de privacidade](PRIVACY.md)**.
