# Code signing policy

*Política de assinatura de código do Liz Browser. Resumo em português no fim.*

> **Status:** Liz Browser releases are **not** code-signed. Liz applied to the SignPath Foundation open source program for free code signing, and the application was not approved (December 2026). Because the installer is unsigned, Windows SmartScreen may warn when you open it (*More info › Run anyway*).

## How to check a download

Every GitHub Release lists SHA-256 checksums (`SHA256SUMS.txt` for Windows and `SHA256SUMS-linux.txt` for Linux). Compare them with the file you downloaded, for example with `Get-FileHash liz-gecko-X.Y.Z-windows-x64-setup.exe` in PowerShell or `sha256sum` on Linux.

## How a release is built

1. The source is the public code in this repository.
2. The build downloads the unmodified Firefox source (the version in [`FIREFOX_VERSION`](FIREFOX_VERSION)) from Mozilla's official archive, applies Liz with [`scripts/apply.py`](scripts/apply.py) and compiles it with Mozilla's own build system (`mach`).
3. Today the Windows installer is built on the maintainer's computer and the Linux archive by the [`Release` workflow](.github/workflows/release.yml) on GitHub Actions.
4. The files are attached to the GitHub Release together with their SHA-256 checksums.

Other ways to get Liz:

- **winget** (`LizBrowser.LizBrowser`, submitted and waiting for approval) downloads the same installer from GitHub Releases and checks its SHA-256.
- **Microsoft Store** (submitted and waiting for approval): the Store package (MSIX) is built on the maintainer's computer from the same source and is signed by Microsoft when the Store distributes it. The Store version is updated by the Microsoft Store, and Liz's own update check is turned off in it.

## Team

Liz Browser is currently maintained by one person. [Members of the liz-browser organization](https://github.com/orgs/liz-browser/people) (today: [@swincley](https://github.com/swincley)) change the source code and review every pull request from outside contributors before it is merged, with multi-factor authentication on GitHub.

## Privacy

Liz Browser has its own [privacy policy](PRIVACY.md). In short: Liz does not collect or sell personal data, and telemetry, data reporting, studies (Normandy), sponsored content and Pocket are turned off. Like any web browser, it connects to the websites you open and to the services you choose to use (search engine, Firefox Account, add-ons). It also checks GitHub for new Liz versions and uses a few Firefox security services (certificate revocation and add-on blocklists). The privacy policy lists every connection and how to turn each one off.

## Install and uninstall

The installer asks before installing and shows where it installs. Liz can be removed at any time from *Windows Settings › Apps › Installed apps › Liz Browser Gecko › Uninstall*, or by running `uninstall\helper.exe` in the install folder. On Linux, delete the folder created by `install.sh` and the `liz-gecko.desktop` launcher in `~/.local/share/applications`.

## Reporting a problem

If you believe a Liz download was not built from this repository or does not match the published checksums, open an [issue](https://github.com/liz-browser/liz-browser.github.io/issues).

---

## Resumo em português

As versões do Liz **não têm assinatura de código**. O Liz pediu a assinatura gratuita do programa de código aberto da SignPath Foundation, e o pedido não foi aprovado (dezembro de 2026). Por isso o Windows pode mostrar o aviso do SmartScreen ao abrir o instalador (*Mais informações › Executar assim mesmo*).

- **Como conferir:** cada Release tem os SHA-256 (`SHA256SUMS.txt` e `SHA256SUMS-linux.txt`). Compare com o arquivo baixado, por exemplo com `Get-FileHash` no PowerShell ou `sha256sum` no Linux.
- **Como é feito:** a partir do código público deste repositório e do código original do Firefox baixado da Mozilla. Hoje o instalador do Windows é compilado no computador do mantenedor e o pacote do Linux pelo GitHub Actions.
- **Outros canais (pedidos enviados e aguardando aprovação):** o winget baixa o mesmo instalador das Releases e confere o SHA-256. O pacote da Microsoft Store é assinado pela própria Microsoft, e é a loja que o atualiza.
- **Equipe:** membros da organização liz-browser mexem no código e revisam pull requests. Hoje é só o [@swincley](https://github.com/swincley), com autenticação em dois fatores.
- **Privacidade:** o Liz não coleta nem vende dados pessoais e vem sem telemetria. Veja a [política de privacidade](PRIVACY.md), com cada conexão que ele faz e como desligar.
- **Desinstalar:** *Configurações do Windows › Aplicativos › Liz Browser Gecko › Desinstalar*.
