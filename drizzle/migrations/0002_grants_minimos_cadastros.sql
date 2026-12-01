REVOKE ALL ON public.cadastros FROM anon,authenticated;
REVOKE ALL ON public.user_roles FROM anon,authenticated;
REVOKE ALL ON public.cadastros_totais_loja FROM anon,authenticated;
GRANT INSERT(nome,telefone,email,aceite_termos,versao_termo,loja,moldura,aplique,palavra) ON public.cadastros TO anon,authenticated;
GRANT SELECT,DELETE ON public.cadastros TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT SELECT ON public.cadastros_totais_loja TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) TO authenticated,service_role;