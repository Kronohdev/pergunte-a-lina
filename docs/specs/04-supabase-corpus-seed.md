# 04 · Supabase (migrations, cliente de servidor), leitura do corpus e seed
Agente: dev-backend
Depende de: 01 (projeto e dependências), 02 (corpus)
Arquivos (só estes podem ser criados ou alterados):
- supabase/migrations/20261129120000_esquema_inicial.sql
- supabase/README.md
- src/lib/env.ts
- src/lib/supabase/criar-cliente.ts
- src/lib/supabase/servidor.ts
- src/lib/corpus/parser.ts
- src/lib/corpus/manifesto.ts
- src/lib/corpus/vigencia.ts
- src/lib/corpus/carregar.ts
- scripts/seed.ts
- src/app/api/saude/route.ts
- .env.example

## Objetivo
O esquema do banco está versionado em uma migration SQL; há um cliente Supabase só de servidor que degrada com mensagem clara sem credenciais; a base `corpus/` é lida e validada por código reutilizável; `npm run db:seed` carrega a base no banco (ou só valida com `--dry-run`); `GET /api/saude` informa o que está configurado.

## Contexto necessário
- As credenciais do Supabase **ainda não existem**. Tudo precisa funcionar (typecheck, build, testes, `--dry-run`) sem elas. **Nunca leia nem imprima `.env`**; nunca logue valores de variáveis.
- Tipos e constantes: `src/lib/contratos.ts` (`ManifestoCorpus`, `DocumentoManifesto`, `DocumentoParseado`, `ItemParseado`, `DocumentoCarregado`, `ConfigSupabase`, `ConfigDeepseek`, `StatusSaude`, `ErroApi`, `MENSAGENS`, `VARIAVEIS_AMBIENTE`, `MODELO_DEEPSEEK_PADRAO`, `TIPOS_DOCUMENTO`, `REGEX_DATA_ISO`, `MOTIVOS_ENCAMINHAMENTO`, `STATUS_FILA`, `ACOES`). Não altere esse arquivo.
- Formato dos arquivos da base: ver "Contexto" da `docs/specs/02-base-documental.md` (título `# ... — FICTÍCIO`, cabeçalho, itens `## N.N Título`).
- Dependências já instaladas pela spec 01: `@supabase/supabase-js`, `server-only`, `tsx`. Não instale nada.
- O pacote `server-only` lança erro fora do Next. Por isso o código é dividido: `env.ts`, `criar-cliente.ts` e `src/lib/corpus/*` **não** importam `server-only` (são usados por scripts e testes); só `servidor.ts` importa. Nos testes, `server-only` é substituído por um stub (já configurado no `vitest.config.ts`).
- Busca textual em português sem acento: o Postgres do Supabase tem a extensão `unaccent`. A migration cria uma configuração de busca `public.portugues_sem_acento` (cópia da `portuguese` com `unaccent` antes do stemmer), para "cambio" achar "câmbio". A função de busca em si é da próxima etapa (núcleo); aqui só a coluna e o índice.

## Contrato

### `src/lib/env.ts`
```ts
import type { ConfigSupabase, ConfigDeepseek } from "./contratos";
type Ambiente = Record<string, string | undefined>;
export function lerConfigSupabase(env?: Ambiente): ConfigSupabase | null;
export function lerConfigDeepseek(env?: Ambiente): ConfigDeepseek | null;
```
- `env` padrão = `process.env`.
- Valor ausente, vazio ou só espaços conta como ausente. Faça `trim()` nos valores.
- `lerConfigSupabase`: retorna `null` se faltar `SUPABASE_URL` ou `SUPABASE_SERVICE_ROLE_KEY`, ou se a URL não começar com `https://` ou `http://localhost` / `http://127.0.0.1` (URL inválida conta como ausente). Senão `{ url, chaveServico }`.
- `lerConfigDeepseek`: `null` se faltar `DEEPSEEK_API_KEY`; senão `{ chave, modelo: DEEPSEEK_MODEL ?? MODELO_DEEPSEEK_PADRAO }`.
- Use os nomes de `VARIAVEIS_AMBIENTE`; nunca escreva valores no código.

### `src/lib/supabase/criar-cliente.ts`
```ts
import type { SupabaseClient } from "@supabase/supabase-js";
export function criarClienteSupabase(config: ConfigSupabase): SupabaseClient;
```
Usa `createClient(config.url, config.chaveServico, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } })`.

### `src/lib/supabase/servidor.ts`
Primeira linha: `import "server-only";`
```ts
export class ErroConfiguracao extends Error { readonly codigo = "configuracao_ausente" as const; }
export function supabaseConfigurado(): boolean;
export function obterSupabase(): SupabaseClient;   // lança ErroConfiguracao(MENSAGENS.SUPABASE_AUSENTE)
```
- `obterSupabase` cria o cliente na primeira chamada e reaproveita (variável de módulo). Lê a config a cada chamada enquanto ainda não houver cliente (assim, se a variável aparecer depois, funciona).
- Nunca é importado por componente cliente.

### `src/lib/corpus/parser.ts`
```ts
export class ErroCorpus extends Error {}
export function parsearDocumento(markdown: string, arquivo: string): DocumentoParseado;
```
Regras (nessa ordem):
1. Remove BOM inicial (`﻿`) e normaliza quebras `\r\n` e `\r` para `\n` (essencial no Windows).
2. A primeira linha não vazia deve começar com `# ` → `titulo` = resto da linha, `trim()`. Senão: `ErroCorpus("<arquivo>: falta o título (linha '# ...')")`.
3. Item: linha que casa com `/^##\s+(\d+(?:\.\d+)+)\s+(.+?)\s*$/` → `numero` = grupo 1, `titulo` = grupo 2.
4. Linha que começa com `##` mas não casa com a regex → `ErroCorpus("<arquivo>: título de item sem número: '<linha>'")`.
5. `cabecalho` = linhas entre o título e o primeiro item, unidas por `\n`, `trim()`.
6. `texto` de cada item = linhas até o próximo item ou fim, unidas por `\n`, `trim()`, com 3+ quebras seguidas reduzidas a 2.
7. Erros: nenhum item → `ErroCorpus("<arquivo>: nenhum item numerado")`; número repetido → `ErroCorpus("<arquivo>: item <n> repetido")`; item com texto vazio → `ErroCorpus("<arquivo>: item <n> sem texto")`.

### `src/lib/corpus/manifesto.ts`
```ts
export function validarManifesto(dados: unknown): ManifestoCorpus;  // lança ErroCorpus listando TODOS os problemas, um por linha
```
Confere: objeto com `versao_base` (string não vazia), `atualizado_em` (DataISO), `documentos` (array não vazio). Cada documento: todos os campos de `DocumentoManifesto` com o tipo certo; `tipo` ∈ `TIPOS_DOCUMENTO`; datas casam com `REGEX_DATA_ISO`; `vigencia_fim` null ou ≥ `vigencia_inicio`; `arquivo === id + ".md"`; `id` único; `substitui` null ou id existente da mesma `familia`; versões da mesma família sem sobreposição de vigência (ordenando por início, o fim de uma é < início da próxima; fim nulo só na última).

### `src/lib/corpus/vigencia.ts`
```ts
export function estaVigente(doc: { vigencia_inicio: string; vigencia_fim: string | null }, data: string): boolean;
export function versaoVigente<T extends { familia: string; vigencia_inicio: string; vigencia_fim: string | null }>(docs: T[], familia: string, data: string): T | null;
```
- Intervalo fechado nas duas pontas; comparação de strings ISO. `data` inválida (não casa `REGEX_DATA_ISO`) → lança `Error("data inválida: <data>")`.
- `versaoVigente`: o documento da família vigente na data, ou `null`.

### `src/lib/corpus/carregar.ts`
```ts
export interface OpcoesCarga { diretorio?: string; sobreposicoes?: string; }
export interface CorpusCarregado { manifesto: ManifestoCorpus; documentos: DocumentoCarregado[]; }
export async function carregarCorpusLocal(opcoes?: OpcoesCarga): Promise<CorpusCarregado>;
```
- `diretorio` padrão = `path.join(process.cwd(), "corpus")`. Lê `manifesto.json`, valida com `validarManifesto`.
- Para cada documento: lê `<diretorio>/<arquivo>`; se `sobreposicoes` foi passado e existe `<sobreposicoes>/<arquivo>`, lê esse no lugar. Parseia com `parsearDocumento`.
- Confere: `parseado.titulo === doc.titulo` (senão `ErroCorpus("<arquivo>: título difere do manifesto")`) e o título termina com `— FICTÍCIO`.
- Retorna `DocumentoCarregado` = campos do manifesto + `cabecalho` + `itens`, na ordem do manifesto.
- Arquivo do manifesto inexistente → `ErroCorpus("<arquivo>: arquivo não encontrado em <diretorio>")`. Arquivos `.md` da pasta que não estão no manifesto (ex.: `LEIA-ME.md`) são ignorados.
- Usa `node:fs/promises` e `node:path`. Sem `server-only`.

### Migration `supabase/migrations/20261129120000_esquema_inicial.sql`
Um único arquivo, idempotente onde possível (`if not exists`), comentado em português. Conteúdo, nesta ordem:
1. `create schema if not exists extensions;` e `create extension if not exists unaccent with schema extensions;` e `create extension if not exists pgcrypto with schema extensions;` (para `gen_random_uuid`, que também existe nativamente no PG13+).
2. Configuração de busca (dentro de um bloco `do $$ ... $$` que só cria se não existir em `pg_ts_config`):
   `create text search configuration public.portugues_sem_acento (copy = pg_catalog.portuguese);`
   `alter text search configuration public.portugues_sem_acento alter mapping for hword, hword_part, word with extensions.unaccent, portuguese_stem;`
3. Tabela `public.documentos`:
   - `id text primary key`, `familia text not null`, `tipo text not null`, `titulo text not null`, `versao text not null`, `arquivo text`, `vigencia_inicio date not null`, `vigencia_fim date`, `substitui text references public.documentos(id) on delete set null`, `resumo_mudancas text`, `origem text not null default 'corpus' check (origem in ('corpus','faq_promovida'))`, `criado_em timestamptz not null default now()`.
   - `check (vigencia_fim is null or vigencia_fim >= vigencia_inicio)`.
   - índice em `(familia, vigencia_inicio)`.
4. Tabela `public.itens`:
   - `id bigint generated always as identity primary key`, `documento_id text not null references public.documentos(id) on delete cascade`, `numero text not null`, `titulo text not null`, `texto text not null`, `criado_em timestamptz not null default now()`, `unique (documento_id, numero)`.
   - coluna gerada: `busca tsvector generated always as (setweight(to_tsvector('public.portugues_sem_acento'::regconfig, coalesce(numero,'') || ' ' || coalesce(titulo,'')), 'A') || setweight(to_tsvector('public.portugues_sem_acento'::regconfig, coalesce(texto,'')), 'B')) stored`.
   - índice GIN em `busca`; índice em `documento_id`.
5. Tabela `public.perguntas_log`:
   - `id uuid primary key default gen_random_uuid()`, `criado_em timestamptz not null default now()`, `origem text not null default 'chat' check (origem in ('chat','avaliacao'))`, `sessao text`, `ip_hash text`, `pergunta text not null check (char_length(pergunta) <= 2000)`, `data_referencia date not null`, `acao text check (acao in ('responder','abster_e_encaminhar','manter_fontes'))`, `resposta text`, `citacoes jsonb not null default '[]'::jsonb`, `itens_recuperados bigint[] not null default '{}'`, `citacao_verificada boolean`, `modelo text`, `latencia_ms integer`, `sinais_seguranca jsonb not null default '{}'::jsonb`, `erro text`.
   - índice em `criado_em desc`.
6. Tabela `public.fila_humana`:
   - `id uuid primary key default gen_random_uuid()`, `criado_em timestamptz not null default now()`, `pergunta_id uuid references public.perguntas_log(id) on delete set null`, `pergunta text not null`, `data_referencia date not null`, `motivo text not null check (motivo in (<os 7 valores de MOTIVOS_ENCAMINHAMENTO>))`, `status text not null default 'pendente' check (status in ('pendente','respondida','promovida','descartada'))`, `resposta_assessor text`, `respondido_em timestamptz`, `item_promovido_id bigint references public.itens(id) on delete set null`, `demo boolean not null default false`.
   - índice em `(status, criado_em desc)`.
7. Tabela `public.rate_limit`:
   - `chave text not null`, `janela_inicio timestamptz not null`, `contagem integer not null default 0`, `primary key (chave, janela_inicio)`.
8. Função `public.registrar_requisicao(p_chave text, p_limite integer, p_janela_segundos integer) returns table (permitido boolean, contagem integer, reinicia_em timestamptz)`, `language plpgsql`, `security definer`, `set search_path = public`:
   - valida `p_limite > 0` e `p_janela_segundos > 0` (senão `raise exception`);
   - `v_inicio := to_timestamp(floor(extract(epoch from now()) / p_janela_segundos) * p_janela_segundos)`;
   - `insert into public.rate_limit as rl (chave, janela_inicio, contagem) values (p_chave, v_inicio, 1) on conflict (chave, janela_inicio) do update set contagem = rl.contagem + 1 returning rl.contagem into v_contagem;` (o alias `rl` evita ambiguidade com a coluna de saída `contagem`; se o Postgres ainda acusar ambiguidade, acrescente `#variable_conflict use_column` logo após `as $$`);
   - retorna `v_contagem <= p_limite`, `v_contagem`, `v_inicio + make_interval(secs => p_janela_segundos)`.
   - `revoke all on function public.registrar_requisicao(text, integer, integer) from public, anon, authenticated;` e `grant execute ... to service_role;`.
9. Tabela `public.avaliacoes`:
   - `id uuid primary key default gen_random_uuid()`, `criado_em timestamptz not null default now()`, `origem text not null check (origem in ('script','painel'))`, `modelo text not null`, `versao_base text not null`, `conjunto text not null check (conjunto in ('desenvolvimento','reservado','completo'))`, `resumo jsonb not null`, `resultados jsonb not null`, `duracao_ms integer not null`.
   - índice em `criado_em desc`.
10. Segurança: `alter table ... enable row level security;` nas 6 tabelas, **sem nenhuma policy** (a chave anon não lê nada; só a service_role, que ignora RLS, acessa). Comentário explicando isso.

### `scripts/seed.ts`
Execução: `npm run db:seed` (carga) ou `npm run db:seed -- --dry-run` (só valida).
1. No início: `try { process.loadEnvFile(".env"); } catch { /* sem .env: segue com o ambiente atual */ }`.
2. `carregarCorpusLocal()`; em `ErroCorpus`, imprime a mensagem e sai com código 1.
3. Imprime uma tabela: id, versão, vigência (`DD/MM/AAAA–DD/MM/AAAA` ou `a partir de DD/MM/AAAA`), número de itens; e o total de documentos e itens e a `versao_base`.
4. `--dry-run`: para aqui com código 0 (não precisa de credenciais).
5. Sem dry-run: `lerConfigSupabase()`; se `null`, imprime `MENSAGENS.SUPABASE_AUSENTE` e sai com código 1.
6. Com config (`criarClienteSupabase`), para cada documento, na ordem do manifesto (assim `substitui` sempre aponta para um id já inserido):
   1. `upsert` em `documentos` (`onConflict: "id"`) com os campos do manifesto + `origem: "corpus"`.
   2. `delete` em `itens` onde `documento_id = id`.
   3. `insert` dos itens (`documento_id`, `numero`, `titulo`, `texto`); nunca envie `busca` nem `id`.
   Depois: apaga de `documentos` os registros com `origem = 'corpus'` cujo id não está no manifesto (limpeza). Não toca em documentos `faq_promovida`.
7. Qualquer `error` do supabase-js: imprime `Falha ao gravar <tabela> (<id>): <error.message>` e sai com código 1.
8. Ao fim: `Seed concluído: N documentos, M itens (base <versao_base>).`

### `src/app/api/saude/route.ts`
- `export const dynamic = "force-dynamic";`
- `GET` → 200 com `StatusSaude`: `supabase`/`deepseek` = `"configurado"` se `lerConfigSupabase()`/`lerConfigDeepseek()` não forem null, senão `"ausente"`; `versao_base` lida do `corpus/manifesto.json` com `import manifesto from "../../../../corpus/manifesto.json"` (import estático, para entrar no bundle da Vercel; se der erro de tipo, use `with { type: "json" }` ou leia via `resolveJsonModule`, que já está ligado).
- Nunca inclui valores, só os estados. Cabeçalho `Cache-Control: no-store`.

### `.env.example`
Substitua o conteúdo por (sem valores reais):
```
# Copie este arquivo para .env e preencha os valores. O .env nunca vai para o GitHub.
# Em produção (Vercel), configure as mesmas variáveis em Settings → Environment Variables.

# LLM (só no servidor)
DEEPSEEK_API_KEY=sua-chave-aqui
DEEPSEEK_MODEL=deepseek-chat

# Supabase (Project Settings → API). A service_role ignora RLS: use SÓ no servidor
# e nunca com prefixo NEXT_PUBLIC_.
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sua-chave-service-role-aqui
```
Atenção: `lerConfigSupabase` deve tratar os valores de exemplo como válidos sintaticamente (é só um exemplo; quem copia troca). Não há lógica especial para eles.

### `supabase/README.md`
Passo a passo curto: (1) criar projeto no Supabase, região São Paulo (sa-east-1); (2) SQL Editor → colar o conteúdo de `supabase/migrations/20261129120000_esquema_inicial.sql` → Run (alternativa: `npx supabase db push` com a CLI vinculada); (3) Project Settings → API: copiar Project URL e a chave `service_role` para o `.env` (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`); (4) `npm run db:seed -- --dry-run` e depois `npm run db:seed`; (5) conferir com `select documento_id, count(*) from itens group by 1;` e com `GET /api/saude`. Explique em uma frase cada tabela e o porquê do RLS sem policies. Novas migrations: novo arquivo com timestamp maior, nunca editar uma já aplicada.

## Passos
1. Leia `src/lib/contratos.ts`, `docs/specs/02-base-documental.md` (seção Contexto) e confira que `corpus/manifesto.json` existe.
2. Implemente `env.ts`, `criar-cliente.ts`, `servidor.ts`.
3. Implemente `parser.ts`, `manifesto.ts`, `vigencia.ts`, `carregar.ts`.
4. Escreva a migration SQL e o `supabase/README.md`.
5. Implemente `scripts/seed.ts`.
6. Implemente `src/app/api/saude/route.ts`.
7. Atualize `.env.example`.
8. Rode os critérios de aceite (encerre o `next dev` ao terminar). Se `npm run typecheck` falhar **apenas** em arquivos fora da sua lista (outra tarefa pode estar em andamento), registre em pendências e não mexa neles.

## Critérios de aceite
- `npm run typecheck` e `npm run lint` passam.
- `npm run db:seed -- --dry-run` lista os 11 documentos com a contagem de itens e sai com código 0, mesmo sem variáveis do Supabase.
- Sem variáveis do Supabase no ambiente, `npm run db:seed` imprime exatamente `MENSAGENS.SUPABASE_AUSENTE` e sai com código 1. (Para testar sem mexer no `.env`: `SUPABASE_URL= SUPABASE_SERVICE_ROLE_KEY= npx tsx scripts/seed.ts`; `process.loadEnvFile` não sobrescreve variáveis já definidas, e vazio conta como ausente.)
- **Não rode `npm run build`** (a spec 05 roda em paralelo e usa a mesma pasta `.next`; o build é conferido na integração). Com `npm run dev -- -p 3001` (porta 3001, para não colidir com a spec 05), `curl -s localhost:3001/api/saude` devolve JSON com `ok: true`, `supabase: "ausente"`, `deepseek: "configurado"` (o `.env` local já tem a chave da DeepSeek) e `versao_base: "2026.11.29-1"`. Se o `next dev` recusar iniciar porque já há outro servidor de desenvolvimento na mesma pasta, pule só esta verificação e registre em pendências (a spec 06 testa a rota chamando `GET()` diretamente).
- `grep -rn "service_role\|SERVICE_ROLE" src/` só encontra `src/lib/env.ts` (via `VARIAVEIS_AMBIENTE`) e `src/lib/contratos.ts`; nenhum arquivo com `"use client"` importa `src/lib/supabase/*`.
- A migration contém as 6 tabelas, a configuração `portugues_sem_acento`, a função `registrar_requisicao` com `revoke`/`grant`, e `enable row level security` nas 6 tabelas.
- `.env.example` não contém nenhum valor real.

## Fora de escopo
- Função/rota de busca, prompt, chamada à DeepSeek, verificação de citação (etapa núcleo).
- Rotas de fila, avaliação, reset da demo, detector de injeção (etapas seguintes).
- Testes automatizados (spec 06). Alterar `package.json` (o script `db:seed` já foi criado pela spec 01).
- Criar o projeto no Supabase ou aplicar a migration (o usuário fará isso quando tiver as credenciais).
