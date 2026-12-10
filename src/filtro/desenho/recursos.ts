import { APLIQUES, ASSETS_MARCA, MOLDURAS, type IdAplique, type IdMoldura } from "@/config/filtro";
import { prepararAdesivo } from "./apliques";

export interface CacheRecursos {
  wordmarkBranco: HTMLImageElement | null;
  wordmarkAmeixa: HTMLImageElement | null;
  rommanelBranco: HTMLImageElement | null;
  rommanelAmeixa: HTMLImageElement | null;
  reveleSeLilas: HTMLImageElement | null;
  reveleSeBranco: HTMLImageElement | null;
  moldurasPng: Record<IdMoldura, HTMLImageElement | null>;
  tilesGrao: HTMLCanvasElement[];
  fontesProntas: boolean;
  apliques: Partial<Record<IdAplique, HTMLCanvasElement>>;
}

let promessaCache: Promise<CacheRecursos> | null = null;
let cacheSincrono: CacheRecursos | null = null;

/** Só pede a imagem quando há caminho configurado. */
export function carregarPngOpcional(src: string | null): Promise<HTMLImageElement | null> {
  return src === null ? Promise.resolve(null) : carregarImagem(src);
}

function carregarImagem(src: string): Promise<HTMLImageElement | null> {
  if (typeof Image === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve(img);
      } else {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Gera 4 tiles de granulação analógica 256x256 UMA única vez.
 * No loop de desenho, apenas alternamos entre os tiles com createPattern + offset.
 */
function gerarTilesGrao(): HTMLCanvasElement[] {
  if (typeof document === "undefined") return [];
  const tamanho = 256;
  const tiles: HTMLCanvasElement[] = [];

  for (let t = 0; t < 4; t++) {
    const canvas = document.createElement("canvas");
    canvas.width = tamanho;
    canvas.height = tamanho;
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;

    const imgData = ctx.createImageData(tamanho, tamanho);
    const dados = imgData.data;
    // PRNG simples e determinístico por tile (rápido e reproduzível)
    let seed = (t + 1) * 9301 + 49297;
    for (let i = 0; i < dados.length; i += 4) {
      seed = (seed * 16807) % 2147483647;
      const v = (seed & 0xff);
      // Ruído neutro: mesmos tiles/PRNG, sem aquecimento ou mudança de cor.
      dados[i] = v;
      dados[i + 1] = v;
      dados[i + 2] = v;
      dados[i + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
    tiles.push(canvas);
  }

  return tiles;
}

/**
 * Aguarda o carregamento das fontes Urbanist, Open Sans e Anton antes de desenhar texto no canvas.
 */
export async function carregarFontesCampanha(): Promise<boolean> {
  if (typeof document === "undefined" || !("fonts" in document)) return false;
  try {
    await Promise.allSettled([
      document.fonts.load('400 24px "Urbanist"'),
      document.fonts.load('600 24px "Urbanist"'),
      document.fonts.load('700 24px "Urbanist"'),
      document.fonts.load('600 24px "Open Sans"'),
      document.fonts.load('400 48px "Anton"'),
    ]);
    await document.fonts.ready;
    return true;
  } catch {
    return false;
  }
}

export function obterRecursosSincrono(): CacheRecursos {
  if (cacheSincrono) return cacheSincrono;
  return {
    wordmarkBranco: null,
    wordmarkAmeixa: null,
    rommanelBranco: null,
    rommanelAmeixa: null,
    reveleSeLilas: null,
    reveleSeBranco: null,
    moldurasPng: {
      polaroid: null,
      filme: null,
      post: null,
      capa: null,
      livre: null,
    },
    tilesGrao: [],
    fontesProntas: false,
    apliques: {},
  };
}

/**
 * Pré-carrega fontes, PNGs de marca, PNGs opcionais de moldura e tiles de ruído uma única vez.
 */
export function carregarRecursosFiltro(): Promise<CacheRecursos> {
  if (promessaCache) return promessaCache;

  promessaCache = (async () => {
    const [
      fontesProntas,
      wordmarkBranco,
      wordmarkAmeixa,
      rommanelBranco,
      rommanelAmeixa,
      reveleSeLilas,
      reveleSeBranco,
      ...moldurasCarregadas
    ] = await Promise.all([
      carregarFontesCampanha(),
      carregarImagem(ASSETS_MARCA.wordmarkBranco),
      carregarImagem(ASSETS_MARCA.wordmarkAmeixa),
      carregarImagem(ASSETS_MARCA.rommanelBranco),
      carregarImagem(ASSETS_MARCA.rommanelAmeixa),
      carregarImagem(ASSETS_MARCA.reveleSeLilas),
      carregarImagem(ASSETS_MARCA.reveleSeBranco),
      ...MOLDURAS.map((m) => carregarPngOpcional(m.pngOpcional)),
    ]);

    const moldurasPng: Record<IdMoldura, HTMLImageElement | null> = {
      polaroid: null,
      filme: null,
      post: null,
      capa: null,
      livre: null,
    };

    MOLDURAS.forEach((m, idx) => {
      moldurasPng[m.id] = moldurasCarregadas[idx] ?? null;
    });

    cacheSincrono = {
      wordmarkBranco,
      wordmarkAmeixa,
      rommanelBranco,
      rommanelAmeixa,
      reveleSeLilas,
      reveleSeBranco,
      moldurasPng,
      tilesGrao: gerarTilesGrao(),
      fontesProntas,
      apliques: {},
    };
    await Promise.all(APLIQUES.map(async (a) => {
      const img = await carregarImagem(a.png);
      if (!img || !cacheSincrono) return;
      const adesivo = prepararAdesivo(img);
      if (adesivo) cacheSincrono.apliques[a.id] = adesivo;
    }));

    return cacheSincrono;
  })();

  return promessaCache;
}