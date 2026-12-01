import { MEDIAPIPE_CONFIG } from "@/config/filtro";
import type { RostoNormalizado } from "@/filtro/puros/cover";
import { FiltroOneEuro } from "@/filtro/puros/oneEuro";

interface FaceLandmarkerLike {
  detectForVideo(
    video: HTMLVideoElement,
    timestampMs: number,
  ): { faceLandmarks?: Array<Array<{ x: number; y: number }>> };
  close(): void;
}

/**
 * Wrapper sob demanda para o MediaPipe FaceLandmarker.
 * - Carregado apenas quando o efeito "Palavra" está ligado.
 * - Tenta delegate GPU e cai automaticamente para CPU se falhar.
 * - Suaviza posição (x, y) e largura com filtro One Euro.
 * - Nunca lança erro fatal: se o modelo falhar, o filtro continua com fallback fixo.
 */
export class DetectorRosto {
  private landmarker: FaceLandmarkerLike | null = null;
  private carregando: Promise<void> | null = null;
  private falhou = false;
  private ultimoTimestampVideo = -1;
  private readonly filtroX = new FiltroOneEuro(1.6, 0.02);
  private readonly filtroY = new FiltroOneEuro(1.6, 0.02);
  private readonly filtroLargura = new FiltroOneEuro(1.2, 0.01);

  estaFalho(): boolean {
    return this.falhou;
  }

  async garantirCarregado(): Promise<void> {
    if (this.landmarker || this.falhou) return;
    if (this.carregando) return this.carregando;

    this.carregando = (async () => {
      try {
        const visao = await import("@mediapipe/tasks-vision");
        const fileset = await visao.FilesetResolver.forVisionTasks(MEDIAPIPE_CONFIG.wasmUrl);

        try {
          this.landmarker = await visao.FaceLandmarker.createFromOptions(fileset, {
            baseOptions: {
              modelAssetPath: MEDIAPIPE_CONFIG.modeloUrl,
              delegate: "GPU",
            },
            runningMode: "VIDEO",
            numFaces: 1,
          });
        } catch {
          // Fallback automático para CPU quando GPU não está disponível no aparelho
          this.landmarker = await visao.FaceLandmarker.createFromOptions(fileset, {
            baseOptions: {
              modelAssetPath: MEDIAPIPE_CONFIG.modeloUrl,
              delegate: "CPU",
            },
            runningMode: "VIDEO",
            numFaces: 1,
          });
        }
      } catch {
        this.falhou = true;
      } finally {
        this.carregando = null;
      }
    })();

    return this.carregando;
  }

  /**
   * Executa a detecção em um frame do vídeo e retorna a âncora acima da testa suavizada.
   */
  detectar(video: HTMLVideoElement, agoraMs: number): RostoNormalizado | null {
    if (!this.landmarker || this.falhou) return null;
    if (video.readyState < 2 || video.videoWidth <= 0 || video.videoHeight <= 0) return null;

    // MediaPipe exige timestamp estritamente crescente
    const ts = Math.max(Math.floor(agoraMs), this.ultimoTimestampVideo + 1);
    this.ultimoTimestampVideo = ts;

    try {
      const resultado = this.landmarker.detectForVideo(video, ts);
      const pontos = resultado.faceLandmarks?.[0];
      if (!pontos || pontos.length < 455) return null;

      // Pontos clássicos do FaceMesh: 10 (topo da testa), 152 (queixo), 234 (têmpora esq), 454 (têmpora dir)
      const topoTesta = pontos[10];
      const queixo = pontos[152];
      const temporaEsq = pontos[234];
      const temporaDir = pontos[454];
      if (!topoTesta || !queixo || !temporaEsq || !temporaDir) return null;

      const alturaRosto = Math.abs(queixo.y - topoTesta.y);
      const larguraBruta = Math.hypot(temporaDir.x - temporaEsq.x, temporaDir.y - temporaEsq.y);
      const ancoraXBruta = (temporaEsq.x + temporaDir.x) / 2;
      // Posiciona acima da testa com folga proporcional à altura do rosto
      const ancoraYBruta = topoTesta.y - alturaRosto * 0.42;

      return {
        x: this.filtroX.filtrar(ancoraXBruta, agoraMs),
        y: this.filtroY.filtrar(ancoraYBruta, agoraMs),
        largura: this.filtroLargura.filtrar(larguraBruta, agoraMs),
        queixoY: queixo.y,
        detectadoEm: agoraMs,
      };
    } catch {
      return null;
    }
  }

  resetSuavizacao(): void {
    this.filtroX.reset();
    this.filtroY.reset();
    this.filtroLargura.reset();
  }

  destruir(): void {
    try {
      this.landmarker?.close();
    } catch {
      // Ignora erro ao fechar
    }
    this.landmarker = null;
  }
}

// Uma única instância por visita: remontar a tela da câmera não recria nem fecha o modelo.
let detectorCompartilhado: DetectorRosto | null = null;
let listenerPagehideInstalado = false;

export function fecharDetectorRostoCompartilhado(): void {
  detectorCompartilhado?.destruir();
  detectorCompartilhado = null;
}

export function obterDetectorRostoCompartilhado(): DetectorRosto {
  if (!detectorCompartilhado) {
    detectorCompartilhado = new DetectorRosto();
  }

  if (typeof window !== "undefined" && !listenerPagehideInstalado) {
    window.addEventListener("pagehide", fecharDetectorRostoCompartilhado);
    listenerPagehideInstalado = true;
  }

  return detectorCompartilhado;
}