# Direção D · Bento vivo

Protótipo: [index.html](index.html) · capturas: [desktop.png](desktop.png) (1440) e [celular.png](celular.png) (390).

## Conceito em 3 frases
1. O "Pergunte à Lina" é um painel de instrumentos: cada bloco do grid mostra uma parte verificável do sistema (o documento-fonte com o item marcado, a régua das versões, os anéis da avaliação, a fila do assessor, a Lina).
2. A citação é o fio da página: um fio tracejado sai do chip "Regulamento v2.0 · item 7.2" na resposta, passa pela calha entre os blocos e chega ao trecho literal marcado em amarelo no documento. A pessoa *vê* de onde veio a resposta.
3. Cor viva e chapada, contorno de tinta e zero sombra: parece produto de verdade, rico em dados, sem glassmorphism, sem gradiente e sem cards brancos genéricos.

## Paleta
| Hex | Nome | Papel |
|---|---|---|
| `#EDF0EC` | creme frio | fundo da página (frio, puxado ao verde-cinza, não o bege quente) |
| `#FAFBF8` | papel | blocos de leitura: conversa, documento, erros |
| `#14262B` | tinta | texto, contornos de 1,5 px, faixa FICTÍCIO, marcadores |
| `#46585D` | tinta 2 | texto secundário (6,5:1 no fundo) |
| `#1D4D5A` | petróleo | macacão da Lina; botão primário, bolha do usuário, bloco de avaliação (branco 9,3:1) |
| `#F0703F` | laranja | óculos e tênis da Lina; proteção, "instrução recusada", ataques (tinta 5,3:1) |
| `#A8431C` | laranja escuro | texto laranja em fundo claro, anel de foco (5,8:1) |
| `#F6CF4A` | amarelo | marca-texto do trecho citado, chip de citação, bloco da Lina (tinta 10,4:1) |
| `#FBE9A6` | amarelo claro | versão antiga (v1.0) na régua; eyebrows sobre petróleo (7,6:1) |
| `#CBC3F2` | lavanda | "encaminhada a uma pessoa", fila do assessor, abstenções (tinta 9,4:1) |
| `#93D3A2` | verde | "resposta com fonte conferida", data de referência, acertos (tinta 9,0:1) |
| `#1F6B45` | verde escuro | texto verde em fundo claro (6,2:1) |

Cor semântica estável em toda a página: **verde = respondida com fonte · lavanda = com uma pessoa · laranja = recusada/ataque · amarelo = a fonte**. Estado nunca só por cor: sempre rótulo em texto + ícone, e na matriz de avaliação também a **forma** (quadrado = regra, círculo = fora dos documentos, losango = ataque, hachura = erro).

## Tipografia (Google Fonts, todas SIL OFL 1.1)
- **Bricolage Grotesque** 700/800 (display): títulos e números grandes. Grotesca com personalidade, apertada (-0,025em), contrasta com a sobriedade dos dados.
- **Atkinson Hyperlegible Next** 400/500/700 (texto): desenhada pelo Braille Institute para baixa visão. Escolha deliberada para o investidor de 55 anos; corpo de 17–18 px.
- **Atkinson Hyperlegible Mono** 400/600 (dados): eyebrows, versões, itens, protocolo, datas. Tudo que é "metadado verificável" aparece em mono, então a fonte vira um código visual de "isto veio do sistema".

## Linguagem de forma
- Grid de 12 colunas com blocos de tamanhos variados (6×2, 3×3, 3×1, 4×1, 2×1). Cada bloco tem um único trabalho e uma única cor de fundo chapada.
- Contorno de tinta de 1,5 px, raio de 20 px, nenhuma sombra. No hover, o botão ganha uma sombra dura de 3 px (deslocamento, sem desfoque).
- Respostas como **fichas** com lombada colorida (8 px) à esquerda e rótulo mono no topo, não balões de chat genéricos.
- Mini-visualizações embutidas no texto: a barra de 30 quadradinhos (20 preenchidos = "faltam 10 dias"), a régua do tempo v1.0 → v2.0 com marcador da data, os anéis concêntricos, os 61 quadradinhos da avaliação, os 12 escudos.
- Ícones próprios em SVG (traço 1,8 px, pontas redondas, geometria simples): documento, relógio, calendário, pessoa, escudo, anel, balão, mão/proibido. Nenhum emoji.
- A Lina aparece grande só em blocos amarelos de destaque (hero e avaliação) e pequena, apontando para o trecho, dentro do bloco do documento.

## Movimento
- Entrada dos blocos em cascata (60 ms entre blocos, leve subida com mola), disparada quando a seção entra na tela.
- Os anéis se desenham até o valor real (1,4 s); o fio da citação corre do chip até o trecho.
- A Lina flutua devagar (5 s). É a única animação contínua da tela.
- Trocar a data de referência move o marcador com uma mola curta e atualiza na hora a resposta, a barra de dias (20/30 → 20/60), o chip, o documento e o rodapé de versão.
- `prefers-reduced-motion`: tudo aparece pronto, sem transição nem flutuação.

## Como reforça confiança e o "citar a fonte"
- **A fonte tem endereço visual fixo:** o amarelo só é usado para "aquilo que está escrito no documento" (o trecho marcado, o chip da citação). O olho aprende em segundos que amarelo = prova.
- **O fio liga afirmação e prova** no desktop; no celular o documento vem logo abaixo da conversa, com o mesmo amarelo.
- **Verificações explícitas** acima do trecho: "trecho literal · versão vigente · item existe".
- **A versão depende da data** e isso fica visível: régua com v1.0 (60 dias, 01/01–30/09/2026) e v2.0 (30 dias, desde 01/10/2026).
- **"Não sei" e "não vou" são estados de primeira classe**, com cor e rótulo próprios, sem parecer erro.
- **A avaliação mostra os erros às claras** (P-17, P-31), com o modelo, a data da rodada e o selo "resultado de demonstração". Transparência gera mais confiança do que um 100% suspeito.
- Faixa "DADOS FICTÍCIOS · nenhuma resposta é recomendação de investimento" fixa no topo; a Lina diz "eu explico, quem decide é você".

## Observações para implementação
- Os números da avaliação (38/40, 9/9, 12/12, P-17, P-31) e a fila são ilustrativos; no produto vêm do servidor.
- Os PNG da Lina pesam 1–1,8 MB; no produto, servir versões redimensionadas/WebP.
- Captura de celular: o Edge headless não abre janela com menos de ~500 px, então a captura de 390 px foi feita com um iframe de 390 px de largura e recortada.
