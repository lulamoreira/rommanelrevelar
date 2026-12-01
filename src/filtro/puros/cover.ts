/**
 * Funções puras de geometria para recorte "cover" 9:16 e
 * conversão de coordenadas faciais para o espaço espelhado do vídeo.
 */

export interface RetanguloRecorte {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface RostoNormalizado {
  /** Posição X normalizada [0..1] do centro acima da testa no frame original da câmera (não espelhado). */
  x: number;
  /** Posição Y normalizada [0..1] acima da testa no frame original da câmera. */
  y: number;
  /** Largura normalizada [0..1] do rosto (ex.: têmpora a têmpora) em relação à largura do vídeo. */
  largura: number;
  /** Posição Y normalizada [0..1] do queixo, usada no fallback da palavra. */
  queixoY?: number;
  testaY?: number;
  /** FACE_OVAL ampliado 12%, no frame original; nunca suavizar estes limites. */
  limites?: RetanguloRosto;
  /** Timestamp (ms) da última detecção válida. */
  detectadoEm: number;
}

export interface RostoNoCanvas {
  /** Coordenada X em pixels no canvas (já espelhada como o vídeo). */
  x: number;
  /** Coordenada Y em pixels no canvas da âncora acima da testa. */
  y: number;
  /** Coordenada Y em pixels no canvas do queixo. */
  queixoY: number;
  /** Largura estimada do rosto em pixels no canvas. */
  larguraPx: number;
  testaY?: number;
  limites?: RetanguloRosto;
}

export interface RetanguloRosto {
  x: number;
  y: number;
  largura: number;
  altura: number;
}

/**
 * Calcula o recorte central "cover" da origem (vídeo) para preencher o destino (canvas 9:16)
 * sem distorção.
 */
export function calcularRecorteCover(
  origemLargura: number,
  origemAltura: number,
  destinoLargura: number,
  destinoAltura: number,
): RetanguloRecorte {
  if (
    origemLargura <= 0 ||
    origemAltura <= 0 ||
    destinoLargura <= 0 ||
    destinoAltura <= 0
  ) {
    return { sx: 0, sy: 0, sw: Math.max(0, origemLargura), sh: Math.max(0, origemAltura) };
  }

  const proporcaoOrigem = origemLargura / origemAltura;
  const proporcaoDestino = destinoLargura / destinoAltura;

  if (proporcaoOrigem > proporcaoDestino) {
    // Vídeo mais largo que o canvas 9:16: corta as laterais igualmente
    const sw = origemAltura * proporcaoDestino;
    const sx = (origemLargura - sw) / 2;
    return { sx, sy: 0, sw, sh: origemAltura };
  }

  // Vídeo mais alto que o canvas: corta topo e base igualmente
  const sh = origemLargura / proporcaoDestino;
  const sy = (origemAltura - sh) / 2;
  return { sx: 0, sy, sw: origemLargura, sh };
}

/**
 * Converte uma coordenada normalizada do MediaPipe (no espaço original do vídeo)
 * para o espaço em pixels do canvas onde o vídeo é desenhado em "cover" e ESPELHADO horizontalmente.
 */
export function converterRostoParaEspelhado(
  rosto: Pick<RostoNormalizado, "x" | "y" | "largura"> &
    Partial<Pick<RostoNormalizado, "queixoY" | "testaY" | "limites">>,
  videoLargura: number,
  videoAltura: number,
  canvasLargura: number,
  canvasAltura: number,
): RostoNoCanvas {
  const recorte = calcularRecorteCover(videoLargura, videoAltura, canvasLargura, canvasAltura);
  if (recorte.sw <= 0 || recorte.sh <= 0) {
    return {
      x: canvasLargura / 2,
      y: canvasAltura / 3,
      queixoY: canvasAltura * 0.58,
      larguraPx: canvasLargura * 0.4,
    };
  }

  // Coordenada no frame do vídeo (pixels)
  const videoX = rosto.x * videoLargura;
  const videoY = rosto.y * videoAltura;

  // Normaliza dentro da janela recortada (0..1)
  const relX = (videoX - recorte.sx) / recorte.sw;
  const relY = (videoY - recorte.sy) / recorte.sh;

  // Espelha horizontalmente porque o vídeo é desenhado com scale(-1, 1)
  const xEspelhado = (1 - relX) * canvasLargura;
  const yCanvas = relY * canvasAltura;
  const larguraPx = ((rosto.largura * videoLargura) / recorte.sw) * canvasLargura;
  const queixoY =
    rosto.queixoY === undefined
      ? yCanvas + larguraPx * 1.55
      : ((rosto.queixoY * videoAltura - recorte.sy) / recorte.sh) * canvasAltura;

  return {
    x: xEspelhado,
    y: yCanvas,
    queixoY,
    larguraPx: Math.max(0, larguraPx),
    ...(rosto.testaY === undefined ? {} : { testaY: ((rosto.testaY * videoAltura - recorte.sy) / recorte.sh) * canvasAltura }),
    ...(rosto.limites ? { limites: {
      x: (1 - ((rosto.limites.x + rosto.limites.largura) * videoLargura - recorte.sx) / recorte.sw) * canvasLargura,
      y: ((rosto.limites.y * videoAltura - recorte.sy) / recorte.sh) * canvasAltura,
      largura: rosto.limites.largura * videoLargura / recorte.sw * canvasLargura,
      altura: rosto.limites.altura * videoAltura / recorte.sh * canvasAltura,
    } } : {}),
  };
}