<a href="https://liz-browser.github.io/">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/banner-dark-en.png">
  <img src="docs/assets/readme/banner-light-en.png" width="100%" alt="Liz Browser: a calm, organized browser built on Firefox. Spaces, folders, vertical tabs, no telemetry. Windows, Linux and Android.">
</picture>
</a>

<div align="center">

**English** · [Português](README.pt-BR.md)

<a href="https://github.com/liz-browser/liz-browser.github.io/releases/latest"><img src="docs/assets/readme/btn-windows-en.png" width="200" alt="Download for Windows"></a>
<a href="https://github.com/liz-browser/liz-browser.github.io/releases/latest"><img src="docs/assets/readme/btn-linux-en.png" width="200" alt="Download for Linux"></a>
<a href="https://liz-browser.github.io/#android"><img src="docs/assets/readme/btn-android-en.png" width="200" alt="Android preview"></a>

<a href="https://github.com/liz-browser/liz-browser.github.io/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/liz-browser/liz-browser.github.io?label=release&color=8f56da"></a>
<img alt="Engine" src="https://img.shields.io/badge/engine-Gecko%20162-8f56da">
<a href="LICENSE"><img alt="License" src="https://img.shields.io/badge/license-MPL--2.0-8f56da"></a>
<img alt="Languages" src="https://img.shields.io/badge/languages-41-8f56da">

[Website](https://liz-browser.github.io/) · [Release notes](https://liz-browser.github.io/patchnotes.html) · [Privacy](PRIVACY.md) · [Code signing policy](CODE_SIGNING_POLICY.md) · [Contributing](CONTRIBUTING.md)

</div>

<br>

Liz is a browser for people who keep a lot of tabs open. It runs on Firefox's Gecko engine, works with Firefox extensions and Firefox Sync, and puts a quiet, organized interface on top: spaces, folders and a vertical sidebar. No telemetry, no sponsored suggestions, no built-in AI.

<br>

<div align="center">

### Spaces, folders and pinned tabs

Keep work, study and personal browsing apart. Each space has its own tabs, folders, color and theme,<br>and your favorite sites stay in the Essentials grid at the top.

<img src="docs/assets/readme/shot-principal.png" width="100%" alt="Liz with the sidebar showing Essentials, a space, a folder with two tabs and a pinned Wikipedia tab">

<br><br>

### Everything about the site in one panel

The address bar in the sidebar shows just the domain. Next to it, the site panel has bookmarks, reader view, a brush to restyle the site, screenshots, sharing, permissions and developer mode.

<img src="docs/assets/readme/shot-painel.png" width="100%" alt="The site panel open over Wikipedia, with the brush button highlighted, the Permissions and Developer mode rows, and the address bar showing only pt.wikipedia.org">

<br><br>

### One bar for everything

Press <kbd>Ctrl</kbd> + <kbd>T</kbd> to search the web, your open tabs, history, bookmarks and commands from the same place.

<img src="docs/assets/readme/shot-pesquisa.png" width="100%" alt="The command bar searching for wiki, showing a web search, an open tab and a history entry">

<br><br>

### Glance

<kbd>Alt</kbd> + click a link to preview it in a card over the page you are reading, without opening a new tab.

<img src="docs/assets/readme/shot-espiada.png" width="100%" alt="A link opened in a Glance card over the current page">

<br><br>

### Translate any page, offline

Right-click and choose Translate page. Translation runs on your own computer, so the text never leaves it.

<img src="docs/assets/readme/shot-traducao.png" width="100%" alt="The English Wikipedia article about cats translated into Portuguese">

<br><br>

### New in 1.5

The engine moves to Firefox 162. Split the screen between up to 4 sites, put folders inside folders, give each space an emoji and a gradient, lock a space with Windows Hello, and search a site straight from the bar with @yt, @gh and friends. Library › Features has optional extras, all off by default: Game Mode, a "who's using memory" panel, typed text that comes back, full-text history search, space snapshots, folders that fill themselves from a feed, and more.

<img src="docs/assets/readme/shot-dividida.png" width="100%" alt="Liz with the screen split between four sites">

<br><br>

### Themes

Vidro, Holo, Neon, Glitch and Y2K, each in light and dark. The sidebar, tabs and menus take the theme's colors, and the empty tab gets its own animated scene with the real cube. Neon shows the space name and how many tabs are open. The animation only runs on the empty tab and stops when a site opens.

<img src="docs/assets/readme/shot-temas-novos.png" width="100%" alt="The Vidro, Holo, Neon, Glitch and Y2K themes">

Older themes:

Settings › Appearance › Theme has Windows XP and 98 looks (light and dark), Blocos, a retro loading window on the empty tab where colored blocks fall into the bar, and Partículas, with lights that move away from the mouse and a neon cube on the empty tab. You can also pick your own picture for the empty tab.

<img src="docs/assets/readme/shot-temas.png" width="100%" alt="The Windows XP, Windows 98, Blocos and Partículas themes">

<br><br>

### Vertical or horizontal

Pick the layout you like during setup or later in Settings. Compact mode hides the sidebar until you point at the edge.

<img src="docs/assets/readme/shot-horizontal.png" width="100%" alt="Liz with horizontal tabs at the top of the window">

<br><br>

### Also on Android (preview)

The same spaces and sidebar on your phone.

<img src="docs/assets/readme/android.png" width="90%" alt="Three screenshots of Liz for Android: the tab list, tabs at the top and the menu">

</div>

<br>

## More features

- **Light by default.** Tabs load only when you open them, and idle tabs are put to sleep.
- **Optional ad blocker.** Install the official uBlock Origin in one click from the welcome notice or the cube menu.
- **Built-in VPN.** One button turns on Firefox's free VPN (Mozilla account required; availability varies by country).
- **Sync.** Spaces, folders and Essentials are mirrored across computers through your Firefox account.
- **Automatic updates.** Liz tells you when a new version is ready and shows what changed.
- **41 languages**, free and open source under the Mozilla Public License 2.0.

## Install

| System | File | How |
|---|---|---|
| Windows 10 and 11 (64-bit) | `liz-gecko-X.Y.Z-windows-x64-setup.exe` | Run the installer. |
| Windows 10 and 11 (64-bit) | [Microsoft Store](https://apps.microsoft.com/detail/9MXZLC02Z0SC) | Click *Get* in the Store. Updates come from the Store. |
| Windows 10 and 11 (64-bit) | winget (`LizBrowser.LizBrowser`) | *Coming soon.* Submitted to winget, waiting for approval. |
| Linux x86_64 | `liz-gecko-X.Y.Z-linux-x86_64.tar.xz` | `tar -xf liz-gecko-*.tar.xz && ./liz/install.sh` (installs for your user, no sudo). |
| Android | Preview APK | See [liz-browser.github.io](https://liz-browser.github.io/#android). |

Windows and Linux files are on the [latest release](https://github.com/liz-browser/liz-browser.github.io/releases/latest).

**Store or installer?** Both are the same Liz, built from this source. The [Microsoft Store](https://apps.microsoft.com/detail/9MXZLC02Z0SC) version is signed by Microsoft and updated by the Store. The installer is updated by Liz itself and is not code-signed yet, so Windows may show a SmartScreen warning. Install only one of them.

<details>
<summary><b>Keyboard shortcuts</b></summary>

| Shortcut | Action |
|---|---|
| <kbd>Ctrl</kbd> + <kbd>T</kbd> | Command bar |
| <kbd>Alt</kbd> + click on a link | Glance |
| <kbd>Alt</kbd> + <kbd>1</kbd>…<kbd>9</kbd> | Go to space 1…9 |
| <kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>Q</kbd> / <kbd>E</kbd> | Previous / next space |
| <kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>C</kbd> | Compact mode |
| <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>C</kbd> | Copy the page address |
| Double-click a tab | Rename it |

</details>

## Contribute

Liz does not change Firefox's C++ or Rust code. It ships as a Firefox brand plus a script that builds the interface in each window, which keeps it easy to follow new Firefox releases. See **[BUILDING.md](BUILDING.md)** to build it and **[CONTRIBUTING.md](CONTRIBUTING.md)** to help. Bugs and ideas go to [Issues](https://github.com/liz-browser/liz-browser.github.io/issues).

## License

Source code under the [Mozilla Public License 2.0](LICENSE). Liz is not affiliated with Mozilla and does not use the Firefox name or logo. Parts inspired by other MPL-2.0 browsers are credited in the files where they appear. The Windows XP and 98 themes are Liz's own CSS (no Microsoft logos, icons or wallpapers); the XP theme's hill photo is public domain (CC0) from [Good Free Photos](https://www.goodfreephotos.com/public-domain-images/green-hill-landscape-under-sky-and-clouds.jpg.php). Bevels, window frame and progress bars in these themes are adapted from [98.css](https://github.com/jdan/98.css) (MIT, © 2020 Jordan Scales) and [XP.css](https://github.com/botoxparty/XP.css) (MIT, © 2020 Adam Hammad, Jordan Scales); full notices in [branding/liz/THIRD-PARTY-retro.txt](branding/liz/THIRD-PARTY-retro.txt). The "Blocos" and "Partículas" themes are original designs, not taken from any game. Windows code signing: [policy](CODE_SIGNING_POLICY.md).

<br>

<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/liz-cube-anim-dark.gif">
  <img src="docs/assets/liz-cube-anim-light.gif" width="72" alt="The Liz logo: a purple 3×3 cube solving itself">
</picture>
<br>
<sub>Made with care for people with too many tabs · <a href="https://liz-browser.github.io/">liz-browser.github.io</a></sub>
</div>