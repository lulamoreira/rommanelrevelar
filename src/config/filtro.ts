// Fixed filter images are bundled so they get hashed names and 1-year caching.
import apliquePolaroid from "@/assets/filtro/apliques/camera_polaroid.png";
import apliqueInstax from "@/assets/filtro/apliques/camera_instax.png";
import apliqueBicamera from "@/assets/filtro/apliques/camera_bicamera.png";
import marcaWordmarkBranco from "@/assets/filtro/marca/revelar_wordmark_branco.png";
import marcaWordmarkAmeixa from "@/assets/filtro/marca/revelar_wordmark_ameixa.png";
import marcaRommanelBranco from "@/assets/filtro/marca/rommanel_logo_branco.png";
import marcaRommanelAmeixa from "@/assets/filtro/marca/rommanel_logo_ameixa.png";
import marcaReveleSeLilas from "@/assets/filtro/marca/revele-se_lilas.png";
import marcaReveleSeBranco from "@/assets/filtro/marca/revele-se_branco.png";
/**
 * Configuração centralizada do Filtro REVELAR (Coleção REVELAR — Rommanel).
 * Edite este arquivo para ajustar cores, frases, palavras da roleta,
 * molduras (incluindo PNGs finais 1080x1920), luzes, preset inicial,
 * tempos de gravação e URLs do MediaPipe.
 */

export type IdMoldura = "polaroid" | "filme" | "post" | "capa" | "livre";
export type IdLuz = "dourada" | "rosa" | "brilho" | "nenhuma";
export type IdAplique = "nenhum" | "polaroid" | "instax" | "bicamera";
export interface TransformacaoAplique { x: number; y: number; largura: number; rotacao: number }
export const APLIQUES = [
  { id: "polaroid", nome: "Polaroid", png: apliquePolaroid, proporcao: 1920 / 1586 },
  { id: "instax", nome: "Instax", png: apliqueInstax, proporcao: 1835 / 1920 },
  { id: "bicamera", nome: "Bicâmera", png: apliqueBicamera, proporcao: 1242 / 1920 },
] as const;
export const PADROES_APLIQUE: Record<IdMoldura, TransformacaoAplique> = {
  polaroid: { x: 0.23, y: 0.82, largura: 0.28, rotacao: -8 },
  filme: { x: 0.82, y: 0.77, largura: 0.28, rotacao: 7 },
  post: { x: 0.23, y: 0.81, largura: 0.28, rotacao: -6 },
  capa: { x: 0.81, y: 0.62, largura: 0.28, rotacao: 9 },
  livre: { x: 0.22, y: 0.82, largura: 0.28, rotacao: -8 },
};
/** Cadastro opcional: atualize a versão ao alterar a política, a função registrar_cadastro e a política de envio. */
export const VERSAO_TERMO = "politica-revelar-2026-12-08-v1";
export const ROTA_POLITICA_PRIVACIDADE = "/privacidade";

export interface AreaSeguraPalavra {
  /** Todas as medidas são normalizadas (0..1) em relação ao canvas 9:16. */
  x: number;
  y: number;
  largura: number;
  altura: number;
}

export interface ConfigMoldura {
  /** Identificador único da moldura. */
  id: IdMoldura;
  /** Nome exibido nos botões de seleção. */
  nome: string;
  /** Caminho opcional para arte final 1080x1920 em PNG transparente (substitui o desenho por código se existir). */
  pngOpcional: string;
  /** Janela útil da foto sem logos, cabeçalhos, blocos de campanha e frases. */
  areaSeguraPalavra: AreaSeguraPalavra;
}

export interface ConfigLuz {
  id: IdLuz;
  nome: string;
}

export interface EstadoEfeitos {
  aplique?: IdAplique;
  transformacaoAplique?: TransformacaoAplique;
  moldura: IdMoldura;
  luz: IdLuz;
  flash: boolean;
  palavraAtiva: boolean;
  palavraEscolhida: string;
}

/** Cores oficiais da campanha (duplicadas em hex para uso no Canvas 2D). */
export const CORES = {
  /** Degradê vertical de fundo: topo → meio → base. */
  degradeTopo: "#AC90B5",
  degradeMeio: "#CEA3BC",
  degradeBase: "#EBB4C2",
  /** Ameixa principal (tira de filme, botões, anéis). */
  ameixa: "#7B557C",
  /** Ameixa escuro (textos sobre fundo claro, avatar e sombras suaves). */
  ameixaEscura: "#4E304D",
  /** Lilás da assinatura manuscrita. */
  lilasAssinatura: "#7A547B",
  /** Branco puro. */
  branco: "#FFFFFF",
  /** Prata perolado da moldura Polaroid (topo → base). */
  prataTopo: "#F4F4F6",
  prataBase: "#D9DADE",
  /** Selo de verificado na moldura Post. */
  verificadoAzul: "#3897F0",
  /** Tons quentes/rosados para luzes e filme. */
  ouroQuente: "#FFE2B0",
  ouroSuave: "#F5B87A",
  champagne: "#FFF3DC",
} as const;

/** Frases e textos da campanha. */
export const FRASES = {
  colecao: "Coleção",
  aberturaTitulo: "Revele o que faz você ser única.",
  aberturaSubtitulo: "Experimente o nosso filtro e celebre cada forma de ser você.",
  aberturaBotao: "Aponte a câmera e descubra",
  privacidade: "Sua imagem é processada só no seu celular",
  rodapeResultado: "A vida tem mais brilho quando a gente se permite viver.",
  rotuloPalavra: "sua versão",
  textoCompartilhar: "Revele-se ✨ #ColecaoRevelar @rommanel",
  perfilPost: "rommanel",
} as const;

/** Palavras de estilo exibidas na roleta e nos chips de escolha. */
export const PALAVRAS_ESTILO: readonly string[] = [
  "AUTÊNTICA",
  "LIVRE",
  "OUSADA",
  "ROMÂNTICA",
  "SOFISTICADA",
  "NATURAL",
  "MARCANTE",
  "ILUMINADA",
  "ÚNICA",
  "ELEGANTE",
  "MODERNA",
  "DELICADA",
];

/** Molduras disponíveis (todas geram saída 9:16). */
export const MOLDURAS: readonly ConfigMoldura[] = [
  {
    id: "polaroid",
    nome: "Polaroid",
    pngOpcional: "/filtro/molduras/polaroid.png",
    areaSeguraPalavra: { x: 0.11, y: 0.145, largura: 0.78, altura: 0.65 },
  },
  {
    id: "filme",
    nome: "Filme",
    pngOpcional: "/filtro/molduras/filme.png",
    areaSeguraPalavra: { x: 0.13, y: 0.07, largura: 0.74, altura: 0.72 },
  },
  {
    id: "post",
    nome: "Post",
    pngOpcional: "/filtro/molduras/post.png",
    areaSeguraPalavra: { x: 0.085, y: 0.14, largura: 0.83, altura: 0.665 },
  },
  {
    id: "capa",
    nome: "Capa",
    pngOpcional: "/filtro/molduras/capa.png",
    areaSeguraPalavra: { x: 0.1, y: 0.28, largura: 0.8, altura: 0.45 },
  },
  {
    id: "livre",
    nome: "Livre",
    pngOpcional: "/filtro/molduras/livre.png",
    areaSeguraPalavra: { x: 0.08, y: 0.075, largura: 0.84, altura: 0.825 },
  },
];

/** Efeitos de luz disponíveis. */
export const LUZES: readonly ConfigLuz[] = [
  { id: "nenhuma", nome: "Nenhuma" },
  { id: "brilho", nome: "Brilho de joia" },
  { id: "dourada", nome: "Dourada" },
  { id: "rosa", nome: "Rosa" },
];

/** Fallback local de uma nova visita; ajustes gerais/da loja podem substituí-lo. */
export const PRESET_INICIAL: EstadoEfeitos = {
  moldura: "filme",
  aplique: "nenhum",
  luz: "brilho",
  flash: false,
  palavraAtiva: false,
  palavraEscolhida: "ÚNICA",
};

/** Caminhos dos PNGs transparentes de marca importados pelo bundler (nome com hash, cache longo). */
export const ASSETS_MARCA = {
  wordmarkBranco: marcaWordmarkBranco,
  wordmarkAmeixa: marcaWordmarkAmeixa,
  rommanelBranco: marcaRommanelBranco,
  rommanelAmeixa: marcaRommanelAmeixa,
  reveleSeLilas: marcaReveleSeLilas,
  reveleSeBranco: marcaReveleSeBranco,
} as const;

/** Parâmetros de captura, vídeo, loop e roleta. */
export const PARAMETROS_MIDIA = {
  /** Dimensões máximas do canvas de preview e de gravação de vídeo (pares, 9:16). */
  previewLargura: 720,
  previewAltura: 1280,
  /** Dimensões finais da foto exportada (9:16). */
  fotoLargura: 1080,
  fotoAltura: 1920,
  /** Qualidade JPEG da foto exportada. */
  fotoQualidadeJpeg: 0.92,
  /** Duração máxima da gravação de vídeo em milissegundos (10 s). */
  videoDuracaoMaxMs: 10_000,
  /** Toques mais curtos que isso no botão de vídeo são ignorados (400 ms). */
  videoToqueMinMs: 400,
  /** Espera do disparo único antes de iniciar QuickTake. */
  quickTakeEsperaMs: 350,
  /** Taxa de quadros do desenho no canvas e da captura de vídeo. */
  fpsDesenho: 30,
  /** Taxa de quadros da detecção facial MediaPipe. */
  fpsDeteccao: 15,
  /** Duração da animação da roleta de palavras em milissegundos (~2,5 s). */
  roletaDuracaoMs: 2500,
  /** Tempo sem rosto antes de fixar a palavra no terço superior (1 s). */
  semRostoFallbackMs: 1000,
  /** Limite em segundo plano; quiosque é isento e telas internas não desligam a câmera. */
  cameraTimeoutOcultoMs: 120_000,
  /** Ordem de preferência de mime-types para gravação de vídeo. */
  ordemMimeVideo: [
    "video/mp4;codecs=avc1",
    "video/mp4",
    "video/webm;codecs=vp9",
    "video/webm",
  ] as const,
} as const;

/** URLs fixas da versão @mediapipe/tasks-vision@0.10.18 para detecção facial sob demanda. */
export const MEDIAPIPE_CONFIG = {
  versao: "0.10.18",
  wasmUrl: "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm",
  modeloUrl:
    "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
} as const;