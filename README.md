<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/liz-cube-dark.gif">
  <img src="docs/assets/liz-cube-light.gif" width="120" alt="Liz Browser logo: a purple 3×3 cube solving itself">
</picture>

# Liz Browser

**A calm, organized browser built on Firefox.**<br>
Spaces, folders and a vertical sidebar for people who keep a lot of tabs open.

**English** · [Português](README.pt-BR.md)

<a href="https://github.com/liz-browser/liz-browser.github.io/releases/latest"><img alt="Download for Windows" src="https://img.shields.io/badge/Download-Windows-7c3aed?style=for-the-badge&logo=windows11&logoColor=white"></a>
<a href="https://github.com/liz-browser/liz-browser.github.io/releases/latest"><img alt="Download for Linux" src="https://img.shields.io/badge/Download-Linux-7c3aed?style=for-the-badge&logo=linux&logoColor=white"></a>
<a href="https://liz-browser.github.io/#android"><img alt="Android" src="https://img.shields.io/badge/Android-preview-7c3aed?style=for-the-badge&logo=android&logoColor=white"></a>

<a href="https://github.com/liz-browser/liz-browser.github.io/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/liz-browser/liz-browser.github.io?label=release&color=8f56da"></a>
<img alt="Engine" src="https://img.shields.io/badge/engine-Gecko%20161-8f56da">
<a href="LICENSE"><img alt="License" src="https://img.shields.io/badge/license-MPL--2.0-8f56da"></a>
<img alt="Languages" src="https://img.shields.io/badge/languages-41-8f56da">

[Website](https://liz-browser.github.io/) · [Release notes](https://liz-browser.github.io/patchnotes.html) · [Privacy](PRIVACY.md) · [Contributing](CONTRIBUTING.md)

<br>

<img src="docs/assets/print-principal.png" width="92%" alt="Liz Browser with the sidebar: Essentials, a space, folders and tabs">

</div>

## Why Liz

- **Tabs that stay organized.** Group work, study and personal browsing into separate spaces, each with its own tabs, folders and pinned pages.
- **Light by default.** Tabs load only when you open them, and idle tabs are put to sleep.
- **Private.** No telemetry, no sponsored suggestions, no built-in AI. Page translation runs on your own computer.
- **Built on Firefox.** The same Gecko engine, Firefox extensions and Firefox Sync, with Liz's interface on top.
- **Free and open source** under the Mozilla Public License 2.0.

## Features

| | |
|---|---|
| **Spaces** | Separate sets of tabs with their own name, color, icon, theme and container profile. Switch with the dots in the footer or `Alt+1…9`. |
| **Essentials** | Your most used sites in a grid at the top, shared by every space. |
| **Folders** | Group tabs inside a space. Drag a tab onto a closed folder to file it. |
| **Pinned tabs per space** | Tabs above the "Clear" line stay in their space. Closing one only unloads it and returns it to its pinned address. |
| **Vertical or horizontal tabs** | Pick the layout during setup or later in Settings. |
| **Compact mode** | The sidebar slides away and comes back when you point at the edge (`Ctrl+Alt+C`). |
| **Glance** | `Alt + click` a link to preview it in a card over the current page. |
| **Command bar** | `Ctrl+T` searches the web, open tabs, history, bookmarks and commands. |
| **Page translation** | Translate any page from the address bar or the right-click menu, offline. |
| **Optional ad blocker** | Install the official uBlock Origin in one click from the welcome notice or the cube menu. |
| **Built-in VPN** | One button turns on Firefox's free VPN (Mozilla account required; availability varies by country). |
| **Sync** | Spaces, folders and Essentials mirrored across computers through your Firefox account. |
| **Automatic updates** | Liz tells you when a new version is ready and shows what changed. |

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/assets/print-espiada.png" alt="Glance: a link opened in a card over the current page"></td>
    <td width="50%"><img src="docs/assets/print-pesquisa.png" alt="Command bar with tabs, history, bookmarks and commands"></td>
  </tr>
  <tr>
    <td align="center"><b>Glance</b></td>
    <td align="center"><b>Command bar</b></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/assets/print-horizontal.png" alt="Liz with horizontal tabs"></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><b>Horizontal layout</b></td>
  </tr>
</table>

## Install

| System | File | How |
|---|---|---|
| Windows 10 and 11 (64-bit) | `liz-gecko-X.Y.Z-windows-x64-setup.exe` | Run the installer. |
| Linux x86_64 | `liz-gecko-X.Y.Z-linux-x86_64.tar.xz` | `tar -xf liz-gecko-*.tar.xz && ./liz/install.sh` (installs for your user, no sudo). |

Both files are on the [latest release](https://github.com/liz-browser/liz-browser.github.io/releases/latest). Windows is also available through `winget install LizBrowser.LizBrowser`.

<details>
<summary><b>Keyboard shortcuts</b></summary>

| Shortcut | Action |
|---|---|
| `Ctrl+T` | Command bar |
| `Alt + click` on a link | Glance |
| `Alt+1…9` | Go to space 1…9 |
| `Ctrl+Alt+Q` / `Ctrl+Alt+E` | Previous / next space |
| `Ctrl+Alt+C` | Compact mode |
| `Ctrl+Shift+C` | Copy the page address |
| Double-click a tab | Rename it |

</details>

## For developers

Liz does not change Firefox's C++ or Rust code. It ships as a Firefox brand plus a script that builds the interface in each window, which keeps it easy to follow new Firefox releases. See **[BUILDING.md](BUILDING.md)** to build it and **[CONTRIBUTING.md](CONTRIBUTING.md)** to help.

## License

Source code under the [Mozilla Public License 2.0](LICENSE). Liz is not affiliated with Mozilla and does not use the Firefox name or logo. Parts inspired by other MPL-2.0 browsers are credited in the files where they appear. Windows code signing: [policy](CODE_SIGNING_POLICY.md).