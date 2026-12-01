import { MOLDURAS, type EstadoEfeitos } from "@/config/filtro";
import type { RostoNoCanvas } from "@/filtro/puros/cover";
import type { DestinoPalavra } from "@/filtro/puros/posicaoPalavra";
import { garantirDestinoSeguro } from "@/filtro/puros/posicaoPalavra";
import {
  desenharFlashPaparazzi,
  desenharGrao,
  desenharLuz,
  desenharPalavra,
  desenharVideoEspelhado,
  type FlashPaparazzi,
} from "./camadas";
import { criarDegradeCampanha } from "./elementosMarca";
import { desenharMoldura } from "./molduras";
import { obterRecursosSincrono, type CacheRecursos } from "./recursos";
import { desenharAplique } from "./apliques";
import { obterApliquePadrao, resolverColisaoAplique, retanguloAplique } from "@/filtro/puros/apliques";

export interface DadosQuadro {
  /** Elemento de vídeo da câmera (ou canvas fonte). */
  video: HTMLVideoElement | HTMLCanvasElement | null;
  /** Estado atual dos efeitos selecionados pela cliente. */
  efeitos: EstadoEfeitos;
  /** Palavra atualmente exibida na roleta (pode estar girando ou parada). */
  palavraAtual: string;
  /** Progresso 0..1 dos brilhos ao parar a roleta. */
  progressoBrilhoPalavra: number;
  /** Flash paparazzi ativo no momento, se houver. */
  flashAtivo: FlashPaparazzi | null;
  /** Destino suavizado da palavra, normalizado para produzir o mesmo layout em toda saída. */
  destinoPalavra?: DestinoPalavra | null;
  /** Recursos pré-carregados (PNGs e tiles de grão). */
  recursos?: CacheRecursos;
  /** Quando true, desenha apenas vídeo espelhado + luz + flash + grão (usado em cada pose da Cabine). */
  somenteCamadasBase?: boolean;
}

/**
 * FUNÇÃO PURA ÚNICA DE RENDERIZAÇÃO — usada pelo preview, pela foto (1080x1920) e pelo vídeo (720x1280).
 *
 * Ordem fixa das camadas:
 * 1. Vídeo da câmera em "cover" 9:16 ESPELHADO apenas nesta camada (ctx.scale(-1, 1))
 * 2. Luz (Dourada / Rosa / Brilho de joia / Nenhuma)
 * 3. Flashes paparazzi
 * 4. Grão analógico + vinheta + tom rosado-quente
 * 5. Moldura (Polaroid / Filme / Post / Capa / Livre ou PNG 1080x1920 substituto) em orientação normal
 * 6. Palavra de estilo por último, sempre dentro da área segura e sem corte pela moldura
 */
export function desenharQuadro(
  ctx: CanvasRenderingContext2D,
  largura: number,
  altura: number,
  estado: DadosQuadro,
  tempoMs: number,
  rosto: RostoNoCanvas | null,
): void {
  const recursos = estado.recursos ?? obterRecursosSincrono();

  // Fundo base no degradê da campanha caso o vídeo ainda não tenha frame
  ctx.fillStyle = criarDegradeCampanha(ctx, 0, altura);
  ctx.fillRect(0, 0, largura, altura);

  // 1. Vídeo espelhado (recorte central 9:16)
  desenharVideoEspelhado(ctx, estado.video, largura, altura);

  // 2. Luz
  desenharLuz(ctx, largura, altura, estado.efeitos.luz, tempoMs, recursos);

  // 3. Flashes paparazzi
  if (estado.efeitos.flash) {
    desenharFlashPaparazzi(ctx, largura, altura, estado.flashAtivo, tempoMs);
  }

  // 4. Grão analógico + vinheta + tom rosado
  desenharGrao(ctx, largura, altura, estado.efeitos.grao, tempoMs, recursos);

  if (estado.somenteCamadasBase) {
    return;
  }

  // 5. Moldura (orientação normal, textos e logos sempre legíveis)
  desenharMoldura(ctx, largura, altura, estado.efeitos.moldura, recursos);

  // 6. Adesivo sobre a moldura, sempre protegido do rosto e das zonas da marca.
  const id = estado.efeitos.aplique ?? "nenhum";
  const adesivo = recursos.apliques[id];
  const transformacao = id !== "nenhum" && adesivo ? resolverColisaoAplique(id,
    estado.efeitos.transformacaoAplique ?? obterApliquePadrao(estado.efeitos.moldura),
    estado.efeitos.moldura, rosto, largura, altura) : null;
  const exclusoes = [];
  if (transformacao && adesivo) {
    desenharAplique(ctx, largura, altura, id, transformacao, adesivo);
    const r = retanguloAplique(id, transformacao);
    exclusoes.push({ x: r.x * largura, y: r.y * altura, largura: r.largura * largura, altura: r.altura * altura });
  }

  // 6. Palavra por último: nunca é coberta ou cortada pela arte da moldura
  if (estado.efeitos.palavraAtiva) {
    const area = MOLDURAS.find((m) => m.id === estado.efeitos.moldura)?.areaSeguraPalavra;
    const destino = area ? garantirDestinoSeguro(estado.palavraAtual, estado.destinoPalavra ?? null,
      rosto, largura, altura, area, exclusoes) : estado.destinoPalavra;
    if (destino?.oculta) return;
    desenharPalavra(
      ctx,
      largura,
      altura,
      estado.palavraAtual,
      estado.progressoBrilhoPalavra,
      rosto,
      tempoMs,
      destino,
    );
  }
}