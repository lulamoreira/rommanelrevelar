ALTER TABLE public.cadastros ADD COLUMN IF NOT EXISTS aceite_comunicacoes boolean;
ALTER TABLE public.cadastros ADD COLUMN IF NOT EXISTS declara_maioridade boolean;
COMMENT ON COLUMN public.cadastros.aceite_comunicacoes IS 'Autorização de novidades por WhatsApp, SMS e e-mail; nulo apenas em cadastros anteriores à política v1.';
COMMENT ON COLUMN public.cadastros.declara_maioridade IS 'Declaração de 18 anos ou mais; nulo apenas em cadastros anteriores à política v1.';

DROP POLICY IF EXISTS envio_cadastro ON public.cadastros;
CREATE POLICY envio_cadastro ON public.cadastros FOR INSERT TO anon, authenticated
  WITH CHECK (aceite_termos = true AND aceite_comunicacoes = true AND declara_maioridade = true AND versao_termo = 'politica-revelar-2026-12-08-v1');

DROP FUNCTION IF EXISTS public.registrar_cadastro(text, text, text, boolean, text, text, text, text, text, boolean);
CREATE OR REPLACE FUNCTION public.registrar_cadastro(p_nome text, p_telefone text, p_email text, p_aceite_termos boolean, p_versao_termo text, p_loja text DEFAULT NULL::text, p_moldura text DEFAULT 'polaroid'::text, p_aplique text DEFAULT 'nenhum'::text, p_palavra text DEFAULT NULL::text, p_dry_run boolean DEFAULT false, p_aceite_comunicacoes boolean DEFAULT NULL::boolean, p_maioridade boolean DEFAULT NULL::boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
  IF p_aceite_comunicacoes IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'É necessário autorizar o envio de novidades.';
  END IF;
  IF p_maioridade IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'É necessário declarar ter 18 anos ou mais.';
  END IF;
  IF coalesce(p_versao_termo, '') <> 'politica-revelar-2026-12-08-v1' THEN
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
      nome, telefone, email, aceite_termos, aceite_comunicacoes, declara_maioridade, versao_termo, loja, moldura, aplique, palavra
    )
    VALUES (
      v_nome, v_tel, v_email, true, true, true, p_versao_termo, v_loja, p_moldura, p_aplique, v_palavra
    )
    RETURNING id INTO v_cadastro_id;
  EXCEPTION WHEN unique_violation THEN
    RETURN jsonb_build_object('ok', true, 'duplicado', true, 'brinde', null);
  END;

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
$function$;

REVOKE EXECUTE ON FUNCTION public.registrar_cadastro(text, text, text, boolean, text, text, text, text, text, boolean, boolean, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.registrar_cadastro(text, text, text, boolean, text, text, text, text, text, boolean, boolean, boolean) TO anon, authenticated, service_role;

CREATE TABLE public.solicitacoes_lgpd (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  dia date,
  tipo text NOT NULL CHECK (tipo IN ('confirmacao','acesso','correcao','exclusao','revogacao','portabilidade','informacao')),
  email text NOT NULL CHECK (email = lower(email) AND char_length(email) <= 254 AND email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  telefone text NOT NULL CHECK (telefone ~ '^[0-9]{10,11}$'),
  mensagem text NOT NULL DEFAULT '' CHECK (char_length(mensagem) <= 1000),
  status text NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta','em_andamento','concluida')),
  concluida_em timestamptz,
  nota_interna text NOT NULL DEFAULT '' CHECK (char_length(nota_interna) <= 2000)
);
CREATE UNIQUE INDEX solicitacoes_lgpd_email_tipo_dia ON public.solicitacoes_lgpd (email, tipo, dia);
CREATE INDEX solicitacoes_lgpd_ordem ON public.solicitacoes_lgpd (created_at DESC, id DESC);

CREATE OR REPLACE FUNCTION public.preparar_solicitacao_lgpd()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.created_at := now();
    NEW.dia := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
    NEW.status := 'aberta';
    NEW.concluida_em := NULL;
    NEW.nota_interna := '';
  ELSE
    NEW.dia := OLD.dia; NEW.created_at := OLD.created_at;
    NEW.email := OLD.email; NEW.telefone := OLD.telefone; NEW.tipo := OLD.tipo; NEW.mensagem := OLD.mensagem;
    IF NEW.status = 'concluida' AND OLD.status <> 'concluida' THEN NEW.concluida_em := now();
    ELSIF NEW.status <> 'concluida' THEN NEW.concluida_em := NULL;
    ELSE NEW.concluida_em := OLD.concluida_em; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER solicitacoes_lgpd_preparar BEFORE INSERT OR UPDATE ON public.solicitacoes_lgpd
  FOR EACH ROW EXECUTE FUNCTION public.preparar_solicitacao_lgpd();

GRANT INSERT (tipo, email, telefone, mensagem) ON public.solicitacoes_lgpd TO anon, authenticated;
GRANT SELECT, UPDATE ON public.solicitacoes_lgpd TO authenticated;
GRANT ALL ON public.solicitacoes_lgpd TO service_role;
ALTER TABLE public.solicitacoes_lgpd ENABLE ROW LEVEL SECURITY;
CREATE POLICY solicitacoes_envio_visitante ON public.solicitacoes_lgpd FOR INSERT TO anon, authenticated WITH CHECK (status = 'aberta');
CREATE POLICY solicitacoes_leitura_admin ON public.solicitacoes_lgpd FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY solicitacoes_edicao_admin ON public.solicitacoes_lgpd FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));