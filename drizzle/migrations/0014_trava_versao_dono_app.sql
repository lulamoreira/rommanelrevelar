CREATE OR REPLACE FUNCTION public.e_dono_do_app()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = (select auth.uid())
      AND lower(email) = 'lula1973@gmail.com'
      AND email_confirmed_at IS NOT NULL
  );
$$;
REVOKE ALL ON FUNCTION public.e_dono_do_app() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.e_dono_do_app() TO authenticated;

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
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.proteger_versao_app() FROM PUBLIC, anon;
CREATE TRIGGER configuracoes_proteger_versao_app
BEFORE UPDATE ON public.configuracoes
FOR EACH ROW EXECUTE FUNCTION public.proteger_versao_app();