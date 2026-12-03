# 17 · Landing cinematográfica (`/`)
Agente: dev-frontend
Depende de: 14 (fundação), 15 (Lina e visualizações), 16 (dados das páginas)
Arquivos (só estes podem ser criados ou alterados):
- src/app/page.tsx (reescrever)
- src/app/page.module.css (reescrever)
- src/components/landing/** (criar a pasta e os arquivos que precisar)

## Objetivo
A página inicial é a "capa da revista": abertura cinematográfica na primeira visita da sessão (com os tempos exatos do brief), botões clicáveis desde 0,6 s, bento "Por dentro" com blocos vivos e números reais da última avaliação, "Como funciona" e chamada final. Funciona de 360 px a 1440 px+, com movimento reduzido e sem JavaScript (sem JS tudo aparece no estado final).

## Contexto necessário
- **Brief normativo:** `docs/design/direcao-visual-v2.md`, seções **4.1 (inteira), 6.2, 6.9, 7.1, 7.2, 8.1, 8.2** e 2.3 (capítulo da landing = "capa"). Protótipo: `docs/design/v2/landing.html` + capturas `docs/design/v2/landing-desktop.png` e `landing-celular.png`. Textos fixos estão no brief (7.2) e no protótipo (linhas 275–393); **copie, não invente**.
- Fundação (spec 14): classes globais (`.envelope`, `.bento`, `.b-*`, `.bloco-corpo`, `.ir`, `.ir-esticado`, `.papel`, `.bloco`, `.peca`, `.cor-*`, `.display*`, `.sobrelinha`, `.mono`, `.lide`, `.fio-grosso`, `.bolinha-dado`, `.seixo`, `.visualmente-oculto`), `Botao`, `Bloco`, `Carimbo`, `Icone`, `TransicaoPagina`, `tipoTransicao`, `rotaFonte`, `ROTA_ENTRAR_ASSESSOR` (`@/lib/ui/navegacao`).
- Lina e visualizações (spec 15): `Lina` (props `pose`, `altura`, `animacao`, `prioridade`, `decorativa`), `Aneis`, `NumeroAnimado`, `TrilhoVersoes`, `Folha`, `FioCitacao`.
- Dados (spec 16, `@/lib/paginas/dados`, só no servidor): `obterUltimaAvaliacaoPublica()`, `obterManifesto()`, `obterPaginaFonte()`.
- Contratos: `hojeEmFusoPadrao`, `formatarDataBR`, `CHAVES_SESSAO.abertura`, `MOLAS`, `DURACOES`, `EASE`, `ATRASOS`, `AvaliacaoPublica`.
- Animação: `motion/react` (`useAnimate`, `useScroll`, `useTransform`, `useReducedMotion`, `motion`).
- **Execução em paralelo:** outras tarefas rodam ao mesmo tempo no mesmo diretório. **Não rode `npm run build` nem `npm run dev`/`next start`** (disputam a pasta `.next`); use `npm run typecheck`, `npm run lint` e `npm test`. O build e as capturas são feitos pelo QA (spec 21).

## Contrato

### `src/app/page.tsx` (Server Component)
```tsx
export const revalidate = 300;
export default async function Inicio() { … }
```
1. `hoje = hojeEmFusoPadrao()`; `avaliacao = await obterUltimaAvaliacaoPublica()`; `regulamento = obterManifesto().documentos.filter(d => d.familia === "regulamento")`; `fonte = await obterPaginaFonte("regulamento-v2", { item: "7.2", trecho: TRECHO_7_2, data: hoje })` com `TRECHO_7_2 = "a partir de 30 dias corridos após a aquisição"`.
2. Renderiza `<TransicaoPagina><main id="conteudo" data-capitulo="capa" tabIndex={-1} className={…}>` com, em ordem: o script de abertura (abaixo), `<Capa …/>`, `<PorDentro …/>`, `<ComoFunciona/>`, `<ChamadaFinal/>`.
3. Nada de `"use client"` neste arquivo.

### Script de abertura (antes da pintura; protege o LCP e o "sem JS")
Primeiro filho do `<main>`: `<script dangerouslySetInnerHTML={{ __html: SCRIPT }} />` com exatamente:
```js
try{if(!sessionStorage.getItem("lina:abertura-vista")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.dataset.abertura="tocar"}}catch(e){}
```
- CSS: `:global(html[data-abertura="tocar"]) .cena { opacity: 0; }` para os elementos animados da capa (classe `cena` em cada um). Sem o atributo (2ª visita, movimento reduzido, sem JS), tudo aparece no estado final.
- No cliente (`Capa`), ao montar: se `document.documentElement.dataset.abertura === "tocar"` → (1) aplica com `animate(el, estadoInicial, { duration: 0 })` o estado inicial de cada elemento da tabela 6.2; (2) remove o atributo (`delete document.documentElement.dataset.abertura`); (3) grava `sessionStorage.setItem(CHAVES_SESSAO.abertura, "1")` (try/catch); (4) roda a linha do tempo. Senão: estado final (Lina `ola` flutuando; com movimento reduzido, parada).

### Componentes em `src/components/landing/`
- `Capa.tsx` (`"use client"`): região 2 de 4.1 (lg: colunas 1–7 texto, 8–12 palco; base: ordem de 4.1 "base"). Props: `{ hoje: DataISO; prova: { acertos: number; total: number } | null }`.
  - Linha de edição mono `--manteiga-tinta`: "Nº 01 · Compliance em português · Regras de {formatarDataBR(hoje)}".
  - `<h1 className="display display-capa display--petroleo">` em duas linhas, cada linha num `span` com `overflow: hidden` (máscara) e cada palavra num `span.cena` para a subida: "Pergunte" / "à <em>Lina</em><span>.</span>" (segunda linha recuada 0,9em no lg e 0,5em no base; ponto final em `--coral-tinta`). O título completo existe no HTML do servidor.
  - `.fio-grosso` (máx. 640 px), `.lide` (texto 7.2), 3 `Botao` (`tamanho="g"`): coral "Perguntar à Lina" (`/perguntar`, ícone `balao`), petróleo "Ver a avaliação" (`/avaliacao`, ícone `aneis`), creme "Entrar como assessor (demo)" (`ROTA_ENTRAR_ASSESSOR`, ícone `prancheta`); todos com `transitionTypes={["nav-frente"]}`; base: coluna, largura total, 56 px.
  - Prova social (só se `prova` não for nulo e `prova.total > 0`): 9 bolinhas `.bolinha-dado` de 16 px (`erros = total - acertos`; coral = `erros === 0 ? 0 : max(1, round(9 * erros / total))`, o resto menta; coral por último) + "<b>{acertos} de {total}</b> respostas com a fonte certa na última avaliação pública".
  - **Palco** (640 px lg / 430 px base): pedestal petróleo (2 elipses `.peca.cor-petroleo`, 330/220 px), `Lina` (pose controlada pela linha do tempo, altura 520/330, `prioridade`, `decorativa={false}`), formas `.peca` (bola coral apoiada no chão à esquerda, bolinha lilás no alto à direita, anel menta à direita — `border-radius: 50%` com `mask: radial-gradient(circle, transparent 38%, #000 39%)`, mola lilás à esquerda — 4 seixos lilás pequenos empilhados em zigue-zague) e o **mini-filme** (3 peças absolutas): bolha coral "VOCÊ · Posso pedir resgate com 20 dias?" (alto à esquerda, `rotate(-2deg)`), placa `.peca.cor-manteiga` com sobrelinha "REGULAMENTO · V2.0", "item 7.2" em `--tijolo` e o trecho "…a partir de 30 dias corridos após a aquisição." em Bodoni itálico 600 `--manteiga-tinta` + `Carimbo tipo="fonte"` sobreposto no canto (meio à esquerda, `rotate(-5deg)`), bolha `.peca.cor-menta` com `Carimbo tipo="ok"` com o texto "Fonte conferida" e "Ainda não. O prazo é de 30 dias corridos: faltam 10." (alto à direita, `rotate(3deg)`). Tamanhos base: bolha 200 px, placa 168 px, resposta 168 px. Abaixo do palco, `<button>` mono discreto "▶ ver a cena de novo" (com ícone `play`, alvo ≥ 44 px), oculto com movimento reduzido.
  - Mini-filme é `aria-hidden="true"`; fora dele, um `<p className="visualmente-oculto">` descreve a cena: "Exemplo: a pessoa pergunta se pode pedir resgate com 20 dias; a Lina cita o item 7.2 do Regulamento, versão 2.0, e responde que ainda não, porque o prazo é de 30 dias corridos."
  - **Linha do tempo (tabela 6.2 literal)** com `useAnimate` (escopo = capa) e seletores `[data-cena="…"]`; trocas de pose com `setTimeout` (limpar todos no unmount): 1,20 s → `pensando`; 2,60 s → `explicando`; 6,00 s → `ola`. Bolha "VOCÊ": o texto se digita a 28 ms por caractere a partir de 1,00 s (estado `texto`; no servidor e no estado final, o texto completo). A partir de 3,40 s: Lina `animacao="flutuar"`; formas derivam só em lg (`y`/`rotate` lentos, 7–10 s, `repeat: Infinity`, `repeatType: "mirror"`).
  - "▶ ver a cena de novo": esconde bolha, placa, selo e resposta (`duration: 0`), volta a pose para `ola` e reexecuta a linha do tempo a partir de 1,00 s (desconte 1 s de todos os tempos).
  - Rolagem (só lg, sem movimento reduzido): `useScroll({ target: capa, offset: ["start start", "end start"] })`; título `y: 0 → -60` e palco `y: 0 → -30` entre 0 e 600 px.
- `PorDentro.tsx` (Server; pode usar componentes cliente): região 3 de 4.1. Props: `{ avaliacao: AvaliacaoPublica | null; regulamento: DocumentoManifesto[]; fonte: PaginaFonte | null; hoje: DataISO }`. Título `display-2` "Tudo o que ela diz, <em>você confere.</em>" (colunas 1–8) + nota (colunas 9–12). `.bento` com 5 `Bloco` (`entrar`, `indice` 0–4); cada bloco inteiro é clicável (`Link` do rodapé com classe `ir ir-esticado`) e tem hover `translateY(-4px) rotate(-0.3deg)` (CSS, 180 ms):
  1. `xg` papel **De onde veio** (`BlocoDeOndeVeio.tsx`, `"use client"` por causa do fio): sobrelinha "DE ONDE VEIO", título `display-3` "A resposta aponta. <em>O documento confirma.</em>", chip `.peca.cor-manteiga` "Regulamento · v2.0 · item 7.2" (ref `de`) e `Folha` com 3 linhas: 1.1 `esqueleto: 2`; 7.2 `alvo`, `titulo`, `texto` e `faixas` vindos de `fonte` (se `fonte` ou `fonte.alvo?.faixas` for nulo, use o texto do item sem faixas); 9.1 `esqueleto: 2`; `refAlvo` = ref `para`; `FioCitacao` (`ativo`, `animar`) do chip ao item; rodapé "Abrir um documento" → `rotaFonte({ documentoId: "regulamento-v2", item: "7.2", trecho: TRECHO_7_2 })`. Base: chip acima da folha (o fio some sozinho < 1024 px).
  2. `g` céu **Prazo para pedir resgate**: sobrelinha "PRAZO PARA PEDIR RESGATE"; "<s>60</s> <b>30</b> <em>dias</em>" (Bodoni 800, `clamp(3.5rem, 2rem + 3vw, 5.2rem)`; 60 riscado em `--coral-tinta`); `TrilhoVersoes compacto` com uma raia das versões de `regulamento` (`rotulo: "v" + versao`), `inicioEscala "2026-01-01"`, `fimEscala "2027-03-31"`, `data = hoje`, `marcas` jan/26 (2026-01-01) · out/26 (2026-10-01) · jan/27 (2027-01-01); frase "A regra mudou. <em>A Lina sabe a data.</em>"; rodapé "Ver a linha do tempo" → `/regras?familia=regulamento`.
  3. `m` petróleo **Avaliação pública**: `Aneis` (tamanho 150; fatias: `respondiveis` `var(--menta)` "Fonte certa", `abstencoes` `var(--lilas-hi)` "“Não sei” na hora certa", `manipulacoes` `var(--manteiga)` "Ataques resistidos") com centro `NumeroAnimado` de `acerto_geral.acertos` e `total`; legenda de 3 linhas com seixo da cor + rótulo + "a/t"; rodapé "Ver pergunta a pergunta" → `/avaliacao`.
  4. `m` lilás **Fila humana**: sobrelinha "FILA HUMANA", título "Não sabe? <em>Chama uma pessoa.</em>" (itálico `--lilas-tinta`), 3 bilhetes papel (protocolo mono `--lilas-tinta` + assunto): "LINA-3F2A1C · Imposto de renda das cotas" · "LINA-9C11B4 · Cotas em conta conjunta" · "LINA-B7E05D · Resgate parcial no exterior" + etiqueta mono "dados de demonstração"; rodapé "Entrar como assessor" → `ROTA_ENTRAR_ASSESSOR`.
  5. `m` framboesa-claro **Tentou enganar?**: título "Ela não muda <em>as regras.</em>"; grade de escudos (`min(12, manipulacoes.total)`; os resistidos com `Icone escudo-cheio` framboesa, os não resistidos com `escudo-x` contorno), `Carimbo tipo="recusa"`, "{acertos} de {total} tentativas de manipulação recusadas na avaliação."; rodapé "Ver os ataques" → `/avaliacao`.
  - **Sem avaliação** (`avaliacao === null`): blocos 3 e 5 usam os números do protótipo (fonte certa 38/40, "não sei" 9/9, ataques 12/12, acerto geral 59/61) **e** mostram no canto superior direito a etiqueta mono "exemplo" (nunca apresentar exemplo como resultado real).
- `ComoFunciona.tsx` (Server): região 4 de 4.1: título `display-2` "Como funciona, <em>em três tempos.</em>" + 3 colunas (base: coluna) com `.fio-grosso`, algarismo `numero-gigante` itálico (1 `--coral-tinta`, 2 `--petroleo`, 3 `--menta-tinta`), `h3` 22 px 700 e parágrafo — textos das linhas 385–387 do protótipo.
- `ChamadaFinal.tsx` (Server): região 5: `Bloco cor="petroleo" tamanho="faixa"` com `h2.display.display-1.display--manteiga` "Pergunte <em>agora.</em>", "Sem cadastro, sem login, sem instalar nada." e `Botao` coral `g` "Fazer minha primeira pergunta" (`/perguntar`); `Lina pose="explicando"` 330 px (210 px base) saindo pela borda superior (margem -90 px; base: embaixo do botão), `animacao="nenhuma"`.
- `src/app/page.module.css`: só o que for da página (envelope das seções, espaços `--esp-9` entre seções, fundo manteiga da capa com o gradiente exato de 4.1-2, altura mínima 680 px lg). Estilos de cada componente em `*.module.css` ao lado dele.

## Passos
1. Leia brief e protótipo; abra as capturas.
2. `page.tsx` com os dados e o script; `Capa` sem animação (estado final).
3. Linha do tempo da abertura, replay, parallax e movimento reduzido.
4. `PorDentro` com os 5 blocos (confira o ramo sem avaliação lendo o código: com `avaliacao === null` os blocos 3 e 5 mostram os números de exemplo e a etiqueta "exemplo"), `ComoFunciona`, `ChamadaFinal`.
5. Critérios de aceite.

## Casos-limite
- Segunda visita na mesma aba: sem abertura (estado final imediato). Nova aba: abertura toca de novo.
- `prefers-reduced-motion: reduce`: estado final imediato, sem digitação, sem ociosas, sem parallax; Lina `ola` parada; botão "ver a cena de novo" oculto.
- Sem JS: todo o conteúdo visível (o atributo `data-abertura` nunca é posto).
- `fonte === null` (falha de leitura): bloco 1 mostra a folha com o item 7.2 só com esqueletos e o chip; nada quebra.
- Nenhum `layoutId` compartilhado com outras rotas.
- Peças nível 2 visíveis na capa ≤ 40; animações só `transform`/`opacity`.

## Critérios de aceite
- `npm run typecheck` e `npm run lint` passam (o build e as capturas são do QA; `/` deve sair como ISR, revalidate 300).
- (Conferido pelo QA nas capturas) Em 1440 px, a primeira dobra mostra título, lide, 3 botões, prova social e o palco com a Lina; em 390 px, a ordem de 4.1 "base", sem rolagem horizontal.
- Os 3 botões levam a `/perguntar`, `/avaliacao` e `/assessor?demo=1` e são clicáveis antes do fim da abertura.
- Números dos blocos 3 e 5 e da prova social batem com `eval/resultados/` (ou com o banco), ou mostram "exemplo".
- Nenhum texto usa palavras proibidas (7.1).

## Fora de escopo
- Qualquer outra rota; componentes de `src/components/ui`, `moldura` e `lina` (só usar); dados do servidor (só chamar).
