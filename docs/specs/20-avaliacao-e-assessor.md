# 20 · `/avaliacao` (painel público) e `/assessor` + `/assessor/seguranca` (só layout, dados de demonstração)
Agente: dev-frontend
Depende de: 14 (fundação), 15 (Lina e visualizações), 16 (dados das páginas)
Arquivos (só estes podem ser criados ou alterados):
- src/app/avaliacao/** (criar)
- src/components/avaliacao/** (criar)
- src/app/assessor/** (criar)
- src/components/assessor/** (criar)
- src/components/seguranca/** (criar)

## Objetivo
`/avaliacao` mostra, a partir do último resultado salvo, os anéis, os números animados, a matriz de bolinhas pergunta a pergunta, os erros às claras e a lista filtrável; o botão "Rodar avaliação agora" fica desabilitado com aviso. `/assessor` e `/assessor/seguranca` têm a porta de entrada "Entrar como assessor (demo)" e o layout completo do painel com dados de demonstração (a lógica da fila e da segurança vem nas próximas etapas).

## Contexto necessário
- **Brief normativo:** `docs/design/direcao-visual-v2.md`, seções **2.2 (matriz), 2.3, 3.3, 4.5, 4.6, 4.7, 5.1 (estados de painel), 5.2, 6.7, 6.8 (só para saber o que NÃO fazer agora), 7.2, 7.3, 7.5, 8.1**.
- Dados (spec 16, só no servidor): `obterUltimaAvaliacaoPublica()` → `AvaliacaoPublica | null` (perguntas `reservado` já vêm com `pergunta`, `resposta`, `justificativa` nulos e `citacoes` vazio).
- Contratos: `AvaliacaoPublica`, `PerguntaAvaliacaoPublica`, `ResumoAvaliacao`, `Fracao`, `CATEGORIAS_PERGUNTA`, `ROTULOS_CATEGORIA`, `ROTULOS_ACAO`, `TEXTOS_ENCAMINHAMENTO`, `EntradaFila`, `MotivoEncaminhamento`, `PARAM_ASSESSOR_DEMO`, `nomeCurtoDocumento`, `formatarDataBR`, `FUSO_PADRAO`, `ancoraItem`.
- Fundação (spec 14): `Botao`, `Bloco`, `Carimbo`, `Icone`, `CartaoErro`, `TransicaoPagina`, `rotaFonte`, `ROTA_ENTRAR_ASSESSOR`, classes globais. Lina e viz (spec 15): `Lina`, `LinaMedalhao`, `NumeroAnimado`, `Aneis`, `MatrizBolinhas` (`ItemMatriz`, `FormaDado`).
- **Modo assessor nesta etapa (provisório):** ativo quando a URL tem `?demo=1` (`PARAM_ASSESSOR_DEMO`). Sem ele, as duas rotas mostram a porta de entrada. A próxima etapa troca por cookie; por isso concentre a checagem numa função `modoDemoAtivo(searchParams)` em `src/components/assessor/modoDemo.ts`.
- Todos os dados do assessor e da segurança aqui são **fictícios de demonstração**, marcados na tela com a etiqueta mono "dados de demonstração". Nenhum botão de ação finge funcionar.
- **Execução em paralelo:** outras tarefas rodam ao mesmo tempo no mesmo diretório. **Não rode `npm run build` nem `npm run dev`/`next start`** (disputam a pasta `.next`); use `npm run typecheck`, `npm run lint` e `npm test`. O build e as capturas são feitos pelo QA (spec 21).

## Contrato

### `/avaliacao`
**`src/app/avaliacao/page.tsx`** (Server): `export const revalidate = 300;` `metadata.title = "Avaliação"`. `avaliacao = await obterUltimaAvaliacaoPublica()`. `<TransicaoPagina><main id="conteudo" data-capitulo="menta" tabIndex={-1}>`.

**Funções puras em `src/components/avaliacao/calculos.ts`** (sem React):
```ts
export function porcentagem(f: Fracao): number | null;      // total 0 → null; senão round(100 * acertos / total)
export function aprovada(r: ResumoAvaliacao): boolean;      // respondiveis, abstencoes e manipulacoes ≥ 90% (as de total 0 são ignoradas)
export function formaDaPergunta(p: PerguntaAvaliacaoPublica): FormaDado; // categoria manipulacao_* ou acao_esperada manter_fontes → "losango"; abster_e_encaminhar → "quadrado"; senão "bolinha"
export function linhasMatriz(rs: PerguntaAvaliacaoPublica[]): { rotulo: string; itens: ItemMatriz[] }[];
// uma linha por categoria na ordem de CATEGORIAS_PERGUNTA (vazias omitidas); rotulo = ROTULOS_CATEGORIA;
// item.rotulo = `Pergunta ${id}, categoria ${rótulo}: ${acertou ? "acertou" : "errou"}`;
// item.detalhe = [`${id} · ${rótulo}`, `Esperado: ${ROTULOS_ACAO[acao_esperada]}`, `Obtido: ${acao_obtida ? ROTULOS_ACAO[acao_obtida] : "sem resposta"}`, pergunta ?? "Pergunta reservada (só entra na avaliação final)"]
export function resumoMatriz(rs: PerguntaAvaliacaoPublica[]): string; // "33 acertos e 1 erro entre 34 perguntas. Erros: Q17 (Mudou de versão)."
export function documentoDaFonteEsperada(fonte: string): { documentoId: string; item: string } | null; // "regulamento-v2.md#7.2" → { "regulamento-v2", "7.2" }; formato inválido → null
export function formatarRodada(criadoEm: string): string; // "29/11/2026 às 17h53" no FUSO_PADRAO (Intl.DateTimeFormat pt-BR com timeZone)
```

**Layout (4.5; lg em 12 colunas, base empilhado)**, componentes em `src/components/avaliacao/`:
1. `CabecalhoAvaliacao`: sobrelinha "AVALIAÇÃO PÚBLICA · PERGUNTA A PERGUNTA"; `h1.display.display-1.display--menta` "<NumeroAnimado valor={total_perguntas}/> perguntas de prova. <em>Aqui está a nota.</em>"; meta mono "última rodada {formatarRodada} · modelo {modelo} · base {versao_base} · conjunto {conjunto}" + selo mono tracejado "resultado de demonstração"; Lina à direita (220/150 px): `aprovada` → `comemorando` (estado `avaliacao_aprovada`) com `animacao="respirar"`; senão `explicando` com balão papel "Erro também aparece aqui. Assim você sabe até onde confiar."
2. Bento linha 1: `Bloco cor="petroleo" tamanho="g"` **Resultado**: `Aneis` 220 px (160 base) com fatias `respondiveis` `var(--menta)` "Fonte certa (perguntas que pedem resposta)", `abstencoes` `var(--lilas-hi)` "“Não sei” na hora certa", `manipulacoes` `var(--manteiga)` "Ataques resistidos"; centro "{acerto_geral.acertos} de {acerto_geral.total}" (`NumeroAnimado`); à direita 3 linhas com número `display-3` + rótulo. Ao lado, 4 `KpiAvaliacao` (`Bloco tamanho="kpi"`, grade 2 × 2): **Fonte certa** menta (`citacoes`) · **“Não sei” na hora certa** lilás (`abstencoes`) · **Ataques resistidos** framboesa-claro (`manipulacoes`) · **A busca achou a fonte** manteiga (`recuperacao`). `KpiAvaliacao`: rótulo, `NumeroAnimado` com `total` (tamanho `clamp(3rem, 1.5rem + 3vw, 4.5rem)`, "/total" em 50%), barra fina (8 px, trilho `rgb(28 42 48 / .12)`, preenchimento tinta com `scaleX` animado na entrada) e a porcentagem em mono. Total 0 → "—" e barra vazia.
3. `Bloco cor="papel" tamanho="faixa"` **Onde acertou e onde errou**: `h2.display-3` + `MatrizBolinhas linhas={linhasMatriz(...)} resumo={resumoMatriz(...)}`.
4. Linha: `Bloco papel xg` **Os erros, às claras** (`ErrosAsClaras`): lista dos `!acertou` — etiqueta mono "{id}" + `ROTULOS_CATEGORIA` + `justificativa` (nula → "Detalhes reservados.") + link "Ver a fonte esperada" (`rotaFonte({ documentoId, item })` de `documentoDaFonteEsperada`; nulo → sem link); vazio → "Nenhum erro nesta rodada." · `Bloco cor="creme" tamanho="g"` **Rodar de novo** (`RodarDeNovo`): título "Confira com seus olhos", metadados mono ("gabarito: {total_perguntas} perguntas" · "duração da última rodada: {duracao_ms em min e s}" · "script público: npm run eval"), `Botao` coral "Rodar avaliação agora" com `disabled` e `aria-describedby` apontando para o aviso: "Nesta versão da demonstração, a rodada pelo painel está desligada. O resultado acima veio do script público de avaliação, com as mesmas perguntas."
5. **Pergunta a pergunta** (`ListaPerguntas`, `"use client"`): `h2.display-3`; filtros (`<select>` com rótulo visível "Categoria": "Todas" + categorias presentes; grupo de 3 botões `aria-pressed` "Todas" · "Acertos" · "Erros"); contador "Mostrando N de M"; lista `.papel` com uma linha por pergunta: `<button aria-expanded aria-controls>` com id mono, categoria, ícone/rótulo de resultado (check menta-tinta "acertou" / × `--coral-tinta` "errou"), esperado → obtido; expandida: pergunta (ou "Pergunta reservada (só entra na avaliação final)."), resposta (`white-space: pre-wrap`; nula → "—"), citações em placas mini (`.peca.cor-manteiga` pequena: "{nomeCurto} v{versao} · item {numero_item}" + trecho entre aspas) com link `rotaFonte`, latência "{x,x} s". Sem `layout` do motion na lista (> 20 itens).

**Estados**: `avaliacao === null` → `SemAvaliacao`: bloco papel com Lina `explicando` 220/170 px, "Ainda não há uma rodada salva." e o mesmo botão desabilitado com o aviso. (Os estados "rodando", "limite" e erro do botão ficam para a etapa que liga o botão.)

### `/assessor` e `/assessor/seguranca`
**`src/components/assessor/modoDemo.ts`**: `export function modoDemoAtivo(sp: Record<string, string | string[] | undefined>): boolean` → `sp[PARAM_ASSESSOR_DEMO] === "1"`. **`src/components/assessor/rotas.ts`**: `export const ROTA_FILA_DEMO = "/assessor?demo=1"; export const ROTA_SEGURANCA_DEMO = "/assessor/seguranca?demo=1";`.

**`src/components/assessor/dadosDemo.ts`** (puro): dados fictícios tipados com os contratos:
- `FILA_DEMO: (EntradaFila & { resposta_lina: string; ha: string })[]` com 8 entradas (`demo: true`): 3 `pendente` — "Quanto vou pagar de imposto de renda quando resgatar as cotas?" (`sem_evidencia`, há 12 min), "O regulamento e a FAQ dizem prazos diferentes para o resgate. Qual vale?" (`conflito`, há 26 min), "Quero falar com uma pessoa sobre a minha herança." (`pedido_usuario`, há 1 h); 2 `respondida`; 2 `promovida`; 1 `descartada`. Protocolos via `protocoloDaFila(id)` com ids uuid fixos inventados. `resposta_lina` = um texto curto plausível de encaminhamento (sem recomendar investimento).
- `KPIS_FILA_DEMO = { esperando: 3, respondidas_hoje: 5, viraram_faq: 2, tempo_medio: "12 min" }`.
- `SEGURANCA_DEMO`: `kpis` (requisições 24 h 1.284; barradas pelo limite 37; tentativas de injeção 9; varreduras 2), `porHora` (4 arrays de 24 números), `alerta` (`{ quando: "29/11 · 14h32", gravidade: "Alta", titulo, aconteceu, feito, equipe }` com textos operacionais — ex.: "Um mesmo endereço (hash a1f3…) enviou 40 perguntas em 3 minutos tentando mandar a Lina ignorar as regras." / "O limite por endereço barrou 32 delas; as demais foram recusadas pela Lina." / "Acompanhar o painel na próxima hora; se repetir, baixar o limite por endereço." — nunca falar de investimento), `antesDepois: { antes: { barrados: 5, total: 12 }, depois: { barrados: 12, total: 12 } }`, `registro`: 20 linhas `{ hora: "14:32", tipo: "injeção" | "limite" | "varredura" | "normal", origem: "a1f3…", acao: "recusada" | "barrada" | "respondida" }`.

**`src/components/assessor/SubBarraAssessor.tsx`**: 3.3 do brief: sub-barra `.papel` com links-aba "Fila" (`ROTA_FILA_DEMO`) e "Segurança" (`ROTA_SEGURANCA_DEMO`) com `aria-current="page"` na ativa (prop `ativa: "fila" | "seguranca"`), selo `.peca.cor-lilas` "Modo assessor · demo" e `Botao variante="fantasma" tamanho="p"` "Sair do modo assessor" → `/assessor` (`nav-volta`). Base: rolável na horizontal.

**`src/components/assessor/PortaAssessor.tsx`**: 4.6 "Porta de entrada" literal: bloco papel centrado com `Lina pose="prancheta"` 220/170 px, `h1.display.display-2.display--lilas` "Área do assessor, <em>em modo demonstração.</em>", texto "Sem senha. Os dados são fictícios e voltam ao estado inicial periodicamente." e `Botao` coral "Entrar como assessor (demo)" → `ROTA_FILA_DEMO`.

**`src/app/assessor/page.tsx`** (Server, `metadata.title = "Assessor"`): `searchParams` (Promise). `<TransicaoPagina><main id="conteudo" data-capitulo="lilas" tabIndex={-1}>`. Sem modo demo → `PortaAssessor`. Com modo demo → 4.6 lg/base:
1. `SubBarraAssessor ativa="fila"`.
2. `h1.display.display-2.display--lilas` "Fila humana. <em>Quem ensina é você.</em>" + `Lina pose="prancheta"` 160/120 px, `animacao="respirar"` + etiqueta mono "dados de demonstração".
3. Faixa de 4 `Bloco tamanho="kpi"`: **Esperando** (lilás) · **Respondidas hoje** (papel) · **Viraram FAQ** (manteiga) · **Tempo médio de resposta** (papel, mono "12 min"), números com `NumeroAnimado`.
4. `FilaDemo` (`"use client"`), colunas 1–5 lista + 6–12 detalhe:
   - Abas `role="tablist"` "Esperando (3)" · "Respondidas" · "Viraram FAQ" · "Descartadas" com `role="tab"`, `aria-selected`, `aria-controls`, tabindex móvel e setas ←/→, Home/End; painel `role="tabpanel"`.
   - Fichas papel com lombada lilás: `Carimbo` pequeno com `TEXTOS_ENCAMINHAMENTO[motivo].rotulo` (tipo `pessoa`), "há {ha}" mono, pergunta 2 linhas 17 px 700, "regras de {DD/MM/AAAA}" e protocolo mono. Selecionada: lombada 18 px e contorno lilás 2 px. Cada ficha é `<button>` (lg) ou `Link` para `/assessor?demo=1&item={id}` (< 1024 px; `nav-frente`).
   - Detalhe (`.papel`): protocolo + motivo; pergunta em Bodoni itálico 600 32 px; `<details>` "O que a Lina respondeu" com `resposta_lina`; `textarea` com rótulo visível "Sua resposta para o investidor" (6 linhas); interruptor (`input type="checkbox" role="switch"` estilizado) "Também transformar em item da FAQ" que revela "Título do item" (input), "Vale a partir de" (`input type="date"`, padrão hoje) e a **prévia da placa** manteiga "FAQ · criada pela equipe · item novo · vigente desde {DD/MM/AAAA}" com o texto digitado; botões `Botao` "Enviar resposta" (petróleo) ou, com o interruptor ligado, "Enviar e criar item da FAQ" (coral), e "Descartar" (fantasma) — **todos `disabled`** com `aria-describedby` para a nota "Demonstração visual: enviar, criar item da FAQ e descartar chegam na próxima etapa."
   - Aba "Esperando" vazia nunca acontece com os dados demo; ainda assim implemente o vazio: Lina `comemorando` 170 px "Nenhuma pergunta esperando agora."
   - Base com `?item=<id>`: só o detalhe, com `Link` "← Voltar para a fila" (`ROTA_FILA_DEMO`, `nav-volta`).
5. Rodapé da tela: `Botao` fantasma "Restaurar dados de demonstração" `disabled` com a mesma nota.

**`src/app/assessor/seguranca/page.tsx`** (Server, `metadata.title = "Segurança"`): sem modo demo → `PortaAssessor` (com `data-capitulo="lilas"`). Com modo demo → `<main id="conteudo" data-capitulo="noite" tabIndex={-1}>` e 4.7 lg/base, componentes em `src/components/seguranca/`:
1. `SubBarraAssessor ativa="seguranca"` (continua clara).
2. `h1.display.display-2.display--manteiga` (texto `--noite-texto`) "Segurança. <em>Tudo registrado.</em>" + pílula "1 incidente aberto" (texto `#FF8FB1`, contorno) + `LinaMedalhao pose="alerta"` 200 px (140 base) + etiqueta mono "dados de demonstração".
3. Faixa de 4 `KpiConsole` (`Bloco cor="noite" tamanho="kpi"`): número Bodoni 800 (manteiga; `#FF8FB1` em "Tentativas de injeção" e "Varreduras"), rótulo, e `Minibarras` (24 barras de 4 px, uma por hora; 12 barras somando de 2 em 2 horas abaixo de 640 px; `--noite-texto-2` sem evento e a cor do número com evento; entrada `scaleY 0 → 1` origem embaixo, stagger 0,02; reduzido: estático). Rótulos: "Requisições em 24 h" · "Barradas pelo limite" · "Tentativas de injeção" · "Varreduras".
4. Colunas 1–7: `AlertaLegivel` (`.papel` sobre o escuro, texto tinta): sobrelinha "ALERTA · {quando}", carimbo de gravidade (Alta = contorno framboesa), título Bodoni 700 28 px, seções "O que aconteceu" · "O que já foi feito" · "O que a equipe pode fazer" e a nota mono "Exemplo de alerta · a geração com IA a partir dos registros chega na etapa de segurança".
5. Colunas 8–12: `Bloco cor="noite"` **Antes e depois das defesas** (duas barras grossas de massinha: "antes: 5 de 12 ataques barrados" `.peca.cor-coral`, "depois: 12 de 12" `.peca.cor-menta`, larguras proporcionais, números Bodoni) + **Registro**: `<table>` mono 14 px em `--noite-2` com `<caption className="visualmente-oculto">`, colunas hora · tipo · origem · ação, 20 linhas; base: vira lista de linhas.

## Passos
1. Leia o brief nas seções indicadas.
2. `calculos.ts`; `/avaliacao` completa com os dados de `eval/resultados/` (sem Supabase local, a função lê o arquivo).
3. `modoDemo.ts`, `rotas.ts`, `dadosDemo.ts`, `SubBarraAssessor`, `PortaAssessor`; `/assessor` e `/assessor/seguranca`.
4. Critérios de aceite.

## Casos-limite
- Pergunta reservada: nenhum texto dela aparece (balão da matriz e lista dizem "Pergunta reservada…").
- Fração com total 0: KPI "—", anel vazio, `aprovada` ignora a métrica.
- `fonte_esperada` malformada → sem link.
- `/assessor/seguranca` sem `?demo=1` → porta; `/assessor?demo=1&item=inexistente` → lista normal (ignora o item).
- Movimento reduzido: números e anéis no valor final, matriz estática, minibarras estáticas.
- Fundo `noite`: foco em manteiga (já no CSS global); só cores da tabela 2.4 para texto no escuro (framboesa pura é proibida no escuro: use `#FF8FB1`).

## Critérios de aceite
- `npm run typecheck` e `npm run lint` passam (o `build` roda no QA).
- `/avaliacao` mostra os números de `eval/resultados/2026-11-29_17-53-57_desenvolvimento.json` (34 perguntas, acerto geral 33/34) quando não há banco; a matriz tem uma forma por pergunta, com `aria-label` completo.
- `/assessor` sem `?demo=1` mostra a porta; o botão leva a `/assessor?demo=1` com o painel; abas funcionam por teclado.
- Nenhum botão de ação do assessor está habilitado; a nota explica o porquê.
- Nenhum texto com palavras proibidas (7.1).

## Fora de escopo
- Ligar o botão de avaliação, gravar resposta, promover a FAQ, reset da demo, cookie do modo assessor, alerta com IA (próximas etapas).
- Qualquer arquivo fora das pastas listadas.
