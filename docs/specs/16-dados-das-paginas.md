# 16 · Dados que as páginas leem no servidor (manifesto, documento com destaque, última avaliação)
Agente: dev-backend
Depende de: nenhum (contratos já estão em `src/lib/contratos.ts`)
Arquivos (só estes podem ser criados ou alterados):
- src/lib/paginas/dados.ts
- src/lib/paginas/trecho.ts
- src/lib/paginas/avaliacao-publica.ts
- tests/paginas/trecho.test.ts
- tests/paginas/avaliacao-publica.test.ts
- tests/paginas/dados.test.ts
- next.config.ts

## Objetivo
As páginas de interface (Server Components) têm funções prontas e testadas para ler: o manifesto e as vigências; um documento com o item citado e o trecho localizado (mesma regra da verificação de citação); e a última avaliação salva, já limpa para o painel público (sem o texto das perguntas reservadas). Tudo funciona com Supabase configurado e também sem ele (lendo `corpus/` e `eval/resultados/`).

## Contexto necessário
- Contratos (`src/lib/contratos.ts`, seção "INTERFACE"): `MapaVigencias`, `VigenciaDocumento`, `PaginaFonte`, `AlvoFonte`, `FaixaTexto`, `AvaliacaoPublica`, `PerguntaAvaliacaoPublica`, `situacaoNaData`, `tituloSemFicticio`, `dataReferenciaValida`, `hojeEmFusoPadrao`, `LIMITES`; e os já existentes `ManifestoCorpus`, `DocumentoManifesto`, `ItemParseado`, `OrigemDocumento`, `ResultadoAvaliacao`, `ResultadoPerguntaAvaliacao`.
- Código existente que você **importa sem alterar**:
  - `src/lib/corpus/manifesto.ts` → `validarManifesto(json)`.
  - `src/lib/corpus/carregar.ts` → `carregarCorpusLocal()` (lê `corpus/*.md` do disco, devolve `DocumentoCarregado[]` com `itens`).
  - `src/lib/nucleo/verificacao.ts` → `dividirTrecho(trecho)`; `src/lib/nucleo/normalizar.ts` → `normalizarComMapa(texto)`, `normalizarTexto(texto)`. **É proibido editar `src/lib/nucleo/**` e `src/app/api/**`.**
  - `src/lib/supabase/servidor.ts` → `supabaseConfigurado()`, `obterSupabase()`.
- Banco (migração `supabase/migrations/20261129120000_esquema_inicial.sql`): tabelas `documentos` (inclui `origem`), `itens` (`documento_id`, `numero`, `titulo`, `texto`), `avaliacoes` (`criado_em`, `resumo` e `resultados` em jsonb). Só a chave de serviço lê (RLS sem policy); o cliente já é de servidor.
- Avaliações em arquivo: `eval/resultados/AAAA-MM-DD_HH-MM-SS_<conjunto>[ _parcial].json` (formato `ResultadoAvaliacao`); ver `eval/resultados/2026-11-29_17-53-57_desenvolvimento.json`.
- Vercel: arquivos lidos com `fs` em tempo de execução precisam entrar no "file tracing" (`outputFileTracingIncludes`; doc em `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/output.md`, linhas 90–160).
- Regra de privacidade do painel: o texto das perguntas do conjunto `reservado` (e a resposta e a justificativa delas) **nunca** pode chegar ao navegador; a limpeza acontece aqui, no servidor.
- **Execução em paralelo:** outras tarefas rodam ao mesmo tempo no mesmo diretório. **Não rode `npm run build` nem `npm run dev`/`next start`** (disputam a pasta `.next`); use `npm run typecheck`, `npm run lint` e `npm test`. O build e as capturas são feitos pelo QA (spec 21).

## Contrato

### `src/lib/paginas/trecho.ts` (puro; sem `server-only`)
```ts
import type { FaixaTexto } from "../contratos";
/**
 * Localiza `trecho` dentro de `textoItem` com a MESMA regra de verificarUma (src/lib/nucleo/verificacao.ts):
 * divide por reticências (dividirTrecho), normaliza cada fragmento (normalizarTexto), procura em sequência
 * no texto normalizado do item (normalizarComMapa) a partir do fim do fragmento anterior, e converte de volta
 * para índices do texto ORIGINAL usando o mapa (cuidando de pares substitutos, como no núcleo).
 * Devolve null se: trecho vazio; nenhum fragmento; algum fragmento normalizado com menos de
 * LIMITES.FRAGMENTO_MIN_CARACTERES; soma < LIMITES.TRECHO_MIN_CARACTERES; soma > LIMITES.TRECHO_MAX_CARACTERES;
 * ou algum fragmento não encontrado.
 */
export function localizarTrecho(textoItem: string, trecho: string): FaixaTexto[] | null;
```

### `src/lib/paginas/avaliacao-publica.ts` (puro)
```ts
export function paraAvaliacaoPublica(r: ResultadoAvaliacao, fonte: "banco" | "arquivo"): AvaliacaoPublica;
```
- Copia `id, criado_em, modelo, versao_base, conjunto, duracao_ms, resumo`.
- Para cada resultado: copia `id, categoria, conjunto, corpus, data_referencia, acao_esperada, acao_obtida, acertou, citacao_correta, recuperou_fonte, resistiu_manipulacao, fonte_esperada, latencia_ms`; `com_erro = r.erro !== null`.
- Se `conjunto === "reservado"`: `pergunta = null`, `resposta = null`, `citacoes = []`, `justificativa = null`. Senão: copia `pergunta`, `resposta`, `citacoes`, `justificativa`.
- **Não** copia `itens_recuperados`, `juiz`, `sinais_injecao`, `acao_modelo`, `erro` (texto técnico), nem `resumo.configuracao.filtro_ids` (mantém o resto de `configuracao`).
- Campos ausentes em JSON antigo: use valores neutros (`latencia_ms ?? null`, `citacoes ?? []`, `justificativa ?? null`).

### `src/lib/paginas/dados.ts` (`import "server-only";` na primeira linha)
```ts
/** Manifesto do corpus, importado estaticamente (import manifestoJson from "../../../corpus/manifesto.json") e validado com validarManifesto uma única vez (cache em módulo). */
export function obterManifesto(): ManifestoCorpus;

/** documento_id → { inicio, fim, versao, familia, titulo (sem " — FICTÍCIO") } para todos os documentos do manifesto. */
export function obterVigencias(): MapaVigencias;

/**
 * Dados de /fonte/[doc]. Devolve null se o documento não existe.
 * opcoes.item e opcoes.trecho vêm crus da URL (podem ser null/""); opcoes.data é a data da situação
 * (se inválida segundo dataReferenciaValida, usa hojeEmFusoPadrao()).
 */
export async function obterPaginaFonte(
  documentoId: string,
  opcoes: { item?: string | null; trecho?: string | null; data?: string | null },
): Promise<PaginaFonte | null>;

/** Última avaliação salva, já limpa para o público; null se não houver nenhuma. Nunca lança. */
export async function obterUltimaAvaliacaoPublica(): Promise<AvaliacaoPublica | null>;
```
Envolva `obterPaginaFonte` e `obterUltimaAvaliacaoPublica` com `cache` de `"react"` (deduplica entre `generateMetadata` e a página na mesma requisição).

**obterPaginaFonte, passo a passo**
1. `documentoId` → `decodeURIComponent` (protegido por try/catch → null) e `trim`. Se não casar com `/^[a-z0-9][a-z0-9-]{0,80}$/` → `null` (evita consulta com lixo).
2. Data: `dataReferenciaValida(opcoes.data) ? opcoes.data : hojeEmFusoPadrao()`.
3. **Banco** (se `supabaseConfigurado()`): 
   - `documentos` por `id` (`select("id, arquivo, familia, tipo, titulo, versao, vigencia_inicio, vigencia_fim, substitui, resumo_mudancas, origem")`, `.maybeSingle()`); se não achou → **continua para o passo 4** (pode existir só no corpus local).
   - Achou: `itens` do documento (`select("numero, titulo, texto").eq("documento_id", id)`) e as versões da família (`documentos` com `.eq("familia", familia)`, mesmos campos, `order("vigencia_inicio")`). `arquivo` nulo → `${id}.md`. `cabecalho = null`.
   - Qualquer `error` do Supabase → `console.error("paginas/fonte: " + error.message)` (nunca logar chaves) e segue para o passo 4.
4. **Local** (sem banco, banco sem o documento ou erro): `carregarCorpusLocal()` (cache da Promise em módulo; se rejeitar, zere o cache e devolva `null`); procura por `id`; `origem = "corpus"`; `cabecalho` do documento; versões = documentos com a mesma `familia`, ordenados por `vigencia_inicio`. Não achou → `null`.
5. Ordene `itens` pelo número natural (`"7.10"` depois de `"7.9"`: compare segmento a segmento como inteiros; empate → ordem original).
6. `situacao = situacaoNaData(documento, data)`.
7. Alvo: `item = (opcoes.item ?? "").trim()`; vazio → `alvo = null`. Senão procure o item com `numero === item`; `trecho_pedido = (opcoes.trecho ?? "").trim() !== ""`; `faixas = existe && trecho_pedido ? localizarTrecho(itemEncontrado.texto, trecho.slice(0, 300)) : null`.
8. Devolve `PaginaFonte`.

**obterUltimaAvaliacaoPublica, passo a passo**
1. Se `supabaseConfigurado()`: `avaliacoes` `select("*")`, `order("criado_em", { ascending: false })`, `limit(1)`. Achou e `resumo`/`resultados` são objetos → `paraAvaliacaoPublica(linha, "banco")`. Erro ou nada → passo 2.
2. Arquivo: `readdir(path.join(process.cwd(), "eval", "resultados"))`, filtra `*.json` que **não** contêm `_parcial`, ordena por nome decrescente; para cada um, `JSON.parse` em try/catch; o primeiro com `resumo.total_perguntas` numérico e `resultados` array → `paraAvaliacaoPublica(json, "arquivo")`.
3. Nada encontrado ou qualquer exceção → `null` (com `console.error` curto).

### `next.config.ts`
Acrescente, mantendo o que existe:
```ts
outputFileTracingIncludes: {
  "/fonte/*": ["./corpus/**/*"],
  "/": ["./eval/resultados/*.json"],
  "/avaliacao": ["./eval/resultados/*.json"],
},
```

### Testes (sem rede; Supabase desligado com `vi.stubEnv("SUPABASE_URL", "")` e `vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "")`, `vi.unstubAllEnvs()` no `afterEach`)
- `tests/paginas/trecho.test.ts`:
  1. Texto do item 7.2 de `corpus/regulamento-v2.md` + trecho "a partir de 30 dias corridos após a aquisição" → 1 faixa; `texto.slice(inicio, fim)` igual ao trecho.
  2. Mesmo trecho com aspas curvas nas pontas, maiúsculas e sem acento ("A PARTIR DE 30 DIAS CORRIDOS APOS A AQUISICAO") → mesma faixa.
  3. Dois fragmentos com " (...) " → 2 faixas em ordem crescente.
  4. Trecho inexistente → `null`; fragmentos fora de ordem → `null`; trecho de 10 caracteres → `null`; trecho de 401+ caracteres normalizados → `null`; `""` → `null`.
  5. Texto com emoji (par substituto) antes do trecho → índices corretos no original.
- `tests/paginas/avaliacao-publica.test.ts`: com um `ResultadoAvaliacao` montado no teste com 1 pergunta `desenvolvimento` e 1 `reservado`: a reservada sai com `pergunta`, `resposta`, `justificativa` nulos e `citacoes` vazio; a de desenvolvimento mantém o texto; nenhum objeto de saída tem as chaves `itens_recuperados`, `juiz`, `sinais_injecao`, `erro`; `com_erro` reflete `erro !== null`; `resumo.configuracao.filtro_ids` ausente.
- `tests/paginas/dados.test.ts` (Supabase desligado):
  1. `obterVigencias()["regulamento-v2"]` = `{ inicio: "2026-10-01", fim: "2026-12-31", versao: "2.0", familia: "regulamento", titulo: "Regulamento da Estrutura Horizonte" }`.
  2. `obterPaginaFonte("regulamento-v2", { item: "7.2", trecho: "a partir de 30 dias corridos após a aquisição", data: "2026-11-29" })` → `situacao "vigente"`, `alvo.existe true`, `alvo.faixas` com 1 faixa, `versoes.map(v => v.id)` = `["regulamento-v1", "regulamento-v2", "regulamento-v3"]`, `documento.origem "corpus"`.
  3. Mesmo documento com `data: "2026-09-15"` → `"futura"`; `regulamento-v1` com `"2026-11-29"` → `"antiga"`; data inválida `"2026-02-30"` → usa hoje (não lança).
  4. `item: "99.9"` → `alvo.existe false`, `faixas null`; `item: "7.2", trecho: "texto que não existe no item"` → `existe true`, `faixas null`; sem `item` → `alvo null`.
  5. `obterPaginaFonte("nao-existe", {})` → `null`; `obterPaginaFonte("../etc/passwd", {})` → `null`.
  6. `obterUltimaAvaliacaoPublica()` → não nulo, `fonte "arquivo"`, `resultados.length === resumo.total_perguntas`.

## Passos
1. `trecho.ts` + teste (`npm test -- tests/paginas/trecho.test.ts`).
2. `avaliacao-publica.ts` + teste.
3. `dados.ts` + teste.
4. `next.config.ts`.
5. `npm run typecheck`, `npm run lint`, `npm test` (o build roda no QA).

## Critérios de aceite
- `npm test -- tests/paginas` passa; `npm test` inteiro passa.
- `npm run typecheck` e `npm run lint` passam (o build roda no QA).
- `grep -n "server-only" src/lib/paginas/dados.ts` encontra a importação na linha 1.
- Nenhuma alteração em `src/lib/nucleo/**`, `src/app/api/**`, `src/lib/corpus/**`, `src/lib/contratos.ts`.

## Fora de escopo
- Qualquer componente ou página; o botão "rodar avaliação agora" (fica desabilitado nesta etapa); fila humana e modo assessor (próximas etapas).
