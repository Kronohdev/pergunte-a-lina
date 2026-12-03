# 19 · `/fonte/[doc]` (documento com o item destacado e o fio) e `/regras` (linha do tempo das versões)
Agente: dev-frontend
Depende de: 14 (fundação), 15 (Lina e visualizações), 16 (dados das páginas)
Arquivos (só estes podem ser criados ou alterados):
- src/app/fonte/** (criar)
- src/components/fonte/** (criar)
- src/app/regras/** (criar)
- src/components/regras/** (criar)

## Objetivo
`/fonte/[doc]` mostra o documento fictício inteiro como uma folha de revista, com o item citado inflado em manteiga, o trecho em marca-texto (conferido no servidor com a mesma regra da citação), a situação da versão na data, as outras versões da família e o fio que liga a pergunta de origem ao item. `/regras` mostra a linha do tempo de todas as famílias com um marcador de data arrastável, o que mudou entre versões e o atalho "Perguntar nesta data".

## Contexto necessário
- **Brief normativo:** `docs/design/direcao-visual-v2.md`, seções **3.4, 3.5, 4.3, 4.4, 5.1 (estados `documento` e `linha_do_tempo`), 5.2, 6.3, 6.6 (itens 2, 3 e 5), 7.2, 7.5, 8.1**. Não há protótipo HTML destas telas: siga o brief e a linguagem visual de `docs/design/v2/landing.html`/`perguntar.html` (folha papel, bloco manteiga, selos, pílulas).
- Dados (spec 16, só no servidor): `obterPaginaFonte(doc, { item, trecho, data })` → `PaginaFonte | null` (já traz `alvo.faixas` calculadas no servidor, `versoes`, `situacao`, `documento.origem`); `obterManifesto()`.
- Contratos: `PaginaFonte`, `FaixaTexto`, `SituacaoVersao`, `situacaoNaData`, `tituloSemFicticio`, `nomeCurtoDocumento`, `NOMES_CURTOS_FAMILIA`, `ORDEM_FAMILIAS`, `ATALHOS_DATA`, `CHAVES_SESSAO`, `TrocaConversa`, `dataReferenciaValida`, `hojeEmFusoPadrao`, `formatarDataBR`, `dataPorExtenso`, `ancoraItem`, `LIMITES`, `MOLAS`, `EASE`.
- Fundação (spec 14): `Botao`, `Carimbo`, `Bloco`, `Icone`, `CartaoErro`, `TransicaoPagina`, `rotaFonte`, `tipoTransicao`, classes globais (`.envelope`, `.bento`, `.b-*`, `.papel`, `.bloco`, `.cor-*`, `.display*`, `.sobrelinha`, `.mono`, `.marca-texto`, `.seixo`). Lina e viz (spec 15): `Lina`, `TrilhoVersoes` (`raias`, `onMudarData`, `marcas`), `MarcaTexto`, `FioCitacao`, `CONFIG_ESTADOS`.
- `ViewTransition` de `"react"`; Next 16: `params` e `searchParams` são `Promise`. Parâmetros de busca podem vir como `string[]`: use só o primeiro valor string.
- **Execução em paralelo:** outras tarefas rodam ao mesmo tempo no mesmo diretório. **Não rode `npm run build` nem `npm run dev`/`next start`** (disputam a pasta `.next`); use `npm run typecheck`, `npm run lint` e `npm test`. O build e as capturas são feitos pelo QA (spec 21).

## Contrato

### `/fonte/[doc]`
**`src/app/fonte/[doc]/page.tsx`** (Server)
```tsx
type Props = { params: Promise<{ doc: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export async function generateMetadata(p: Props): Promise<Metadata>; // title: `${tituloSemFicticio(titulo)}, versão ${versao}`; documento inexistente → "Documento não encontrado"
export default async function Fonte(p: Props) { … }
```
1. Lê `item`, `trecho`, `de`, `data`. `de` só é aceito se casar com `/^[A-Za-z0-9_-]{1,64}$/` (senão `null`).
2. `pagina = await obterPaginaFonte(doc, { item, trecho, data })`; `null` → `notFound()`.
3. `<TransicaoPagina><main id="conteudo" data-capitulo="manteiga" tabIndex={-1}>` com o layout 4.3.

**Layout (lg 12 colunas; base empilhado, conforme 4.3)** — componentes em `src/components/fonte/`:
1. `LinhaVoltar`: com `de` → `Link` "← Voltar para a conversa" para `/perguntar#resposta-{de}` com `transitionTypes={["nav-volta"]}`; sem `de` → "← Perguntar à Lina" (`/perguntar`, `nav-volta`).
2. `CabecalhoDocumento` (colunas 1–12): sobrelinha "DOCUMENTO · FICTÍCIO" (FAQ promovida: "FAQ · CRIADA PELA EQUIPE" + `Carimbo tipo="pessoa"` com o texto "Resposta aprovada por uma pessoa"); `h1.display.display-1` "{tituloSemFicticio(titulo)}, <em>versão {versao}</em>"; faixa mono de metadados: `arquivo` · "vigente de {DD/MM/AAAA} a {DD/MM/AAAA}" (sem fim: "vigente desde {DD/MM/AAAA}") · "substitui a versão {versao da versão substituída}" (se houver); pílula de situação em `data_referencia`: **Vigente** (`.peca.cor-menta`) / **Substituída** (papel, contorno tracejado `--cor-tinta-2`) / **Ainda não vale** (listras petróleo 16% + contorno petróleo), seguida do mono "em {DD/MM/AAAA}". Se `cabecalho` não for nulo, mostre-o abaixo em 15 px `--cor-tinta-2` (quebras de linha preservadas).
3. Colunas 1–3 (sticky `top: calc(var(--altura-cabecalho) + 16px)`): `CartaoOrigem` (só com `de`) + `SumarioItens` + `VersoesFamilia`.
   - `CartaoOrigem` (`"use client"`): lê `sessionStorage[CHAVES_SESSAO.conversa]` depois de montar, procura a troca com `id === de`; achou → papel pequeno com a pergunta (2 linhas, `-webkit-line-clamp`, Bodoni itálico 600 18 px) e o carimbo do estado da resposta (`ok`/`pessoa`/`recusa`, tamanho normal); não achou → "Você veio de uma conversa com a Lina." Base: recolhido numa linha "Você veio da pergunta: …".
   - `SumarioItens`: lista de links `#item-x-y` "7.2 Resgate"; o alvo com seixo manteiga e `aria-current="location"`.
   - `VersoesFamilia`: lista das `versoes` ("v1.0 · 01/01/2026 – 30/09/2026"), a atual marcada ("esta versão"); cada outra é `Link` para `rotaFonte({ documentoId: v.id, item: alvo?.numero ?? "", data: data_referencia })` — se não houver alvo, para `/fonte/{id}?data={data}` — com `nav-lado`.
   - Base: Sumário e Versões viram um `<details>` "Itens e versões deste documento" acima da folha.
4. Colunas 4–10: `FolhaDocumento` (`"use client"`): `.papel` grande; cada item é `<section id={ancoraItem(numero)} aria-labelledby>` com o número em Bodoni 800 48 px na margem esquerda (36 px e acima do título no base; `--tijolo` só no alvo, `--cor-tinta-2` nos outros), título 700 20 px e texto 19 px / 1,6 (parágrafos por linha em branco). O **item alvo** (`alvo.existe`) vira bloco `.bloco.cor-manteiga` com `tabIndex={-1}`, `scroll-margin-top: 120px`, o trecho das `faixas` em `MarcaTexto` (sem `faixas` → item inteiro destacado, sem marca-texto) e, no canto, `Carimbo tipo="fonte"`. O número do alvo fica em `<ViewTransition name={"cit-" + documento.id + "-" + numero.replaceAll(".", "-")} share="morph" default="none">` (mesmo nome que a placa do chat).
5. Colunas 11–12 (só lg): `NotaMargem`: `Lina pose="explicando" altura={160} animacao="nenhuma"`, "Trecho citado" (ou "Item citado" sem `faixas`), as 3 verificações com check `--menta-tinta` ("trecho literal · versão vigente · item existe"; se `situacao !== "vigente"`, a segunda vira "versão {situação} nesta data" em `--cor-tinta-2`, sem check) e links "Ver como era antes" (versão anterior na lista), "Ver versão futura" (seguinte), "Ver na linha do tempo" (`/regras?familia={familia}`, `nav-lado`).
6. **Fio**: `FioCitacao` do `CartaoOrigem` até o bloco do alvo (só com `de` e alvo existente), dentro de um contêiner `position: relative` que envolve as colunas.
7. Base: barra fixa inferior papel com "← Voltar para a conversa" (só com `de`), `padding-bottom: env(safe-area-inset-bottom)`.

**Coreografia ao montar (6.6-3; `FolhaDocumento` coordena com timers limpos no unmount):** +400 ms rola até o alvo (`scrollIntoView({ block: "center", behavior: "smooth" })` só se não estiver visível) e dá foco com `preventScroll` → +600 ms o bloco "infla" (`scale .98 → 1`, `opacity`, `MOLAS.massa`) → +800 ms marca-texto varre (600 ms) → +1000 ms fio (`pathLength`, 700 ms) → +1500 ms selo carimba (`MOLAS.elastica`). Movimento reduzido: rolagem instantânea; tudo já pronto.

**Estados**
- Documento inexistente: `src/app/fonte/[doc]/not-found.tsx` com `<main id="conteudo" data-capitulo="manteiga">`, Lina `alerta` 220/170 px, `h1.display.display-2` "Esse documento <em>não existe nesta base.</em>" e botões "Perguntar à Lina" (`/perguntar`) e "Ver a linha do tempo" (`/regras`, creme).
- `alvo` com `existe: false`: faixa `.bloco.cor-ceu` no topo da folha: "O item {numero} não existe nesta versão. Veja os itens abaixo." e nada destacado.
- Sem `?item`: documento sem destaque, sem fio, sem coreografia.

### `/regras`
**`src/app/regras/page.tsx`** (Server)
```tsx
export const metadata = { title: "Regras" };
export default async function Regras({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) { … }
```
1. `hoje = hojeEmFusoPadrao()`; `dataInicial = dataReferenciaValida(data) ? data : hoje`; `familia` (string ou null); `docs = obterManifesto().documentos`.
2. Famílias: agrupe `docs` por `familia`, ordene pelas posições de `ORDEM_FAMILIAS` (desconhecidas ao fim, alfabéticas); versões de cada família por `vigencia_inicio`.
3. `<TransicaoPagina><main id="conteudo" data-capitulo="ceu" tabIndex={-1}>`: `CabecalhoRegras` → `PainelRegras` (cliente) recebendo `familias`, `dataInicial`, `hoje`, `familiaDestacada` e, como `children`, o bento "O que mudou" renderizado no servidor (`OQueMudou`).

**Componentes em `src/components/regras/`**
- `CabecalhoRegras` (Server): `h1.display.display-1.display--petroleo` "As regras mudam. <em>A Lina acompanha.</em>" + lide "Escolha uma data e veja qual versão de cada documento valia naquele dia." + `Lina pose="comparando"` 220 px (150 px base, ao lado do título), `animacao="respirar"`.
- `PainelRegras` (`"use client"`): estado `data`. Renderiza, em ordem:
  1. **Seletor de data**: chip céu com `dataPorExtenso(data)` + `input type="date"` (`min`/`max` de `LIMITES`, rótulo visível "Ver as regras de") + atalhos `ATALHOS_DATA` com `aria-pressed` ("Hoje" usa `hoje`). Base: fixo sob o cabeçalho (`position: sticky; top: var(--altura-cabecalho)`), atalhos roláveis na horizontal.
  2. **lg (≥ 1024 px): bloco faixa papel "Linha do tempo"** com `TrilhoVersoes`: uma raia por família (`rotulo = NOMES_CURTOS_FAMILIA[familia] ?? familia`; versões com `rotulo "v" + versao` e `href = "/fonte/" + id + "?data=" + data`), `inicioEscala "2026-01-01"`, `fimEscala "2027-03-31"`, `data`, `onMudarData={setData}`, marcas mensais (1º dia de cada mês, rótulo mono "jan/26", "fev/26"…). A raia de `familiaDestacada` ganha contorno 2 px `--coral-tinta` e é rolada até a vista ao montar.
  3. **base (< 1024 px): `ListaFamilias`**: um `.papel` por família com o nome (700 18 px) e um mini-trilho vertical: pílulas empilhadas em ordem cronológica com "v2.0 · 01/10/2026 – 31/12/2026" e a situação em `data` (vigente = peça manteiga; antiga = tracejada; futura = listrada), cada uma link para `/fonte/{id}?data={data}`. (Renderize os dois — trilho e lista — e alterne por CSS.)
  4. `{children}` (O que mudou).
  5. **Bloco `g` manteiga "Pergunte nesta data"**: "Quer ver a resposta conforme as regras de {DD/MM/AAAA}?" + `Botao` coral "Perguntar nesta data" → `/perguntar?data={data}` (se `data === hoje`, `/perguntar`), `transitionTypes={["nav-lado"]}`.
  - Uma única região `aria-live="polite"` (oculta) anuncia "Regras de {data por extenso}" 400 ms depois da última mudança de data.
- `OQueMudou` (Server): `h2.display.display-2` "O que mudou" + `.bento` com um `Bloco cor="ceu" tamanho="m"` por documento que tem `substitui`, em ordem de `vigencia_inicio`: sobrelinha "{NOME CURTO EM MAIÚSCULAS} · {DD/MM/AAAA início}", título `display-3` "v{anterior} → <em>v{nova}</em>", `resumo_mudancas` em 18 px e dois `Botao` creme `p` "Ver v{anterior}" / "Ver v{nova}" (`/fonte/{id}`, `nav-frente`). Se a versão nova começa depois de `hoje`, etiqueta mono "AINDA NÃO VALE" no canto.
- Erro de carga (manifesto inválido lança): deixe o `error.tsx` global tratar.

## Passos
1. Leia o brief nas seções indicadas e os tipos `PaginaFonte`.
2. `/fonte/[doc]`: página, `not-found`, componentes estáticos; depois cartão de origem, fio e coreografia.
3. `/regras`: página, cabeçalho, painel com trilho e lista, "O que mudou", "Pergunte nesta data".
4. Critérios de aceite.

## Casos-limite
- `/fonte/regulamento-v2?item=7.2&trecho=a%20partir%20de%2030%20dias%20corridos` → alvo inflado com marca-texto; `trecho` adulterado (texto que não está no item) → item inteiro destacado e "Item citado" (nunca marca-texto em texto que não existe).
- `/fonte/regulamento-v3?item=7.3&data=2026-11-29` → pílula "Ainda não vale".
- `de` inexistente no sessionStorage (outra aba) → cartão genérico, sem quebrar.
- `/regras?data=2028-05-01` (fora da faixa) → usa hoje. Data arrastada para fora do eixo → marcador preso na borda com "fora da linha do tempo" (o `TrilhoVersoes` já faz).
- `/regras?familia=regulamento` → raia destacada e rolada.
- Movimento reduzido: nenhuma coreografia; tudo pronto.
- 360 px: sem rolagem horizontal; números dos itens acima do título.

## Critérios de aceite
- `npm run typecheck` e `npm run lint` passam (o `build` roda no QA).
- `/fonte/nao-existe` responde 404 com a Lina e "Esse documento não existe nesta base."
- Em `/regras`, arrastar o marcador (ou usar setas no controle focado) muda as pílulas vigentes em tempo real e o botão "Perguntar nesta data" aponta para a data escolhida; o `input range` tem `aria-valuetext` por extenso.
- Clicar numa pílula de versão abre `/fonte/{id}`.
- Nenhum texto com palavras proibidas (7.1).

## Fora de escopo
- O chat (spec 18) e qualquer mudança em `src/lib/paginas/**`, `src/components/ui/**`, `src/components/lina/**`, `src/components/moldura/**`.
