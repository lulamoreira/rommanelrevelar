CREATE OR REPLACE FUNCTION public.zerar_dados_teste()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  n_eventos bigint; n_erros bigint; n_cadastros bigint; n_cupons bigint;
BEGIN
  IF NOT public.e_dono_do_app() THEN
    RAISE EXCEPTION 'Somente o responsável pelo contrato pode zerar os dados.' USING ERRCODE = '42501';
  END IF;
  DELETE FROM public.eventos WHERE true;
  GET DIAGNOSTICS n_eventos = ROW_COUNT;
  DELETE FROM public.erros_app WHERE true;
  GET DIAGNOSTICS n_erros = ROW_COUNT;
  UPDATE public.cupons SET cadastro_id = NULL, usado_em = NULL WHERE cadastro_id IS NOT NULL OR usado_em IS NOT NULL;
  GET DIAGNOSTICS n_cupons = ROW_COUNT;
  DELETE FROM public.cadastros WHERE true;
  GET DIAGNOSTICS n_cadastros = ROW_COUNT;
  RETURN jsonb_build_object('eventos', n_eventos, 'erros', n_erros, 'cadastros', n_cadastros, 'cupons_liberados', n_cupons);
END;
$$;
REVOKE ALL ON FUNCTION public.zerar_dados_teste() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.zerar_dados_teste() TO authenticated;