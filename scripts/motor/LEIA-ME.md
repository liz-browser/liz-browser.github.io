# Robô do motor

Mantém o Liz no Firefox mais novo sem ninguém abrir nada. Roda no GitHub Actions (`.github/workflows/motor.yml`), de graça, porque o repositório é público.

## O que ele faz

Duas vezes por dia ele pergunta à Mozilla qual é o Firefox atual. Se for mais novo que o do Liz publicado:

1. pega o código da **última versão publicada** (nunca o que está em obras no `main`) e troca o motor;
2. compila Windows e Linux;
3. testa os dois pacotes prontos (`testar.py`): instalação nova, espaços, pastas, temas, sites, vídeo, configurações, senhas, e a atualização por cima de um Liz usado, conferindo que nada se perdeu;
4. se tudo passar, publica a Release, atualiza o site, o `CHANGELOG.md` e o `FIREFOX_VERSION` do `main`, e chama o winget;
5. se algo falhar, **nada sai**: a versão atual continua no ar e ele abre uma issue marcando o responsável.

Versão só de motor tem quatro números: `1.4.9` → `1.4.9.1` → `1.4.9.2`. A próxima versão com novidades segue com três (`1.4.10`, `1.5.0`).

Firefox "redondo" (163.0) espera 2 dias, porque a Mozilla costuma soltar uma correção logo depois. Correções (163.0.1) entram no mesmo dia.

## Ligar, desligar e ensaiar

| O quê | Onde |
|---|---|
| Ligar | *Settings › Secrets and variables › Actions › Variables*: `LIZ_MOTOR` = `ligado` |
| Desligar | apagar essa variável |
| Ensaio (compila e testa, não publica) | *Actions › Motor › Run workflow*, com "Ensaio" marcado |
| Tirar uma versão ruim do ar | *Actions › Parar uma versão › Run workflow* |
| Tentar de novo depois de 3 falhas | fechar a issue que ele abriu |

Variáveis opcionais: `LIZ_MOTOR_ESPERA_DIAS` (2), `LIZ_MOTOR_AVISAR` (usuário do GitHub avisado), `LIZ_MOTOR_CANAL` (`normal` ou `esr`).

**Antes de ligar pela primeira vez, faça um ensaio.** *Settings › Actions › General › Workflow permissions* precisa deixar os workflows escreverem, e o `main` não pode exigir pull request para o robô.

## Regra para quem lança versão com novidades

O robô sobe o `FIREFOX_VERSION` do `main`. Antes de compilar no PC, atualize o `main` e use **esse** Firefox. Uma versão com motor mais velho que o publicado não abre o perfil das pessoas (o Firefox recusa voltar de versão).

## Canal ESR

O ESR é o Firefox de suporte longo: recebe as correções de segurança no mesmo ritmo, mas muda muito menos, então o Liz quebra menos. Hoje não dá: o ESR atual é o 153, mais velho que o motor do Liz. O próximo, 175, está previsto para 29/06/2027. Com `LIZ_MOTOR_CANAL` = `esr`, o robô segue o Firefox normal até um ESR alcançar o motor do Liz e fica nele a partir daí.

## O que ainda pede uma pessoa

- Quando a Mozilla muda uma parte que o Liz altera, o `apply.py` ou os testes falham e alguém precisa ajustar o código.
- Hoje o instalador sai sem assinatura (a SignPath não aprovou o pedido). Se um dia houver assinatura pela SignPath, a regra deles exige que uma pessoa aprove cada versão no site deles. O robô espera 5 horas pelo clique.
- O GitHub desliga tarefas agendadas depois de 60 dias sem atividade no repositório. Cada atualização publicada conta como atividade. Se desligar, o GitHub avisa, e religa em *Actions › Motor › Enable workflow*.
- O Liz para Android não passa por aqui.
