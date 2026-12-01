/**
 * Gerenciador de câmera frontal com foco em iOS Safari e Android Chrome/Samsung Internet.
 * - Mantém UMA única MediaStream por visita (reaproveitada em "Tirar outra").
 * - A visita mantém a stream; pagehide ou >2 min oculto a encerram (quiosque: só pagehide).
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
  private geracao = 0;

  /** Verifica se há uma stream ativa com ao menos uma track viva. */
  estaAtiva(): boolean {
    if (!this.stream) return false;
    const tracks = this.stream.getVideoTracks();
    return tracks.length > 0 && tracks.some((t) => t.readyState === "live");
  }

  obterStreamAtual(): MediaStream | null {
    return this.estaAtiva() ? this.stream : null;
  }

  /** Uma track live porém muted ao retornar pode ter sido suspensa pelo iOS. */
  precisaRecuperar(): boolean {
    return !this.stream?.getVideoTracks().some((track) => track.readyState === "live" && !track.muted);
  }

  /**
   * Abre a câmera frontal uma vez e reutiliza a mesma stream enquanto estiver viva.
   */
  async garantirStream(onTrackEncerrada?: () => void): Promise<MediaStream> {
    if (this.estaAtiva() && !this.precisaRecuperar() && this.stream) {
      return this.stream;
    }

    if (this.promessaAbertura) {
      return this.promessaAbertura;
    }

    // Nunca pedir outra stream com uma track anterior live: aposentar a stream inutilizável primeiro.
    if (this.stream) this.desligar();

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function"
    ) {
      throw new ErroCamera("indisponivel", "Este navegador não oferece acesso à câmera.");
    }

    const geracao = this.geracao;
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

        if (geracao !== this.geracao) {
          for (const track of stream.getTracks()) track.stop();
          throw new ErroCamera("indisponivel", "A abertura da câmera foi cancelada ao sair da página.");
        }
        this.stream = stream;
        stream.getVideoTracks().forEach((track) => {
          track.onended = () => {
            if (this.stream === stream) onTrackEncerrada?.();
          };
        });

        return stream;
      } catch (erro) {
        registrarErroApp("camera", erro);
        if (geracao === this.geracao) this.stream = null;
        if (erro instanceof ErroCamera) throw erro;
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
      // Alguns navegadores precisam aguardar metadata; jamais prender a recuperação indefinidamente.
      await new Promise<void>((resolve) => {
        const onReady = () => {
          window.clearTimeout(timer);
          video.removeEventListener("loadedmetadata", onReady);
          resolve();
        };
        const timer = window.setTimeout(onReady, 2000);
        video.addEventListener("loadedmetadata", onReady, { once: true });
      });
      await video.play();
    }
  }

  /** Encerra tracks e invalida pedidos pendentes ao sair da página/ocultação prolongada. */
  desligar(): void {
    this.geracao += 1;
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