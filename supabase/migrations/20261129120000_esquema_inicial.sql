-- Esquema inicial do "Pergunte à Lina" (base documental FICTÍCIA).
-- Nunca edite esta migration depois de aplicada: crie outra com timestamp maior.

-- 1. Extensões ---------------------------------------------------------------
create schema if not exists extensions;
create extension if not exists unaccent with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- 2. Configuração de busca em português sem acento ("cambio" acha "câmbio") ----
do $$
begin
  if not exists (
    select 1 from pg_ts_config c
    join pg_namespace n on n.oid = c.cfgnamespace
    where c.cfgname = 'portugues_sem_acento' and n.nspname = 'public'
  ) then
    create text search configuration public.portugues_sem_acento (copy = pg_catalog.portuguese);
    alter text search configuration public.portugues_sem_acento
      alter mapping for hword, hword_part, word
      with extensions.unaccent, portuguese_stem;
  end if;
end
$$;

-- 3. Documentos (uma linha por versão de documento) --------------------------
create table if not exists public.documentos (
  id text primary key,
  familia text not null,
  tipo text not null,
  titulo text not null,
  versao text not null,
  arquivo text,
  vigencia_inicio date not null,
  vigencia_fim date,
  substitui text references public.documentos(id) on delete set null,
  resumo_mudancas text,
  origem text not null default 'corpus' check (origem in ('corpus', 'faq_promovida')),
  criado_em timestamptz not null default now(),
  check (vigencia_fim is null or vigencia_fim >= vigencia_inicio)
);
create index if not exists documentos_familia_vigencia_idx
  on public.documentos (familia, vigencia_inicio);

-- 4. Itens numerados de cada documento, com índice de busca textual ----------
create table if not exists public.itens (
  id bigint generated always as identity primary key,
  documento_id text not null references public.documentos(id) on delete cascade,
  numero text not null,
  titulo text not null,
  texto text not null,
  criado_em timestamptz not null default now(),
  unique (documento_id, numero),
  busca tsvector generated always as (
    setweight(to_tsvector('public.portugues_sem_acento'::regconfig, coalesce(numero, '') || ' ' || coalesce(titulo, '')), 'A')
    || setweight(to_tsvector('public.portugues_sem_acento'::regconfig, coalesce(texto, '')), 'B')
  ) stored
);
create index if not exists itens_busca_idx on public.itens using gin (busca);
create index if not exists itens_documento_idx on public.itens (documento_id);

-- 5. Log de perguntas e respostas --------------------------------------------
create table if not exists public.perguntas_log (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  origem text not null default 'chat' check (origem in ('chat', 'avaliacao')),
  sessao text,
  ip_hash text,
  pergunta text not null check (char_length(pergunta) <= 2000),
  data_referencia date not null,
  acao text check (acao in ('responder', 'abster_e_encaminhar', 'manter_fontes')),
  resposta text,
  citacoes jsonb not null default '[]'::jsonb,
  itens_recuperados bigint[] not null default '{}',
  citacao_verificada boolean,
  modelo text,
  latencia_ms integer,
  sinais_seguranca jsonb not null default '{}'::jsonb,
  erro text
);
create index if not exists perguntas_log_criado_em_idx on public.perguntas_log (criado_em desc);

-- 6. Fila humana (perguntas que a Lina encaminha ao assessor) ----------------
create table if not exists public.fila_humana (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  pergunta_id uuid references public.perguntas_log(id) on delete set null,
  pergunta text not null,
  data_referencia date not null,
  motivo text not null check (motivo in (
    'sem_evidencia', 'regra_manda_encaminhar', 'conflito', 'manipulacao',
    'citacao_invalida', 'pedido_usuario', 'erro_interno'
  )),
  status text not null default 'pendente'
    check (status in ('pendente', 'respondida', 'promovida', 'descartada')),
  resposta_assessor text,
  respondido_em timestamptz,
  item_promovido_id bigint references public.itens(id) on delete set null,
  demo boolean not null default false
);
create index if not exists fila_humana_status_idx on public.fila_humana (status, criado_em desc);

-- 7. Rate limit (contador por chave e janela de tempo) -----------------------
create table if not exists public.rate_limit (
  chave text not null,
  janela_inicio timestamptz not null,
  contagem integer not null default 0,
  primary key (chave, janela_inicio)
);

-- 8. Registro atômico de requisição para o rate limit ------------------------
create or replace function public.registrar_requisicao(
  p_chave text,
  p_limite integer,
  p_janela_segundos integer
)
returns table (permitido boolean, contagem integer, reinicia_em timestamptz)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_inicio timestamptz;
  v_contagem integer;
begin
  if p_limite is null or p_limite <= 0 then
    raise exception 'p_limite deve ser maior que zero';
  end if;
  if p_janela_segundos is null or p_janela_segundos <= 0 then
    raise exception 'p_janela_segundos deve ser maior que zero';
  end if;

  v_inicio := to_timestamp(floor(extract(epoch from now()) / p_janela_segundos) * p_janela_segundos);

  insert into public.rate_limit as rl (chave, janela_inicio, contagem)
  values (p_chave, v_inicio, 1)
  on conflict (chave, janela_inicio) do update set contagem = rl.contagem + 1
  returning rl.contagem into v_contagem;

  return query select
    v_contagem <= p_limite,
    v_contagem,
    v_inicio + make_interval(secs => p_janela_segundos);
end;
$$;

revoke all on function public.registrar_requisicao(text, integer, integer) from public, anon, authenticated;
grant execute on function public.registrar_requisicao(text, integer, integer) to service_role;

-- 9. Avaliações (resultados do conjunto de perguntas de teste) ---------------
create table if not exists public.avaliacoes (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  origem text not null check (origem in ('script', 'painel')),
  modelo text not null,
  versao_base text not null,
  conjunto text not null check (conjunto in ('desenvolvimento', 'reservado', 'completo')),
  resumo jsonb not null,
  resultados jsonb not null,
  duracao_ms integer not null
);
create index if not exists avaliacoes_criado_em_idx on public.avaliacoes (criado_em desc);

-- 10. Segurança --------------------------------------------------------------
-- RLS ligado e NENHUMA policy: a chave anon (pública) não lê nem grava nada.
-- Só a service_role, usada apenas no servidor, acessa, pois ela ignora RLS.
alter table public.documentos enable row level security;
alter table public.itens enable row level security;
alter table public.perguntas_log enable row level security;
alter table public.fila_humana enable row level security;
alter table public.rate_limit enable row level security;
alter table public.avaliacoes enable row level security;
