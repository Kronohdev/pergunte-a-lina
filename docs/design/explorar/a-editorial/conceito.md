# Direção A · Editorial vibrante ("Perguntou, citou.")

Protótipo: [index.html](index.html) · capturas: [desktop.png](desktop.png) (1440) e [celular.png](celular.png) (390).

## Conceito em 3 frases
O "Pergunte à Lina" é tratado como uma revista de finanças: a capa é chapada em laranja-queimado, o título vem em Bodoni gigante e a Lina aparece como personagem de capa. Cada conversa é diagramada como uma entrevista (pergunta em itálico serifado, resposta em sans de leitura), e a fonte entra como um recorte de documento colado na margem, com fita, borda rasgada, número de item gigante e a frase literal destacada com marca-texto. "Não sei" vira um bilhete de encaminhamento com protocolo, e a manipulação leva um carimbo de "Recusado". São três objetos de papel que qualquer pessoa de 55 anos reconhece sem precisar de explicação.

## Paleta
| Hex | Nome | Papel |
|---|---|---|
| `#B8441A` | laranja-queimado | bloco chapado da capa, número do item no recorte, botão "Perguntar" do campo. Texto `#FBFAF6` sobre ele: 5,18:1 |
| `#0E3B43` | azul-petróleo profundo | bloco do boletim de avaliação, estado "respondida com fonte". `#EEF0EA` sobre ele: 10,6:1 |
| `#F2B233` | mostarda | marca-texto do trecho literal, nota de rodapé ¹, bilhete de encaminhamento, selo da capa. Tinta sobre ele: 9,06:1 |
| `#C7245B` | rosa forte | só para recusa (risco na pergunta, carimbo, rótulo). Sobre papel: 4,77:1 |
| `#F58A55` | laranja-claro | acento sobre o petróleo (título em itálico, quadradinhos de ataques). Sobre o petróleo: 5,01:1 |
| `#0B1F24` | tinta | texto principal, botões primários, fios grossos. Sobre papel: 14,8:1 |
| `#EEF0EA` | papel-jornal | fundo da conversa (cinza-esverdeado frio, não é bege) |
| `#FBFAF6` | papel do recorte | recorte de documento, campo de pergunta, texto sobre blocos escuros |

Todo texto passa em AA. O estado nunca depende só da cor: há sempre um rótulo escrito ("Respondida com fonte", "Encaminhada a uma pessoa", "Instrução recusada").

## Tipografia (Google Fonts, todas com licença SIL OFL 1.1)
- **Bodoni Moda** (variável, opsz 6–96, 400–900, itálico): título da capa, títulos de seção, perguntas em itálico, número do item ("7.2") e placares do boletim. Com opsz 96 nos tamanhos display e opsz 18 no trecho citado.
- **Schibsted Grotesk** (400–800): leitura. Respostas da Lina em 19 px, botões, linhas finas da capa. Nasceu num grupo de mídia escandinavo, então tem DNA de jornal.
- **IBM Plex Mono** (400–600): metadados de documento (REGULAMENTO · v2.0 · VIGENTE DESDE…), protocolos, rótulos de estado e a faixa "DADOS FICTÍCIOS". Mono = "isso foi copiado de um registro".

## Linguagem de forma
- Grid editorial de 12 colunas, assimétrico: pergunta (4) · resposta (4) · margem com a evidência (4). No celular vira uma coluna só: pergunta, resposta e evidência, nessa ordem.
- Zero cantos arredondados e zero sombras difusas. As únicas formas redondas são o selo da capa, a nota ¹ e o avatar.
- Hierarquia por fios: 6 px de tinta abrem cada seção e 1 px separa cada troca. Os blocos de cor são chapados, sem gradiente.
- Três objetos de papel com significado fixo: **recorte** (fonte verificada), **bilhete perfurado** (encaminhado a uma pessoa) e **carimbo** (recusado).
- No boletim, cada pergunta da prova vira um quadradinho; os erros aparecem como contorno tracejado com o número, ligados a notas de rodapé que explicam o que deu errado.

## Linguagem de movimento
- A Lina da capa flutua devagar (6 s, ±14 px). É o único movimento contínuo da página.
- Na conversa, as trocas sobem em sequência. O recorte "é colado" (vem levemente girado, assenta a 1,6°), e só depois o marca-texto passa sobre o trecho literal, da esquerda para a direita. Esse é o "verifica e depois revela" em forma de gesto.
- O carimbo "Recusado" bate (escala 1,6 → 1) uma vez só.
- No boletim, os quadradinhos aparecem um a um, como uma contagem.
- Trocar a data de referência reescreve a resposta e o recorte (v1.0 → 60 dias; v2.0 → 30 dias) e passa o marca-texto de novo.
- Com `prefers-reduced-motion: reduce`, toda animação é desligada e o estado final aparece direto.

## Como reforça confiança e o "citar a fonte"
- A citação é um objeto físico, não um link escondido: documento, versão, data de vigência, número do item em 118 px e a frase literal ficam visíveis sem nenhum clique.
- A nota de rodapé ¹ na resposta aponta para a mesma nota ¹ no recorte. É a convenção de jornal e de livro para "isso tem fonte".
- A data de referência fica no cabeçalho da conversa, como a data de uma edição de jornal: a pessoa vê de que dia são as regras que a Lina está aplicando.
- O boletim mostra os erros em vez de escondê-los (38/40, com as perguntas 17 e 33 explicadas), e isso vende credibilidade para a banca.
- "Dados fictícios" e "a Lina explica, não recomenda" aparecem na faixa da capa, no rodapé e abaixo do campo de pergunta.

## Observações para implementação
- As poses têm um halo claro (alfa suave). Sobre o laranja e o petróleo, ele vira um contorno de "adesivo recortado", o que combina com a linguagem de papel. Não vale tentar removê-lo.
- Poses usadas: `ola` (capa), `rosto` (avatar), `prancheta` (boletim). Sugestão no produto: `explicando`, `alerta` e `bracos-cruzados` no lugar do avatar, conforme o estado.
- A borda rasgada do recorte é um `clip-path` gerado de forma determinística. O bilhete usa `mask` com dois furos laterais.
