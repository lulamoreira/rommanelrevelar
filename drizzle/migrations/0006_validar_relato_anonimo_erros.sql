ALTER POLICY erros_envio_visitante ON public.erros_app TO anon, authenticated WITH CHECK (
char_length(mensagem) BETWEEN 1 AND 500 AND char_length(detalhe) <= 1000
AND etapa IN ('abertura','camera','modelo_rosto','captura','video','boomerang','cabine','resultado','salvar','compartilhar','cadastro','quiosque','outro')
AND plataforma IN ('ios','android','outro')
AND mensagem !~* '[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}' AND detalhe !~* '[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}'
AND mensagem !~* 'data:(image|video)' AND detalhe !~* 'data:(image|video)'
AND mensagem !~ '([0-9][ ().+-]*){8,}' AND detalhe !~ '([0-9][ ().+-]*){8,}'
AND char_length(navegador) <= 100 AND char_length(versao_app) <= 40
AND modelo_tela ~ '^[0-9]{1,5} x [0-9]{1,5} x [0-9.]{1,8}$'
AND (loja IS NULL OR loja ~ '^[A-Za-z0-9_-]{1,32}$')
);