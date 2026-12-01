REVOKE ALL ON public.erros_app FROM PUBLIC, anon, authenticated;
GRANT INSERT ON public.erros_app TO anon;
GRANT SELECT, INSERT ON public.erros_app TO authenticated;
GRANT ALL ON public.erros_app TO service_role;