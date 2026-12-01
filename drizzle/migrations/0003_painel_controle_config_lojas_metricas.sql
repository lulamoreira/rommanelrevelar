CREATE TABLE public.configuracoes (
  id integer PRIMARY KEY CHECK (id = 1),
  dados jsonb NOT NULL,
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_por uuid,
  atualizado_por_email text
);

REVOKE ALL ON public.configuracoes FROM anon, authenticated;
GRANT SELECT ON public.configuracoes TO anon, authenticated;
GRANT INSERT, UPDATE ON public.configuracoes TO authenticated;
GRANT ALL ON public.configuracoes TO service_role;

ALTER TABLE public.configuracoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY configuracoes_leitura_publica ON public.configuracoes
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY configuracoes_escrita_admin ON public.configuracoes
  FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY configuracoes_edicao_admin ON public.configuracoes
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

INSERT INTO public.configuracoes (id, dados, atualizado_por_email)
VALUES (
  1,
  '{
    "recursos": {
      "revelacao_animada": true,
      "cabine": { "ativo": true, "contagem_segundos": 3 },
      "timer": { "ativo": true, "padrao_segundos": 0 },
      "boomerang": { "ativo": true },
      "combina_com": { "ativo": false, "max_produtos": 3 },
      "quiosque": { "ativo": false, "descanso_segundos": 60, "validade_horas": 24 },
      "brinde": { "ativo": false },
      "cadastro": { "ativo": true },
      "metricas": { "ativo": true }
    },
    "palavras": [
      "AUTÊNTICA",
      "LIVRE",
      "OUSADA",
      "ROMÂNTICA",
      "SOFISTICADA",
      "NATURAL",
      "MARCANTE",
      "ILUMINADA",
      "ÚNICA",
      "ELEGANTE",
      "MODERNA",
      "DELICADA"
    ]
  }'::jsonb,
  'padrão inicial'
) ON CONFLICT (id) DO NOTHING;

CREATE TABLE public.configuracoes_historico (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dados jsonb NOT NULL,
  salvo_em timestamptz NOT NULL DEFAULT now(),
  salvo_por uuid,
  salvo_por_email text
);

REVOKE ALL ON public.configuracoes_historico FROM anon, authenticated;
GRANT SELECT, INSERT ON public.configuracoes_historico TO authenticated;
GRANT ALL ON public.configuracoes_historico TO service_role;

ALTER TABLE public.configuracoes_historico ENABLE ROW LEVEL SECURITY;

CREATE POLICY configuracoes_historico_leitura_admin ON public.configuracoes_historico
  FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY configuracoes_historico_escrita_admin ON public.configuracoes_historico
  FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE INDEX configuracoes_historico_ordem ON public.configuracoes_historico (salvo_em DESC, id DESC);

CREATE TABLE public.lojas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo text NOT NULL UNIQUE CHECK (codigo ~ '^[a-z0-9-]{1,32}$'),
  nome text NOT NULL CHECK (char_length(btrim(nome)) BETWEEN 2 AND 100),
  cidade text NOT NULL CHECK (char_length(btrim(cidade)) BETWEEN 2 AND 80),
  uf text NOT NULL CHECK (uf ~ '^[A-Z]{2}$'),
  ativa boolean NOT NULL DEFAULT true,
  ajustes jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

REVOKE ALL ON public.lojas FROM anon, authenticated;
GRANT SELECT ON public.lojas TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.lojas TO authenticated;
GRANT ALL ON public.lojas TO service_role;

ALTER TABLE public.lojas ENABLE ROW LEVEL SECURITY;

CREATE POLICY lojas_leitura_anon ON public.lojas
  FOR SELECT TO anon USING (ativa = true);

CREATE POLICY lojas_leitura_auth ON public.lojas
  FOR SELECT TO authenticated
  USING (ativa = true OR (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY lojas_escrita_admin ON public.lojas
  FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY lojas_edicao_admin ON public.lojas
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY lojas_exclusao_admin ON public.lojas
  FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE INDEX lojas_ordem ON public.lojas (created_at DESC, id DESC);

CREATE TABLE public.eventos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  dia date GENERATED ALWAYS AS ((created_at AT TIME ZONE 'America/Sao_Paulo')::date) STORED,
  tipo text NOT NULL CHECK (tipo IN (
    'abriu','camera_ok','camera_negada','foto','video','cabine','boomerang',
    'compartilhou','baixou','cadastro','clicou_produto','quiosque_qr','diagnostico'
  )),
  loja text CHECK (loja IS NULL OR loja ~ '^[A-Za-z0-9_-]{1,32}$'),
  moldura text CHECK (moldura IS NULL OR moldura IN ('polaroid','filme','post','capa','livre')),
  aplique text CHECK (aplique IS NULL OR aplique IN ('nenhum','polaroid','instax','bicamera')),
  palavra text CHECK (palavra IS NULL OR char_length(palavra) BETWEEN 1 AND 80),
  modo text CHECK (modo IS NULL OR modo IN ('foto','cabine','video','boomerang')),
  plataforma text NOT NULL DEFAULT 'outro' CHECK (plataforma IN ('ios','android','outro'))
);

REVOKE ALL ON public.eventos FROM anon, authenticated;
GRANT INSERT (tipo, loja, moldura, aplique, palavra, modo, plataforma) ON public.eventos TO anon, authenticated;
GRANT SELECT ON public.eventos TO authenticated;
GRANT ALL ON public.eventos TO service_role;

ALTER TABLE public.eventos ENABLE ROW LEVEL SECURITY;

CREATE POLICY eventos_envio_publico ON public.eventos
  FOR INSERT TO anon, authenticated
  WITH CHECK (tipo IS NOT NULL);

CREATE POLICY eventos_leitura_admin ON public.eventos
  FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE INDEX eventos_dia_loja ON public.eventos (dia, loja);
CREATE INDEX eventos_ordem ON public.eventos (created_at DESC, id DESC);

CREATE OR REPLACE FUNCTION public.metricas(
  inicio date DEFAULT NULL,
  fim date DEFAULT NULL,
  p_loja text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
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
      count(*) FILTER (WHERE tipo = 'cadastro')::integer AS cadastro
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
$$;

REVOKE EXECUTE ON FUNCTION public.metricas(date, date, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.metricas(date, date, text) TO authenticated, service_role;