# Rommanelrevelar

Crie um app web mobile-first chamado "Filtro REVELAR", ativação de loja da campanha "Coleção REVELAR" da Rommanel (joias). A cliente lê um QR code no display da loja, abre no navegador do celular (sem instalar nada), aponta a câmera frontal para si, experimenta elementos gráficos da campanha (molduras fotográficas, efeitos de luz, flashes, granulação analógica e palavras de estilo) e, no final, gera uma FOTO ou um VÍDEO para compartilhar. Não há backend nem login: tudo roda no celular, nenhuma imagem sai do aparelho. Não use Supabase/Lovable Cloud.

CONCEITO DA CAMPANHA (guia de tom e de visual)
"A campanha Revelar celebra a liberdade de viver o presente, expressar a própria identidade e descobrir novas possibilidades. Inspirada pela fotografia, dança e moda, traduz a diversidade da mulher contemporânea em uma estética que combina naturalidade, atitude e sofisticação, valorizando cada momento e as diferentes versões de si mesma."
Assinaturas: "Revele-se" · "A vida tem mais brilho quando a gente se permite viver." · "Há muitas formas de se expressar. Mas a mais bonita delas é REVELAR quem somos." · "Revele o que faz você ser única."
O universo visual é fotografia analógica: polaroid, tira de filme 35 mm, câmeras retrô, luz natural quente e pele rosada. Elegante e feminino, nunca infantil nem com cara de "app de efeitos".

ARQUIVOS DE MARCA ANEXADOS (salve em public/filtro/marca/ com estes nomes, PNG transparente)
- revelar_wordmark_branco.png / revelar_wordmark_ameixa.png: logo "REVELAR" (letra condensada pesada). Use SEMPRE a imagem, nunca redigite com fonte.
- rommanel_logo_branco.png / rommanel_logo_ameixa.png: logo Rommanel com a borboleta.
- revele-se_lilas.png / revele-se_branco.png: assinatura manuscrita "Revele-se".

CORES (tokens no CSS e duplicadas num config para o canvas)
- Degradê da campanha (vertical, de cima para baixo): lilás #AC90B5 → malva #CEA3BC → rosa #EBB4C2. É o fundo de todas as telas.
- Ameixa (tira de filme, botões, base): #7B557C
- Ameixa escuro (textos sobre fundo claro, avatar): #4E304D
- Lilás da assinatura: #7A547B
- Branco #FFFFFF; prata perolado da polaroid (degradê sutil) #F4F4F6 → #D9DADE
- Furos da tira de filme: semitransparentes, mostrando o degradê lilás/rosa por baixo.

TIPOGRAFIA (instale via npm @fontsource, nunca @import de URL remota)
- Textos e interface: "Urbanist" (400, 600, 700); substitui a Visby CF da campanha.
- "Coleção" (pequeno, acima do wordmark): "Open Sans" 600.
- Palavras de estilo grandes: "Anton" (condensada pesada, combina com o wordmark), em caixa alta.
- Manuscrito: só a imagem revele-se_*.png (não existe fonte livre equivalente).

ELEMENTOS GRÁFICOS REUTILIZÁVEIS (desenhados por código, em escala, nítidos em 1080x1920)
- TiraFilme: faixa ameixa #7B557C com furos retangulares de cantos arredondados em coluna, em uma ou nas duas laterais, envolvendo uma janela de cantos arredondados.
- Bloco "Coleção / REVELAR": "Coleção" em Open Sans 600 branco + wordmark branco logo abaixo, centralizados.
- Borboleta: recorte da borboleta do logo Rommanel, usada como pequeno ícone/brilho.

TELAS
1) Abertura (igual ao display da loja): fundo degradê com TiraFilme nas duas laterais; bloco "Coleção / REVELAR" em branco; "Revele o que faz você ser única." (Urbanist 700, branco); "Experimente o nosso filtro e celebre cada forma de ser você." (Urbanist 400); botão grande arredondado ameixa #7B557C "Aponte a câmera e descubra"; rommanel_logo_branco no rodapé; nota pequena "Sua imagem é processada só no seu celular".
2) Navegador de app: se o userAgent indicar navegador interno (Instagram, FBAN, FBAV, Line/, "; wv)"), mostre no mesmo visual uma instrução para abrir no Safari/Chrome (menu ••• > Abrir no navegador), porque a câmera costuma falhar ali.
3) Câmera (tela cheia 9:16): preview ao vivo com os efeitos; barra inferior com as abas de efeitos (chips brancos translúcidos com texto ameixa e o ativo preenchido em ameixa com texto branco; alvos ≥ 44px); botão de disparo redondo branco com anel ameixa (toque = foto) e botão "Vídeo" ao lado (até 10 s, com anel de progresso no degradê da campanha e toque para parar).
4) Resultado: fundo degradê, a peça final levemente inclinada (-2°) com sombra suave, como uma foto apoiada na mesa; botões "Compartilhar" (ameixa, principal), "Baixar" e "Tirar outra" (contorno branco); "A vida tem mais brilho quando a gente se permite viver." pequeno no rodapé.
5) Erros de câmera no mesmo visual: permissão negada (instrução curta para iPhone e Android + "Tentar de novo") e câmera indisponível.
- Leia ?loja=CODIGO da URL (só letras, números, - e _, máx. 32) e guarde em sessionStorage. Por enquanto só guarda.

EFEITOS (todos combináveis; o app já abre no preset "Revelar": moldura Polaroid + luz Dourada + grão Leve + Palavra ligada)
1) MOLDURA (a saída é sempre 9:16):
   a. Polaroid: borda prata perolada (degradê sutil, como os banners de vitrine), base mais alta com revele-se_lilas.png à direita, rommanel_logo_branco pequeno no canto superior esquerdo sobre a foto.
   b. Filme: foto com cantos arredondados dentro de TiraFilme nas duas laterais; faixa inferior no degradê com o bloco "Coleção / REVELAR" e rommanel_logo_branco.
   c. Post: moldura "instagramável" da campanha. Fundo degradê; no topo, avatar redondo ameixa #4E304D com o logo branco + "rommanel" em branco + selo de verificado azul; foto no meio; embaixo, ícones em linha branca (coração, balão, enviar e, à direita, salvar) e revele-se_lilas.png no canto inferior direito.
   d. Capa: capa de revista. Foto sangrando a tela inteira, degradê lilás esfumado no topo com o bloco "Coleção / REVELAR" grande, "A vida tem mais brilho quando a gente se permite viver." em Urbanist na base sobre véu rosado, logo Rommanel branco.
   e. Livre: só a foto com os efeitos + rommanel_logo_branco pequeno no canto inferior.
   Cada moldura aceita um PNG opcional 1080x1920 com miolo transparente em public/filtro/molduras/<id>.png; se existir, ele substitui o desenho, para a agência poder trocar pela arte final.
2) LUZ (sempre na paleta da campanha, movimento lento):
   - Dourada: luz de fim de tarde entrando de lado, quente e suave (como as fotos da campanha).
   - Rosa: vazamento de luz rosa/malva (#EBB4C2/#CEA3BC) pelo canto, estilo filme velado.
   - Brilho de joia: brilhos de 4 pontas brancos/champagne cintilando aleatoriamente e, de vez em quando, uma pequena borboleta luminosa.
   - Nenhuma.
   Use gradientes com globalCompositeOperation "screen"/"lighter".
3) FLASH: Desligado / Flashes. Estouros de luz estilo paparazzi em pontos aleatórios a cada 1,5–3 s (bloom branco quente que some em ~250 ms). Toda foto tirada também dispara um flash branco de tela e um "clique" visual de obturador.
4) GRÃO: Desligado / Leve / Forte. Granulação de filme + vinheta suave + tom rosado-quente leve (pele com blush, como a campanha).
5) PALAVRA ("Revele seu estilo"): acima da cabeça, um rótulo pequeno "sua versão" (Urbanist 600, branco) e, embaixo, uma roleta com palavras em Anton branco com sombra suave ameixa. A roleta gira rápido, desacelera e para numa palavra sorteada (~2,5 s); ao parar, brilhos de 4 pontas aparecem em volta. Palavras: AUTÊNTICA, LIVRE, OUSADA, ROMÂNTICA, SOFISTICADA, NATURAL, MARCANTE, ILUMINADA, ÚNICA, ELEGANTE, MODERNA, DELICADA. Tem os botões "Sortear de novo" e chips para escolher a palavra.
   - Posicionamento: MediaPipe FaceLandmarker (@mediapipe/tasks-vision em versão FIXA, URLs do modelo e do wasm fixas no config), carregado sob demanda só com a Palavra ligada. Tente delegate GPU e caia para CPU se falhar. Âncora acima da testa; tamanho proporcional à largura do rosto, com mín./máx.; movimento suavizado (One Euro ou lerp). Detecção a ~15 fps, desenho a 30 fps.
   - Sem rosto por mais de 1 s, ou se o modelo falhar: a palavra fica fixa no terço superior, centralizada. O filtro nunca trava por causa do modelo.

ARQUITETURA DE DESENHO (regras obrigatórias)
- O que a cliente vê é EXATAMENTE o arquivo final. Crie UMA função pura desenharQuadro(ctx, largura, altura, estadoDosEfeitos, tempo, rosto) que desenha, em ordem: vídeo da câmera em "cover" (corte central 9:16) ESPELHADO só nessa camada (transform do ctx), depois luz, flashes, grão, palavra e moldura em orientação normal (textos e logos sempre legíveis). As coordenadas do rosto são convertidas para o mesmo espaço espelhado do vídeo.
- O preview, a foto e o vídeo chamam essa mesma função. NÃO espelhe o canvas com CSS (inverteria logos e textos e o arquivo final divergiria do preview).
- Preview: canvas limitado a 720x1280. Foto: redesenhe um quadro em 1080x1920 e exporte JPEG qualidade 0,92. Vídeo: canvas próprio 720x1280 (dimensões pares), captureStream(30) + MediaRecorder, mime na ordem "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm" (o primeiro suportado). Sem áudio (não pedir microfone). Toques < 400 ms no gravar são ignorados. Sem MediaRecorder ou captureStream, esconda o botão Vídeo.
- NÃO use ctx.filter (não é confiável no Safari iOS). Tons e vinheta são feitos com preenchimentos e globalCompositeOperation ("soft-light", "overlay", "multiply", "screen").
- Grão: gere 4 tiles de ruído 256x256 UMA vez e alterne entre eles por quadro com offset aleatório (createPattern). Nunca use getImageData/putImageData por quadro.
- Antes de desenhar texto no canvas, aguarde document.fonts.load de Urbanist, Open Sans e Anton (senão a primeira captura sai com fonte padrão). Pré-carregue os PNGs de marca/moldura uma vez e mantenha em cache; se algum falhar, desenhe sem ele, nunca quebre a captura.
- Pause o loop quando a aba ficar oculta; se estiver gravando, finalize a gravação.

CÂMERA (comportamento no iPhone)
- getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }); <video> com playsInline, muted e autoPlay.
- UMA única stream por visita, reaproveitada em "Tirar outra" (no iOS, pedir de novo faz o aviso de permissão voltar). Desligue as tracks em pagehide, após 30 s em segundo plano e após 3 min parado no resultado. Se a track terminar (o iOS mata a câmera em segundo plano), reconecte ao voltar, sem perder os efeitos escolhidos.

RESULTADO E COMPARTILHAMENTO
- Compartilhar: navigator.share com o arquivo (verifique canShare({files})), texto "Revele-se ✨ #ColecaoRevelar @rommanel"; AbortError = cancelou, não faça nada; sem suporte = baixar.
- Baixar: link de download; no iOS, para imagem, abra uma aba com a imagem e "Toque e segure na imagem para salvar".
- Nome do arquivo: revelar-AAAA-MM-DD-HHMMSS.jpg / .mp4 / .webm.

CONFIGURAÇÃO EDITÁVEL
Centralize em src/config/filtro.ts: cores, frases, palavras, molduras (id, nome, png opcional), luzes, preset inicial, duração máxima do vídeo, fps de desenho/detecção e URLs do MediaPipe, com comentários explicando cada campo.

QUALIDADE
- Mobile-first (iPhone e Android, retrato), safe-area insets, rótulos acessíveis nos botões, sem rolagem horizontal, contraste legível do texto branco sobre o degradê.
- Testes (vitest) das funções puras: corte cover 9:16, conversão da coordenada do rosto para o espaço espelhado, roleta terminando na palavra sorteada, escolha do mime de vídeo, detecção de navegador de app, leitura do ?loja= e nome do arquivo.

ANDROID: teste também no Chrome e no Samsung Internet do Android. Se o aparelho só conseguir gravar vídeo em WebM, esconda o botão "Vídeo" e deixe só a foto (o Stories do Instagram pode recusar WebM).

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://rommanelrevelar.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/6930122b-c22e-4b05-947c-baddfce2bcac).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
