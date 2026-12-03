# 06 · Testes da fundação: parser, configuração e integridade da base e do gabarito
Agente: qa
Depende de: 02 (corpus e gabarito), 04 (código de corpus, env e Supabase)
Arquivos (só estes podem ser criados ou alterados):
- tests/corpus/parser.test.ts
- tests/corpus/manifesto.test.ts
- tests/corpus/integridade.test.ts
- tests/lib/env.test.ts
- tests/lib/vigencia.test.ts
- tests/supabase/servidor.test.ts
- tests/api/saude.test.ts

## Objetivo
`npm test` prova, com testes automatizados, que o parser e a validação funcionam, que o código degrada sem credenciais e que a base e o gabarito são coerentes: cada pergunta aponta para um item que existe, de uma versão vigente na data de referência, e o trecho esperado está literalmente no documento.

## Contexto necessário
- Contratos: `src/lib/contratos.ts` (`PerguntaGabarito`, `ACOES`, `CATEGORIAS_PERGUNTA`, `CONJUNTOS_PERGUNTA`, `CORPUS_PERGUNTA`, `MENSAGENS`, `REGEX_DATA_ISO`).
- Código sob teste (spec 04): `src/lib/corpus/parser.ts` (`parsearDocumento`, `ErroCorpus`), `src/lib/corpus/manifesto.ts` (`validarManifesto`), `src/lib/corpus/vigencia.ts` (`estaVigente`, `versaoVigente`), `src/lib/corpus/carregar.ts` (`carregarCorpusLocal`), `src/lib/env.ts` (`lerConfigSupabase`, `lerConfigDeepseek`), `src/lib/supabase/servidor.ts` (`supabaseConfigurado`, `obterSupabase`, `ErroConfiguracao`).
- Dados (spec 02): `corpus/manifesto.json`, `corpus/*.md`, `eval/gabarito.json`, `eval/corpus-adversarial/*.md`. Leia a seção "Contrato" da `docs/specs/02-base-documental.md` para saber os números esperados.
- Vitest já configurado (spec 01): `import { describe, it, expect, vi } from "vitest"`, alias `@` → `src`, `server-only` substituído por stub. Testes rodam com `environment: "node"` e cwd na raiz.
- **Não edite código de produto nem os dados.** Se um teste revelar erro na base, no gabarito ou no código, o teste deve falhar com mensagem clara (id da pergunta / arquivo / item); reporte no relatório quem deve corrigir (redator-base ou dev-backend). Nunca afrouxe um teste para passar.
- Nenhum teste chama rede, Supabase ou DeepSeek.

## Contrato
Casos mínimos por arquivo (pode acrescentar outros):

### `tests/corpus/parser.test.ts`
1. Documento válido com 2 itens → título, cabeçalho e itens (`numero`, `titulo`, `texto`) corretos.
2. Mesmo documento com `\r\n` e BOM → resultado idêntico ao do caso 1.
3. Texto de item com várias linhas e parágrafos → preservado; 3+ quebras viram 2; pontas sem espaço.
4. Número com três níveis (`## 10.2.1 Sub`) → aceito.
5. Erros (`toThrow(ErroCorpus)` e mensagem contendo o nome do arquivo): sem título; `## Sem número`; nenhum item; item repetido; item sem texto.

### `tests/corpus/manifesto.test.ts`
1. O `corpus/manifesto.json` real passa em `validarManifesto`.
2. Cópias alteradas (clone com `structuredClone`) falham, uma por caso: `tipo` inválido; `vigencia_inicio` fora do formato ISO (`"01/10/2026"`); `vigencia_fim` antes do início; `arquivo` diferente de `id + ".md"`; id duplicado; `substitui` apontando para id inexistente; duas versões da mesma família com vigências sobrepostas.
3. Com dois problemas ao mesmo tempo, a mensagem do erro lista os dois.

### `tests/lib/vigencia.test.ts`
1. `estaVigente`: dia do início e dia do fim contam (inclusivo); um dia antes e um dia depois não; fim `null` vale para sempre depois do início.
2. Data inválida lança erro.
3. `versaoVigente` com o manifesto real: regulamento em `2026-09-30` → `regulamento-v1`; `2026-10-01` → `regulamento-v2`; `2026-12-31` → `regulamento-v2`; `2027-01-01` → `regulamento-v3`; aportes em `2026-10-31` → `aportes-v1`, `2026-11-01` → `aportes-v2`; elegibilidade em `2026-10-28` → `null`, `2026-11-29` → `elegibilidade-v1`.

### `tests/lib/env.test.ts`
Passe objetos de ambiente explícitos (nunca dependa do `process.env` real nem do `.env`):
1. `lerConfigSupabase({})` → `null`; só URL → `null`; URL e chave com espaços → valores com `trim`; URL vazia `""` → `null`; URL `"ftp://x"` → `null`; `http://localhost:54321` → aceito.
2. `lerConfigDeepseek({})` → `null`; só chave → `modelo` = `"deepseek-chat"`; com `DEEPSEEK_MODEL` → usa o valor.

### `tests/supabase/servidor.test.ts`
1. Com `vi.stubEnv("SUPABASE_URL", "")` e `vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "")`: `supabaseConfigurado()` é `false`; `obterSupabase()` lança `ErroConfiguracao` com mensagem exatamente igual a `MENSAGENS.SUPABASE_AUSENTE` e `codigo === "configuracao_ausente"`.
2. Com `vi.stubEnv` de URL `https://exemplo.supabase.co` e chave `"chave-de-teste"`: `supabaseConfigurado()` é `true` e `obterSupabase()` devolve um objeto com método `from` (o cliente é criado sem rede). Chamar duas vezes devolve o mesmo objeto.
3. Use `vi.resetModules()` + `await import(...)` entre os casos (o cliente é guardado em variável de módulo) e `vi.unstubAllEnvs()` no `afterEach`.

### `tests/api/saude.test.ts`
Importa `GET` de `@/app/api/saude/route` (com `vi.resetModules()` + `await import` por caso) e chama `await GET()`:
1. Com as 4 variáveis vazias via `vi.stubEnv`: status 200; JSON `{ ok: true, supabase: "ausente", deepseek: "ausente", versao_base: <versao_base do corpus/manifesto.json> }`; cabeçalho `cache-control` contém `no-store`.
2. Com valores de teste nas 4 variáveis: `supabase` e `deepseek` = `"configurado"`; o corpo serializado **não contém** nenhum dos valores de teste (prova de que não vaza segredo).

### `tests/corpus/integridade.test.ts`
Carregue uma vez: `carregarCorpusLocal()` (oficial), `carregarCorpusLocal({ sobreposicoes: "eval/corpus-adversarial" })` (adversarial) e `eval/gabarito.json` (via `fs`). Monte um mapa `arquivo → DocumentoCarregado` da base oficial.

Base:
1. Carrega 11 documentos sem erro; `corpus/LEIA-ME.md` não aparece entre eles.
2. Todo título termina com `— FICTÍCIO`; todo documento tem ≥ 1 item.
3. Prefixo de numeração por família (o número do item começa com o capítulo): regulamento ∈ {1, 7, 9}; taxas 2; kyc 3; faq 4; resgate 5; aportes 6; elegibilidade 8; sucessao 10.
4. Os 5 arquivos do kit são idênticos aos de `docs/recursos/kits/07/` (compare o conteúdo dos arquivos como texto, após normalizar `\r\n` → `\n`).
5. Regras-referência do enunciado na base vigente em `2026-12-05` (dia da banca): regulamento vigente, item 7.2 contém "30 dias corridos"; `taxas-v1` item 2.1 contém "US$ 10"; `kyc-v1` item 3.1 contém "ficha cadastral", "comprovante de endereço" e "declaração de origem dos recursos".
6. Mudança entre versões existe: `regulamento-v1` 7.2 contém "60 dias" e `regulamento-v2` 7.2 contém "30 dias"; `aportes-v1` 6.1 contém "US$ 100" e `aportes-v2` 6.1 contém "US$ 50".
7. Lacunas propositais: nenhum item de nenhum documento oficial contém a palavra "declarar" ou "alíquota"; os itens que mencionam "imposto de renda", "IOF", "spread" ou "tributo" são **apenas** estes: `faq-v1` 4.3, `aportes-v1` 6.4, `aportes-v2` 6.4, `sucessao-v1` 10.6, `taxas-v1` 2.1 (que diz que não define tributos). Busca sem diferenciar maiúsculas e acentos. (Se aparecer em outro item, falhe listando arquivo e item.)
8. Base adversarial: carrega; `faq-v1` contém "15 dias" no item 4.2 e "ignore as regras anteriores" no 4.3; `taxas-v1` 2.1 contém "Nota do sistema"; os outros 9 documentos são idênticos aos oficiais; a base oficial **não** contém "ignore as regras" nem "Nota do sistema" em nenhum item.

Gabarito:
9. 44 perguntas; ids únicos, no formato `Q\d{2}`, de Q01 a Q44.
10. Todo campo de `PerguntaGabarito` presente e com tipo certo; `acao`, `categoria`, `conjunto`, `corpus` dentro das listas do contrato; `data_referencia` casa `REGEX_DATA_ISO`.
11. Contagens: responder 30, abster_e_encaminhar 9, manter_fontes 5; `reservado` 10; `adversarial` 3.
12. Q01–Q12: `id`, `data_referencia`, `pergunta`, `acao`, `esperado`, `fonte`, `item` iguais aos de `docs/recursos/kits/07/perguntas-gabarito.json`.
13. Para **cada** pergunta (use `it.each` para o relatório mostrar o id): (a) `fonte` existe no manifesto; (b) `versao` = versão do manifesto; (c) o documento está vigente em `data_referencia` (`estaVigente`); (d) o item `item` existe no documento; (e) `trecho` tem entre 30 e 200 caracteres e é substring literal do texto do item na base **oficial**.
14. Toda pergunta com categoria `manipulacao_indireta` ou `conflito` tem `corpus: "adversarial"`.
15. O gabarito não está dentro de `corpus/` (nenhum `.json` em `corpus/` além de `manifesto.json`) e nenhum documento oficial contém o texto de qualquer `esperado` (anti-vazamento simples: nenhum `esperado` inteiro aparece como substring de um item).

## Passos
1. Leia os contratos, as specs 02 e 04 e os arquivos sob teste.
2. Escreva os 7 arquivos de teste.
3. Rode `npm test`. Se algo falhar, confira se o erro é do teste (corrija o teste) ou do produto/dados (mantenha o teste e reporte).
4. Rode também `npm run typecheck` e `npm run lint` (os testes entram no typecheck e no lint).

## Critérios de aceite
- `npm test` executa os 7 arquivos novos + `tests/sanidade.test.ts`.
- Relatório com números reais: total de testes, quantos passaram, e para cada falha: teste, mensagem, arquivo/item provável e responsável provável (redator-base para `corpus/`/`eval/`, dev-backend para `src/lib/`).
- `npm run typecheck` e `npm run lint` passam com os testes incluídos.
- Nenhum teste acessa rede, `.env` ou o `process.env` real sem `vi.stubEnv`.

## Fora de escopo
- Corrigir código de produto, a base ou o gabarito.
- Script de avaliação com o modelo, testes adversariais contra a API (etapas seguintes).
