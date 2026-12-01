import { CORES, FRASES, type IdMoldura } from "@/config/filtro";
import {
  caminhoRetanguloArredondado,
  criarDegradeCampanha,
  desenharBlocoColecaoRevelar,
  desenharFaixaFilmeLateral,
  desenharImagemAjustada,
} from "./elementosMarca";
import type { CacheRecursos } from "./recursos";

function desenharIconeCoracao(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.42);
  ctx.bezierCurveTo(cx - s * 0.55, cy + s * 0.05, cx - s * 0.52, cy - s * 0.42, cx, cy - s * 0.14);
  ctx.bezierCurveTo(cx + s * 0.52, cy - s * 0.42, cx + s * 0.55, cy + s * 0.05, cx, cy + s * 0.42);
  ctx.stroke();
}

function desenharIconeBalao(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  ctx.beginPath();
  ctx.arc(cx, cy - s * 0.02, s * 0.42, 0.25 * Math.PI, 1.95 * Math.PI);
  ctx.lineTo(cx + s * 0.42, cy + s * 0.42);
  ctx.closePath();
  ctx.stroke();
}

function desenharIconeAviao(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.44, cy - s * 0.14);
  ctx.lineTo(cx + s * 0.44, cy - s * 0.36);
  ctx.lineTo(cx + s * 0.08, cy + s * 0.42);
  ctx.lineTo(cx - s * 0.06, cy + s * 0.04);
  ctx.closePath();
  ctx.stroke();
}

function desenharIconeSalvar(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.32, cy - s * 0.42);
  ctx.lineTo(cx + s * 0.32, cy - s * 0.42);
  ctx.lineTo(cx + s * 0.32, cy + s * 0.42);
  ctx.lineTo(cx, cy + s * 0.16);
  ctx.lineTo(cx - s * 0.32, cy + s * 0.42);
  ctx.closePath();
  ctx.stroke();
}

function desenharLogoRommanelOuTexto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  larguraMax: number,
  alturaMax: number,
  alinhamento: "centro" | "esquerda" | "direita",
  corTextoFallback: string,
  desfoqueSombra = 0,
) {
  ctx.save();
  if (desfoqueSombra > 0) {
    ctx.shadowColor = "rgba(78, 48, 77, 0.35)";
    ctx.shadowBlur = desfoqueSombra;
  }
  const ok = desenharImagemAjustada(ctx, img, x, y, larguraMax, alturaMax, alinhamento);
  if (!ok) {
    ctx.fillStyle = corTextoFallback;
    ctx.font = `700 ${Math.max(12, alturaMax * 0.65)}px "Urbanist", sans-serif`;
    ctx.textAlign =
      alinhamento === "centro" ? "center" : alinhamento === "direita" ? "right" : "left";
    ctx.textBaseline = "middle";
    ctx.fillText("ROMMANEL", x, y);
  }
  ctx.restore();
}

function desenharAssinaturaOuFallback(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  larguraMax: number,
  alturaMax: number,
  alinhamento: "centro" | "esquerda" | "direita",
) {
  // O manuscrito só é desenhado quando o PNG oficial está presente (não existe fonte livre equivalente).
  desenharImagemAjustada(ctx, img, x, y, larguraMax, alturaMax, alinhamento);
}

/**
 * Desenha a moldura selecionada em orientação normal (nunca espelhada).
 * Se existir um PNG 1080x1920 opcional em public/filtro/molduras/<id>.png, ele substitui o desenho por código.
 */
export function desenharMoldura(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  moldura: IdMoldura,
  recursos: CacheRecursos,
): void {
  const pngSubstituto = recursos.moldurasPng[moldura];
  if (pngSubstituto) {
    ctx.drawImage(pngSubstituto, 0, 0, w, h);
    return;
  }

  ctx.save();
  if (moldura === "polaroid") {
    // Borda prata perolada (degradê sutil #F4F4F6 → #D9DADE), base mais alta
    const margemLat = w * 0.065;
    const margemTopo = h * 0.055;
    const margemBase = h * 0.165;
    const prata = ctx.createLinearGradient(0, 0, w, h);
    prata.addColorStop(0, CORES.prataTopo);
    prata.addColorStop(1, CORES.prataBase);

    ctx.fillStyle = prata;
    // Regra evenodd para recortar a janela da foto preservando a foto já desenhada por baixo
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.rect(margemLat, margemTopo, w - margemLat * 2, h - margemTopo - margemBase);
    ctx.fill("evenodd");

    // Filete interno sutil na moldura da foto
    ctx.strokeStyle = "rgba(78, 48, 77, 0.14)";
    ctx.lineWidth = Math.max(1.5, w * 0.0025);
    ctx.strokeRect(margemLat, margemTopo, w - margemLat * 2, h - margemTopo - margemBase);

    // Logo 40% maior com sombra ameixa suave (8 px em 1080) para contraste sobre fundos claros
    desenharLogoRommanelOuTexto(
      ctx,
      recursos.rommanelBranco,
      margemLat + w * 0.04,
      margemTopo + h * 0.032,
      w * 0.35,
      h * 0.0476,
      "esquerda",
      CORES.branco,
      w * (8 / 1080),
    );

    // Assinatura revele-se_lilas.png à direita na base mais alta
    desenharAssinaturaOuFallback(
      ctx,
      recursos.reveleSeLilas,
      w - margemLat - w * 0.02,
      h - margemBase * 0.48,
      w * 0.44,
      margemBase * 0.56,
      "direita",
    );
  } else if (moldura === "filme") {
    // TiraFilme nas duas laterais + faixa inferior no degradê com bloco "Coleção / REVELAR" e rommanel_logo_branco
    const faixaLat = w * 0.095;
    const faixaTopo = h * 0.038;
    const faixaBase = h * 0.175;
    const janelaX = faixaLat;
    const janelaY = faixaTopo;
    const janelaW = w - faixaLat * 2;
    const janelaH = h - faixaTopo - faixaBase;
    const raio = w * 0.032;

    // Máscara externa ameixa envolvendo a janela de cantos arredondados
    ctx.fillStyle = CORES.ameixa;
    ctx.beginPath();
    ctx.rect(0, 0, w, h - faixaBase);
    caminhoRetanguloArredondado(ctx, janelaX, janelaY, janelaW, janelaH, raio, false);
    ctx.fill("evenodd");

    // Furos da tira nas duas laterais
    desenharFaixaFilmeLateral(ctx, 0, 0, faixaLat, h - faixaBase, h);
    desenharFaixaFilmeLateral(ctx, w - faixaLat, 0, faixaLat, h - faixaBase, h);

    // Faixa inferior no degradê oficial da campanha
    ctx.fillStyle = criarDegradeCampanha(ctx, 0, h);
    ctx.fillRect(0, h - faixaBase, w, faixaBase);

    // Bloco "Coleção / REVELAR" à esquerda/centro e logo Rommanel branco na base
    desenharBlocoColecaoRevelar(ctx, w * 0.5, h - faixaBase + faixaBase * 0.1, w * 0.42, recursos);
    desenharLogoRommanelOuTexto(
      ctx,
      recursos.rommanelBranco,
      w * 0.5,
      h - faixaBase * 0.16,
      w * 0.28,
      h * 0.028,
      "centro",
      CORES.branco,
    );
  } else if (moldura === "post") {
    // Moldura "instagramável" da campanha sobre o degradê
    const topoH = h * 0.115;
    const baseH = h * 0.145;
    const padLat = w * 0.045;
    const fotoW = w - padLat * 2;
    const fotoH = h - topoH - baseH;
    const raio = w * 0.025;

    ctx.fillStyle = criarDegradeCampanha(ctx, 0, h);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    caminhoRetanguloArredondado(ctx, padLat, topoH, fotoW, fotoH, raio, false);
    ctx.fill("evenodd");

    // Cabeçalho: avatar redondo ameixa escuro com logo branco + "rommanel" + selo verificado azul
    const avatarR = w * 0.042;
    const avatarCx = padLat + avatarR;
    const avatarCy = topoH * 0.56;
    ctx.fillStyle = CORES.ameixaEscura;
    ctx.beginPath();
    ctx.arc(avatarCx, avatarCy, avatarR, 0, Math.PI * 2);
    ctx.fill();

    desenharLogoRommanelOuTexto(
      ctx,
      recursos.rommanelBranco,
      avatarCx,
      avatarCy,
      avatarR * 1.45,
      avatarR * 0.85,
      "centro",
      CORES.branco,
    );

    const nomeX = avatarCx + avatarR + w * 0.028;
    const tamNome = w * 0.04;
    ctx.font = `700 ${tamNome}px "Urbanist", sans-serif`;
    ctx.fillStyle = CORES.branco;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(FRASES.perfilPost, nomeX, avatarCy);

    // Selo de verificado azul
    const largNome = ctx.measureText(FRASES.perfilPost).width;
    const seloCx = nomeX + largNome + w * 0.032;
    const seloR = w * 0.018;
    ctx.fillStyle = CORES.verificadoAzul;
    ctx.beginPath();
    ctx.arc(seloCx, avatarCy, seloR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = CORES.branco;
    ctx.lineWidth = Math.max(1.8, w * 0.004);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(seloCx - seloR * 0.42, avatarCy);
    ctx.lineTo(seloCx - seloR * 0.08, avatarCy + seloR * 0.35);
    ctx.lineTo(seloCx + seloR * 0.46, avatarCy - seloR * 0.32);
    ctx.stroke();

    // Rodapé: ícones em linha branca (coração, balão, enviar e à direita salvar)
    const iconesY = topoH + fotoH + baseH * 0.3;
    const tamIcone = w * 0.056;
    ctx.strokeStyle = CORES.branco;
    ctx.lineWidth = Math.max(2.2, w * 0.0045);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    desenharIconeCoracao(ctx, padLat + tamIcone * 0.6, iconesY, tamIcone);
    desenharIconeBalao(ctx, padLat + tamIcone * 2.1, iconesY, tamIcone);
    desenharIconeAviao(ctx, padLat + tamIcone * 3.6, iconesY, tamIcone);
    desenharIconeSalvar(ctx, w - padLat - tamIcone * 0.55, iconesY, tamIcone);

    // Assinatura revele-se_lilas.png no canto inferior direito
    desenharAssinaturaOuFallback(
      ctx,
      recursos.reveleSeLilas,
      w - padLat,
      h - baseH * 0.25,
      w * 0.36,
      baseH * 0.38,
      "direita",
    );
  } else if (moldura === "capa") {
    // Capa de revista: foto sangrando a tela inteira, degradê lilás esfumado no topo + bloco grande,
    // frase em Urbanist na base sobre véu rosado + logo Rommanel branco
    const gradTopo = ctx.createLinearGradient(0, 0, 0, h * 0.32);
    gradTopo.addColorStop(0, "rgba(172, 144, 181, 0.88)");
    gradTopo.addColorStop(0.55, "rgba(172, 144, 181, 0.42)");
    gradTopo.addColorStop(1, "rgba(172, 144, 181, 0)");
    ctx.fillStyle = gradTopo;
    ctx.fillRect(0, 0, w, h * 0.32);

    desenharBlocoColecaoRevelar(ctx, w * 0.5, h * 0.048, w * 0.68, recursos);

    // Véu rosado na base
    const gradBase = ctx.createLinearGradient(0, h * 0.72, 0, h);
    gradBase.addColorStop(0, "rgba(235, 180, 194, 0)");
    gradBase.addColorStop(0.5, "rgba(206, 163, 188, 0.52)");
    gradBase.addColorStop(1, "rgba(123, 85, 124, 0.86)");
    ctx.fillStyle = gradBase;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);

    // Frase da campanha em 2 linhas legíveis
    const tamFrase = w * 0.042;
    ctx.font = `600 ${tamFrase}px "Urbanist", sans-serif`;
    ctx.fillStyle = CORES.branco;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(78, 48, 77, 0.45)";
    ctx.shadowBlur = 10;
    ctx.fillText("A vida tem mais brilho quando", w * 0.5, h * 0.855);
    ctx.fillText("a gente se permite viver.", w * 0.5, h * 0.855 + tamFrase * 1.28);

    desenharLogoRommanelOuTexto(
      ctx,
      recursos.rommanelBranco,
      w * 0.5,
      h * 0.945,
      w * 0.3,
      h * 0.032,
      "centro",
      CORES.branco,
    );
  } else if (moldura === "livre") {
    // Mesma ampliação e sombra da Polaroid para preservar a leitura sobre qualquer foto
    desenharLogoRommanelOuTexto(
      ctx,
      recursos.rommanelBranco,
      w - w * 0.06,
      h - h * 0.045,
      w * 0.364,
      h * 0.0476,
      "direita",
      CORES.branco,
      w * (8 / 1080),
    );
  }
  ctx.restore();
}