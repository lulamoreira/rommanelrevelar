# Ajustes do Filtro REVELAR

# Proteção da versão comercial
- [x] Aplicar trava de dono confirmado no banco sem mudar a versão SC ou permissões existentes.
- [x] Preservar versão atual no salvamento dos demais admins e ocultar o seletor.
- [x] Validar 245 testes, painel autenticado sem seletor, salvamento/releitura de recurso e recusa 42501 de troca direta.

- [x] Redesenhar controles escuros com miniaturas ao vivo e categorias centralizadas.
- [x] Implementar disparo único com toque, QuickTake, cancelamento e dica por visita.
- [x] Corrigir âncora e impedir interseção da palavra com FACE_OVAL ampliado.
- [x] Validar testes e fluxo de foto/vídeo em câmera simulada, incluindo 360px.

- [x] Criar área segura da palavra por moldura, com redução a 70%, fallback abaixo do queixo e suavização.
- [x] Manter uma única instância do FaceLandmarker por visita e fechá-la somente no pagehide.
- [x] Ampliar e aplicar sombra ameixa aos logos das molduras Polaroid e Livre.
- [x] Intensificar luzes Dourada e Rosa e os flashes, sem alterar Brilho de joia.
- [x] Exibir a prévia 9:16 inteira acima dos controles, sem alterar os arquivos finais.
- [x] Preservar a palavra em “Tirar outra”; sortear apenas explicitamente ou ao religar a Palavra.
- [x] Rodar testes, verificar a prévia e revisar os seis ajustes.

# Adesivos e cadastro opcional

- [x] Integrar três PNGs, categoria Aplique, desenho, gestos e colisões.
- [x] Criar cadastros seguros com consentimento e duplicidade diária.
- [x] Adicionar folha de cadastro opcional no resultado.
- [x] Criar painel admin com login mágico, filtros, paginação, totais, CSV e exclusão.
- [x] Configurar primeiro administrador: lula1973@gmail.com.
- [x] Verificar cadastro real, isolamento, painel autenticado e capturas com adesivos.

# Painel de controle do Filtro REVELAR

- [x] Criar tabelas configuracoes, configuracoes_historico, lojas, eventos e função SQL metricas.
- [x] Criar camada pura de configuração dinâmica (merge padrão > geral > loja) e serviço de métricas em lote.
- [x] Integrar busca de config (timeout 2s, fallback seguro) e disparo de eventos no app da cliente.
- [x] Construir abas Configurações, Lojas (com QR Code PNG/SVG), Resultados (gráfico e rankings) e Diagnóstico no /admin.
- [x] Validar testes unitários, banco, fluxo da cliente e todas as abas do /admin.

# Topo e retorno da câmera
- [x] Separar barra superior da prévia, adicionar Início/Câmera e rótulo Sortear.
- [x] Integrar telas e cadastro ao histórico, cancelar capturas ao sair e reter câmera por 60 s na Abertura.
- [x] Testar navegação, cancelamento, temporização e ausência de botões sobre a prévia em celular e desktop.

# Salvar sem sair do app
- [x] Unificar compartilhamento de arquivos, download na mesma aba e sobreposição de último recurso.
- [x] Adicionar Salvar e saídas Câmera/Início no Resultado e nos links do quiosque.
- [x] Testar envio síncrono, cancelamento, alternativas, histórico e ausência de novas abas.
- [ ] Validar o menu nativo no Safari/Chrome do iPhone e Chrome Android — requer aparelhos físicos, indisponíveis neste ambiente.

# Efeitos iniciais
- [x] Definir padrão Filme, nenhum aplique, Brilho de joia, grão/palavra/Flashes desligados, Foto e timer desligado.
- [x] Acrescentar efeitos_iniciais à configuração geral e aos ajustes por loja, com validação e controles no painel.
- [x] Preservar escolhas na visita e restaurar os efeitos configurados a cada descanso do quiosque; testar os fluxos.

# Correções de segurança e falhas
- [x] Atualizar início para Filme, Nenhum, Brilho de joia, grão/palavra/flash desligados, Foto e timer desligado.
- [x] Isolar autoria da configuração no histórico privado e restringir envio do quiosque.
- [ ] Remover fisicamente as colunas legadas de autoria — bloqueado pela permissão de exclusão; valores apagados, leitura negada e novos valores forçados a NULL.
- [x] Registrar até 10 falhas únicas por visita, sanitizadas, com recuperação e aba Erros/diagnóstico.
- [x] Blindar QuickTake com captura de ponteiro defensiva, alternativa no document e parada em aba oculta.
- [x] Validar banco, configuração salva/relida, envio anônimo seguro, aba Erros, testes automatizados e foto/vídeo com ponteiro inativo.

# Navegadores dentro de apps
- [x] Detectar WebViews iOS/Android e apps conhecidos sem bloquear navegadores normais.
- [x] Orientar abertura externa, copiar link com loja e tentar câmera com retorno seguro.
- [x] Impedir download/blob externo nos apps e orientar vídeo; registrar identificação e evento.
- [x] Validar testes e fluxo de câmera, falha, copiar link e salvar no navegador simulado.
- [ ] Validar menu externo e salvar por pressão no WhatsApp/Safari/Chrome reais — requer aparelhos físicos.

# Carrossel no disparo e Revele-se
- [x] Integrar bolinhas ao vivo, encaixe central, nome e QuickTake com cancelamento por movimento.
- [x] Adicionar sorteio Revele-se cancelável, contagem, foto/Cabine e persistência na visita.
- [x] Integrar configuração geral/loja e evento anônimo revele_se.
- [x] Testar regras, câmera, cancelamento, configurações e captura em telas móveis.

# Avisos de pose
- [x] Adicionar dicas por palavra e campo opcional no editor administrativo.
- [x] Unificar aviso de 1,2 s, contagem, pulsos e cancelamento em Revele-se, timer e Cabine.
- [x] Validar dicas, tempos, cancelamentos, captura e edição/releitura no admin.

# Grão fixo suave
- [x] Remover categoria, opções e ajuste administrativo de grão; ignorar valores legados.
- [x] Aplicar textura neutra fixa a 25% do antigo Leve no pipeline compartilhado.
- [x] Remover sorteio de grão e preservar combinações distintas; conferir métricas.
- [x] Validar 170 testes, foto/Revele-se em 393 e 360 px e comparação visual: diferença média <1 nível RGB, sem mudança perceptível de cor.

# Ordem das luzes
- [x] Unificar listas em Nenhuma, Brilho de joia, Dourada, Rosa sem mudar padrão ou opções do sorteio.
- [x] Validar 173 testes e segunda bolinha centralizada em 393 e 360 px, com Nenhuma à esquerda e trocas funcionando.

# Câmera durante a visita
- [x] Remover desligamentos na Abertura, Resultado e descanso do quiosque; manter pausa de desenho/detecção.
- [x] Desligar somente em pagehide ou após mais de 2 minutos oculto, exceto quiosque.
- [x] Reutilizar stream live, proteger aberturas concorrentes e recuperar interrupção do iOS uma única vez.
- [x] Acrescentar orientações de permissão Safari/Chrome iPhone; validar 190 testes e fluxos de retenção, recuperação e quiosque em câmera simulada.
- [ ] Confirmar ausência de novo aviso de permissão no Safari/Chrome do iPhone — requer aparelho físico, indisponível neste ambiente.

# Contagem de pose mais calma
- [x] Ampliar o aviso para 3 s configuráveis, com progresso, opção de pular e configurações gerais/por loja.
- [x] Suavizar contagem, sorteio sem giro de luz, selo Sorteado, flashes e intervalo entre poses da Cabine.
- [x] Atualizar testes e validar Revele-se e Cabine em 393/360 px, toque para pular, movimento reduzido e campos do admin.

# Versões do filtro, lojas simplificadas e salvar no desktop
- [x] Versão no ar (Light/SC/Completa) com prioridade sobre config/loja, bloqueio no banco e aviso de privacidade simples.
- [x] QR único da campanha, loja escolhida no cadastro, código automático e importação com prévia.
- [x] Salvar no desktop com "Salvar como" ou download com dica; testes Vitest (238 aprovados).
- [ ] Conferir no navegador real cada versão e o "Salvar como" no Chrome/Safari do Mac.
