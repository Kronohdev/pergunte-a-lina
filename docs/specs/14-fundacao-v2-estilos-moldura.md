# 14 · Fundação visual v2: tokens, material de massinha, moldura e transições
Agente: dev-frontend
Depende de: nenhum (contratos de UI já estão em `src/lib/contratos.ts`)
Arquivos (só estes podem ser criados ou alterados):
- src/styles/tokens.css (reescrever)
- src/styles/massa.css (novo)
- src/app/globals.css (reescrever)
- src/app/layout.tsx (reescrever)
- src/app/not-found.tsx (novo)
- src/app/loading.tsx (novo)
- src/app/error.tsx (novo)
- src/app/sistema.module.css (novo)
- src/lib/ui/movimento.ts (reescrever: só re-exporta)
- src/lib/ui/navegacao.ts (novo)
- src/components/ProvedorMovimento.tsx (manter; só ajustar se preciso)
- src/components/ui/Icone.tsx
- src/components/ui/Botao.tsx
- src/components/ui/Botao.module.css
- src/components/ui/Carimbo.tsx
- src/components/ui/Carimbo.module.css
- src/components/ui/Bloco.tsx
- src/components/ui/CartaoErro.tsx
- src/components/ui/CartaoErro.module.css
- src/components/moldura/FaixaFicticio.tsx
- src/components/moldura/FaixaFicticio.module.css
- src/components/moldura/Cabecalho.tsx
- src/components/moldura/Cabecalho.module.css
- src/components/moldura/Sumario.tsx
- src/components/moldura/Sumario.module.css
- src/components/moldura/Rodape.tsx
- src/components/moldura/Rodape.module.css
- src/components/moldura/TransicaoPagina.tsx
- docs/licencas.md (só a seção "Fontes")

## Objetivo
Existe a fundação visual "revista de massinha" (v2): tokens exatos, as receitas de material (papel, bloco, peça), o grid bento, as fontes Bodoni Moda + Atkinson Hyperlegible (Next e Mono) via `next/font/google`, a moldura comum de toda página (faixa FICTÍCIO, cabeçalho com pílula deslizante, Sumário de revista no celular, rodapé), as transições de página com `ViewTransition` e os componentes básicos (Icone, Botao, Carimbo, Bloco, CartaoErro). **Substitui a fundação v1 da spec 05** nesses arquivos.

## Contexto necessário
- **Fonte normativa:** `docs/design/direcao-visual-v2.md` (o "brief"). Leia as seções **1.2, 2 (inteira), 3.1, 3.2, 3.4, 4.8, 6.3, 6.9, 7.1, 8.1**. Valores exatos de cor, raio, sombra, tipografia e grid estão lá; **copie, não invente**. Se o brief e o protótipo divergirem, vale o brief.
- **Referência executável:** `docs/design/v2/base.css` (nomes das variáveis iguais aos do brief) e o `<style>` de `docs/design/v2/landing.html` e `docs/design/v2/perguntar.html` (faixa, cabeçalho, botões, carimbos). Capturas em `docs/design/v2/*.png`. O brief v1 (`direcao-visual.md`) está **obsoleto**: não use.
- Contratos (importe de `@/lib/contratos`): `CorMassa`, `CORES_MASSA`, `Capitulo`, `CodigoErro`, `TEXTOS_ERRO_UI`, `POSES_LINA`, `MOLAS`, `DURACOES`, `ATRASOS`, `EASE`, `PARAM_ASSESSOR_DEMO`.
- Next 16.4.6 (App Router) com React 19.3. **Antes de codar transições, leia `node_modules/next/dist/docs/01-app/02-guides/view-transitions.md`** (linhas 240–390: tipos de navegação, cabeçalho ancorado, `pointer-events`, movimento reduzido). `ViewTransition` é importado de `"react"`; `<Link transitionTypes={[...]}>` é do `next/link`.
- Animação: pacote `motion` (importe de `"motion/react"`); arquivo que usa motion ou hooks começa com `"use client";`. `ProvedorMovimento` já aplica `<MotionConfig reducedMotion="user">`.
- **CSS puro** (sem Tailwind, sem biblioteca nova). Globais em `globals.css` + `massa.css`; componentes com CSS Modules.
- Outra tarefa da mesma onda (spec 15) reescreve `src/components/lina/Lina.tsx` **mantendo a API atual** (`pose`, `altura`, `animacao` com `"nenhuma" | "flutuar" | "acenar"` e novos valores, `prioridade`, `className`). Aqui você só usa `<Lina pose=... altura=... animacao="nenhuma" />`. Não crie nada em `src/components/lina/`.
- `src/app/page.tsx` e `src/app/page.module.css` (landing v1) **não são seus**: vão ficar feios até a spec 17; ignore.
- **Execução em paralelo:** as specs 15 e 16 rodam ao mesmo tempo no mesmo diretório. Você é a **única** tarefa desta onda autorizada a rodar `npm run build` (para validar o `next/font`); não deixe `npm run dev` rodando ao terminar.

## Contrato

### `src/styles/tokens.css`
`:root` com **todos** os tokens da seção 2 do brief, com estes nomes:
- Neutros: `--cor-tinta`, `--cor-tinta-2`, `--cor-creme`, `--cor-papel`, `--cor-papel-borda`, `--cor-papel-linha`.
- Massinha, 4 tons por cor (`c`, `-hi`, `-fim`, `-lo`): `--petroleo`, `--petroleo-hi`, `--petroleo-fim`, `--petroleo-lo`; idem `--coral*`, `--manteiga*`, `--lilas*`, `--menta*`, `--ceu*`, `--pessego*`, `--creme-massa*`, `--framboesa-claro*`; `--framboesa`, `--framboesa-hi`, `--framboesa-lo` (sem `-fim`). Valores da tabela 2.1.
- Tintas: `--coral-tinta`, `--manteiga-tinta`, `--tijolo`, `--lilas-tinta`, `--menta-tinta`.
- Lavagens: `--lavagem-manteiga`, `--lavagem-pessego`, `--lavagem-ceu`, `--lavagem-menta`, `--lavagem-lilas`, `--lavagem-framboesa`.
- Console: `--noite`, `--noite-2`, `--noite-texto`, `--noite-texto-2`.
- Fontes: `--fonte-display: var(--fonte-display-next), "Didot", Georgia, serif;` `--fonte-texto: var(--fonte-texto-next), "Segoe UI", system-ui, sans-serif;` `--fonte-mono: var(--fonte-mono-next), ui-monospace, Consolas, monospace;`
- Tipos: `--display-capa`, `--display-1`, `--display-2`, `--display-3`, `--numero-gigante`, `--texto-lide`, `--texto-corpo`, `--texto-m`, `--texto-p` (valores da tabela 2.5).
- Raios: `--raio-bloco` (e a variante de celular aplicada em `@media (max-width: 639px)`), `--raio-peca`, `--raio-botao`, `--raio-seixo`.
- Espaços `--esp-1` … `--esp-9` (2.7); `--largura-max: 1320px`; `--margem` e `--calha` por faixa (16/16 base, 28/20 md ≥ 640, 40/24 lg ≥ 1024) via media queries; `--altura-cabecalho: 64px` (base) / `76px` (lg).
- `--grao` (copie de `base.css`).
- Camadas: `--z-fio: 5; --z-cabecalho: 20; --z-menu: 40; --z-toast: 50; --z-grao: 100;`.

### `src/styles/massa.css` (importado no topo de `globals.css`, depois de `tokens.css`)
Classes globais, exatamente com estes nomes:
1. `.cor-<nome>` para cada `CorMassa`: define `--c --hi --fim --lo` e `color` do texto (tabela 2.1, coluna "Texto sobre ela"). `cor-papel`: `--c/--hi/--fim: var(--cor-papel)`, `--lo: var(--cor-papel-borda)`. `cor-creme` = creme-massa. `cor-noite`: `c #16323A`, `hi #21454E`, `fim #16323A`, `lo #08161B`, texto `--noite-texto`. `cor-framboesa-claro`: texto tinta.
2. `.papel`, `.bloco`, `.peca` (com `::after` especular e `:active`), `.bolinha-dado`: receitas **literais** da seção 2.6. Abaixo de 640 px, a última sombra de `.bloco` e `.peca` cai para `14px 20px` (2.6, "Performance").
3. Grid: `.envelope` (largura máx. `--largura-max`, margens `--margem`, centralizado) e `.bento` (grid 2/6/12 colunas, calha `--calha`, `grid-auto-rows` conforme 2.7) + `.b-kpi .b-p .b-m .b-g .b-xg .b-faixa` (tabela 2.7). Anatomia do bloco: `.bloco-corpo` (flex coluna, padding 20 base / 24 lg, `gap: var(--esp-3)`), `.ir` (link do rodapé do bloco: 700, sublinhado 2 px, `margin-top: auto`) e `.ir-esticado::after { content: ""; position: absolute; inset: 0 }`.
4. Tipografia: `.display` (Bodoni, `font-optical-sizing: auto`, peso 700, `em` em itálico 600 colorido conforme a regra 2.5-2: por padrão `--coral-tinta`; modificadores `.display--petroleo`, `.display--manteiga`, `.display--menta`, `.display--lilas`), tamanhos `.display-capa .display-1 .display-2 .display-3`, `.numero-gigante` (800, `lining-nums tabular-nums`), `.sobrelinha` (mono 600, 14 px, maiúsculas, 0,08em), `.mono` (mono 500, 0,875rem), `.lide` (`--texto-lide`), `.texto-p`.
5. Marca-texto estático: `.marca-texto` (`background: linear-gradient(transparent 12%, var(--manteiga) 12%, var(--manteiga) 88%, transparent 88%)`; `box-decoration-break: clone`; padding 0 .15em).
6. Utilitários: `.visualmente-oculto` (copie do `globals.css` atual), `.seixo` (`border-radius: var(--raio-seixo)`, 18 × 18 px, `display:inline-block`), `.fio-grosso` (barra de 6 px tinta, raio 3 px).

### `src/app/globals.css`
1. `@import "../styles/tokens.css"; @import "../styles/massa.css";`
2. Base: `box-sizing`, `body` (fundo `--cor-creme`, cor `--cor-tinta`, `--fonte-texto`, `--texto-corpo`, `line-height: 1.5`, `min-height: 100dvh`, `-webkit-font-smoothing: antialiased`), `img { max-width: 100% }`, `h1,h2,h3 { margin: 0 }`, `a { color: var(--petroleo) }`.
3. Grão: `body::before` fixo, `inset: 0`, `background-image: var(--grao)`, `opacity: .07`, `mix-blend-mode: multiply`, `pointer-events: none`, `z-index: var(--z-grao)` (2.6).
4. Lavagem por capítulo (2.3): para cada `Capitulo`, `body:has(main[data-capitulo="X"])` define `background` **e** a variável `--lavagem-atual` (usada pelo cabeçalho):
   - `capa`: fundo `--cor-creme`; `--lavagem-atual: #FFD866`.
   - `coral`: `background: radial-gradient(40% 35% at 85% 10%, #FFD9C4, transparent 70%), radial-gradient(35% 30% at 5% 80%, #FFD9C4, transparent 70%), var(--lavagem-pessego)` com `background-attachment: fixed`; `--lavagem-atual: var(--lavagem-pessego)`.
   - `manteiga`, `ceu`, `menta`, `lilas`: a lavagem correspondente; `--lavagem-atual` igual.
   - `noite`: fundo `--noite`, `color: var(--noite-texto)`, `--lavagem-atual: var(--lavagem-lilas)`; o grão passa a `opacity: .05; mix-blend-mode: screen`.
5. Foco: `:focus-visible { outline: 3px solid var(--cor-tinta); outline-offset: 3px; }`; dentro de `main[data-capitulo="noite"]`, outline `var(--manteiga)` (6.9).
6. Link "Pular para o conteúdo": `.pular` visualmente oculto até receber foco (aí aparece no topo esquerdo, peça creme).
7. View Transitions (6.3): classes `nav-frente`, `nav-volta`, `nav-lado` com `::view-transition-old(.X)` / `::view-transition-new(.X)` copiando o padrão do guia (`nav-forward`/`nav-back`, linhas 285–330), com os tempos do brief: frente = antigo sai para a esquerda 60 px com fade 150 ms, novo entra da direita 60 px com fade 210 ms (atraso 150 ms), deslocamento 400 ms `ease-in-out`; volta = espelhado; lado = só crossfade (150/210 ms) com `translateY(8px)` na entrada. Cabeçalho ancorado: `::view-transition-group(cabecalho) { animation: none; z-index: 100 } ::view-transition-old(cabecalho) { display: none } ::view-transition-new(cabecalho) { animation: none }`. `::view-transition-group(.morph) { animation-duration: 420ms; }`. `::view-transition { pointer-events: none; }`.
8. Movimento reduzido (6.9 + 6.3-5): o bloco `@media (prefers-reduced-motion: reduce)` do `globals.css` atual + `::view-transition-old(*), ::view-transition-new(*), ::view-transition-group(*) { animation-duration: 0s !important; animation-delay: 0s !important; }`.

### `src/app/layout.tsx` (Server Component)
1. Fontes exatamente como no bloco de código da seção 2.5 (`Bodoni_Moda` com `style: ["normal","italic"]`, `axes: ["opsz"]`, `variable: "--fonte-display-next"`, `display: "swap"`; `Atkinson_Hyperlegible_Next` com `style: ["normal","italic"]`, `variable: "--fonte-texto-next"`; `Atkinson_Hyperlegible_Mono` com `variable: "--fonte-mono-next"`, `preload: false`). Se o build reclamar de `axes` ou de `style` (`next/font` às vezes exige `weight: "variable"`), ajuste só o mínimo para compilar e registre no relatório.
2. `metadata`: `title: { default: "Pergunte à Lina", template: "%s · Pergunte à Lina" }`, a `description` atual; `viewport.themeColor: "#FFF6E3"`.
3. `<html lang="pt-BR" className={...três variáveis...} suppressHydrationWarning>` (a landing marca `data-abertura` no `<html>` antes de hidratar).
4. `<body>`: `<a className="pular" href="#conteudo">Pular para o conteúdo</a>` → `<FaixaFicticio />` → `<ProvedorMovimento>` envolvendo `<Cabecalho />`, `{children}` e `<Rodape />`.
5. Cada `page.tsx` (outras specs) renderiza `<main id="conteudo" data-capitulo="..." tabIndex={-1}>`; o layout **não** renderiza `<main>`.

### `src/lib/ui/movimento.ts`
Só `export { MOLAS, DURACOES, ATRASOS, EASE } from "../contratos";` (os tokens agora moram nos contratos; todos podem importar de qualquer um dos dois).

### `src/lib/ui/navegacao.ts` (puro, sem `"use client"`, usável no servidor)
```ts
import type { Capitulo } from "../contratos";
export type TipoTransicao = "nav-frente" | "nav-volta" | "nav-lado";
export interface RotaMenu { numero: "01" | "02" | "03" | "04"; href: string; rotulo: string; descricao: string; capitulo: Capitulo; demo?: boolean }
export const ROTAS_MENU: readonly RotaMenu[]; // 01 /perguntar "Perguntar" "Tire uma dúvida e veja a fonte" coral · 02 /regras "Regras" "O que mudou e quando" ceu · 03 /avaliacao "Avaliação" "Como a Lina se saiu na prova" menta · 04 /assessor "Assessor" "Fila humana e segurança" lilas demo:true
export const ROTA_ENTRAR_ASSESSOR = "/assessor?demo=1"; // usa PARAM_ASSESSOR_DEMO
export const URL_REPOSITORIO = "https://github.com/Kronohdev/pergunte-a-lina"; // provisório: o repositório público ainda vai ser criado; trocar só aqui
export function profundidade(caminho: string): number; // ignora ?query e #hash; "/"=0; "/perguntar","/regras","/avaliacao","/assessor"=1; "/fonte/..." e "/assessor/seguranca"=2; outros = 1
export function tipoTransicao(de: string, para: string): TipoTransicao; // maior → nav-frente; menor → nav-volta; igual → nav-lado
export function rotaAtiva(caminho: string): RotaMenu | null; // "/assessor/seguranca" → Assessor; "/fonte/x" → null; "/" → null
export function rotaFonte(p: { documentoId: string; item: string; trecho?: string | null; de?: string | null; data?: string | null }): string;
// → `/fonte/${encodeURIComponent(documentoId)}?item=7.2&trecho=...&de=...&data=...#item-7-2`
// trecho cortado em 300 caracteres antes de codificar; parâmetros ausentes/vazios não entram; use URLSearchParams e ancoraItem() dos contratos.
```

### `src/components/ui/Icone.tsx`
`export type NomeIcone = ...` (27 nomes) e `export function Icone({ nome, tamanho = 24, className }: { nome: NomeIcone; tamanho?: number; className?: string })`. SVG `viewBox="0 0 24 24"`, `stroke="currentColor"`, `strokeWidth 2`, `strokeLinecap/Linejoin "round"`, `fill="none"`, `aria-hidden="true"`, `focusable="false"`. Os 20 caminhos da tabela 9.3 de `docs/design/direcao-visual.md` (v1, linha ~787; só essa tabela vale; `play` é o único com `fill`) + os 7 da tabela 2.8 do brief v2. Também `escudo-cheio` (caminho do `escudo` com `fill="currentColor"` e um check branco `M8.5 12.5l2.5 2.5 4.5-5` com `stroke="#fff"`).

### `src/components/ui/Botao.tsx`
```ts
type Variante = "coral" | "petroleo" | "creme" | "fantasma";
interface Comuns { variante?: Variante /* padrão "coral" */; tamanho?: "m" | "p" | "g"; icone?: NomeIcone; iconeDepois?: boolean; larguraTotal?: boolean; className?: string; children: ReactNode }
type BotaoProps = Comuns & ( ({ href: string; transitionTypes?: string[]; prefetch?: boolean } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "className" | "children">) | ({ href?: undefined } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children">) );
export function Botao(props: BotaoProps): JSX.Element;
```
- Com `href` → `next/link` (`<Link href transitionTypes prefetch>`); sem → `<button type={type ?? "button"}>`.
- Visual: peça (`.peca .cor-<variante>`, `border-radius: var(--raio-botao)`), Atkinson 700; alturas mínimas: `p` 44 px (16 px), `m` 52 px (17 px), `g` 56 px (18 px); ícone 20 px com `gap 10px`. `fantasma`: sem volume, fundo transparente, sublinhado 2 px, cor tinta.
- Microinterações 6.9: hover `translateY(-3px)` via CSS (`transition: transform 180ms cubic-bezier(.3,1.6,.5,1)`), `:active` afunda 4 px (receita `.peca:active`), `disabled`/`aria-disabled="true"` → `opacity .55`, `cursor: not-allowed`, sem hover. **Não** usar motion aqui (Server-friendly: o componente não tem `"use client"`).

### `src/components/ui/Carimbo.tsx` (`"use client"`)
```ts
export type TipoCarimbo = "ok" | "pessoa" | "recusa" | "fonte" | "limite";
export function Carimbo(p: { tipo: TipoCarimbo; grande?: boolean; animar?: boolean; children?: ReactNode; className?: string }): JSX.Element;
```
Textos padrão (2.2): ok "Respondido com fonte" (fundo menta, texto `--menta-tinta`, ícone check) · pessoa "Encaminhado a uma pessoa" (fundo `--lilas-hi`, texto `--lilas-tinta`, ícone pessoa) · recusa "Instrução recusada" (fundo papel, contorno 2,5 px e texto framboesa, `rotate(-4deg)`, ícone escudo-x) · fonte "Trecho conferido" (selo **redondo** menta 84 px, texto `--menta-tinta` 12 px mono em 2 linhas, ícone documento) · limite "Muitas perguntas seguidas" (lilás-hi, ícone relogio). Mono 600 maiúsculas 13 px (`grande`: 16 px). Peça nível 2 (exceto recusa, que é contorno). `animar`: entrada `scale .8 → 1` com `MOLAS.firme`; recusa: `scale 1.6 → 1`, `rotate -12 → -4`, `opacity 0 → 1`, `MOLAS.elastica` (6.5); com `useReducedMotion()` verdadeiro, sem escala (só aparece).

### `src/components/ui/Bloco.tsx` (`"use client"`)
```ts
export function Bloco(p: { cor: CorMassa; tamanho?: "kpi" | "p" | "m" | "g" | "xg" | "faixa"; as?: "div" | "section" | "article" | "li"; entrar?: boolean; indice?: number; className?: string; children: ReactNode } & { "aria-labelledby"?: string; id?: string }): JSX.Element;
```
`cor="papel"` → classe `.papel`; demais → `.bloco .cor-<cor>`; `tamanho` → `.b-<tamanho>`; filho direto embrulhado em `<div className="bloco-corpo">`. `entrar`: `motion` com `useInView(ref, { once: true, amount: 0.3 })`: `y 24 → 0`, `opacity 0 → 1`, `MOLAS.entrada`, `delay: (indice ?? 0) * ATRASOS.blocos`. Sem `entrar`, nenhum motion.

### `src/components/ui/CartaoErro.tsx` (`"use client"`)
`export function CartaoErro(p: { codigo: CodigoErro | "offline"; onTentarDeNovo?: () => void; className?: string })`. Ficha `.papel` com lombada 14 px (10 px base) `--creme-massa-lo` à esquerda, ícone `alerta` em `--coral-tinta`, título 700 20 px e texto de `TEXTOS_ERRO_UI[codigo]`; `role="alert"`; botão creme `p` "Tentar de novo" com ícone `recarregar` só se `tentar && onTentarDeNovo`.

### Moldura (3.1 e 3.2 do brief)
- `FaixaFicticio` (Server): `<div className=...>` fundo tinta, mono 13 px creme, centrado: `<b>DADOS FICTÍCIOS</b>` (manteiga 600) + `<span>` " · estrutura de investimento de demonstração" (oculto < 640 px) + " · a Lina explica, não recomenda investimentos". Rola junto (não fixa).
- `Cabecalho` (`"use client"`, usa `usePathname`): `<header style={{ viewTransitionName: "cabecalho" }}>` sticky `top: 0`, `z-index: var(--z-cabecalho)`, altura `--altura-cabecalho`, fundo `var(--lavagem-atual, var(--cor-creme))`; sombra `0 6px 16px -12px rgb(28 42 48 / .3)` só depois de rolar 8 px (sentinela de 1 px antes do header + `IntersectionObserver`). Dentro de `.envelope`: marca (avatar `rosto` 46/40 px com `next/image` dentro de `<span className="peca cor-coral">` com `--raio-seixo` + "Pergunte à Lina" Bodoni 700 26/20 px, `nowrap`; link para `/` com `transitionTypes={[tipoTransicao(pathname, "/")]}`) · `<nav aria-label="Principal">` (só ≥ 1024 px) com os 4 `ROTAS_MENU` (Atkinson 700 17 px, alvo ≥ 44 px, `aria-current="page"` no ativo; "Assessor" com etiqueta mono "demo" de contorno tracejado); o ativo tem atrás um `motion.span layoutId="nav-ativo"` (pílula peça na cor do capítulo da rota, `MOLAS.suave`) · à direita, `Botao` coral `p` "Perguntar" com ícone `balao` (oculto em `/perguntar`; oculto também em `/` abaixo de 1024 px) · abaixo de 1024 px, `Botao` creme `p` com ícone `menu` e a palavra "Menu" (`aria-haspopup="dialog"`, `aria-expanded`) que abre o `Sumario`. Todos os links do menu passam `transitionTypes={[tipoTransicao(pathname, href)]}`.
- `Sumario` (`"use client"`): `<dialog>` nativo aberto com `showModal()` (prende o foco e fecha com Esc nativamente; no evento `close`, devolva o foco ao botão "Menu"). Tela cheia, fundo `--cor-creme`, `::backdrop` transparente. Topo: marca + botão "Fechar" (ícone `x` + palavra). Lista `<ol>` das 4 entradas de `ROTAS_MENU`: número mono, título Bodoni 700 40 px, descrição Atkinson 16 px, seixo 18 px na cor do capítulo; etiqueta mono "você está aqui" na rota ativa. Rodapé da folha: "Dados fictícios · a Lina explica, não recomenda". Entrada: conteúdo `y: "-100%" → 0` (`MOLAS.suave`) e itens com `stagger 0.05` (`opacity`, `y 12 → 0`); reduzido: sem movimento. Fecha ao clicar num link e sempre que `pathname` mudar.
- `Rodape` (`"use client"`, usa `usePathname`; retorna `null` em `/perguntar`, onde o compositor ocupa o fim da página): papel sobre creme, mono 14 px: "Pergunte à Lina · Hacklab Glina 2026 · desafio D-7" / "A Lina explica regras; não recomenda investimentos nem promete rentabilidade. Estrutura, documentos e dados FICTÍCIOS." / links "Como testar" (`URL_REPOSITORIO + "#como-testar"`) e "Licenças" (`URL_REPOSITORIO + "/blob/main/docs/licencas.md"`) (abrir em nova aba com `rel="noopener noreferrer"`). No fundo `noite`, o rodapé continua papel.
- `TransicaoPagina` (Server-safe, sem hooks): exatamente o bloco de 6.3-1 do brief (`<ViewTransition enter={{...}} exit={{...}} default="none">{children}</ViewTransition>`), com os três tipos `nav-frente`, `nav-volta`, `nav-lado`.

### Telas de sistema (4.8)
- `not-found.tsx`: `<main id="conteudo" data-capitulo="manteiga">` com Lina `alerta` 220 px (170 base), `h1.display.display-2` "Essa página <em>não existe.</em>" e `Botao` coral "Voltar para o início" (`href="/"`, `nav-volta`).
- `loading.tsx`: centralizado, avatar `rosto` 64 px em `.peca.cor-coral` + 3 bolinhas (12 px; manteiga, coral, petróleo) com animação CSS `translateY(0 → -6px → 0)` 0,9 s, defasagem 0,15 s; `<span className="visualmente-oculto" role="status">Carregando</span>`.
- `error.tsx` (`"use client"`, props `{ error, reset }`): `<main id="conteudo" data-capitulo="manteiga">` com `CartaoErro codigo="erro_interno" onTentarDeNovo={reset}`.
- Estilos dos três em `sistema.module.css`.

### `docs/licencas.md`
Substitua a seção "Fontes" por uma tabela: Bodoni Moda (SIL OFL 1.1, Owen Earl / indestructible type) · Atkinson Hyperlegible Next (SIL OFL 1.1, Braille Institute of America) · Atkinson Hyperlegible Mono (SIL OFL 1.1, Braille Institute of America); coluna "Uso": "títulos display" / "texto" / "metadados verificáveis"; nota: "Usadas sem modificação via `next/font/google`; os arquivos são servidos pelo próprio site (sem requisição ao Google no navegador)." Não mexa no resto do arquivo.

## Passos
1. Leia o brief nas seções indicadas, `docs/design/v2/base.css` e o guia de view transitions do Next.
2. Escreva `tokens.css` e `massa.css`; confira cada hex contra as tabelas 2.1 e 2.2.
3. Reescreva `globals.css` e `layout.tsx`; rode `npm run build` uma vez cedo para validar o `next/font`.
4. `movimento.ts` e `navegacao.ts`.
5. `Icone`, `Botao`, `Carimbo`, `Bloco`, `CartaoErro`.
6. Moldura: `FaixaFicticio`, `Cabecalho`, `Sumario`, `Rodape`, `TransicaoPagina`.
7. `not-found`, `loading`, `error`, `sistema.module.css`.
8. `docs/licencas.md`.
9. Rode os critérios de aceite.

## Casos-limite
- Sem suporte a `:has()` → fundo creme (aceitável). Sem suporte a View Transitions → troca instantânea.
- `prefers-reduced-motion`: Sumário abre sem deslizar; pílula do menu troca sem deslizar (`MotionConfig` cuida); carimbo sem escala.
- Zoom 200% e 320 px de largura: sem rolagem horizontal (marca com `nowrap` pode encolher para 18 px abaixo de 360 px).
- `profundidade("/fonte/regulamento-v2?item=7.2#item-7-2")` = 2; `tipoTransicao("/perguntar", "/fonte/x")` = `"nav-frente"`; `tipoTransicao("/fonte/x", "/perguntar")` = `"nav-volta"`; `tipoTransicao("/regras", "/avaliacao")` = `"nav-lado"`.
- `rotaFonte({ documentoId: "regulamento-v2", item: "7.2", trecho: "", de: null })` = `"/fonte/regulamento-v2?item=7.2#item-7-2"`.

## Critérios de aceite
- `npm run typecheck`, `npm run lint` e `npm run build` passam.
- `npm test` continua passando (nenhum teste existente quebra).
- Em `npm run dev`, qualquer rota existente mostra faixa FICTÍCIO, cabeçalho com marca e (≥ 1024 px) os 4 links; a 390 px aparece "Menu", que abre o Sumário com foco preso, fecha com Esc e devolve o foco.
- `/qualquer-coisa` mostra o 404 da Lina com "Essa página não existe."
- Tab mostra "Pular para o conteúdo" e o anel de foco de 3 px em todos os interativos.
- `grep -rn "tailwind" src` não encontra nada; nenhuma dependência nova no `package.json`.
- Nenhum texto de interface usa as palavras proibidas da seção 7.1.

## Fora de escopo
- Componentes da Lina e visualizações (spec 15), dados do servidor (spec 16), qualquer página de conteúdo (specs 17–20).
- Não editar `src/lib/contratos.ts`, `src/lib/nucleo/**`, `src/app/api/**`, `src/app/page.tsx`, `src/app/page.module.css`, `src/app/dev/**`.
