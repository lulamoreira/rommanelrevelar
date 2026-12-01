/**
 * Gerenciador de câmera frontal com foco em iOS Safari e Android Chrome/Samsung Internet.
 * - Mantém UMA única MediaStream por visita (reaproveitada em "Tirar outra").
 * - Desliga as tracks em pagehide, após 30 s em segundo plano ou após 3 min no resultado.
 * - Detecta quando o iOS encerra a track em segundo plano e reconecta ao voltar.
 */

import { registrarErroApp } from "@/filtro/errosApp";
export type ErroCameraTipo = "permissao_negada" | "indisponivel";

export class ErroCamera extends Error {
  readonly tipo: ErroCameraTipo;
  constructor(tipo: ErroCameraTipo, mensagem: string) {
    super(mensagem);
    this.tipo = tipo;
  }
}

export class GerenciadorCamera {
  private stream: MediaStream | null = null;
  private promessaAbertura: Promise<MediaStream> | null = null;

  /** Verifica se há uma stream ativa com ao menos uma track viva. */
  estaAtiva(): boolean {
    if (!this.stream) return false;
    const tracks = this.stream.getVideoTracks();
    return tracks.length > 0 && tracks.some((t) => t.readyState === "live");
  }

  obterStreamAtual(): MediaStream | null {
    return this.estaAtiva() ? this.stream : null;
  }

  /**
   * Abre a câmera frontal uma vez e reutiliza a mesma stream enquanto estiver viva.
   */
  async garantirStream(onTrackEncerrada?: () => void): Promise<MediaStream> {
    if (this.estaAtiva() && this.stream) {
      return this.stream;
    }

    if (this.promessaAbertura) {
      return this.promessaAbertura;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function"
    ) {
      throw new ErroCamera("indisponivel", "Este navegador não oferece acesso à câmera.");
    }

    this.promessaAbertura = (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        this.stream = stream;
        stream.getVideoTracks().forEach((track) => {
          track.onended = () => {
            if (this.stream === stream) {
              this.stream = null;
            }
            onTrackEncerrada?.();
          };
        });

        return stream;
      } catch (erro) {
        registrarErroApp("camera", erro);
        this.stream = null;
        const nome = erro instanceof DOMException ? erro.name : "";
        if (nome === "NotAllowedError" || nome === "PermissionDeniedError" || nome === "SecurityError") {
          throw new ErroCamera("permissao_negada", "Permissão de câmera negada.");
        }
        throw new ErroCamera("indisponivel", "Não foi possível encontrar uma câmera disponível.");
      } finally {
        this.promessaAbertura = null;
      }
    })();

    return this.promessaAbertura;
  }

  /** Conecta a stream ao elemento <video> com playsInline, muted e autoPlay. */
  async anexarAoVideo(video: HTMLVideoElement, stream: MediaStream): Promise<void> {
    video.playsInline = true;
    video.muted = true;
    video.autoplay = true;
    video.setAttribute("playsinline", "true");
    video.setAttribute("webkit-playsinline", "true");

    if (video.srcObject !== stream) {
      video.srcObject = stream;
    }

    try {
      await video.play();
    } catch (erro) {
      registrarErroApp("camera", erro);
      // Alguns navegadores precisam aguardar loadedmetadata antes do play()
      await new Promise<void>((resolve) => {
        const onReady = () => {
          video.removeEventListener("loadedmetadata", onReady);
          void video.play().catch((falha: unknown) => registrarErroApp("camera", falha)).finally(resolve);
        };
        video.addEventListener("loadedmetadata", onReady, { once: true });
      });
    }
  }

  /** Encerra todas as tracks imediatamente (usado em pagehide e timeouts de inatividade). */
  desligar(): void {
    if (!this.stream) return;
    for (const track of this.stream.getTracks()) {
      track.onended = null;
      try {
        track.stop();
      } catch (erro) {
        registrarErroApp("camera", erro);
        // Ignora erro de track já encerrada
      }
    }
    this.stream = null;
  }
}