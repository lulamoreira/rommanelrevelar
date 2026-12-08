DO $mig$
DECLARE
  v_def text;
  v_novo text;
BEGIN
  v_def := pg_get_functiondef('public.registrar_cadastro(text,text,text,boolean,text,text,text,text,text,boolean,boolean,boolean)'::regprocedure);
  v_novo := replace(v_def,
    E'BEGIN\n  IF char_length(v_nome) < 2',
    E'BEGIN\n  IF coalesce((SELECT c.dados->>''versao'' FROM public.configuracoes c WHERE c.id = 1), ''completa'') IN (''light'', ''sc'') THEN\n    RAISE EXCEPTION ''Cadastro indisponível nesta versão do Filtro REVELAR.'';\n  END IF;\n  IF char_length(v_nome) < 2');
  IF v_novo = v_def THEN
    RAISE EXCEPTION 'registrar_cadastro: ponto de inserção não encontrado';
  END IF;
  EXECUTE v_novo;
END
$mig$;

DROP POLICY IF EXISTS storage_quiosque_insercao_publica ON storage.objects;
CREATE POLICY storage_quiosque_insercao_publica ON storage.objects
FOR INSERT TO anon, authenticated
WITH CHECK (
  bucket_id = 'quiosque'
  AND name ~ '^[0-9]{10}/[0-9a-f-]{36}\.(jpg|mp4)$'
  AND split_part(name, '/', 1)::bigint >= extract(epoch FROM now())::bigint
  AND split_part(name, '/', 1)::bigint <= extract(epoch FROM now() + interval '48 hours')::bigint
  AND (
    EXISTS (SELECT 1 FROM public.configuracoes c WHERE c.id = 1 AND (c.dados->'recursos'->'quiosque'->>'ativo')::boolean = true)
    OR EXISTS (SELECT 1 FROM public.lojas l WHERE l.ativa = true AND l.ajustes->'recursos'->'quiosque'->>'ativo' = 'true')
  )
  AND EXISTS (SELECT 1 FROM public.configuracoes c WHERE c.id = 1 AND coalesce(c.dados->>'versao', 'completa') = 'completa')
);