CREATE TABLE public.produtos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  nome text NOT NULL CHECK (char_length(btrim(nome)) BETWEEN 2 AND 120),
  preco_texto text CHECK (preco_texto IS NULL OR char_length(btrim(preco_texto)) <= 40),
  link text NOT NULL CHECK (link ~* '^https?://'),
  imagem_url text NOT NULL CHECK (char_length(btrim(imagem_url)) >= 5),
  palavras text[] NOT NULL DEFAULT '{}'::text[],
  lojas text[] NOT NULL DEFAULT '{}'::text[],
  destaque boolean NOT NULL DEFAULT false,
  ativo boolean NOT NULL DEFAULT true,
  ordem integer NOT NULL DEFAULT 0
);

REVOKE ALL ON public.produtos FROM anon, authenticated;
GRANT SELECT ON public.produtos TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.produtos TO authenticated;
GRANT ALL ON public.produtos TO service_role;

ALTER TABLE public.produtos ENABLE ROW LEVEL SECURITY;

CREATE POLICY produtos_leitura_anon ON public.produtos
  FOR SELECT TO anon USING (ativo = true);

CREATE POLICY produtos_leitura_auth ON public.produtos
  FOR SELECT TO authenticated
  USING (ativo = true OR (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY produtos_escrita_admin ON public.produtos
  FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY produtos_edicao_admin ON public.produtos
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY produtos_exclusao_admin ON public.produtos
  FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE INDEX produtos_ordem_idx ON public.produtos (ordem ASC, created_at DESC, id DESC);
CREATE INDEX produtos_ativo_idx ON public.produtos (ativo, destaque);

CREATE TABLE public.cupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo text NOT NULL UNIQUE CHECK (char_length(btrim(codigo)) BETWEEN 2 AND 64),
  cadastro_id uuid REFERENCES public.cadastros(id) ON DELETE SET NULL,
  usado_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

REVOKE ALL ON public.cupons FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cupons TO authenticated;
GRANT ALL ON public.cupons TO service_role;

ALTER TABLE public.cupons ENABLE ROW LEVEL SECURITY;

CREATE POLICY cupons_leitura_admin ON public.cupons
  FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY cupons_escrita_admin ON public.cupons
  FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY cupons_edicao_admin ON public.cupons
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY cupons_exclusao_admin ON public.cupons
  FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE INDEX cupons_disponiveis_idx ON public.cupons (created_at ASC, id ASC) WHERE cadastro_id IS NULL;
CREATE INDEX cupons_cadastro_idx ON public.cupons (cadastro_id);

-- Políticas de Storage para bucket "produtos"
CREATE POLICY storage_produtos_leitura_publica ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'produtos');

CREATE POLICY storage_produtos_escrita_admin ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'produtos' AND (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY storage_produtos_edicao_admin ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'produtos' AND (select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK (bucket_id = 'produtos' AND (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY storage_produtos_exclusao_admin ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'produtos' AND (select public.has_role((select auth.uid()), 'admin')));

-- Políticas de Storage para bucket "quiosque":
-- Visitante só pode INSERIR no padrão {expira_epoch}/{uuid}.{jpg|mp4}; SEM SELECT para anon (impede listagem).
CREATE POLICY storage_quiosque_insercao_publica ON storage.objects
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    bucket_id = 'quiosque'
    AND name ~ '^[0-9]{10,13}/[0-9a-f-]{36}\.(jpg|mp4)$'
  );

CREATE POLICY storage_quiosque_leitura_admin ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'quiosque' AND (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY storage_quiosque_exclusao_admin ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'quiosque' AND (select public.has_role((select auth.uid()), 'admin')));

-- Função SQL para registrar cadastro e reservar brinde/cupom atomicamente
CREATE OR REPLACE FUNCTION public.registrar_cadastro(
  p_nome text,
  p_telefone text,
  p_email text,
  p_aceite_termos boolean,
  p_versao_termo text,
  p_loja text DEFAULT NULL,
  p_moldura text DEFAULT 'polaroid',
  p_aplique text DEFAULT 'nenhum',
  p_palavra text DEFAULT NULL,
  p_dry_run boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_nome text := btrim(coalesce(p_nome, ''));
  v_tel text := regexp_replace(coalesce(p_telefone, ''), '[^0-9]', '', 'g');
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_loja text := nullif(btrim(coalesce(p_loja, '')), '');
  v_palavra text := nullif(btrim(coalesce(p_palavra, '')), '');
  v_cadastro_id uuid;
  v_config_geral jsonb;
  v_ajustes_loja jsonb;
  v_brinde jsonb;
  v_brinde_ativo boolean := false;
  v_brinde_tipo text := 'sem_codigo';
  v_brinde_lojas jsonb;
  v_loja_elegivel boolean := true;
  v_cupom_id uuid;
  v_cupom_codigo text;
BEGIN
  -- Validações espelhando as regras de cadastros
  IF char_length(v_nome) < 2 OR char_length(v_nome) > 80 THEN
    RAISE EXCEPTION 'Nome deve ter entre 2 e 80 caracteres.';
  END IF;
  IF char_length(v_tel) < 10 OR char_length(v_tel) > 11 THEN
    RAISE EXCEPTION 'Telefone deve ter 10 ou 11 dígitos.';
  END IF;
  IF v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR char_length(v_email) > 254 THEN
    RAISE EXCEPTION 'E-mail inválido.';
  END IF;
  IF p_aceite_termos IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'É necessário aceitar os termos.';
  END IF;
  IF coalesce(p_versao_termo, '') <> 'revelar-2026-12-01-v1' THEN
    RAISE EXCEPTION 'Versão do termo inválida.';
  END IF;
  IF v_loja IS NOT NULL AND v_loja !~ '^[A-Za-z0-9_-]{1,32}$' THEN
    RAISE EXCEPTION 'Código de loja inválido.';
  END IF;
  IF p_moldura NOT IN ('polaroid', 'filme', 'post', 'capa', 'livre') THEN
    RAISE EXCEPTION 'Moldura inválida.';
  END IF;
  IF p_aplique NOT IN ('nenhum', 'polaroid', 'instax', 'bicamera') THEN
    RAISE EXCEPTION 'Aplique inválido.';
  END IF;

  IF p_dry_run THEN
    RETURN jsonb_build_object('ok', true, 'dry_run', true);
  END IF;

  BEGIN
    INSERT INTO public.cadastros (
      nome, telefone, email, aceite_termos, versao_termo, loja, moldura, aplique, palavra
    )
    VALUES (
      v_nome, v_tel, v_email, true, p_versao_termo, v_loja, p_moldura, p_aplique, v_palavra
    )
    RETURNING id INTO v_cadastro_id;
  EXCEPTION WHEN unique_violation THEN
    RETURN jsonb_build_object('ok', true, 'duplicado', true, 'brinde', null);
  END;

  -- Lê configuração geral + ajustes da loja ativa (prioridade loja > geral)
  SELECT dados INTO v_config_geral FROM public.configuracoes WHERE id = 1;
  IF v_loja IS NOT NULL THEN
    SELECT ajustes INTO v_ajustes_loja FROM public.lojas WHERE lower(codigo) = lower(v_loja) AND ativa = true;
  END IF;

  v_brinde := coalesce(v_ajustes_loja #> '{recursos,brinde}', v_config_geral #> '{recursos,brinde}');
  v_brinde_ativo := coalesce((v_brinde ->> 'ativo')::boolean, false);

  IF NOT v_brinde_ativo THEN
    RETURN jsonb_build_object('ok', true, 'cadastro_id', v_cadastro_id, 'brinde', null);
  END IF;

  v_brinde_lojas := v_brinde -> 'lojas';
  IF jsonb_typeof(v_brinde_lojas) = 'array' AND jsonb_array_length(v_brinde_lojas) > 0 THEN
    v_loja_elegivel := v_loja IS NOT NULL AND EXISTS (
      SELECT 1 FROM jsonb_array_elements_text(v_brinde_lojas) AS l
      WHERE lower(l) = lower(v_loja)
    );
  END IF;

  IF NOT v_loja_elegivel THEN
    RETURN jsonb_build_object('ok', true, 'cadastro_id', v_cadastro_id, 'brinde', null);
  END IF;

  v_brinde_tipo := coalesce(v_brinde ->> 'tipo', 'sem_codigo');

  IF v_brinde_tipo = 'codigos_individuais' THEN
    SELECT id, codigo INTO v_cupom_id, v_cupom_codigo
    FROM public.cupons
    WHERE cadastro_id IS NULL
    ORDER BY created_at ASC, id ASC
    FOR UPDATE SKIP LOCKED
    LIMIT 1;

    IF v_cupom_id IS NULL THEN
      RETURN jsonb_build_object(
        'ok', true,
        'cadastro_id', v_cadastro_id,
        'brinde', jsonb_build_object(
          'titulo', coalesce(v_brinde ->> 'titulo', ''),
          'descricao', coalesce(v_brinde ->> 'descricao', ''),
          'tipo', v_brinde_tipo,
          'validade', coalesce(v_brinde ->> 'validade', ''),
          'regulamento_url', coalesce(v_brinde ->> 'regulamento_url', ''),
          'codigo', null,
          'esgotado', true
        )
      );
    END IF;

    UPDATE public.cupons
    SET cadastro_id = v_cadastro_id, usado_em = now()
    WHERE id = v_cupom_id;

    RETURN jsonb_build_object(
      'ok', true,
      'cadastro_id', v_cadastro_id,
      'brinde', jsonb_build_object(
        'titulo', coalesce(v_brinde ->> 'titulo', ''),
        'descricao', coalesce(v_brinde ->> 'descricao', ''),
        'tipo', v_brinde_tipo,
        'validade', coalesce(v_brinde ->> 'validade', ''),
        'regulamento_url', coalesce(v_brinde ->> 'regulamento_url', ''),
        'codigo', v_cupom_codigo,
        'esgotado', false
      )
    );
  ELSIF v_brinde_tipo = 'codigo_unico' THEN
    RETURN jsonb_build_object(
      'ok', true,
      'cadastro_id', v_cadastro_id,
      'brinde', jsonb_build_object(
        'titulo', coalesce(v_brinde ->> 'titulo', ''),
        'descricao', coalesce(v_brinde ->> 'descricao', ''),
        'tipo', v_brinde_tipo,
        'validade', coalesce(v_brinde ->> 'validade', ''),
        'regulamento_url', coalesce(v_brinde ->> 'regulamento_url', ''),
        'codigo', nullif(btrim(coalesce(v_brinde ->> 'codigo', '')), ''),
        'esgotado', false
      )
    );
  ELSE
    RETURN jsonb_build_object(
      'ok', true,
      'cadastro_id', v_cadastro_id,
      'brinde', jsonb_build_object(
        'titulo', coalesce(v_brinde ->> 'titulo', ''),
        'descricao', coalesce(v_brinde ->> 'descricao', ''),
        'tipo', 'sem_codigo',
        'validade', coalesce(v_brinde ->> 'validade', ''),
        'regulamento_url', coalesce(v_brinde ->> 'regulamento_url', ''),
        'codigo', null,
        'esgotado', false
      )
    );
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.registrar_cadastro(text, text, text, boolean, text, text, text, text, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.registrar_cadastro(text, text, text, boolean, text, text, text, text, text, boolean) TO anon, authenticated, service_role;