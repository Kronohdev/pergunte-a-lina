# Supabase

Banco do "Pergunte à Lina". Todos os dados são FICTÍCIOS.

## Passo a passo

1. Crie um projeto no Supabase, região us-east-1 (a mesma da função na Vercel, iad1).
2. Em SQL Editor, cole o conteúdo de `supabase/migrations/20261129120000_esquema_inicial.sql` e clique em Run. Alternativa: `npx supabase db push` com a CLI vinculada ao projeto.
3. Em Project Settings → API, copie a Project URL e a chave `service_role` para o `.env` (`SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`). A chave `service_role` só pode ficar no servidor.
4. Rode `npm run db:seed -- --dry-run` (só valida a base) e depois `npm run db:seed` (grava no banco).
5. Confira com `select documento_id, count(*) from itens group by 1;` e com `GET /api/saude`.

## Tabelas

- `documentos`: uma linha por versão de cada documento da base, com a vigência.
- `itens`: itens numerados de cada documento, com a coluna de busca textual em português sem acento.
- `perguntas_log`: registro de cada pergunta, resposta, citações e sinais de segurança.
- `fila_humana`: perguntas que a Lina encaminhou para um assessor humano.
- `rate_limit`: contadores por chave e janela de tempo, usados pela função `registrar_requisicao`.
- `avaliacoes`: resultados das avaliações do conjunto de perguntas de teste.

## Por que RLS sem policies

Todas as tabelas têm Row Level Security ligado e nenhuma policy. Assim, a chave pública (anon) não consegue ler nem escrever nada. Só a `service_role`, que ignora o RLS e é usada apenas no código de servidor, acessa os dados.

## Migration 2: busca

`supabase/migrations/20261130090000_busca_itens.sql` cria a função `buscar_itens`: busca em português com OU entre os termos, ranqueada por `ts_rank`, apenas nos documentos passados pelo código (que é quem filtra a vigência). Ela também acrescenta o motivo `recomendacao` na fila humana.
Para aplicar, cole o arquivo no SQL Editor e clique em Run, ou use `supabase db push`.
Sem ela, o núcleo funciona em modo `local` (pontuação em TypeScript), com ranking pior.

## Novas migrations

Crie um novo arquivo em `supabase/migrations/` com timestamp maior que o das existentes. Nunca edite uma migration já aplicada.
