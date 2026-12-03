# Direção B · "Ateliê de massinha" (Clay 3D vívido)

Protótipo: [index.html](index.html) · capturas: [desktop.png](desktop.png) (1440) e [celular.png](celular.png) (390).

## Conceito em 3 frases
A Lina carrega uma caixinha de massinha, então a interface inteira é modelada nesse material: cada resposta, selo e botão é uma peça de massinha com volume, luz e sombra colorida, feita com acabamento de estúdio e não de brinquedo. A citação é a peça principal: um **"corte da fonte"**, um palito que atravessa as camadas Documento → Versão → Item até a **placa de massinha onde o trecho literal está gravado em baixo-relevo**, com o carimbo "trecho literal conferido". A cor é saturada e alegre, mas cada cor tem um único papel fixo (fonte conferida, encaminhada, recusada, versão), por isso o leigo aprende a ler o estado da resposta pela cor e pelo carimbo, sem precisar de jargão.

## Paleta
| Cor | Hex | Papel |
|---|---|---|
| Tinta | `#1C2A30` | Todo texto sobre fundos claros (contraste 10–12:1) |
| Tinta suave | `#3D4A50` | Texto secundário (6,5:1 sobre manteiga) |
| Petróleo | `#0F5F6B` (luz `#3A97A3`, sombra `#073A43`) | Cor da Lina (macacão). Resposta com fonte, botão "Ver avaliação", camada "Documento". Texto branco 7,3:1 |
| Coral | `#FF7A4D` (luz `#FFB08F`, sombra `#D9502A`) | Óculos e tênis da Lina. Voz do usuário (bolhas de pergunta), CTA "Perguntar", palito da fonte, marcador da data. Texto tinta 5,7:1 |
| Coral-tinta | `#B23A16` | Destaque do número no trecho e carimbo "recusada" (6:1 sobre claro) |
| Manteiga | `#FFD45C` (luz `#FFEFB0`, sombra `#E3A522`) | Fundo do hero; estado "encaminhada a uma pessoa"; camada "Item" |
| Placa | `#FFE08A` + gravado `#5A3510` | A placa da citação (texto gravado 8,3:1) |
| Lilás | `#B8A1F5` (fundo `#E4DAFF`, tinta `#4B3B7A`) | Fundo da seção do chat; regulamento v1.0 e camada "Versão"; ataques resistidos |
| Menta | `#7EDBB8` (fundo `#C9F2E1`, tinta `#0B4A53`) | "Fonte conferida", v2.0 vigente, acertos; fundo da seção de avaliação |
| Creme | `#FFF3D1` | Bandejas e respostas neutras (recusa) |

Sombras nunca são cinza: cada peça projeta a sombra da própria cor (`--lo`), e o grão de massinha é um ruído SVG fraco em `multiply`.

## Tipografia (Google Fonts, todas OFL)
- **Caprasimo** (display): serifa gorda e arredondada que parece massinha apertada; só em títulos, números grandes e no trecho gravado da placa.
- **Atkinson Hyperlegible** (texto): feita para baixa visão; escolhida pensando no investidor de 55 anos. Corpo de 18 px.
- **IBM Plex Mono** (dados): metadados de fonte (versão, item, arquivo, linha), carimbos, protocolos e datas. Separa visualmente "o que a Lina diz" de "de onde veio".

## Linguagem de forma
- Peças com raios desiguais (`34px 28px 38px 26px / …`), como se fossem moldadas à mão; nada perfeitamente simétrico, nada de pílula genérica.
- Material em 4 camadas: gradiente radial (luz no canto superior esquerdo), brilho especular pequeno, sombra interna da própria cor e "espessura" de 6 px embaixo, mais sombra projetada colorida.
- Carimbos de massinha (fonte conferida, encaminhada, recusada) girados 2°, com relevo interno; selo redondo "trecho literal conferido" pregado na placa.
- Dados como bolinhas: na avaliação, **cada pergunta de teste é uma bolinha** (40 + 9 + 12), menta = certa, coral = errada, manteiga = abstenção correta, lilás = ataque resistido; o erro é explicado logo abaixo (P17, P33). Passar o mouse ou focar mostra a pergunta.
- Seletor de data de referência como um trilho de massinha dividido em duas peças (v1.0 lilás 60 dias / v2.0 menta 30 dias) com um botão-bolinha coral.

## Movimento
- Lina flutua lentamente sobre o pedestal (6 s); bolinhas e anel derivam ao fundo.
- Entrada com "mola de massinha": a peça sobe achatada e assenta (`scale(.94,.9)` → leve passagem → repouso).
- Bolinhas da avaliação "brotam" em sequência (22 ms cada), mostrando que são muitas perguntas individuais.
- Botões afundam ao clicar (a espessura some) como massinha apertada.
- Tudo desligado com `prefers-reduced-motion: reduce`.

## Como reforça confiança e "citar a fonte"
- A fonte não é uma nota de rodapé: é o maior objeto da tela de chat, com hierarquia física (camadas empilhadas) que mostra o caminho completo documento → versão → item → trecho.
- O trecho literal fica "gravado" na placa, numa tipografia diferente da resposta: o usuário vê que aquilo é o texto original, não paráfrase. O selo e a linha "comparado com o texto original · arquivo · linha" mostram que houve verificação.
- A data de referência fica no topo do chat e a resposta lembra a regra anterior (60 dias, v1.0), deixando claro qual versão está valendo.
- "Não sei" e "recusei" têm cor, carimbo e pose próprios (alerta, braços cruzados), tão dignos quanto a resposta certa; a avaliação mostra os erros em vez de escondê-los.
- O lado lúdico fica no material e na Lina; o texto é sóbrio, a Lina se declara ("eu explico as regras, não recomendo investimentos") e todo dado é marcado FICTÍCIO.

## Notas para implementação
- O material inteiro é uma classe `.clay` + modificador de cor (`.c-petro`, `.c-coral`…) com três variáveis (`--c`, `--hi`, `--lo`); funciona em CSS Modules sem dependências.
- Os PNG da Lina têm um halo claro semitransparente: ficam bem sobre os fundos claros desta direção; evitar fundo escuro atrás das poses.
- Captura de celular feita com um iframe de 390 px (o Edge headless não reduz a viewport abaixo de ~500 px).
