import { useCallback, useEffect, useRef, useState } from "react";
import {
  PALAVRAS_ESTILO,
  PARAMETROS_MIDIA,
  type EstadoEfeitos,
} from "@/config/filtro";
import {
  capturarFotoAltaResolucao,
  detectarSuporteVideoMp4,
  iniciarGravacaoVideo,
  type GravacaoEmAndamento,
  type MidiaCapturada,
} from "@/filtro/captura/capturaMidia";
import type { FlashPaparazzi } from "@/filtro/desenho/camadas";
import { desenharQuadro } from "@/filtro/desenho/desenharQuadro";
import { carregarRecursosFiltro, obterRecursosSincrono } from "@/filtro/desenho/recursos";
import {
  converterRostoParaEspelhado,
  type RostoNoCanvas,
  type RostoNormalizado,
} from "@/filtro/puros/cover";
import {
  calcularQuadroRoleta,
  fixarPalavraRoleta,
  iniciarRoleta,
  type EstadoRoleta,
} from "@/filtro/puros/roleta";
import { DetectorRosto } from "@/filtro/rosto/detectorRosto";
import { BarraEfeitos } from "./BarraEfeitos";
import { ControlesDisparo } from "./ControlesDisparo";

export interface TelaCameraProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  efeitos: EstadoEfeitos;
  onAtualizarEfeitos: (parcial: Partial<EstadoEfeitos>) => void;
  onCapturar: (midia: MidiaCapturada) => void;
}

export function TelaCamera({
  videoRef,
  efeitos,
  onAtualizarEfeitos,
  onCapturar,
}: TelaCameraProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const efeitosRef = useRef(efeitos);
  efeitosRef.current = efeitos;

  const detectorRef = useRef<DetectorRosto | null>(null);
  const rostoNormRef = useRef<RostoNormalizado | null>(null);
  const roletaRef = useRef<EstadoRoleta>(
    iniciarRoleta(
      PALAVRAS_ESTILO,
      typeof performance !== "undefined" ? performance.now() : 0,
      PARAMETROS_MIDIA.roletaDuracaoMs,
      efeitos.palavraEscolhida,
    ),
  );
  const flashRef = useRef<FlashPaparazzi | null>(null);
  const proximoFlashMsRef = useRef<number>(0);
  const gravacaoRef = useRef<GravacaoEmAndamento | null>(null);

  const [suporteVideo] = useState(() => detectarSuporteVideoMp4());
  const [gravando, setGravando] = useState(false);
  const [progressoVideo, setProgressoVideo] = useState(0);
  const [capturandoFoto, setCapturandoFoto] = useState(false);
  const [flashObturador, setFlashObturador] = useState(false);

  // Pré-carrega fontes, PNGs de marca/molduras e tiles de grão
  useEffect(() => {
    void carregarRecursosFiltro();
  }, []);

  // Carrega MediaPipe sob demanda apenas quando Palavra está ligada
  useEffect(() => {
    if (!efeitos.palavraAtiva) return;
    if (!detectorRef.current) {
      detectorRef.current = new DetectorRosto();
    }
    void detectorRef.current.garantirCarregado();
  }, [efeitos.palavraAtiva]);

  // Limpa detector e gravação ao desmontar
  useEffect(() => {
    return () => {
      gravacaoRef.current?.cancelar();
      gravacaoRef.current = null;
      detectorRef.current?.destruir();
      detectorRef.current = null;
    };
  }, []);

  const finalizarGravacao = useCallback(async () => {
    const atual = gravacaoRef.current;
    if (!atual) return;
    gravacaoRef.current = null;
    setGravando(false);
    setProgressoVideo(0);
    const midia = await atual.parar();
    if (midia) {
      onCapturar(midia);
    }
  }, [onCapturar]);

  const handleSortearPalavra = useCallback(() => {
    const agora = performance.now();
    const nova = iniciarRoleta(
      PALAVRAS_ESTILO,
      agora,
      PARAMETROS_MIDIA.roletaDuracaoMs,
      efeitosRef.current.palavraEscolhida,
    );
    roletaRef.current = nova;
    onAtualizarEfeitos({ palavraEscolhida: nova.palavraAlvo });
  }, [onAtualizarEfeitos]);

  const handleEscolherPalavra = useCallback(
    (palavra: string) => {
      roletaRef.current = fixarPalavraRoleta(PALAVRAS_ESTILO, palavra, performance.now());
      onAtualizarEfeitos({ palavraEscolhida: palavra });
    },
    [onAtualizarEfeitos],
  );

  // Loop de renderização (30 fps) + detecção facial (15 fps) + pausa ao ocultar aba
  useEffect(() => {
    let rafId = 0;
    let ativo = true;
    let ultimoDesenhoMs = 0;
    let ultimaDeteccaoMs = 0;
    const intervaloDesenho = 1000 / PARAMETROS_MIDIA.fpsDesenho;
    const intervaloDeteccao = 1000 / PARAMETROS_MIDIA.fpsDeteccao;

    const onVisibility = () => {
      if (document.hidden && gravacaoRef.current) {
        void finalizarGravacao();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    const loop = (agora: number) => {
      if (!ativo) return;
      rafId = requestAnimationFrame(loop);

      if (document.hidden) return;
      if (agora - ultimoDesenhoMs < intervaloDesenho) return;
      ultimoDesenhoMs = agora;

      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const atual = efeitosRef.current;

      // Detecção facial a ~15 fps somente com Palavra ligada
      if (atual.palavraAtiva && video && detectorRef.current && agora - ultimaDeteccaoMs >= intervaloDeteccao) {
        ultimaDeteccaoMs = agora;
        const detectado = detectorRef.current.detectar(video, agora);
        if (detectado) {
          rostoNormRef.current = detectado;
        }
      }

      // Se sem rosto por mais de 1 s (ou modelo falhou), fixa no terço superior (rosto = null)
      const rostoValido =
        rostoNormRef.current && agora - rostoNormRef.current.detectadoEm <= PARAMETROS_MIDIA.semRostoFallbackMs
          ? rostoNormRef.current
          : null;

      // Agenda flashes paparazzi aleatórios a cada 1,5–3 s quando ligado
      if (atual.flash) {
        if (proximoFlashMsRef.current === 0) {
          proximoFlashMsRef.current = agora + 900;
        }
        if (agora >= proximoFlashMsRef.current) {
          flashRef.current = {
            xNorm: 0.14 + Math.random() * 0.72,
            yNorm: 0.12 + Math.random() * 0.56,
            inicioMs: agora,
            duracaoMs: 250,
          };
          proximoFlashMsRef.current = agora + 1500 + Math.random() * 1500;
        }
      } else {
        flashRef.current = null;
        proximoFlashMsRef.current = 0;
      }

      const quadroRoleta = calcularQuadroRoleta(roletaRef.current, PALAVRAS_ESTILO, agora);
      const recursos = obterRecursosSincrono();

      const converter = (w: number, h: number): RostoNoCanvas | null => {
        if (!rostoValido || !video || video.videoWidth <= 0 || video.videoHeight <= 0) return null;
        return converterRostoParaEspelhado(rostoValido, video.videoWidth, video.videoHeight, w, h);
      };

      const dadosQuadro = {
        video,
        efeitos: atual,
        palavraAtual: quadroRoleta.palavraAtual,
        progressoBrilhoPalavra: quadroRoleta.progressoBrilho,
        flashAtivo: flashRef.current,
        recursos,
      };

      // Preview 720x1280
      desenharQuadro(
        ctx,
        canvas.width,
        canvas.height,
        dadosQuadro,
        agora,
        converter(canvas.width, canvas.height),
      );

      // Se estiver gravando vídeo, desenha o MESMO quadro no canvas de gravação 720x1280
      const grav = gravacaoRef.current;
      if (grav) {
        desenharQuadro(
          grav.ctx,
          grav.canvas.width,
          grav.canvas.height,
          dadosQuadro,
          agora,
          converter(grav.canvas.width, grav.canvas.height),
        );
        const decorrido = agora - grav.iniciadaEmMs;
        setProgressoVideo(Math.min(1, decorrido / PARAMETROS_MIDIA.videoDuracaoMaxMs));
        if (decorrido >= PARAMETROS_MIDIA.videoDuracaoMaxMs) {
          void finalizarGravacao();
        }
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      ativo = false;
      cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [finalizarGravacao, videoRef]);

  const handleTirarFoto = useCallback(async () => {
    if (capturandoFoto || gravacaoRef.current) return;
    setCapturandoFoto(true);
    setFlashObturador(true);
    window.setTimeout(() => setFlashObturador(false), 220);

    try {
      const agora = performance.now();
      const quadroRoleta = calcularQuadroRoleta(roletaRef.current, PALAVRAS_ESTILO, agora);
      const rostoValido =
        rostoNormRef.current && agora - rostoNormRef.current.detectadoEm <= PARAMETROS_MIDIA.semRostoFallbackMs
          ? rostoNormRef.current
          : null;

      const midia = await capturarFotoAltaResolucao(
        {
          video: videoRef.current,
          efeitos: efeitosRef.current,
          palavraAtual: quadroRoleta.palavraAtual,
          progressoBrilhoPalavra: quadroRoleta.progressoBrilho,
          flashAtivo: flashRef.current,
          recursos: obterRecursosSincrono(),
        },
        agora,
        rostoValido,
      );
      onCapturar(midia);
    } finally {
      setCapturandoFoto(false);
    }
  }, [capturandoFoto, onCapturar, videoRef]);

  const handleAlternarVideo = useCallback(() => {
    if (!suporteVideo.suportado || !suporteVideo.mime) return;

    const atual = gravacaoRef.current;
    if (atual) {
      // Toques < 400 ms no gravar são ignorados para evitar parada acidental
      if (performance.now() - atual.iniciadaEmMs < PARAMETROS_MIDIA.videoToqueMinMs) {
        return;
      }
      void finalizarGravacao();
      return;
    }

    try {
      gravacaoRef.current = iniciarGravacaoVideo(suporteVideo.mime);
      setGravando(true);
      setProgressoVideo(0);
    } catch {
      gravacaoRef.current = null;
      setGravando(false);
    }
  }, [finalizarGravacao, suporteVideo.mime, suporteVideo.suportado]);

  return (
    <main className="bg-campanha relative flex h-dvh w-full flex-col items-center justify-center overflow-hidden">
      {/* Canvas 9:16 em tela cheia — NUNCA espelhado por CSS */}
      <canvas
        ref={canvasRef}
        width={PARAMETROS_MIDIA.previewLargura}
        height={PARAMETROS_MIDIA.previewAltura}
        aria-label="Pré-visualização ao vivo do Filtro REVELAR"
        className="h-full w-auto max-w-full object-contain"
      />

      {/* Flash branco + clique visual de obturador ao fotografar */}
      {flashObturador && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 bg-papel/85 transition-opacity duration-200"
        />
      )}

      {/* Barra inferior com abas de efeitos e disparo */}
      <section className="safe-pb fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-3 bg-gradient-to-t from-ameixa-escura/55 via-ameixa-escura/20 to-transparent pt-6">
        <BarraEfeitos
          efeitos={efeitos}
          onAtualizar={onAtualizarEfeitos}
          onSortearPalavra={handleSortearPalavra}
          onEscolherPalavra={handleEscolherPalavra}
        />

        <ControlesDisparo
          suportaVideo={suporteVideo.suportado}
          gravando={gravando}
          progressoVideo={progressoVideo}
          capturandoFoto={capturandoFoto}
          onTirarFoto={() => void handleTirarFoto()}
          onAlternarVideo={handleAlternarVideo}
        />
      </section>
    </main>
  );
}