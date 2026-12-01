# Filtro REVELAR — plano

App web mobile-first, 100% no celular, sem backend. Câmera frontal com molduras, luz, flash, grão e palavra de estilo; gera foto (JPEG) ou vídeo (MP4) para compartilhar.

## Atenção: arquivos de marca
Os 6 PNGs citados não chegaram nesta conversa. Vou criar o app carregando-os de `public/filtro/marca/` com fallback (desenho sem o logo, nunca quebra). Assim que você anexar, eles entram com os nomes exatos. A borboleta usada como brilho será recortada do `rommanel_logo_branco.png`; até lá, uma borboleta vetorial simples.

## Telas (rota única `/`, máquina de estados)
1. Abertura — degradê, TiraFilme nas laterais, bloco "Coleção / REVELAR", frases, botão "Aponte a câmera e descubra", logo no rodapé, nota de privacidade.
2. Navegador de app — instrução "menu ••• > Abrir no navegador" (Instagram, FBAN, FBAV, Line/, "; wv)").
3. Câmera 9:16 — preview em canvas, abas de efeitos (chips), disparo foto, botão Vídeo (até 10 s, anel de progresso em degradê, toque para parar, toques < 400 ms ignorados).
4. Resultado — peça inclinada -2° com sombra, Compartilhar / Baixar / Tirar outra, frase no rodapé.
5. Erros — permissão negada (passos iPhone/Android + "Tentar de novo") e câmera indisponível.
- `?loja=` validado (`[A-Za-z0-9_-]{1,32}`) e guardado em sessionStorage.

## Efeitos (preset inicial "Revelar": Polaroid + Dourada + grão Leve + Palavra)
- Molduras: Polaroid, Filme, Post, Capa, Livre; cada uma substituível por `public/filtro/molduras/<id>.png` (1080x1920).
- Luz: Dourada, Rosa, Brilho de joia, Nenhuma (screen/lighter).
- Flash: Desligado / Flashes a cada 1,5–3 s (~250 ms) + flash e obturador em toda foto.
- Grão: Desligado / Leve / Forte, com vinheta e tom rosado.
- Palavra: "sua versão" + roleta Anton (~2,5 s, desacelera, para na sorteada, brilhos), "Sortear de novo" e chips de escolha. Posição por MediaPipe FaceLandmarker (sob demanda, GPU→CPU), suavização One Euro, detecção ~15 fps; sem rosto > 1 s ou falha do modelo → terço superior centralizado.

## Decisão sobre vídeo
Seguindo seu pedido do Android: a ordem de mime é a pedida, mas o botão Vídeo só aparece se o suportado for MP4. Sem MP4 (ou sem MediaRecorder/captureStream), só foto.

## Detalhes técnicos
- Estrutura:
```text
src/config/filtro.ts        cores, frases, palavras, molduras, luzes, preset, fps, URLs MediaPipe fixas
src/filtro/desenho/         desenharQuadro (pura) + camadas: video, luz, flash, grao, palavra, moldura, tiraFilme, blocoRevelar
src/filtro/puros/           cover, espelharRosto, roleta, mime, navegadorApp, loja, nomeArquivo, oneEuro
src/filtro/camera/          stream única, reconexão, desligamento (pagehide, 30 s oculto, 3 min no resultado)
src/filtro/rosto/           carregamento lazy do FaceLandmarker
src/filtro/captura/         foto 1080x1920 JPEG 0,92; vídeo 720x1280 captureStream(30)+MediaRecorder sem áudio
src/filtro/compartilhar.ts  share com canShare({files}), AbortError ignorado, download / aba iOS
src/components/filtro/      telas e controles (≤150 linhas cada)
```
- `desenharQuadro(ctx, w, h, efeitos, t, rosto)`: vídeo cover espelhado só via transform do ctx; demais camadas em orientação normal. Preview ≤720x1280, foto e vídeo usam a mesma função. Sem espelho por CSS, sem `ctx.filter`, sem getImageData por quadro (4 tiles de ruído 256² gerados uma vez, createPattern com offset).
- `document.fonts.load` de Urbanist/Open Sans/Anton antes de desenhar texto; PNGs pré-carregados em cache com fallback.
- Loop em requestAnimationFrame limitado a 30 fps; pausa com aba oculta e encerra gravação.
- Dependências: `@fontsource/urbanist`, `@fontsource/open-sans`, `@fontsource/anton`, `@mediapipe/tasks-vision` em versão fixa. Código browser-only isolado do SSR (import dinâmico no cliente).
- Tokens de cor no `styles.css` (oklch) e duplicados em hex no config para o canvas; safe-area insets; rótulos acessíveis; alvos ≥ 44 px.
- Testes vitest: cover 9:16, conversão do rosto espelhado, roleta termina na palavra sorteada, escolha de mime (incl. "só WebM → sem vídeo"), navegador de app, `?loja=`, nome `revelar-AAAA-MM-DD-HHMMSS.ext`.
- Head: título e descrição da campanha em pt-BR, `lang="pt-BR"`.
- Teste real em iPhone Safari, Chrome Android e Samsung Internet fica com vocês (o ambiente aqui não tem câmera); valido o restante com navegador headless e câmera simulada.
