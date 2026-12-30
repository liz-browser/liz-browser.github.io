<a href="https://liz-browser.github.io/">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/banner-dark-pt.png">
  <img src="docs/assets/readme/banner-light-pt.png" width="100%" alt="Liz Browser: um navegador calmo e organizado, feito sobre o Firefox. Espaços, pastas, abas na vertical, sem telemetria. Windows, Linux e Android.">
</picture>
</a>

<div align="center">

[English](README.md) · **Português**

<a href="https://github.com/liz-browser/liz-browser.github.io/releases/latest"><img src="docs/assets/readme/btn-windows-pt.png" width="200" alt="Baixar para Windows"></a>
<a href="https://github.com/liz-browser/liz-browser.github.io/releases/latest"><img src="docs/assets/readme/btn-linux-pt.png" width="200" alt="Baixar para Linux"></a>
<a href="https://liz-browser.github.io/#android"><img src="docs/assets/readme/btn-android-pt.png" width="200" alt="Prévia para Android"></a>

<a href="https://github.com/liz-browser/liz-browser.github.io/releases/latest"><img alt="Versão mais recente" src="https://img.shields.io/github/v/release/liz-browser/liz-browser.github.io?label=vers%C3%A3o&color=8f56da"></a>
<img alt="Motor" src="https://img.shields.io/badge/motor-Gecko%20162-8f56da">
<a href="LICENSE"><img alt="Licença" src="https://img.shields.io/badge/licen%C3%A7a-MPL--2.0-8f56da"></a>
<img alt="Idiomas" src="https://img.shields.io/badge/idiomas-41-8f56da">

[Site](https://liz-browser.github.io/) · [Novidades](https://liz-browser.github.io/patchnotes.html) · [Privacidade](PRIVACY.md) · [Política de assinatura](CODE_SIGNING_POLICY.md) · [Como contribuir](CONTRIBUTING.md)

</div>

<br>

O Liz é um navegador para quem vive com muitas abas abertas. Ele usa o motor Gecko do Firefox, funciona com as extensões e com o Firefox Sync, e coloca por cima uma interface calma e organizada: espaços, pastas e barra lateral. Sem telemetria, sem sugestões patrocinadas e sem IA embutida.

<br>

<div align="center">

### Espaços, pastas e abas fixas

Separe trabalho, estudo e lazer. Cada espaço tem as suas abas, pastas, cor e tema,<br>e os sites que você mais usa ficam na grade de Essenciais, no alto.

<img src="docs/assets/readme/shot-principal.png" width="100%" alt="Liz com a barra lateral mostrando os Essenciais, um espaço, uma pasta com duas abas e uma aba da Wikipédia fixada">

<br><br>

### Uma barra para tudo

Aperte <kbd>Ctrl</kbd> + <kbd>T</kbd> e pesquise na web, nas abas abertas, no histórico, nos favoritos e nos comandos, no mesmo lugar.

<img src="docs/assets/readme/shot-pesquisa.png" width="100%" alt="A barra de comandos pesquisando wiki, com pesquisa na web, uma aba aberta e um item do histórico">

<br><br>

### Espiada

<kbd>Alt</kbd> + clique num link abre uma prévia num cartão por cima da página, sem abrir aba nova.

<img src="docs/assets/readme/shot-espiada.png" width="100%" alt="Um link aberto num cartão de espiada por cima da página">

<br><br>

### Traduza qualquer página, sem internet

Clique com o botão direito e escolha Traduzir página. A tradução roda no seu computador, então o texto não sai dele.

<img src="docs/assets/readme/shot-traducao.png" width="100%" alt="O artigo da Wikipédia em inglês sobre gatos traduzido para o português">

<br><br>

### Novo na 1.5

O motor passa para o Firefox 162. Divida a tela com até 4 sites, crie pastas dentro de pastas, dê um emoji e um degradê a cada espaço, tranque um espaço com o Windows Hello e pesquise direto num site pela barra, com @yt, @gh e outros. Na Biblioteca › Recursos ficam funções opcionais, todas desligadas de fábrica: Modo Jogo, Quem tá pesando, Texto digitado volta, Onde foi que eu vi isso?, Voltar espaços no tempo, Pasta que se enche sozinha e mais.

<img src="docs/assets/readme/shot-dividida.png" width="100%" alt="O Liz com a tela dividida entre quatro sites">

<br><br>

### Na vertical ou na horizontal

Escolha o jeito que preferir na introdução ou depois, nas Configurações. O modo compacto esconde a barra lateral até você levar o mouse à borda.

<img src="docs/assets/readme/shot-horizontal.png" width="100%" alt="Liz com as abas na horizontal, no alto da janela">

<br><br>

### Também no Android (prévia)

Os mesmos espaços e a mesma barra lateral no celular.

<img src="docs/assets/readme/android.png" width="90%" alt="Três telas do Liz para Android: a lista de abas, as abas no alto e o menu">

</div>

<br>

## Mais recursos

- **Leve desde o início.** As abas só carregam quando você abre, e as paradas entram em repouso.
- **Bloqueador de anúncios opcional.** Instale o uBlock Origin oficial com um clique, pelo aviso de boas-vindas ou pelo menu do cubo.
- **VPN embutida.** Um botão liga a VPN grátis do Firefox (precisa de conta Mozilla; a disponibilidade depende do país).
- **Sincronização.** Espaços, pastas e Essenciais espelhados entre computadores pela sua conta do Firefox.
- **Atualização automática.** O Liz avisa quando sai uma versão nova e mostra o que mudou.
- **41 idiomas**, livre e de código aberto sob a Mozilla Public License 2.0.

## Instalar

| Sistema | Arquivo | Como |
|---|---|---|
| Windows 10 e 11 (64 bits) | `liz-gecko-X.Y.Z-windows-x64-setup.exe` | Abra o instalador. |
| Windows 10 e 11 (64 bits) | [Microsoft Store](https://apps.microsoft.com/detail/9MXZLC02Z0SC) | Clique em *Obter* na loja. As atualizações vêm pela loja. |
| Windows 10 e 11 (64 bits) | winget (`LizBrowser.LizBrowser`) | *Em breve.* Pedido enviado ao winget, aguardando aprovação. |
| Linux x86_64 | `liz-gecko-X.Y.Z-linux-x86_64.tar.xz` | `tar -xf liz-gecko-*.tar.xz && ./liz/install.sh` (instala para o seu usuário, sem sudo). |
| Android | APK de prévia | Veja em [liz-browser.github.io](https://liz-browser.github.io/#android). |

Os arquivos de Windows e Linux estão na [versão mais recente](https://github.com/liz-browser/liz-browser.github.io/releases/latest).

**Loja ou instalador?** Os dois são o mesmo Liz, feito deste código. A versão da [Microsoft Store](https://apps.microsoft.com/detail/9MXZLC02Z0SC) é assinada pela Microsoft e atualizada pela loja. O instalador é atualizado pelo próprio Liz e ainda não tem assinatura de código, então o Windows pode mostrar o aviso do SmartScreen. Instale só um dos dois.

<details>
<summary><b>Atalhos de teclado</b></summary>

| Atalho | O que faz |
|---|---|
| <kbd>Ctrl</kbd> + <kbd>T</kbd> | Barra de comandos |
| <kbd>Alt</kbd> + clique num link | Espiada |
| <kbd>Alt</kbd> + <kbd>1</kbd>…<kbd>9</kbd> | Ir para o espaço 1…9 |
| <kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>Q</kbd> / <kbd>E</kbd> | Espaço anterior / próximo |
| <kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>C</kbd> | Modo compacto |
| <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>C</kbd> | Copiar o endereço da página |
| Clique duplo na aba | Renomear |

</details>

## Como contribuir

O Liz não mexe no código C++ ou Rust do Firefox. Ele entra como uma marca do Firefox e um script que monta a interface em cada janela, o que facilita acompanhar as versões novas do Firefox. Veja o **[BUILDING.md](BUILDING.md)** para compilar e o **[CONTRIBUTING.md](CONTRIBUTING.md)** para ajudar. Erros e ideias vão para as [Issues](https://github.com/liz-browser/liz-browser.github.io/issues).

## Licença

Código sob a [Mozilla Public License 2.0](LICENSE). O Liz não tem ligação com a Mozilla e não usa o nome nem o logo do Firefox. Partes inspiradas em outros navegadores MPL-2.0 estão creditadas nos arquivos onde aparecem. Assinatura de código no Windows: [política](CODE_SIGNING_POLICY.md).

<br>

<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/liz-cube-anim-dark.gif">
  <img src="docs/assets/liz-cube-anim-light.gif" width="72" alt="O logo do Liz: um cubo 3×3 roxo se resolvendo">
</picture>
<br>
<sub>Feito com carinho para quem vive com abas demais · <a href="https://liz-browser.github.io/">liz-browser.github.io</a></sub>
</div>