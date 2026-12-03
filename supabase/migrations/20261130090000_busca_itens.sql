-- Migration 2: busca textual por itens (OU entre os termos, ranqueada por ts_rank)
-- e novo motivo "recomendacao" na fila humana. Idempotente.

-- 1. Busca ---------------------------------------------------------------------
-- websearch_to_tsquery usa E entre os termos e zera resultados de perguntas
-- naturais. Aqui trocamos E por OU e ordenamos por ts_rank.
-- A vigência é filtrada pelo código: só chegam aqui os ids de documentos vigentes.
create or replace function public.buscar_itens(
  p_consulta text,
  p_documentos text[],
  p_limite integer default 8
)
returns table (
  item_id bigint,
  documento_id text,
  numero text,
  titulo text,
  texto text,
  relevancia real
)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  with q as (
    -- Consulta só com stopwords vira null e não devolve linhas.
    select nullif(
      replace(plainto_tsquery('public.portugues_sem_acento', p_consulta)::text, ' & ', ' | '),
      ''
    )::tsquery as consulta
  )
  select
    i.id as item_id,
    i.documento_id,
    i.numero,
    i.titulo,
    i.texto,
    ts_rank(i.busca, q.consulta) as relevancia
  from public.itens i, q
  where i.documento_id = any(p_documentos)
    and i.busca @@ q.consulta
  order by relevancia desc, i.documento_id, i.numero
  limit least(greatest(coalesce(p_limite, 8), 1), 20);
$$;

-- 2. Só a service_role executa -------------------------------------------------
revoke all on function public.buscar_itens(text, text[], integer) from public, anon, authenticated;
grant execute on function public.buscar_itens(text, text[], integer) to service_role;

-- 3. Motivo novo na fila humana ------------------------------------------------
alter table public.fila_humana drop constraint if exists fila_humana_motivo_check;
alter table public.fila_humana add constraint fila_humana_motivo_check check (motivo in (
  'sem_evidencia', 'regra_manda_encaminhar', 'conflito', 'manipulacao',
  'citacao_invalida', 'pedido_usuario', 'erro_interno', 'recomendacao'
));

-- 4. Faz o PostgREST enxergar a função agora -----------------------------------
notify pgrst, 'reload schema';
