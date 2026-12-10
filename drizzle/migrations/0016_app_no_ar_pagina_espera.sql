UPDATE public.configuracoes
SET dados = jsonb_set(coalesce(dados, '{}'::jsonb), '{app_no_ar}', 'true'::jsonb, true)
WHERE id = 1;

CREATE OR REPLACE FUNCTION public.proteger_versao_app()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  IF coalesce(NEW.dados->>'versao', 'completa') IS DISTINCT FROM coalesce(OLD.dados->>'versao', 'completa')
     AND NOT public.e_dono_do_app() THEN
    RAISE EXCEPTION 'Somente o responsável pelo contrato pode trocar a versão do app.' USING ERRCODE = '42501';
  END IF;
  IF coalesce(NEW.dados->>'app_no_ar', 'true') IS DISTINCT FROM coalesce(OLD.dados->>'app_no_ar', 'true')
     AND NOT public.e_dono_do_app() THEN
    RAISE EXCEPTION 'Somente o responsável pelo contrato pode ligar ou desligar o app.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.proteger_versao_app() FROM PUBLIC, anon;

ALTER TABLE public.eventos DROP CONSTRAINT eventos_tipo_check;
ALTER TABLE public.eventos ADD CONSTRAINT eventos_tipo_check CHECK (tipo IN ('abriu','camera_ok','camera_negada','foto','video','cabine','boomerang','compartilhou','baixou','cadastro','clicou_produto','quiosque_qr','diagnostico','navegador_app','revele_se','espera_abriu','espera_loja'));

CREATE OR REPLACE FUNCTION public.metricas(inicio date DEFAULT NULL::date, fim date DEFAULT NULL::date, p_loja text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_result jsonb;
BEGIN
  IF NOT public.has_role((select auth.uid()), 'admin') THEN
    RAISE EXCEPTION 'Acesso restrito';
  END IF;

  WITH filtrados AS (
    SELECT *
    FROM public.eventos
    WHERE tipo <> 'diagnostico'
      AND (inicio IS NULL OR dia >= inicio)
      AND (fim IS NULL OR dia <= fim)
      AND (p_loja IS NULL OR p_loja = '' OR lower(loja) = lower(p_loja))
  ),
  totais AS (
    SELECT
      count(*) FILTER (WHERE tipo = 'abriu')::integer AS abriu,
      count(*) FILTER (WHERE tipo = 'camera_ok')::integer AS camera_ok,
      count(*) FILTER (WHERE tipo = 'camera_negada')::integer AS camera_negada,
      count(*) FILTER (WHERE tipo = 'foto')::integer AS foto,
      count(*) FILTER (WHERE tipo = 'video')::integer AS video,
      count(*) FILTER (WHERE tipo = 'cabine')::integer AS cabine,
      count(*) FILTER (WHERE tipo = 'boomerang')::integer AS boomerang,
      count(*) FILTER (WHERE tipo = 'compartilhou')::integer AS compartilhou,
      count(*) FILTER (WHERE tipo = 'baixou')::integer AS baixou,
      count(*) FILTER (WHERE tipo = 'cadastro')::integer AS cadastro,
      count(*) FILTER (WHERE tipo = 'espera_abriu')::integer AS espera_abriu,
      count(*) FILTER (WHERE tipo = 'espera_loja')::integer AS espera_loja
    FROM filtrados
  ),
  por_dia AS (
    SELECT
      dia,
      count(*) FILTER (WHERE tipo = 'abriu')::integer AS abriu,
      count(*) FILTER (WHERE tipo = 'foto')::integer AS foto,
      count(*) FILTER (WHERE tipo = 'video')::integer AS video,
      count(*) FILTER (WHERE tipo = 'cadastro')::integer AS cadastro
    FROM filtrados
    GROUP BY dia
    ORDER BY dia ASC
  ),
  por_loja AS (
    SELECT
      coalesce(nullif(loja, ''), 'Sem loja') AS loja,
      count(*) FILTER (WHERE tipo = 'abriu')::integer AS abriu,
      count(*) FILTER (WHERE tipo = 'camera_ok')::integer AS camera_ok,
      count(*) FILTER (WHERE tipo = 'foto')::integer AS foto,
      count(*) FILTER (WHERE tipo = 'video')::integer AS video,
      count(*) FILTER (WHERE tipo = 'compartilhou')::integer AS compartilhou,
      count(*) FILTER (WHERE tipo = 'baixou')::integer AS baixou,
      count(*) FILTER (WHERE tipo = 'cadastro')::integer AS cadastro
    FROM filtrados
    GROUP BY coalesce(nullif(loja, ''), 'Sem loja')
    ORDER BY foto DESC, abriu DESC
    LIMIT 100
  ),
  rank_palavras AS (
    SELECT palavra AS item, count(*)::integer AS total
    FROM filtrados
    WHERE tipo IN ('foto','video','cabine','boomerang') AND palavra IS NOT NULL AND palavra <> ''
    GROUP BY palavra
    ORDER BY total DESC, item ASC
    LIMIT 16
  ),
  rank_molduras AS (
    SELECT moldura AS item, count(*)::integer AS total
    FROM filtrados
    WHERE tipo IN ('foto','video','cabine','boomerang') AND moldura IS NOT NULL
    GROUP BY moldura
    ORDER BY total DESC, item ASC
  ),
  rank_apliques AS (
    SELECT aplique AS item, count(*)::integer AS total
    FROM filtrados
    WHERE tipo IN ('foto','video','cabine','boomerang') AND aplique IS NOT NULL AND aplique <> 'nenhum'
    GROUP BY aplique
    ORDER BY total DESC, item ASC
  )
  SELECT jsonb_build_object(
    'totais', (
      SELECT jsonb_build_object(
        'abriu', abriu,
        'camera_ok', camera_ok,
        'camera_negada', camera_negada,
        'foto', foto,
        'video', video,
        'cabine', cabine,
        'boomerang', boomerang,
        'compartilhou', compartilhou,
        'baixou', baixou,
        'cadastro', cadastro,
        'espera_abriu', espera_abriu,
        'espera_loja', espera_loja,
        'taxa_cadastro_foto', CASE WHEN foto > 0 THEN round((cadastro::numeric / foto::numeric) * 100, 1) ELSE 0 END
      ) FROM totais
    ),
    'por_dia', coalesce((SELECT jsonb_agg(to_jsonb(por_dia)) FROM por_dia), '[]'::jsonb),
    'por_loja', coalesce((SELECT jsonb_agg(to_jsonb(por_loja)) FROM por_loja), '[]'::jsonb),
    'ranking_palavras', coalesce((SELECT jsonb_agg(to_jsonb(rank_palavras)) FROM rank_palavras), '[]'::jsonb),
    'ranking_molduras', coalesce((SELECT jsonb_agg(to_jsonb(rank_molduras)) FROM rank_molduras), '[]'::jsonb),
    'ranking_apliques', coalesce((SELECT jsonb_agg(to_jsonb(rank_apliques)) FROM rank_apliques), '[]'::jsonb)
  ) INTO v_result;

  RETURN v_result;
END;
$function$;