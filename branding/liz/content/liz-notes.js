// Pagina de novidades do Liz. Para uma versao nova: acrescente um item no topo de RELEASES
// (e, se quiser, um destaque em SPOT). O resto da pagina se monta sozinho.

// ================= conteudo =================
const RELEASES = [
  {
    v: '1.5.2', date: 'dezembro de 2026',
    summary: 'Traga as pastas do Zen com um clique. E, como no Zen, fechar a última aba não fecha mais o Liz, e as extensões ficam sempre à mão.',
    // videos gravados no Liz de teste, com um Zen de exemplo (scripts/local/gravar-1.5.2.js)
    show: [
      ['v152-zen', 'Trazer do Zen', 'Em ⋯ › Menu do Liz › Trazer do Zen, ou no aviso que aparece quando o Liz acha o Zen. Vêm os espaços, as pastas com todos os links e os essenciais. O Zen continua como está.'],
      ['v152-ultima', 'Fechar a última aba', 'O Liz não fecha mais: a lista fica só com o "+ Nova aba" e o cubo no centro. Só o X da janela fecha o Liz.'],
      ['v152-extensoes', 'Extensões sempre à mão', 'O botão do painel do site aparece até na aba vazia, com as suas extensões e o "+". Os 5 botões de cima cabem numa linha.'],
    ],
    new: [
      '<b>Trazer do Zen</b>: copia do Zen Browser os espaços, as pastas com todos os links, as abas fixadas e os essenciais. Lê pela sua Conta Firefox ou, se não tiver nada lá, pelo Zen instalado no PC. Fica em ⋯ › Menu do Liz e na primeira abertura',
      'Quando o Liz acha o Zen, um aviso oferece trazer as pastas uma vez',
    ],
    better: [
      'Fechar a <b>última aba</b> não fecha mais o Liz: fica o "+ Nova aba" e o cubo no centro, como no Zen',
      'O botão do <b>painel do site</b> aparece sempre, até na aba vazia, com as extensões e o "+"',
      'Os textos dizem o caminho certo: <b>⋯ › Menu do Liz</b>',
    ],
    fix: [
      'O botão Compartilhar caía para uma segunda linha no painel do site',
    ],
  },
  {
    v: '1.5.1', date: 'dezembro de 2026',
    summary: 'A barra lateral ficou igual à do Zen: só o domínio na barra de endereço, painel do site com pincel, menus completos e o link copiado na nova aba. E o bloqueador de anúncios agora é fácil de achar.',
    // videos gravados no Liz de teste (scripts/local/gravar-1.5.1.js)
    show: [
      ['v151-bloqueador', 'Bloqueador de anúncios à vista', 'Agora ele fica em ⋯ › Menu do Liz, em Biblioteca › Recursos e em Extensões e temas. Um clique instala o uBlock Origin oficial.'],
      ['v151-dominio', 'Só o domínio na barra', 'Com a barra de endereço na lateral, aparece só o nome do site. Clique nela e o endereço inteiro volta.'],
      ['v151-painel', 'Pincel no painel do site', 'No botão do painel do site: o pincel muda as cores e a letra do site, e há "Mais" (permissões) e "Modo desenvolvedor".'],
      ['v151-menu', 'Menu do Liz completo', 'Janela em branco, janelinha, imprimir, salvar, traduzir, procurar na página, zoom, mais ferramentas, ajuda e sair.'],
      ['v151-novaaba', 'Abra o link copiado', 'Copiou um link? Na nova aba ele aparece em primeiro: é só apertar Enter.'],
      ['v151-direito', 'Botão direito na barra lateral', 'Pasta que se enche sozinha, tema, perfil do espaço e abas à direita, direto no botão direito.'],
    ],
    new: [
      '<b>Bloqueador de anúncios</b> em ⋯ › Menu do Liz, em Biblioteca › Recursos (com botão de ligar e desligar) e em Extensões e temas',
      'Com a barra de endereço na lateral, ela mostra <b>só o domínio</b> do site. Clique nela e o endereço inteiro volta. Desliga em ⋯ › Menu do Liz › Barra lateral',
      '<b>Painel do site</b>: pincel para mudar a cara do site, "Mais" com as permissões e "Modo desenvolvedor"',
      'O aviso de <b>endereço copiado</b> traz o botão Compartilhar',
      '<b>Menu do Liz</b>: nova janela em branco, nova janelinha, imprimir, salvar página, traduzir, procurar na página, zoom, mais ferramentas, ajuda e sair',
      '<b>Botão direito na barra lateral</b>: pasta que se enche sozinha, tema, perfil do espaço e abas à direita',
      'Nos Essenciais e nas abas fixadas: <b>Editar endereço…</b>',
      'Na <b>nova aba</b>, o link que você copiou aparece em primeiro',
    ],
    better: [
      'O aviso do bloqueador agora diz onde ele fica, para quem recusou na primeira vez',
    ],
    fix: [
      'O botão de downloads caía sozinho para uma segunda linha na barra lateral',
    ],
  },
  {
    v: '1.5.0', date: 'dezembro de 2026',
    summary: 'Motor novo (Firefox 162), tela dividida com até 4 sites, pastas dentro de pastas, espaço trancado e uma lista de recursos opcionais que você liga só se quiser.',
    // videos gravados no Liz de teste (scripts/local/gravar-1.5.js e gravar-1.5b.js)
    show: [
      ['v15-dividida', 'Tela dividida com até 4 sites', 'Arraste uma aba para a área que aparece em cima da página, ou clique com o botão direito na aba › Dividir a tela com esta aba.'],
      ['v15-espaco', 'Emoji e degradê no espaço', 'No menu do espaço: escolha um emoji para o ícone e uma segunda cor para o fundo ficar em degradê.'],
      ['v15-subpasta', 'Pasta dentro de pasta', 'Botão direito numa aba de uma pasta › Criar subpasta com esta aba. Clique no nome para abrir e fechar.'],
      ['v15-atalhos', 'Tela de atalhos', 'Ctrl + Shift + / abre a lista com todos os atalhos do Liz, também na Biblioteca › Atalhos.'],
      ['v15-importar', 'Traga seus favoritos', 'Na primeira abertura, o Liz acha os outros navegadores do PC e traz os favoritos e o histórico com um clique.'],
      ['v15-download', 'Download animado', 'Quando um download começa, uma setinha voa até a Biblioteca, onde ficam os downloads.'],
      ['v15-recursos', 'Recursos opcionais', 'Na Biblioteca › Recursos, cada função nova tem o seu botão. Desligada, ela não gasta nada.'],
      ['v15-texto', 'Texto digitado volta', 'Se a página recarregar ou fechar sem querer, o que você digitou volta. Nunca guarda senha nem cartão.'],
      ['v15-ondevi', 'Onde foi que eu vi isso?', 'Procura no texto das páginas que você já abriu, e não só no título. Fica tudo no seu PC.'],
      ['v15-feeds', 'Pasta que se enche sozinha', 'Ligue uma pasta a um site de notícias ou a um projeto do GitHub: as novidades chegam como abas.'],
    ],
    new: [
      '<b>Tela dividida com até 4 sites</b>: arraste uma aba para a área em cima da página, ou use o botão direito na aba',
      '<b>Pasta dentro de pasta</b>: botão direito numa aba de uma pasta › Criar subpasta com esta aba',
      '<b>Emoji e degradê</b> no ícone e no fundo de cada espaço, pelo menu do espaço',
      '<b>Compartilhar um espaço por link</b>: quem abre o link recebe as abas e as pastas como um espaço novo',
      '<b>Espaço trancado</b>: peça o Windows Hello (ou uma senha) para entrar num espaço, pelo menu do espaço › Trancar espaço',
      '<b>Pesquisa direto no site</b>: digite @yt, @gh, @r, @tw, @kick, @ml, @steam ou @x na barra, ou aperte Tab num site que você já visitou',
      '<b>Janelinha</b> que fica por cima das outras: Ctrl + Alt + N, ou botão direito num link › Abrir link na janelinha',
      '<b>Tela de atalhos</b> com Ctrl + Shift + /',
      'Na primeira abertura, o Liz <b>traz os favoritos e o histórico</b> de outro navegador do PC',
      '<b>Recursos opcionais</b> na Biblioteca › Recursos, todos desligados de fábrica: Modo Jogo, Quem tá pesando, Texto digitado volta, Onde foi que eu vi isso?, Voltar espaços no tempo, Pasta que se enche sozinha, Aviso de extensão que mudou de dono, Mudar a cara dos sites, Volume por aba, Arquivo aberto fora de Downloads e Bloqueio leve de rastreadores',
    ],
    better: [
      'Motor atualizado para o <b>Firefox 162</b>',
      'Os recursos opcionais não pesam: com todos ligados, o Liz usou só uns 2 MB a mais de memória nos nossos testes, e o mesmo processador',
      'A aba renomeada não perde mais o nome depois de fechar e abrir o Liz',
      'Soltar uma aba no pontinho de um espaço ou numa pasta fechada voltou a funcionar',
      'Levar uma aba para uma janela nova logo depois de abrir o Liz não cria mais uma "Nova aba" na frente nem corta o som',
    ],
    fix: [],
  },  {
    v: '1.4.8', date: 'dezembro de 2026',
    summary: 'Cinco temas novos e leves: Vidro, Holo, Neon, Glitch e Y2K, no claro e no escuro. E novidades em vídeo.',
    // o video dos temas novos (gravado no Liz de teste) e, para quem vem da 1.4.6, os da 1.4.7
    show: [
      ['temas-novos', 'Vidro, Holo, Neon, Glitch e Y2K', 'Em Configurações › Aparência › Tema. Cada um tem a aba vazia animada e o cubo de verdade, no claro e no escuro, e para quando um site abre.'],
      ['tema-windows', 'Temas do Windows', 'Em Configurações › Aparência › Tema: Windows XP e Windows 98, no claro e no escuro. O XP traz a colina verde na aba vazia.'],
      ['tema-blocos', 'Blocos', 'Na aba vazia, uma janelinha retrô de carregando: bloquinhos coloridos caem e a barra pega cada um até 100%.'],
      ['tema-particulas', 'Partículas', 'Luzes que fogem do mouse e um cubo neon que solta faíscas a cada giro. Param quando um site abre.'],
      ['espaco-recolhido', 'Espaço recolhido', 'Clique no nome do espaço: só a aba aberta fica à vista, mesmo dentro de uma pasta, como no Zen.'],
    ],
    new: [
      'Temas <b>Vidro</b>, <b>Holo</b>, <b>Neon</b>, <b>Glitch</b> e <b>Y2K</b> em Configurações › Aparência › Tema, cada um no claro e no escuro, com a barra lateral, as abas e os menus nas cores do tema',
      'O tema <b>Neon</b> mostra na aba vazia o nome do espaço e quantas abas estão abertas',
      'Página de novidades com <b>vídeos gravados no próprio Liz</b> para cada novidade, no lugar das imagens paradas',
      'Tema <b>Blocos</b> renovado: na aba vazia, uma janelinha retrô de carregando com bloquinhos coloridos caindo até a barra chegar em 100%',
    ],
    better: [
      'Os temas novos são leves: a animação só roda na aba vazia e para quando um site abre, a janela é minimizada ou se troca de aba',
      'A borda em volta da página segue a <b>Cor do Liz</b> e as cores do tema, no lugar do degradê roxo e laranja que vinha do Firefox',
      'A seção <b>Liz Labs</b> das Configurações tem o nome do Liz em todos os idiomas',
      'O topo da página de novidades fica alinhado com o resto em telas largas',
      'Uma versão sem cartões não mostra mais um quadro vazio',
      'O tema <b>Windows 2000</b> saiu, por ser quase igual ao 98. Quem usava passa sozinho para o 98',
      '<b>Modo compacto</b>: a barra lateral não fica mais presa por cima do site depois de ligar e desligar o modo algumas vezes',
    ],
    fix: [],
  },  {
    v: '1.4.7', date: 'dezembro de 2026',
    summary: 'Temas novos: Windows XP, 2000 e 98, Blocos e Partículas com o cubo neon, e o espaço recolhido igual ao do Zen.',
    // cartoes com video gravado no proprio Liz (scripts/local/gravar-1.4.7.js)
    show: [
      ['tema-windows', 'Temas do Windows', 'Em Configurações › Aparência › Tema: Windows XP e Windows 98, no claro e no escuro. O XP traz a colina verde na aba vazia.'],
      ['tema-blocos', 'Blocos', 'Na aba vazia, uma janelinha retrô de carregando: bloquinhos coloridos caem e a barra pega cada um até 100%.'],
      ['tema-particulas', 'Partículas', 'Luzes que fogem do mouse e um cubo neon que solta faíscas a cada giro. Param quando um site abre.'],
      ['espaco-recolhido', 'Espaço recolhido', 'Clique no nome do espaço: só a aba aberta fica à vista, mesmo dentro de uma pasta, como no Zen.'],
    ],
    new: [
      '<b>Temas</b> em Configurações › Aparência › Tema: <b>Windows XP</b>, <b>Windows 2000</b> e <b>Windows 98</b>, cada um no claro e no escuro',
      'No tema XP, a aba vazia mostra uma <b>paisagem de colina verde</b> (foto em domínio público). Nos temas do Windows, o cubo usa vermelho, verde, azul e amarelo',
      'Tema <b>Blocos</b>: uma barra de bloquinhos coloridos enche enquanto a página carrega',
      'Tema <b>Partículas</b>: espaço escuro com luzes coloridas que fogem do mouse e um <b>cubo neon</b> que solta faíscas a cada giro. Tudo para quando uma página abre',
      '<b>Imagem própria na aba vazia</b>: escolha qualquer foto do seu PC em Configurações › Aparência › Tema',
    ],
    better: [
      'Ao <b>recolher o espaço</b>, a aba aberta dentro de uma pasta fica sozinha, sem o nome da pasta e sem recuo, como no Zen',
      'Pasta arrastada não passa mais por cima do nome do espaço',
      'Relevos e barras dos temas adaptados do 98.css e do XP.css (licença MIT)',
    ],
    fix: [],
  },  {
    v: '1.4.6', date: 'dezembro de 2026',
    summary: 'Cubos com as bandeiras da comunidade, duas contas no mesmo site, barra de favoritos como a do Zen e uma página de senhas com a cara do Liz.',
    // cartoes com video, como na pagina de boas-vindas do Zen (videos gravados no proprio Liz: scripts/local/gravar-tour.js)
    show: [
      ['bandeiras', 'Cubos das bandeiras', '15 cubos novos com as bandeiras da comunidade LGBTQIAPN+, em Configurações › Aparência › Mais ícones e na introdução.'],
      ['favoritos', 'Favoritos como no Zen', 'A barra de favoritos fica escondida no topo e desce junto com os botões da janela quando o mouse chega lá.'],
      ['senhas', 'Senhas com a cara do Liz', 'A página de senhas ganhou cartões arredondados, busca em pílula e o roxo do Liz.'],
      ['introducao', 'Ícone na primeira abertura', 'A introdução mostra todos os ícones e bandeiras, e a escolha vale também para a barra de tarefas.'],
    ],
    new: [
      '<b>Cubos das bandeiras</b>: Progresso, Lésbica, Gay, Bissexual, Trans, Pansexual, Não binária, Assexual, Arromântica, Intersexo, Gênero fluido, Agênero, Gênero queer, Polissexual e Demissexual',
      'As bandeiras ficam em <b>Configurações › Aparência › Mais ícones</b>, numa seção própria abaixo de "Normais", e na introdução',
      '<b>Barra de favoritos como no Zen</b>: escondida no topo, desce com minimizar, restaurar e fechar ao passar o mouse',
      'Página de <b>senhas</b> com o visual do Liz',
      'Clicar no <b>nome do espaço</b> recolhe as pastas e as abas fixas, como no Zen. Outro clique abre de novo',
      'Na <b>nova aba vazia</b> (e quando não há aba nenhuma) o cubo do Liz aparece no meio da tela, resolvendo o cubo mágico. Ele para assim que uma página abre',
      '<b>Duas contas no mesmo site</b> (Twitch, Kick…): o botão logo abaixo da barra de endereço mostra a conta da aba e abre o site com outra conta, cada uma com a sua cor',
    ],
    better: [
      'Com a barra de favoritos ligada, os botões da janela <b>não cobrem mais os favoritos</b>, e a faixa do topo fica na cor do tema',
      'A opção de trocar o ícone em Configurações › Aparência não some mais depois de reinstalar o Liz',
      'Página de novidades no formato da página de boas-vindas do Zen, com um vídeo para cada novidade',
    ],
    fix: [],
  },
  {
    v: '1.4.5', date: 'dezembro de 2026',
    summary: 'Barra lateral do Zen com abas fixas por espaço, tudo descarregado ao abrir, tradução de páginas e o novo cubo animado.',
    new: [
      '<b>Abas fixas no espaço</b>, como no Zen: ficam acima do "Limpar", e fechar só descarrega e volta ao endereço fixado',
      'Botão direito como no Zen: <b>Editar página fixada</b>, <b>Alterar ícone</b> da aba, <b>Descarregar as abas da pasta</b>, <b>Transformar pasta em espaço</b> e <b>Modo compacto</b>',
      'Pasta <b>liz basics</b> no fim da introdução, como a "zen basics"',
      '<b>Traduzir páginas</b>: ícone na barra de endereço e "Traduzir página…" no botão direito. A tradução roda no seu PC',
      'Novo <b>cubo animado</b> que se monta com algoritmos reais, na introdução, nas novidades e no site',
    ],
    better: [
      '<b>Menos memória</b>: ao abrir, Essenciais, abas e pastas ficam descarregados e só carregam quando você clica',
      'Essenciais parados há 15 minutos são descarregados, menos os que mandam notificação (Discord, WhatsApp, Gmail…)',
      'O <b>uBlock Origin</b> agora é opcional: um aviso oferece instalar a versão oficial com um clique, e ele fica no menu do cubo, em "Bloqueador de anúncios". Quem já tinha continua com ele',
      'A pasta de novidades agora se chama <b>Liz Updates</b>',
      'Página de novidades com um vídeo mostrando o que mudou',
    ],
    fix: [],
  },  {
    v: '1.4.4', date: 'dezembro de 2026',
    summary: 'Bloqueador de anúncios e VPN embutidos, barra lateral suave e uma página de novidades mais limpa.',
    new: [
      '<b>uBlock Origin</b> já vem instalado e ligado: bloqueia anúncios e rastreadores, como no Brave',
      '<b>VPN embutida</b>: um botão no alto da barra lateral liga a VPN grátis do Firefox (50 GB por mês, com conta Mozilla)',
      'As novidades de cada atualização abrem dentro da pasta <b>Liz Patch Notes</b>',
    ],
    better: [
      'A barra lateral do modo compacto <b>desliza</b> ao aparecer e ao sumir, mesmo com as animações do Windows desligadas',
      'Trocar o logo nas configurações troca também o ícone dos <b>atalhos</b> da área de trabalho, do menu Iniciar e da barra de tarefas',
      'Na barra de cima, o ícone da <b>Biblioteca</b> fica junto dos outros',
      'Página de novidades mais simples e limpa',
    ],
    fix: [
      'O Google ainda abria na <b>versão antiga</b> em alguns computadores: o Liz agora se apresenta aos sites como um Firefox comum',
    ],
  },
  {
    v: '1.4.3', date: 'dezembro de 2026',
    summary: 'Correções: o Google volta a abrir na versão normal, e a barra lateral não some mais ao arrastar a borda.',
    new: [],
    better: [],
    fix: [
      'O Google abria na <b>versão antiga e simples</b>, com o Google Imagens espremido e as opções da pesquisa sumindo',
      'Arrastar a borda da barra lateral para a esquerda fazia a <b>barra sumir</b> de vez',
    ],
  },
  {
    v: '1.4.2', date: 'dezembro de 2026',
    summary: 'Espaços e pastas ainda mais parecidos com os do Zen: criar espaço na barra lateral, menu completo do espaço, pastas novas e arrastar abas para pastas fechadas.',
    new: [
      '<b>Criar um espaço</b> como no Zen: o painel ocupa a barra lateral, com nome, cor, perfil e tema',
      '<b>Bolinhas dos espaços</b> no rodapé, entre a Biblioteca e o "+"',
      'Menu do espaço como o do Zen: <b>Definir perfil</b>, <b>Compartilhar espaço</b>, <b>Regras de direcionamento</b> e <b>Nova pasta</b>',
      'Botão <b>⋯</b> no nome da pasta, com <b>Excluir pasta</b> e o resto do menu',
    ],
    better: [
      '<b>Pastas com o visual do Zen</b>: ícone de contorno maior, na cor do espaço',
      'Arraste uma aba para uma <b>pasta fechada</b> e ela entra sem precisar abrir a pasta',
      'Abas novas vão <b>para baixo</b>, abaixo de "Nova aba", e as pastas ficam em cima, como no Zen',
      'A pasta abre e fecha clicando em <b>qualquer lugar da linha</b>',
      'O cabeçalho do espaço mostra a <b>setinha</b> e o ⋯ ao passar o mouse',
      'Pasta vazia fica <b>fechada</b>, e Nova pasta nasce vazia, sem abrir aba junto',
      'Modo compacto: sem nenhuma aba, ou com um menu aberto, a <b>barra lateral fica aberta</b>',
    ],
    fix: [
      'Não dava para excluir o espaço quando só havia um',
      'O botão ⋯ do espaço não fechava o menu ao clicar de novo',
      'O botão direito recolhia a barra lateral no modo compacto',
      'A pasta arrastada ficava longe do mouse',
    ],
  },
  {
    v: '1.4.1', date: 'dezembro de 2026',
    summary: 'Pastas e espaços funcionando como no Zen: pasta vazia não some mais, e o espaço Novidades foi embora.',
    new: [],
    better: ['<b>Pastas como as do Zen</b>: fechar a última aba não apaga a pasta, ela fica esperando a próxima aba', 'As novidades abrem como <b>uma aba comum</b> no espaço em que você está'],
    fix: ['As pastas sumiam quando a última aba delas era fechada', 'Dava para ficar preso no espaço Novidades, com as suas abas escondidas'],
  },
  {
    v: '1.4.0', date: 'dezembro de 2026',
    summary: 'O Liz agora fala 41 idiomas, e a barra de abas horizontal ficou mais arrumada.',
    new: ['<b>41 idiomas</b>, os mesmos do Zen: troque em Configurações › Idiomas (o padrão continua português do Brasil)'],
    better: ['Abas na horizontal: <b>conta, extensões e menu</b> foram para a fileira das abas, ao lado da Biblioteca', '<b>Mais nenhuma raposa</b>: o cubo do Liz no lugar das ilustrações do histórico, da conta e das extensões', '<b>Menos trabalho em segundo plano</b>: IA local, fotos das prévias de aba e sugestões patrocinadas desligadas', 'O cubo desta página gira <b>por camadas</b>, como um cubo mágico de verdade, e volta a se resolver'],
    fix: ['Abas na horizontal: clicar na Biblioteca travava e redimensionava a janela', 'Abas na horizontal: o botão da conta voltava para a barra de endereço'],
  },
  {
    v: '1.3.9', date: 'dezembro de 2026',
    summary: 'As novidades abrem no espaço em que você está, e os Essenciais mostram o ícone de cada site desde a abertura.',
    new: [],
    better: ['Depois de atualizar, as novidades abrem no seu espaço atual, sem esconder as suas abas'],
    fix: [
      'Ao atualizar, o Liz pulava para o espaço Novidades e parecia que as abas tinham fechado',
      'Várias abas de novidades se acumulavam a cada atualização',
      'Os Essenciais (Discord, GitHub, Google…) mostravam só a letra do site até você abrir cada um',
    ],
  },
  {
    v: '1.3.7', date: 'dezembro de 2026',
    summary: 'Cinza e Preto entre as cores do Liz, que agora também podem ser escolhidas nas Configurações.',
    new: [
      '<b>Cores Cinza e Preto</b> na introdução e no menu do espaço (o cinza azulado de antes virou Prata)',
      '<b>Cor do Liz em Configurações › Aparência</b>: a cor escolhida pinta todos os espaços',
    ],
    better: [],
    fix: [],
  },
  {
    v: '1.3.6', date: 'dezembro de 2026',
    summary: 'Esta página foi refeita: abertura animada depois de atualizar, demonstrações vivas de cada novidade e o histórico organizado por versão.',
    new: [
      '<b>Abertura animada</b>: depois de atualizar, o cubo se monta, gira e mostra a versão nova antes das novidades',
      '<b>Demonstrações</b>: cada destaque tem uma animação curta mostrando como funciona',
      '<b>Histórico por versão</b>: escolha a versão na barra e veja o que veio de novo, o que melhorou e o que foi corrigido',
    ],
    better: ['A página acompanha o tema claro ou escuro do Liz', 'As animações aparecem mesmo com os efeitos de animação do Windows desligados'],
    fix: [],
  },
  {
    v: '1.3.5', date: 'dezembro de 2026',
    summary: 'O aviso de versão nova ficou no canto inferior direito, e as novidades abrem sozinhas depois de atualizar.',
    new: ['<b>Aviso no canto</b>: quando sai uma versão nova aparece um cartão no canto inferior direito com “Reiniciar e atualizar” e “Ver novidades”'],
    better: ['Os avisos do Liz (como “endereço copiado”) usam o mesmo cartão do canto, nas abas verticais e horizontais'],
    fix: ['As novidades não abriam depois de atualizar quando a pasta Liz Browser Updates já existia'],
  },
  {
    v: '1.3.4', date: 'dezembro de 2026',
    summary: 'Introdução na primeira abertura, com o cubo girando como um cubo mágico.',
    new: [
      '<b>Introdução</b>: escolha o tema, a cor dos espaços, abas na vertical ou na horizontal e o ícone do navegador',
      'Para ver de novo: menu do cubo › <b>Ver introdução</b>',
    ],
    better: ['O tema escolhido na introdução muda o navegador na hora, sem reiniciar'],
    fix: ['A introdução não aparecia em quem instalava o Liz pela primeira vez'],
  },
  {
    v: '1.3.3', date: 'dezembro de 2026',
    summary: 'Ícones do Liz, nenhuma logo do Firefox e a barra de abas horizontal numa fileira só.',
    new: [
      '<b>Ícones do navegador</b> em Configurações › Aparência › Mais ícones: Cubo, Cubo LGBTQIAPN+, Sapinho, Gatinho e Cachorrinho',
      'O ícone escolhido vale para a janela, a barra de tarefas e o atalho',
    ],
    better: [
      'O cubo do Liz no lugar de todas as logos e ilustrações do Firefox',
      'Abas na horizontal: todos os botões numa fileira só, como nos outros navegadores',
    ],
    fix: [],
  },
  {
    v: '1.3', date: 'dezembro de 2026',
    summary: 'Windows e Linux, releases automáticas e vários recursos do Zen.',
    new: [
      '<b>Espiada</b>: Alt+clique num link abre a página num cartão por cima da atual',
      '<b>Renomear abas</b>: clique duas vezes no nome da aba',
      '<b>Controle de mídia</b> no pé da barra lateral quando outra aba está tocando',
      '<b>Atalhos do Zen</b>: Ctrl+Shift+C copia o endereço, Ctrl+Alt+Q/E troca de espaço, Ctrl+Alt+C modo compacto',
      'Botão direito num Essencial › <b>Voltar ao endereço fixado</b>',
    ],
    better: ['O Liz agora compila para Linux, e as atualizações vêm do GitHub'],
    fix: ['O último espaço não some mais', 'A Biblioteca fecha direito no modo compacto'],
  },
  {
    v: '1.2', date: 'dezembro de 2026',
    summary: 'Barra lateral no estilo do Zen.',
    new: ['Menu ⋯ na barra lateral', '<b>Modo compacto</b>', 'Botões copiar endereço e painel do site na barra de endereço', 'Menu do espaço novo'],
    better: ['“Limpar” fica acima de Nova aba'],
    fix: [],
  },
  {
    v: '1.1.x', date: 'dezembro de 2026',
    summary: 'Ajustes depois da 1.1.',
    new: ['Botão direito na barra lateral: Nova pasta e Novo espaço (1.1.6)', 'A setinha do espaço esconde e mostra as pastas dele (1.1.6)'],
    better: [
      'A barra do topo aparece suavemente quando o mouse chega ao topo (1.1.7)',
      'A foto da conta fica ao lado dos botões da janela (1.1.4)',
      'Minimizar, maximizar e fechar sempre visíveis ou só ao passar o mouse (1.1.3)',
      'Abas em repouso ficam com ícone e nome apagados, com transição suave (1.1.1 e 1.1.2)',
    ],
    fix: ['As atualizações limpam o cache de inicialização para as mudanças aparecerem logo (1.1.5)'],
  },
  {
    v: '1.1', date: 'dezembro de 2026',
    summary: 'Conta, paleta de comandos e atualizações automáticas.',
    new: [
      '<b>Sua conta na barra lateral</b>: entre uma vez e o Liz sincroniza favoritos, senhas, histórico e abas',
      '<b>Paleta de comandos</b> no Ctrl+T: pesquise, abra endereços, pule para abas, favoritos e ações do Liz',
      '<b>Pôr aba em repouso</b> com o botão “−” para liberar memória',
      '<b>Atualizações automáticas</b>: o Liz instala sem mostrar janela e reabre com as mesmas abas',
    ],
    better: [], fix: [],
  },
  {
    v: '1.0', date: 'dezembro de 2026',
    summary: 'Primeira versão do Liz com o motor Gecko (Firefox).',
    new: ['<b>Espaços</b> como no Zen, cada um com suas abas e pastas', '<b>Essenciais</b> no topo, iguais em todos os espaços', '<b>Pastas</b> que se movem entre espaços', 'Menu do cubo e visual roxo'],
    better: ['Menos processos e abas paradas descarregadas para gastar menos memória', 'Sem telemetria, estudos ou anúncios'],
    fix: [],
  },
];

// destaques com demonstracao (demo: corner, notes, intro, icons, nofox, horiz, page, ou px:<icone>)
const SPOT = [
  { v: '1.4.0', demo: 'px:spark', title: '41 idiomas', text: 'Português, inglês, espanhol, francês, alemão, japonês, chinês e mais. Configurações › Idiomas.' },
  { v: '1.3.7', demo: 'colors', title: 'Cinza e Preto', text: 'Duas cores novas para o Liz, na introdução, no menu do espaço e em Configurações › Aparência › Cor do Liz.' },
  { v: '1.3.6', demo: 'page', title: 'Novidades com cara nova', text: 'Depois de atualizar, o cubo se monta e mostra a versão nova. Aqui embaixo, cada novidade ganhou uma demonstração animada.' },
  { v: '1.3.5', demo: 'corner', title: 'Aviso no canto', text: 'Versão nova? Um cartão aparece no canto inferior direito. Um clique em “Reiniciar e atualizar” e pronto.' },
  { v: '1.3.5', demo: 'notes', title: 'Novidades abrem sozinhas', text: 'Quando o Liz reinicia numa versão nova, esta página abre no espaço Novidades.' },
  { v: '1.3.4', demo: 'intro', title: 'Introdução', text: 'Tema, cor, abas na vertical ou horizontal e ícone, logo na primeira abertura. Menu do cubo › Ver introdução.' },
  { v: '1.3.3', demo: 'icons', title: 'Ícones do Liz', text: 'Cubo LGBTQIAPN+, Sapinho, Gatinho e Cachorrinho em Configurações › Aparência › Mais ícones.' },
  { v: '1.3.3', demo: 'nofox', title: 'Só o cubo', text: 'Nenhuma logo do Firefox: o cubo do Liz está em todos os cantos do navegador.' },
  { v: '1.3.3', demo: 'horiz', title: 'Abas horizontais numa fileira', text: 'Todos os botões da barra de abas lado a lado, como nos outros navegadores.' },
];

// secao "Para comecar": os recursos que a pagina de boas-vindas do Zen apresenta, no Liz
const GUIDE = [
  ['espacos', 'Espaços', 'Separe as abas de cada parte da sua vida em espaços com cor própria e troque entre eles com Ctrl+Alt+← →.'],
  ['compacto', 'Modo compacto', 'A barra lateral some e a página ocupa a tela toda. Ela volta quando o mouse chega na borda. Ctrl+Alt+C.'],
  ['espiada', 'Espiada', 'Alt+clique num link abre a página num cartão por cima da atual, sem perder o que você estava lendo.'],
  ['dividida', 'Tela dividida', 'Duas abas lado a lado para comparar ou trabalhar nas duas. Menu do Liz › Tela dividida com a próxima aba.'],
];

const FEATURES = [
  ['spaces', 'Espaços', 'Alt+1…9 ou Ctrl+Alt+← → para trocar; solte uma aba no quadradinho para mudá-la de espaço.'],
  ['star', 'Essenciais', 'Sites em blocos no topo, iguais em todos os espaços.'],
  ['folder', 'Pastas', 'Arraste para organizar; botão direito para mover entre espaços.'],
  ['window', 'Espiada', 'Alt+clique num link abre um cartão por cima da página.'],
  ['spark', 'Paleta de comandos', 'Ctrl+T: pesquisa, abas, favoritos, histórico e ações.'],
  ['layers', 'Tela dividida', 'Botão direito numa aba › Dividir.'],
  ['moon', 'Abas em repouso', 'O botão “−” libera a memória de uma aba.'],
  ['pip', 'Picture-in-picture', 'Vídeo flutuando por cima das outras janelas.'],
  ['box', 'Atualizações automáticas', 'Instala sem janela e reabre com as mesmas abas.'],
  ['check', 'Motor Gecko', 'Base do Firefox 162, extensões do addons.mozilla.org, sem telemetria.'],
];

// ================= utilidades =================
const $ = (s, r = document) => r.querySelector(s);
// o Windows com "efeitos de animacao" desligados liga o prefers-reduced-motion; esta pagina e justamente
// a apresentacao animada das novidades, entao as animacoes ficam sempre ligadas aqui.
const reduced = false;
// paginas chrome:// tem innerHTML filtrado (tira botoes, atributos...); o DOMParser monta sem filtro
const parser = new DOMParser();
const frag = (html) => { const f = document.createDocumentFragment(); for (const n of [...parser.parseFromString('<body>' + html.trim(), 'text/html').body.childNodes]) f.append(document.importNode(n, true)); return f; };
const h = (html) => frag(html).firstElementChild;
const CUR = RELEASES[0];

// icones em pixel (grade 12x12): o = cor do Liz, l = clara, w = branca
const PX = {
  update: ['.....oo.....','.....oo.....','.....oo.....','.....oo.....','..oooooooo..','...oooooo...','....oooo....','.....oo.....','............','l..........l','l..........l','llllllllllll'],
  spark:  ['.....o......','.....o......','....olo.....','..ooowoo....','....olo.....','.....o...o..','.....o..olo.','........owo.','.........o..','..o.........','.olo........','..o.........'],
  check:  ['............','..........oo','.........ooo','........ooo.','.......ooo..','.oo...ooo...','.ooo.ooo....','..ooooo.....','...ooo......','....o.......','............','............'],
  folder: ['............','.oooo.......','.ollooooooo.','.ollllllllo.','.oooooooooo.','.ollllllllo.','.ollllllllo.','.ollllllllo.','.ollllllllo.','.oooooooooo.','............','............'],
  window: ['oooooooooooo','owowowoooooo','oooooooooooo','ollllllllllo','looooolllllo','ollllllllllo','looooooooolo','ollllllllllo','loooooollllo','ollllllllllo','oooooooooooo','............'],
  spaces: ['ooooo..lllll','ooooo..lllll','ooooo..lllll','ooooo..lllll','ooooo..lllll','............','............','lllll..ooooo','lllll..ooooo','lllll..ooooo','lllll..ooooo','lllll..ooooo'],
  layers: ['.....oo.....','...oollloo..','.oollllllloo','..oollllloo.','....ooooo...','.oo.......oo','..oolllllo..','....ooooo...','.oo.......oo','..oolllllo..','....ooooo...','............'],
  moon:   ['....oooo....','..oolllo....','.ollllo.....','.olllo......','olllo.......','olllo.......','olllo....o..','.ollloo..o..','.ollllloooo.','..ooollllo..','....oooo....','............'],
  pip:    ['oooooooooooo','o..........o','o..........o','o..........o','o....ooooo.o','o....olllo.o','o....olllo.o','o....ooooo.o','o..........o','oooooooooooo','............','............'],
  star:   ['.....oo.....','....ollo....','....ollo....','oooollllloo.','.olllllllo..','..ollllllo..','..olloollo..','.ollo..ollo.','.oo......oo.','............','............','............'],
  box:    ['..oooooooo..','.ollllllllo.','oooooooooooo','ollllllllllo','ollloooollll','ollllllllllo','ollllllllllo','ollllllllllo','oooooooooooo','............','............','............'],
};
const PXC = { o: '#a855f7', l: '#c9a6f7', w: '#ffffff' };
// os mesmos desenhos dos icones do navegador (scripts/make-icons.py)
const PETS = {
  frog: [{ g: '#4ade80', l: '#bbf7d0', w: '#ffffff', k: '#111827', p: '#f9a8d4' }, ['................', '..gggg....gggg..', '.gwwwkg..gkwwwg.', '.gwwwkg..gkwwwg.', '.gggggggggggggg.', 'gggggggggggggggg', 'ggpggggggggggpgg', 'ggggkkkkkkkkgggg', '.gggggggggggggg.', '..gggggggggggg..', '..gllllllllllg..', '.ggllllllllllgg.', '.gggggggggggggg.', 'gg.gg......gg.gg', '................', '................']],
  cat: [{ o: '#fb923c', d: '#c2410c', p: '#f9a8d4', w: '#fff7ed', k: '#111827' }, ['................', '.o............o.', '.oo..........oo.', '.opo........opo.', '.oppooooooooppo.', '.oooodoooodoooo.', 'oooooooooooooooo', 'ooowkoooooowkooo', 'ooowkoooooowkooo', 'oooooooppooooooo', 'wwoooookkoooooww', 'ooooowwwwwwooooo', '.oooowwwwwwoooo.', '..oooooooooooo..', '................', '................']],
  dog: [{ b: '#c2803c', d: '#78350f', w: '#fef3c7', k: '#111827', p: '#f472b6' }, ['................', '..dd........dd..', '.dddbbbbbbbbddd.', '.ddbbbbbbbbbbdd.', '.ddbbbbbbbbbbdd.', '.ddbkbbbbbbkbdd.', '.ddbbbbbbbbbbdd.', '.dd.bbwwwwbb.dd.', '.dd.bwwkkwwb.dd.', '....bwwwwwwb....', '....bbwppwbb....', '.....bbppbb.....', '......bbbb......', '................', '................', '................']],
};
function pxSvg(grid, colors = PXC) {
  const n = grid.length; let r = '';
  grid.forEach((row, y) => [...row].forEach((ch, x) => { if (colors[ch]) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${colors[ch]}"/>`; }));
  return `<svg class="px" viewBox="0 0 ${n} ${n}" xmlns="http://www.w3.org/2000/svg">${r}</svg>`;
}

// ================= cubo magico =================
const CUBE = ['#c48cff', '#a971ec', '#8f56da', '#a971ec', '#8f56da', '#753bc8', '#8f56da', '#753bc8', '#5b21b6'];
const PRIDE = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#24408e', '#732982', '#5bcefa', '#f5a9b8', '#ffffff'];
function makeCube(box, colors = CUBE, assemble = false) {
  box.textContent = '';
  const cur = colors.slice();
  const cells = cur.map((c, k) => {
    const i = document.createElement('i');
    i.style.left = (k % 3) * 35 + '%'; i.style.top = Math.floor(k / 3) * 35 + '%'; i.style.background = c;
    if (assemble) {
      const a = Math.random() * Math.PI * 2, d = 260 + Math.random() * 200;
      i.style.setProperty('--fx', Math.cos(a) * d + 'px'); i.style.setProperty('--fy', Math.sin(a) * d + 'px');
      i.style.setProperty('--fr', (Math.random() * 540 - 270) + 'deg');
      i.style.animationDelay = (k * 55) + 'ms';
    }
    box.append(i); return i;
  });
  if (assemble) { box.classList.add('assemble'); setTimeout(() => box.classList.remove('assemble'), 1500); }
  // gira uma camada como num cubo de verdade: a fileira (ou coluna) desliza uma casa e a peca
  // que sai por um lado entra pelo outro. m = [coluna?, indice, sentido +1/-1]
  let busy = false;
  const slide = ([col, n, d]) => new Promise((done) => {
    if (busy) { done(); return; }
    busy = true;
    const idx = [0, 1, 2].map((k) => (col ? k * 3 + n : n * 3 + k));
    const step = box.clientWidth * .35;
    const out = idx[d > 0 ? 2 : 0], at = (d > 0 ? -1 : 3) * 35 + '%';
    const ghost = document.createElement('i');
    ghost.style.left = col ? n * 35 + '%' : at; ghost.style.top = col ? at : n * 35 + '%'; ghost.style.background = cur[out];
    box.append(ghost); box.style.overflow = 'hidden';
    const tf = col ? `translateY(${d * step}px)` : `translateX(${d * step}px)`;
    const an = [...idx.map((i) => cells[i]), ghost].map((e) => e.animate([{ transform: 'none' }, { transform: tf }], { duration: 420, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' }));
    an[0].finished.then(() => {
      const vals = idx.map((i) => cur[i]);
      idx.forEach((i, j) => { cur[i] = vals[(j - d + 3) % 3]; cells[i].style.background = cur[i]; });
      an.forEach((a) => a.cancel()); ghost.remove(); box.style.overflow = '';
      busy = false; done();
    }, () => { busy = false; done(); });
  });
  const randomMove = (last) => { let m; do m = [Math.random() < .5, Math.floor(Math.random() * 3), Math.random() < .5 ? 1 : -1]; while (last && last[0] === m[0] && last[1] === m[1]); return m; };
  const turn = () => slide(randomMove());
  return { cells, turn, slide, randomMove, box };
}
// embaralha algumas camadas, espera e desfaz na ordem contraria (o cubo volta resolvido), sem parar
function spinForever(cube, every, delay = 0) {
  if (reduced) return;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const pause = every / 1800;
  (async () => {
    await wait(delay);
    for (;;) {
      if (document.hidden) { await wait(1000); continue; }
      const ms = [];
      for (let k = 0; k < 4; k++) ms.push(cube.randomMove(ms[ms.length - 1]));
      for (const m of ms) { await cube.slide(m); await wait(160 * pause); }
      await wait(900 * pause);
      for (const m of ms.reverse()) { await cube.slide([m[0], m[1], -m[2]]); await wait(160 * pause); }
      await wait(1700 * pause);
    }
  })();
}

// ================= particulas (confete em pixels e poeira) =================
const fx = $('#fx'), ctx = fx.getContext('2d');
let parts = [], running = false;
function fit() { fx.width = innerWidth * devicePixelRatio; fx.height = innerHeight * devicePixelRatio; }
fit(); addEventListener('resize', fit);
function burst(x, y, n = 90) {
  if (reduced) return;
  const cols = ['#c084fc', '#a855f7', '#ec4899', '#6366f1', '#e9d5ff', '#f9a8d4', '#fde68a'];
  for (let k = 0; k < n; k++) {
    const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 9;
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 4, g: .25, s: 4 + Math.random() * 6, c: cols[k % cols.length], r: Math.random() * 6, vr: Math.random() * .3 - .15, life: 1, fade: .008 + Math.random() * .01 });
  }
  if (!running) { running = true; requestAnimationFrame(tick); }
}
function tick() {
  const d = devicePixelRatio;
  ctx.clearRect(0, 0, fx.width, fx.height);
  parts = parts.filter((p) => p.life > 0);
  for (const p of parts) {
    p.vx *= .985; p.vy = p.vy * .985 + p.g; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life -= p.fade;
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5)); ctx.translate(p.x * d, p.y * d); ctx.rotate(p.r);
    ctx.fillStyle = p.c; ctx.fillRect(-p.s * d / 2, -p.s * d / 2, p.s * d, p.s * d); ctx.restore();
  }
  if (parts.length) requestAnimationFrame(tick); else { running = false; ctx.clearRect(0, 0, fx.width, fx.height); }
}

// ================= pagina (1.4.5: no estilo "What's new") =================
// 1.4.5: logo animado novo (cubo magico de verdade, liz-cube.js), igual em todo o Liz e no site
LizCubeAnim.mount($('#brand-cube'), reduced ? { algs: [] } : {});
// cubo decorativo no rodape, como o do Liz
CUBE.forEach((c, k) => { const i = document.createElement('i'); i.style.left = (k % 3) * 35 + '%'; i.style.top = Math.floor(k / 3) * 35 + '%'; i.style.opacity = .35 + (k % 4) * .18; $('#deco').append(i); });
// cartoes com video (como na pagina de boas-vindas do Zen): clicar troca o video da direita
function tour(feats, stage, list) {
  feats.textContent = ''; stage.textContent = '';
  const cards = [], vids = [];
  const pick = (k) => {
    cards.forEach((c, j) => c.classList.toggle('on', j === k));
    vids.forEach((v, j) => {
      v.classList.toggle('on', j === k);
      if (j === k) { v.currentTime = 0; v.play().catch(() => {}); } else v.pause();
    });
  };
  list.forEach(([key, title, text], k) => {
    const c = h(`<button class="feat rise"><b></b><span></span></button>`);
    c.querySelector('b').textContent = title; c.querySelector('span').textContent = text;
    c.addEventListener('click', () => pick(k));
    feats.append(c); cards.push(c);
    const img = /\.(jpg|png)$/.test(key);
    const v = document.createElement(img ? 'img' : 'video');
    if (img) { v.play = () => Promise.resolve(); v.pause = () => {}; v.src = `chrome://branding/content/liz-notes-${key}`; }
    else { v.muted = true; v.loop = true; v.playsInline = true; v.preload = k ? 'metadata' : 'auto'; v.src = `chrome://branding/content/liz-notes-${key}.webm`; }
    v.setAttribute('aria-label', title);
    stage.append(v); vids.push(v);
  });
  pick(0);
}
function showRelease(r) {
  $('#ver').textContent = CUR.v;
  $('#lede').textContent = CUR.summary;
  $('#changes-title').textContent = r === CUR ? 'Tudo o que mudou' : 'O que mudou na ' + r.v;
  $('#date').textContent = r.v + ' · ' + r.date;
  const list = [...r.new, ...r.better, ...r.fix];
  $('#items').replaceChildren(frag(list.map((t) => `<li>${t}</li>`).join('')));
  $('#full').href = 'https://liz-browser.github.io/patchnotes.html#v' + r.v;
  $('#older').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.textContent === r.v));
  document.title = 'Novidades do Liz Browser ' + CUR.v;
}
RELEASES.forEach((r) => {
  const b = h(`<button>${r.v}</button>`);
  b.addEventListener('click', () => { showRelease(r); $('#changes-title').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  $('#older').append(b);
});
$('#older-btn').addEventListener('click', () => $('#older').classList.toggle('open'));
// entrada em sequencia: o que esta na tela aparece um depois do outro; o resto, ao rolar ate ele
const io = new IntersectionObserver((es) => {
  let k = 0;
  es.forEach((e) => { if (e.isIntersecting) { e.target.style.setProperty('--d', (k++ * .09) + 's'); e.target.classList.add('in'); io.unobserve(e.target); } });
}, { threshold: .06 });
// ================= abertura (so quando acabou de atualizar) =================
const splash = $('#splash');
let started = false;
function startPage() {
  if (started) return; started = true;
  showRelease(CUR);
  if (CUR.show) tour($('#feats-new'), $('#stage-new'), CUR.show); else $('#tour-new').hidden = true;
  tour($('#feats-guide'), $('#stage-guide'), GUIDE);
  // o video entra primeiro, depois o titulo, o texto e os cartoes, como no Zen
  const first = [$('#stage-new'), ...document.querySelectorAll('.hero .rise'), ...$('#feats-new').children];
  first.forEach((el, k) => { el.style.setProperty('--d', (k === 0 ? 0 : .25 + k * .12) + 's'); requestAnimationFrame(() => el.classList.add('in')); });
  document.querySelectorAll('.rise:not(.in)').forEach((el) => { if (!first.includes(el)) io.observe(el); });
}
let splashAnim = null;
function playSplash() {
  if (reduced) { startPage(); return; }
  scrollTo(0, 0);
  document.body.classList.add('splashing');
  splash.hidden = false; splash.classList.remove('out');
  // reinicia as animacoes do texto e da barra
  splash.querySelectorAll('.label small, .skip, .bar').forEach((el) => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; });
  const ver = $('#splash-ver'); ver.textContent = '';
  [...CUR.v].forEach((ch, k) => ver.append(h(`<span style="animation-delay:${1.05 + k * .09}s">${ch}</span>`)));
  const sc = $('#splash-cube');
  sc.classList.remove('enter'); void sc.offsetWidth; sc.classList.add('enter');
  splashAnim?.stop();
  splashAnim = LizCubeAnim.mount(sc, { algs: LizCubeAnim.SHORT, loop: false });
  const turns = [];
  let done = false;
  const finish = () => {
    if (done) return; done = true;
    turns.forEach(clearTimeout); clearTimeout(auto);
    const r = $('#splash-cube').getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, 140);
    splash.classList.add('out');
    document.body.classList.remove('splashing');
    setTimeout(() => { splash.hidden = true; }, 800);
    startPage();
  };
  const auto = setTimeout(finish, Math.max(3800, splashAnim.duration + 500));
  splash.onclick = finish;
  addEventListener('keydown', finish, { once: true });
}
$('#replay').addEventListener('click', () => { started = true; playSplash(); });
addEventListener('hashchange', () => { if (location.hash === '#atualizado') playSplash(); });

if (location.hash === '#atualizado') playSplash(); else startPage();
