DROP POLICY IF EXISTS storage_produtos_leitura_publica ON storage.objects;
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
);