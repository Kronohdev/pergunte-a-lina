# Direção C · Estúdio noturno

Protótipo: [index.html](index.html) · Capturas: [desktop.png](desktop.png) (1440) e [celular.png](celular.png) (390)

## Conceito em 3 frases
A Lina trabalha num estúdio à noite: o fundo é azul-petróleo quase preto e a única luz forte da tela é a lanterna, que cai sempre sobre a fonte. Cada resposta traz o documento como uma folha no escuro, e só o trecho literal que sustenta a resposta fica iluminado (7.1 e 7.3 continuam legíveis, mas na sombra). O drama vem da luz, não de efeitos: a luz quente marca "isto está no documento", a luz fria marca "isto vai para uma pessoa", e o laranja da Lina marca "isto foi recusado".

## Paleta
| Nome | Hex | Papel |
|---|---|---|
| Abismo | `#061317` | Fundo da página (petróleo profundo, nunca preto puro) |
| Palco | `#0B2228` | Superfícies: camarim da Lina, painel de data, faixa v1.0 |
| Palco 2 | `#123039` | Superfícies elevadas, trilho da régua, faixa v2.0 |
| Papel | `#F4E9D8` | Texto principal e o trecho iluminado (mais de 15:1 sobre o Abismo) |
| Papel 2 | `#B9CACB` | Texto secundário, rótulos em mono (cerca de 10:1) |
| Sombra | `#8FA6A8` | Linhas do documento fora da luz (6,8:1: na sombra, mas legíveis em AA) |
| Lanterna | `#F5B062` | Luz quente: citação, número do item, CTA principal, holofote da linha do tempo |
| Tinta | `#160D05` | Texto sobre a Lanterna (botões, rótulo do holofote, `ins` do diff) |
| Ciano | `#7FD6E0` | Luz fria: encaminhamento a uma pessoa, protocolo, anel de foco, link secundário |
| Brasa | `#E58250` | Laranja dos óculos da Lina: instrução recusada, `del` do diff |

Regra: a Lanterna nunca vira decoração. Se algo brilha em âmbar, esse algo veio de um documento ou é a ação principal.

## Tipografia (Google Fonts, todas com licença SIL OFL 1.1)
- **Newsreader** (display e trechos de documento): títulos grandes com itálico âmbar, as perguntas do usuário e o texto literal dos documentos. Serifa editorial, com cara de documento oficial e calor humano.
- **Figtree** (texto e interface): corpo de 18 px, respostas da Lina e botões. Humanista e legível para quem tem 55 anos.
- **IBM Plex Mono** (dados e referências): documento, versão, item, datas, protocolo, horários, eixo da linha do tempo. Mono em caixa alta e espaçada, como a claquete de um roteiro.

## Linguagem de forma
- A conversa é formatada como **roteiro de cena**: rótulos em mono `VOCÊ` / `LINA` numa coluna à esquerda e falas sem balão. A pergunta vem em itálico serifado e a resposta em sans, com um fio vertical cuja cor indica o tipo de resposta (âmbar = com fonte, ciano = encaminhada, brasa = recusada). Abandona de propósito o layout de chat com balões.
- Fios finos de 1 px em papel a 14–26%, cantos de 3 a 8 px (sem pílulas, exceto nos botões), nenhuma sombra cinza: profundidade só por luz e escuro.
- **Assinatura:** o cone de luz. Ele aparece em três escalas: o holofote sobre a Lina no hero, a lâmpada no topo da folha da citação (o feixe cai sobre o item 7.2) e o holofote que percorre a linha do tempo até a data de referência.
- A Lina em cena: grande e iluminada no hero (`ola`), no camarim ao lado da conversa (`explicando`), em miniatura no encaminhamento (`alerta`) e assistindo à linha do tempo (`comparando`). O brilho que o kit já traz nas poses vira luz de palco sobre o fundo escuro.

## Movimento
- A Lina flutua devagar (6 s, 10 px) só no hero.
- As falas entram em sequência (fade + 14 px, 0,7 s), como linhas de um roteiro sendo lidas.
- O ponto de luz sobre o trecho "respira" (opacidade de 0,85 a 1 em 4 s).
- O holofote da linha do tempo desliza até a data escolhida (0,6 s). A faixa da versão vigente acende, a outra apaga, e o limite da régua anda de 30 para 60 dias.
- Com `prefers-reduced-motion`, tudo fica estático e no estado final.

## Visualização escolhida: linha do tempo das regras
Combina com a direção porque mostra o produto pela metáfora da luz: arrastar o controle move o holofote. A data de referência é uma só para a página inteira: o seletor do chat e o controle da linha do tempo ficam sincronizados. Em 15/08/2026, a citação do chat passa a ser o Regulamento v1.0 ("60 dias") e a frase "faltam 40 dias" se atualiza. A régua do resgate (0 a 70 dias, "você: 20 dias") e o diff do item 7.2 (`60` riscado, `30` destacado) explicam a mudança em segundos.

## Como reforça confiança e o "citar a fonte"
- **A fonte é literalmente o lugar mais iluminado da tela.** O olho vai primeiro para o trecho literal, depois para o cabeçalho em mono (documento · versão · vigência · item · FICTÍCIO) e por fim para "Trecho literal conferido no documento".
- **O contexto continua visível:** 7.1 e 7.3 aparecem na sombra para mostrar que o trecho não foi recortado para enganar ninguém.
- **"Não sei" tem luz própria:** o encaminhamento usa a luz fria, uma moldura tracejada (lugar vazio na estante) e o protocolo em mono. É um estado legítimo, não um erro.
- **A recusa é sóbria:** a instrução maliciosa aparece riscada com o rótulo "instrução recusada" e a Lina repete a regra vigente.
- **Honestidade:** o selo "Dados fictícios" aparece em todas as seções, há um aviso de que a Lina não recomenda investimentos e nenhuma promessa de rentabilidade.
- **Acessibilidade:** todo texto atende a AA, nenhum estado depende só da cor (há rótulo e ícone), o foco é visível (ciano, 2 px), os alvos têm pelo menos 44 px, o corpo tem 17–18 px e o controle tem `aria-valuetext` com data e versão.

## Observações para implementação
- O cone da citação é um `::before` com `clip-path` dentro da linha acesa. Funciona com qualquer quebra de linha.
- O grão de filme (SVG `feTurbulence` com 7% de opacidade e `overlay`) é opcional e pode sair se pesar em celulares fracos.
- `backdrop-filter` aparece só na ficha flutuante do hero e tem fallback de cor sólida translúcida.
