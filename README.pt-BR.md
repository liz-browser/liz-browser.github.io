<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/liz-cube-dark.gif">
  <img src="docs/assets/liz-cube-light.gif" width="120" alt="Logo do Liz Browser: um cubo 3×3 roxo se resolvendo">
</picture>

# Liz Browser

**Um navegador calmo e organizado, feito sobre o Firefox.**<br>
Espaços, pastas e barra lateral para quem vive com muitas abas abertas.

[English](README.md) · **Português**

<a href="https://github.com/liz-browser/liz-browser.github.io/releases/latest"><img alt="Baixar para Windows" src="https://img.shields.io/badge/Baixar-Windows-7c3aed?style=for-the-badge&logo=windows11&logoColor=white"></a>
<a href="https://github.com/liz-browser/liz-browser.github.io/releases/latest"><img alt="Baixar para Linux" src="https://img.shields.io/badge/Baixar-Linux-7c3aed?style=for-the-badge&logo=linux&logoColor=white"></a>
<a href="https://liz-browser.github.io/#android"><img alt="Android" src="https://img.shields.io/badge/Android-pr%C3%A9via-7c3aed?style=for-the-badge&logo=android&logoColor=white"></a>

<a href="https://github.com/liz-browser/liz-browser.github.io/releases/latest"><img alt="Versão mais recente" src="https://img.shields.io/github/v/release/liz-browser/liz-browser.github.io?label=vers%C3%A3o&color=8f56da"></a>
<img alt="Motor" src="https://img.shields.io/badge/motor-Gecko%20161-8f56da">
<a href="LICENSE"><img alt="Licença" src="https://img.shields.io/badge/licen%C3%A7a-MPL--2.0-8f56da"></a>
<img alt="Idiomas" src="https://img.shields.io/badge/idiomas-41-8f56da">

[Site](https://liz-browser.github.io/) · [Novidades](https://liz-browser.github.io/patchnotes.html) · [Privacidade](PRIVACY.md) · [Como contribuir](CONTRIBUTING.md)

<br>

<img src="docs/assets/print-principal.png" width="92%" alt="Liz Browser com a barra lateral: Essenciais, espaço, pastas e abas">

</div>

## Por que o Liz

- **Abas sempre organizadas.** Separe trabalho, estudo e lazer em espaços, cada um com as suas abas, pastas e páginas fixas.
- **Leve desde o início.** As abas só carregam quando você abre, e as paradas entram em repouso.
- **Privado.** Sem telemetria, sem sugestões patrocinadas e sem IA embutida. A tradução de páginas roda no seu próprio computador.
- **Feito sobre o Firefox.** O mesmo motor Gecko, as extensões e o Firefox Sync, com a interface do Liz por cima.
- **Livre e de código aberto**, sob a Mozilla Public License 2.0.

## Recursos

| | |
|---|---|
| **Espaços** | Conjuntos de abas separados, com nome, cor, ícone, tema e perfil de container. Troque pelas bolinhas do rodapé ou com `Alt+1…9`. |
| **Essenciais** | Os sites que você mais usa numa grade no alto, iguais em todos os espaços. |
| **Pastas** | Agrupe abas dentro de um espaço. Arraste uma aba para uma pasta fechada para guardá-la ali. |
| **Abas fixas no espaço** | As abas acima da linha "Limpar" ficam no espaço. Fechar uma delas só descarrega e volta ao endereço fixado. |
| **Abas na vertical ou na horizontal** | Escolha na introdução ou depois, nas Configurações. |
| **Modo compacto** | A barra lateral se esconde e volta quando você leva o mouse até a borda (`Ctrl+Alt+C`). |
| **Espiada** | `Alt + clique` num link abre uma prévia num cartão por cima da página. |
| **Barra de comandos** | `Ctrl+T` pesquisa na web, nas abas abertas, no histórico, nos favoritos e nos comandos. |
| **Tradução de páginas** | Traduza qualquer página pela barra de endereço ou pelo botão direito, sem internet. |
| **Bloqueador de anúncios opcional** | Instale o uBlock Origin oficial com um clique, pelo aviso de boas-vindas ou pelo menu do cubo. |
| **VPN embutida** | Um botão liga a VPN grátis do Firefox (precisa de conta Mozilla; a disponibilidade depende do país). |
| **Sincronização** | Espaços, pastas e Essenciais espelhados entre computadores pela sua conta do Firefox. |
| **Atualização automática** | O Liz avisa quando sai uma versão nova e mostra o que mudou. |

## Imagens

<table>
  <tr>
    <td width="50%"><img src="docs/assets/print-espiada.png" alt="Espiada: um link aberto num cartão por cima da página"></td>
    <td width="50%"><img src="docs/assets/print-pesquisa.png" alt="Barra de comandos com abas, histórico, favoritos e comandos"></td>
  </tr>
  <tr>
    <td align="center"><b>Espiada</b></td>
    <td align="center"><b>Barra de comandos</b></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/assets/print-horizontal.png" alt="Liz com as abas na horizontal"></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><b>Abas na horizontal</b></td>
  </tr>
</table>

## Instalar

| Sistema | Arquivo | Como |
|---|---|---|
| Windows 10 e 11 (64 bits) | `liz-gecko-X.Y.Z-windows-x64-setup.exe` | Abra o instalador. |
| Linux x86_64 | `liz-gecko-X.Y.Z-linux-x86_64.tar.xz` | `tar -xf liz-gecko-*.tar.xz && ./liz/install.sh` (instala para o seu usuário, sem sudo). |

Os dois arquivos estão na [versão mais recente](https://github.com/liz-browser/liz-browser.github.io/releases/latest). No Windows também dá para instalar com `winget install LizBrowser.LizBrowser`.

<details>
<summary><b>Atalhos de teclado</b></summary>

| Atalho | O que faz |
|---|---|
| `Ctrl+T` | Barra de comandos |
| `Alt + clique` num link | Espiada |
| `Alt+1…9` | Ir para o espaço 1…9 |
| `Ctrl+Alt+Q` / `Ctrl+Alt+E` | Espaço anterior / próximo |
| `Ctrl+Alt+C` | Modo compacto |
| `Ctrl+Shift+C` | Copiar o endereço da página |
| Clique duplo na aba | Renomear |

</details>

## Para desenvolvedores

O Liz não mexe no código C++ ou Rust do Firefox. Ele entra como uma marca do Firefox e um script que monta a interface em cada janela, o que facilita acompanhar as versões novas do Firefox. Veja o **[BUILDING.md](BUILDING.md)** para compilar e o **[CONTRIBUTING.md](CONTRIBUTING.md)** para ajudar.

## Licença

Código sob a [Mozilla Public License 2.0](LICENSE). O Liz não tem ligação com a Mozilla e não usa o nome nem o logo do Firefox. Partes inspiradas em outros navegadores MPL-2.0 estão creditadas nos arquivos onde aparecem. Assinatura de código no Windows: [política](CODE_SIGNING_POLICY.md).