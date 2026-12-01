INSERT INTO public.configuracoes_historico (dados, salvo_em, salvo_por, salvo_por_email)
SELECT c.dados, c.atualizado_em, c.atualizado_por, c.atualizado_por_email FROM public.configuracoes c
WHERE NOT EXISTS (SELECT 1 FROM public.configuracoes_historico h WHERE h.salvo_em = c.atualizado_em AND h.dados = c.dados);
UPDATE public.configuracoes SET atualizado_por = NULL, atualizado_por_email = NULL;
COMMENT ON COLUMN public.configuracoes.atualizado_por IS 'DEPRECATED: identity belongs only in private configuracoes_historico; forced NULL and denied to clients.';
COMMENT ON COLUMN public.configuracoes.atualizado_por_email IS 'DEPRECATED: identity belongs only in private configuracoes_historico; forced NULL and denied to clients.';
REVOKE SELECT ON public.configuracoes FROM anon, authenticated;
REVOKE SELECT (atualizado_por, atualizado_por_email) ON public.configuracoes FROM anon, authenticated;
GRANT SELECT (id, dados, atualizado_em) ON public.configuracoes TO anon, authenticated;
CREATE FUNCTION public.limpar_autoria_configuracao() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$ BEGIN NEW.atualizado_por := NULL; NEW.atualizado_por_email := NULL; RETURN NEW; END; $$;
CREATE TRIGGER configuracao_sem_autoria_publica BEFORE INSERT OR UPDATE ON public.configuracoes FOR EACH ROW EXECUTE FUNCTION public.limpar_autoria_configuracao();
CREATE FUNCTION public.registrar_historico_configuracao() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
 INSERT INTO public.configuracoes_historico (dados, salvo_em, salvo_por, salvo_por_email)
 VALUES (NEW.dados, NEW.atualizado_em, auth.uid(), auth.jwt()->>'email');
 RETURN NEW;
END; $$;
CREATE TRIGGER configuracao_historico_privado AFTER INSERT OR UPDATE ON public.configuracoes FOR EACH ROW EXECUTE FUNCTION public.registrar_historico_configuracao();
ALTER POLICY storage_quiosque_insercao_publica ON storage.objects TO anon, authenticated WITH CHECK (bucket_id = 'quiosque' AND name ~ '^[0-9]{10}/[0-9a-f-]{36}\.(jpg|mp4)$');
CREATE TABLE public.erros_app (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(),
 etapa text NOT NULL CHECK (etapa IN ('abertura','camera','modelo_rosto','captura','video','boomerang','cabine','resultado','salvar','compartilhar','cadastro','quiosque','outro')),
 mensagem text NOT NULL CHECK (char_length(mensagem) BETWEEN 1 AND 500), detalhe text NOT NULL DEFAULT '' CHECK (char_length(detalhe) <= 1000),
 plataforma text NOT NULL CHECK (plataforma IN ('ios','android','outro')), navegador text NOT NULL CHECK (char_length(navegador) <= 100),
 modelo_tela text NOT NULL CHECK (modelo_tela ~ '^[0-9]{1,5} x [0-9]{1,5} x [0-9.]{1,8}$'),
 loja text CHECK (loja IS NULL OR loja ~ '^[A-Za-z0-9_-]{1,32}$'), versao_app text NOT NULL CHECK (char_length(versao_app) <= 40)
);
GRANT INSERT ON public.erros_app TO anon;
GRANT SELECT, INSERT ON public.erros_app TO authenticated;
GRANT ALL ON public.erros_app TO service_role;
ALTER TABLE public.erros_app ENABLE ROW LEVEL SECURITY;
CREATE POLICY erros_envio_visitante ON public.erros_app FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY erros_leitura_admin ON public.erros_app FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX erros_app_data_id_idx ON public.erros_app (created_at DESC, id DESC);
CREATE INDEX erros_app_etapa_data_idx ON public.erros_app (etapa, created_at DESC, id DESC);
CREATE INDEX erros_app_plataforma_data_idx ON public.erros_app (plataforma, created_at DESC, id DESC);
CREATE INDEX erros_app_loja_data_idx ON public.erros_app (loja, created_at DESC, id DESC);
CREATE FUNCTION public.resumo_erros_app(p_inicio date DEFAULT NULL, p_fim date DEFAULT NULL, p_etapa text DEFAULT NULL, p_plataforma text DEFAULT NULL, p_loja text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_resultado jsonb;
BEGIN
 IF NOT coalesce(public.has_role((select auth.uid()), 'admin'), false) THEN RAISE EXCEPTION 'Acesso restrito'; END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb) INTO v_resultado FROM (
 SELECT etapa, mensagem, count(*)::int AS total FROM public.erros_app
 WHERE (p_inicio IS NULL OR created_at >= p_inicio::timestamp AT TIME ZONE 'America/Sao_Paulo')
 AND (p_fim IS NULL OR created_at < (p_fim + 1)::timestamp AT TIME ZONE 'America/Sao_Paulo')
 AND (p_etapa IS NULL OR etapa = p_etapa) AND (p_plataforma IS NULL OR plataforma = p_plataforma) AND (p_loja IS NULL OR loja = p_loja)
 GROUP BY etapa, mensagem ORDER BY count(*) DESC, etapa, mensagem LIMIT 5
 ) r;
 RETURN v_resultado;
END; $$;
REVOKE EXECUTE ON FUNCTION public.resumo_erros_app(date,date,text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.resumo_erros_app(date,date,text,text,text) TO authenticated, service_role;