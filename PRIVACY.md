# Privacy policy

*Política de privacidade do Liz Browser. Resumo em português no fim.*

Last updated: 29 December 2026.

Liz Browser (Liz Browser Gecko) is a free, open source web browser built on Mozilla Firefox. The Liz project does not run any server that receives data from the browser, does not collect personal data and does not sell or share data with anyone.

## What Liz turns off

Compared with Firefox, Liz ships with these turned off by default: telemetry and data reporting (`toolkit.telemetry.*`, `datareporting.*`), studies and experiments (Normandy, Shield), automatic crash report submission, sponsored tiles and suggestions, Firefox Suggest data, Pocket and the local AI features. You can review every default in [`branding/liz/pref/firefox-branding.js`](branding/liz/pref/firefox-branding.js).

## Connections Liz can make

| Connection | When | Data sent | How to turn it off |
|---|---|---|---|
| Websites you visit | When you open a page | What any browser sends (address, cookies of that site, IP address) | Not applicable |
| Your search engine (Google by default) | When you search from the address bar | Your search text; search suggestions while typing | *Settings › Search* (change engine or turn off suggestions) |
| GitHub (`api.github.com`, `github.com`) | Update check at start-up and when you click *Check for updates* | A normal web request: no account, cookies or browsing data | `about:config` → `liz.update.auto` = `false` |
| Mozilla Accounts and Firefox Sync | Only if you sign in to a Firefox Account | Your account data and, encrypted end-to-end, the items you choose to sync (including Liz spaces) | Do not sign in, or sign out in *Settings › Sync* |
| Mozilla Remote Settings and add-on blocklist | In the background, as in Firefox | Requests for security lists (certificate revocation, blocked add-ons) | Not recommended; can be changed in `about:config` |
| addons.mozilla.org | When you browse or install add-ons and when installed add-ons check for updates | Add-on ids and versions | *Add-ons › ⚙ › Update add-ons automatically* |
| Widevine module (Google, via Mozilla) | Downloaded automatically, as in Firefox, so protected video (streaming services) can play | Download request only | *Settings › General › Play DRM-controlled content* |
| Translation models (Mozilla) | The first time you translate a page into a language | Download of the language model; the page text stays on your computer | *Settings › General › Translations* |
| Sites you link to a "folder that fills itself" (optional, off by default) | Every few minutes to a few hours, only for the folders you create | A request for that site's news feed, or for the GitHub project you chose; no cookies are sent | Delete the folder, or turn the feature off in *Library › Features* |
| addons.mozilla.org, for the extension owner warning (optional, off by default) | About once a day | The ids of your installed extensions, the same list Firefox already sends when it checks add-on updates | Turn the feature off in *Library › Features* |
| Microsoft Store (Store version only) | Handled by Windows, not by Liz | Whatever the Microsoft Store itself uses to install and update apps | Use the installer from GitHub instead |

Liz sends the *Global Privacy Control* signal to websites by default.

## Data stored on your computer

Your profile (history, bookmarks, passwords, spaces, settings) is stored only on your computer, in `%APPDATA%\Mozilla\Liz` on Windows and in the `liz` folder under `~/.mozilla` or `~/.config/mozilla` on Linux (open `about:profiles` to see the exact path). Uninstalling Liz keeps the profile so you do not lose data; delete that folder to remove it.

### Optional features that keep data on your computer

These features are off by default. You turn them on in *Library › Features*. What they keep never leaves your computer, private windows are never included, and turning a feature off deletes what it kept.

| Feature | What it keeps | For how long | How to delete it |
|---|---|---|---|
| Typed text comes back | Text you type in text boxes on websites, so it can come back if the page reloads, crashes or closes. Never passwords, card numbers, banking, login pages or private windows. File `liz-textos.json` in your profile. | 7 days (1 day after the text is sent), at most 200 texts | *Library › Typed text › Delete all*, delete one text, clear history, or turn the feature off |
| Where did I see that? | The text of pages you open, so you can search it later. Never private windows, banking, payment, login pages, pages with a password field, e-mail or chats. File `liz-ondevi.sqlite` in your profile. | Until it reaches its size limit (100 MB by default); then the oldest pages are removed | Clearing history removes the same pages; turning the feature off deletes the whole index |
| Take spaces back in time | Copies of your spaces, folders and tabs (address and title of each tab). Folder `liz-maquina` in your profile. | One copy per hour for the last day and one per day for 30 days | Clearing history removes copies from the same period; "Forget about this site" removes the site from them; turning the feature off deletes all copies |

## Where to get Liz

| Channel | Who builds it | Who signs it | Who updates it |
|---|---|---|---|
| Installer from [GitHub Releases](https://github.com/liz-browser/liz-browser.github.io/releases) (Windows) and the Linux archive | From the public source in this repository: Windows on the maintainer's computer for now (it moves to GitHub Actions once signing is approved), Linux on GitHub Actions | Not signed yet: the application to the SignPath Foundation has been submitted and is waiting for approval (see the [code signing policy](CODE_SIGNING_POLICY.md)) | Liz itself, by checking GitHub Releases |
| [winget](https://learn.microsoft.com/windows/package-manager/) (`LizBrowser.LizBrowser`, submitted and waiting for approval) | The same installer from GitHub Releases; winget only points to it and checks its SHA-256 | Same as above | Liz itself, or `winget upgrade` |
| Microsoft Store (submitted and waiting for approval) | A package (MSIX) built on the maintainer's computer from the same source | Microsoft signs the packages it distributes | The Microsoft Store; Liz's own update check is turned off in this version |

## Third-party services

When you use the services above, their own policies apply: [Mozilla](https://www.mozilla.org/privacy/firefox/), [Google](https://policies.google.com/privacy) (or the search engine you choose) and [GitHub](https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement).

## Contact

Questions or concerns: open an [issue](https://github.com/liz-browser/liz-browser.github.io/issues).

---

## Resumo em português

O Liz não tem servidor próprio que receba dados do navegador, não coleta dados pessoais e não vende nem compartilha nada. Ele vem com telemetria, estudos, envio automático de erros, anúncios, Pocket e IA local desligados.

Ele só se conecta aos sites que você abre e aos serviços que você usa: o buscador (Google por padrão), o GitHub para procurar atualizações (desliga com `liz.update.auto` = `false` no `about:config`), a Conta Firefox se você entrar nela, as listas de segurança do Firefox, o site de extensões da Mozilla, os modelos de tradução (a tradução acontece no seu PC) e o módulo Widevine para vídeos protegidos. Duas funções opcionais, desligadas de fábrica, também se conectam: a "Pasta que se enche sozinha" busca as novidades do site ou do projeto do GitHub que você escolheu, sem cookies, e o "Aviso de extensão que mudou de dono" consulta uma vez por dia a loja da Mozilla com a lista das suas extensões, como o Firefox já faz. Seus dados ficam só no seu computador, em `%APPDATA%\Mozilla\Liz` no Windows e na pasta `liz` dentro de `~/.mozilla` ou `~/.config/mozilla` no Linux (o `about:profiles` mostra o caminho).

**Funções que guardam dados no seu PC** (desligadas de fábrica; liga e desliga em *Biblioteca › Recursos*; nada sai do computador, janela anônima nunca entra e desligar apaga tudo o que a função guardou):

- **Texto digitado volta:** guarda o que você digita nas caixas de texto dos sites, para voltar se a página recarregar, cair ou fechar. Nunca senha, cartão, banco, página de login nem janela anônima. Apaga sozinho em 7 dias (1 dia depois de enviado), no máximo 200 textos. Dá para apagar um por um, apagar tudo na Biblioteca ou limpar o histórico.
- **Onde foi que eu vi isso?:** guarda o texto das páginas que você abre, para procurar depois. Fica de fora janela anônima, banco, pagamento, login, página com senha, e-mail e conversas. Tem limite de 100 MB, e as páginas mais antigas saem primeiro. Apagar do histórico apaga daqui também.
- **Voltar espaços no tempo:** guarda cópias dos seus espaços, pastas e abas (endereço e título). Fica uma por hora no último dia e uma por dia por 30 dias. Limpar o histórico apaga as cópias do mesmo período.

**Onde baixar o Liz:**

- **Instalador do GitHub** (Windows) **e pacote do Linux:** feitos a partir deste código. Por enquanto o do Windows é compilado no computador do mantenedor e passa para o GitHub Actions quando a assinatura for aprovada; o do Linux já é compilado pelo GitHub Actions. Ainda não são assinados: o pedido à SignPath Foundation foi enviado e espera aprovação. O próprio Liz procura as atualizações no GitHub.
- **winget** (`LizBrowser.LizBrowser`, pedido enviado e aguardando aprovação): instala o mesmo instalador do GitHub, conferindo o SHA-256. Atualiza pelo próprio Liz ou com `winget upgrade`.
- **Microsoft Store** (pedido enviado e aguardando aprovação): pacote MSIX feito do mesmo código, no computador do mantenedor. A Microsoft assina e a loja atualiza; nessa versão a procura de atualizações do próprio Liz fica desligada.
