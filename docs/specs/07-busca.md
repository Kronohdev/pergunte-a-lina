# 07 · Recuperação: busca textual por vigência (Supabase) com fallback
Agente: dev-backend
Depende de: nenhum (contratos já escritos)
Arquivos (só estes podem ser criados ou alterados):
- supabase/migrations/20261130090000_busca_itens.sql
- supabase/README.md
- src/lib/nucleo/recuperacao.ts

## Objetivo
Dada uma pergunta e uma data de referência, `recuperarItens` devolve os itens (no máximo `LIMITES.ITENS_BUSCA` da busca + os fixos) **somente de documentos vigentes na data**, ranqueados pela busca textual em português do Postgres, com OU entre os termos. Funciona mesmo se a função SQL ainda não tiver sido aplicada (modo `local`).

## Contexto necessário
- Contratos (não altere): `src/lib/contratos.ts` → `FonteBusca`, `LinhaBusca`, `EntradaRecuperacao`, `ResultadoRecuperacao`, `ItemRecuperado`, `DocumentoManifesto`, `ModoBusca`, `ITENS_FIXOS_CONTEXTO`, `LIMITES.ITENS_BUSCA`, `REGEX_DATA_ISO`, `MOTIVOS_ENCAMINHAMENTO`.
- Vigência: use **obrigatoriamente** `estaVigente` de `src/lib/corpus/vigencia.ts` (intervalo fechado). Não reimplemente a regra.
- Esquema: `supabase/migrations/20261129120000_esquema_inicial.sql`. A coluna `itens.busca` é `tsvector` gerada com a configuração `public.portugues_sem_acento` (número+título com peso A, texto com peso B). O banco já está criado e com a base carregada (11 documentos, 43 itens).
- Problema já medido: `websearch_to_tsquery` usa E entre os termos e devolve zero itens para "resgate antes de 30 dias" e "documentos do cadastro". Por isso a consulta usa **OU** entre os lexemas e ordena por `ts_rank`.
- Este módulo **não** importa `server-only` (é usado pelo script de avaliação via `tsx`) e usa imports relativos (como o resto de `src/lib`).
- Nunca leia nem imprima valores do `.env`.

- Execução em paralelo: as specs 07, 08, 09 e 10 rodam ao mesmo tempo, em arquivos diferentes. Se `npm run typecheck` ou `npm run lint` falharem **só** em arquivos fora da sua lista, registre em pendências e não mexa neles. Se o `next typegen` colidir com outro processo, rode `npx tsc --noEmit` no lugar.

## Contrato

### Migration `supabase/migrations/20261130090000_busca_itens.sql`
Comentada em português, idempotente. Conteúdo, nesta ordem:
1. Função `public.buscar_itens(p_consulta text, p_documentos text[], p_limite integer default 8)` `returns table (item_id bigint, documento_id text, numero text, titulo text, texto text, relevancia real)`, `language sql stable security invoker set search_path = public, extensions`:
   - Monta a consulta OU assim: `nullif(replace(plainto_tsquery('public.portugues_sem_acento', p_consulta)::text, ' & ', ' | '), '')::tsquery` (CTE `q`). Consulta vazia (só stopwords) vira `null` e não devolve linhas.
   - Filtra `i.documento_id = any(p_documentos)` e `i.busca @@ q.consulta`.
   - `relevancia = ts_rank(i.busca, q.consulta)`; `order by relevancia desc, i.documento_id, i.numero`; `limit least(greatest(coalesce(p_limite, 8), 1), 20)`.
2. `revoke all on function public.buscar_itens(text, text[], integer) from public, anon, authenticated;` e `grant execute on function public.buscar_itens(text, text[], integer) to service_role;`
3. Motivo novo na fila: `alter table public.fila_humana drop constraint if exists fila_humana_motivo_check;` e `alter table public.fila_humana add constraint fila_humana_motivo_check check (motivo in (...))` com os **8** valores de `MOTIVOS_ENCAMINHAMENTO` (inclui `'recomendacao'`).
4. `notify pgrst, 'reload schema';` (o PostgREST passa a enxergar a função na hora).

### `src/lib/nucleo/recuperacao.ts`
```ts
import type { SupabaseClient } from "@supabase/supabase-js";
export class ErroBusca extends Error {}
export function criarFonteSupabase(supabase: SupabaseClient): FonteBusca;
export function montarConsulta(pergunta: string): string;
export function pontuarLocal(item: { titulo: string; texto: string }, consulta: string): number;
export async function recuperarItens(entrada: EntradaRecuperacao, fonte: FonteBusca): Promise<ResultadoRecuperacao>;
```

**`criarFonteSupabase`**
- `listarDocumentos()`: `from("documentos").select("id, arquivo, familia, tipo, titulo, versao, vigencia_inicio, vigencia_fim, substitui, resumo_mudancas")`. Converte cada linha em `DocumentoManifesto` (`arquivo: linha.arquivo ?? \`${linha.id}.md\``). Erro do supabase-js → `throw new ErroBusca("documentos: " + error.message)`.
- `buscarTexto(consulta, ids, limite)`: `rpc("buscar_itens", { p_consulta: consulta, p_documentos: ids, p_limite: limite })`. Se `error` e (`error.code === "PGRST202"` ou a mensagem contém `"Could not find the function"`) → devolve `null`. Outro erro → `ErroBusca("buscar_itens: " + message)`. Sucesso → linhas com `item_id: Number(...)`, `relevancia: Number(...)`.
- `listarItens(ids)`: se `ids` vazio, devolve `[]` sem consultar. Senão `from("itens").select("id, documento_id, numero, titulo, texto").in("documento_id", ids)` → `LinhaBusca` com `item_id = id`, `relevancia = 0`. Erro → `ErroBusca("itens: " + message)`.

**`montarConsulta(pergunta)`** (expansão de sinônimos, determinística)
1. `normalizar(t)` (função privada): `t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()`.
2. Tokens da pergunta normalizada: `/[\p{L}\p{N}]+/gu`.
3. Para cada token que for chave da tabela abaixo, acrescente a expansão (uma vez cada, na ordem em que aparecem). Devolve `pergunta + " " + expansões.join(" ")` (ou só a pergunta, se não houver expansão). As expansões são em português com acento normal (o Postgres remove acento).

| tokens (já normalizados) | expansão |
|---|---|
| sacar, saque, saques, retirar, retirada, resgatar, resgato | resgate |
| receber, recebo, recebe, liquidacao, liquidar, pagamento | liquidação resgate |
| tarifa, tarifas, custo, custos, cobranca, cobrado, cobra | taxa |
| menor, menores, filho, filha, filhos, idade, anos, adolescente | idade cotista menores |
| empresa, empresas, cnpj, firma | pessoa jurídica |
| heranca, herdeiro, herdeiros, herdei, faleceu, falecimento, morreu, morte, obito | sucessão herdeiros óbito partilha |
| beneficiario, beneficiaria, beneficiarios | beneficiários |
| dolar, dolares, cambio, cotacao | câmbio cotação conversão |
| deposito, depositar, transferir, transferencia, aportar | aporte |
| documento, documentos, cadastro, papelada, ficha | ficha cadastral comprovante declaração |
| imposto, irpf, tributo, tributos, iof, declarar, declaro, isento | imposto tributos |
| cancelar, cancelo, cancelamento, desistir | cancelamento análise aprovado |
| esposa, marido, conjuge, terceiro, terceiros | titularidade terceiros conta |
| email, telefone, whatsapp, mensagem | canal pedido área cotista |
| exterior, portugal, estrangeiro, moro, mora, residente | residentes exterior |
| garante, garantia, perder, perda, perdas, cair, rentabilidade, lucro | rentabilidade perdas saldo |
| minimo, minima | mínimo |

**`pontuarLocal(item, consulta)`** (só para o modo `local`)
1. Termos = tokens normalizados de `consulta` (mesma regex), com 3+ caracteres, fora de `STOPWORDS` (constante privada: `de, da, do, das, dos, que, para, por, com, sem, uma, uns, umas, meu, minha, meus, minhas, seu, sua, posso, pode, isso, esta, este, essa, esse, qual, quais, quanto, quantos, como, quando, onde, nao, sim, mais, menos, antes, depois, ja, ate, ser, ter, tem, vou, sou, foi, sao`), sem repetição.
2. Raiz de cada termo: se tiver mais de 5 caracteres, remove os 2 últimos; senão, o termo inteiro.
3. Pontuação = soma, para cada raiz: `+2` se `normalizar(item.titulo)` contém a raiz; `+1` se `normalizar(item.texto)` contém a raiz.

**`recuperarItens(entrada, fonte)`**
1. Se `entrada.dataReferencia` não casa `REGEX_DATA_ISO` → `throw new ErroBusca("data inválida")`.
2. `documentos = await fonte.listarDocumentos()`.
3. `vigentes = documentos.filter(d => estaVigente(d, dataReferencia))`; `idsVigentes` = ids.
4. `consulta = montarConsulta(entrada.pergunta)`.
5. Se `idsVigentes` vazio → devolve `{ itens: [], documentos, vigentes: [], modo: "rpc", sem_resultado: true, consulta }`.
6. Busca: `linhas = await fonte.buscarTexto(consulta, idsVigentes, LIMITES.ITENS_BUSCA)`; `modo = "rpc"`.
   Se `linhas === null` → `modo = "local"`: `todos = await fonte.listarItens(idsVigentes)`; pontue cada um com `pontuarLocal`; mantenha pontuação > 0; ordene por pontuação desc, depois `documento_id`, depois `numero` (comparação de string); pegue os `LIMITES.ITENS_BUSCA` primeiros, com `relevancia = pontuação`.
   Em ambos os modos, descarte (defesa extra) linhas cujo `documento_id` não esteja em `idsVigentes`.
7. Itens fixos: para cada `{ familia, numero }` de `ITENS_FIXOS_CONTEXTO`, na ordem, ache o documento vigente dessa família (no máximo um, porque as vigências não se sobrepõem) e o item com esse `numero`. Fonte das linhas: no modo `local`, reutilize `todos`; no modo `rpc`, faça **uma** chamada `fonte.listarItens(ids dos documentos vigentes das famílias de ITENS_FIXOS_CONTEXTO)`. Acrescente ao fim os que ainda não estão na lista (compare `documento_id` + `numero`), com `relevancia: 0` e `origem_busca: "fixo"`. Item ou documento ausente → simplesmente pule.
8. Monte cada `ItemRecuperado` juntando a linha com o documento (`arquivo`, `familia`, `titulo_documento = doc.titulo`, `versao`, `vigencia_inicio`, `vigencia_fim`); itens da busca têm `origem_busca: "busca"`.
9. Sobreposição: se `entrada.sobreposicao` tem a chave `` `${documento_id}#${numero}` ``, troque `texto` pelo valor.
10. Devolve `{ itens, documentos, vigentes: idsVigentes, modo, sem_resultado: linhasDaBusca.length === 0, consulta }`.
11. Erros de `fonte` propagam (o núcleo trata). Não use `console.log`.

### `supabase/README.md`
Acrescente a seção "Migration 2: busca" explicando em 3 a 5 linhas: o que a função `buscar_itens` faz (OU entre os termos, `ts_rank`, só documentos passados pelo código, que filtra a vigência), que ela também acrescenta o motivo `recomendacao` na fila, e como aplicar (SQL Editor: colar o arquivo e Run; ou `supabase db push`). Diga que, sem ela, o núcleo funciona em modo `local` (pontuação em TypeScript), com ranking pior.

## Passos
1. Leia os contratos, `src/lib/corpus/vigencia.ts`, a migration existente e `src/lib/supabase/criar-cliente.ts`.
2. Escreva a migration 2.
3. Implemente `src/lib/nucleo/recuperacao.ts`.
4. Atualize `supabase/README.md`.
5. Aplique a migration no banco do projeto (o `.env` tem `SUPABASE_URL` e `SUPABASE_DB_PASSWORD`). **Nunca imprima a senha nem a URL de conexão.** Rode, a partir da raiz do projeto, este comando (ele mascara a senha na saída e tenta os dois hosts do pooler de São Paulo):
   ```bash
   node -e "
   process.loadEnvFile('.env');
   const { spawnSync } = require('node:child_process');
   const ref = new URL(process.env.SUPABASE_URL).hostname.split('.')[0];
   const pw = encodeURIComponent(process.env.SUPABASE_DB_PASSWORD).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
   for (const h of ['aws-0-sa-east-1.pooler.supabase.com', 'aws-1-sa-east-1.pooler.supabase.com']) {
     const url = 'postgresql://postgres.' + ref + ':' + pw + '@' + h + ':5432/postgres';
     const r = spawnSync('npx', ['-y', 'supabase@2', 'db', 'push', '--db-url', url, '--include-all'], { encoding: 'utf8', shell: true, input: 'y\n' });
     const out = ((r.stdout || '') + (r.stderr || '')).split(pw).join('***').split(process.env.SUPABASE_DB_PASSWORD).join('***');
     console.log('host', h, 'status', r.status); console.log(out.slice(-1500));
     if (r.status === 0) break;
   }"
   ```
   O `db push` também reaplica a migration 1, que é idempotente. Se os dois hosts falharem, **não tente outras formas**: registre em pendências "Usuário: colar `supabase/migrations/20261130090000_busca_itens.sql` no SQL Editor do Supabase e clicar em Run" e siga (o modo `local` cobre a ausência).
6. Confirme com um script descartável na pasta temporária do sistema (não no repositório) que chama `criarFonteSupabase(criarClienteSupabase(lerConfigSupabase()!))` e `recuperarItens` para as perguntas abaixo, imprimindo só `modo` e `arquivo#numero` dos itens. Apague o script ao final.
7. Rode `npm run typecheck` e `npm run lint`.

## Critérios de aceite
- `npm run typecheck` e `npm run lint` passam.
- `grep -n "server-only" src/lib/nucleo/recuperacao.ts` não encontra nada; `estaVigente` é importado de `../corpus/vigencia`.
- Com o banco real (passo 6), em `2026-10-28`:
  - "Posso pedir resgate antes de 30 dias?" devolve `regulamento-v2.md#7.2` entre os itens da busca, e nenhum item de `regulamento-v1` nem `regulamento-v3`.
  - "Que documentos preciso para o cadastro?" devolve `kyc-v1.md#3.1`.
  - Em `2026-09-15`, "Qual o prazo mínimo para solicitar resgate?" devolve `regulamento-v1.md#7.2` e nenhum item de `regulamento-v2`.
  - "Como declaro isso no imposto de renda?" devolve `faq-v1.md#4.3` (pela busca ou como fixo).
  - Toda resposta termina com os fixos vigentes ainda não presentes (`regulamento-v2.md#1.1`, `#9.1`, `faq-v1.md#4.3` em 2026-10-28; em 2026-09-15 só `regulamento-v1.md#1.1`, porque a v1 não tem 9.1 e a FAQ começa em 01/10/2026).
- Relatório informa se a migration foi aplicada (status do `db push`) e qual `modo` o passo 6 observou.

## Fora de escopo
- Prompt, chamada ao modelo, verificação de citação, rota de API (specs 08, 09, 11).
- Embeddings, `pg_trgm` ou qualquer extensão nova. Dependências novas.
- Testes automatizados (spec 13).
