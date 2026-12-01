import { useCallback, useEffect, useRef, useState } from "react";
import {
  MOLDURAS,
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
import {
  calcularDestinoPalavra,
  garantirDestinoSeguro,
  SuavizadorDestinoPalavra,
  type DestinoPalavra,
} from "@/filtro/puros/posicaoPalavra";
import {
  obterDetectorRostoCompartilhado,
  type DetectorRosto,
} from "@/filtro/rosto/detectorRosto";
import { BarraEfeitos } from "./BarraEfeitos";
import { ControlesDisparo } from "./ControlesDisparo";
import type { QuadroMiniaturas } from "./MiniaturaEfeito";
import { useGestosAplique } from "./useGestosAplique";

export interface TelaCameraProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  efeitos: EstadoEfeitos;
  palavras: readonly string[];
  onAtualizarEfeitos: (parcial: Partial<EstadoEfeitos>) => void;
  onCapturar: (midia: MidiaCapturada) => void;
  roletaRef: React.RefObject<EstadoRoleta | null>;
}

export function TelaCamera({
  videoRef,
  efeitos,
  palavras,
  onAtualizarEfeitos,
  onCapturar,
  roletaRef,
}: TelaCameraProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const efeitosRef = useRef(efeitos);
  efeitosRef.current = efeitos;
  const palavrasRef = useRef(palavras.length > 0 ? palavras : PALAVRAS_ESTILO);
  palavrasRef.current = palavras.length > 0 ? palavras : PALAVRAS_ESTILO;

  const detectorRef = useRef<DetectorRosto | null>(null);
  const rostoNormRef = useRef<RostoNormalizado | null>(null);
  const suavizadorPalavraRef = useRef(new SuavizadorDestinoPalavra());
  const destinoPalavraRef = useRef<DestinoPalavra | null>(null);
  if (!roletaRef.current) {
    roletaRef.current = iniciarRoleta(
      palavrasRef.current,
      typeof performance !== "undefined" ? performance.now() : 0,
      PARAMETROS_MIDIA.roletaDuracaoMs,
      efeitos.palavraEscolhida,
    );
  }
  const flashRef = useRef<FlashPaparazzi | null>(null);
  const proximoFlashMsRef = useRef<number>(0);
  const gravacaoRef = useRef<GravacaoEmAndamento | null>(null);
  const quadroMiniaturasRef = useRef<QuadroMiniaturas | null>(null);
  const finalizandoRef = useRef(false);

  const [suporteVideo] = useState(() => detectarSuporteVideoMp4());
  const [gravando, setGravando] = useState(false);
  const [progressoVideo, setProgressoVideo] = useState(0);
  const [capturandoFoto, setCapturandoFoto] = useState(false);
  const [flashObturador, setFlashObturador] = useState(false);
  const [erroCaptura, setErroCaptura] = useState<string | null>(null);
  const gestosAplique = useGestosAplique(efeitos, quadroMiniaturasRef, onAtualizarEfeitos);

  // Pré-carrega fontes, PNGs de marca/molduras e tiles de grão
  useEffect(() => {
    void carregarRecursosFiltro();
  }, []);

  // Carrega MediaPipe sob demanda apenas quando Palavra está ligada
  useEffect(() => {
    if (!efeitos.palavraAtiva && (!efeitos.aplique || efeitos.aplique === "nenhum")) return;
    if (!detectorRef.current) {
      detectorRef.current = obterDetectorRostoCompartilhado();
    }
    void detectorRef.current.garantirCarregado();
  }, [efeitos.palavraAtiva, efeitos.aplique]);

  // Cancela só a gravação ao desmontar; o detector singleton sobrevive a "Tirar outra".
  useEffect(() => {
    return () => {
      gravacaoRef.current?.cancelar();
      gravacaoRef.current = null;
    };
  }, []);

  const finalizarGravacao = useCallback(async () => {
    const atual = gravacaoRef.current;
    if (!atual) return;
    gravacaoRef.current = null;
    finalizandoRef.current = true;
    setCapturandoFoto(true);
    try {
      const midia = await atual.parar();
      if (midia) {
        const palavra = quadroMiniaturasRef.current?.dados.palavraAtual;
        if (palavra) onAtualizarEfeitos({ palavraEscolhida: palavra });
        onCapturar(midia);
      }
    } catch {
      setErroCaptura("Não foi possível salvar o vídeo. Tente novamente.");
    } finally {
      finalizandoRef.current = false;
      setCapturandoFoto(false);
      setGravando(false);
      setProgressoVideo(0);
    }
  }, [onCapturar, onAtualizarEfeitos]);

  const handleSortearPalavra = useCallback(() => {
    const agora = performance.now();
    const nova = iniciarRoleta(
      palavrasRef.current,
      agora,
      PARAMETROS_MIDIA.roletaDuracaoMs,
      efeitosRef.current.palavraEscolhida,
    );
    roletaRef.current = nova;
    onAtualizarEfeitos({ palavraEscolhida: nova.palavraAlvo });
  }, [onAtualizarEfeitos, roletaRef]);

  const handleEscolherPalavra = useCallback(
    (palavra: string) => {
      roletaRef.current = fixarPalavraRoleta(palavrasRef.current, palavra, performance.now());
      onAtualizarEfeitos({ palavraEscolhida: palavra, palavraAtiva: true });
    },
    [onAtualizarEfeitos, roletaRef],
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
      if ((atual.palavraAtiva || (atual.aplique && atual.aplique !== "nenhum")) && video && detectorRef.current && agora - ultimaDeteccaoMs >= intervaloDeteccao) {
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

      const roletaAtual = roletaRef.current;
      if (!roletaAtual) return;
      const quadroRoleta = calcularQuadroRoleta(roletaAtual, palavrasRef.current, agora);
      const recursos = obterRecursosSincrono();

      const converter = (w: number, h: number): RostoNoCanvas | null => {
        if (!rostoValido || !video || video.videoWidth <= 0 || video.videoHeight <= 0) return null;
        return converterRostoParaEspelhado(rostoValido, video.videoWidth, video.videoHeight, w, h);
      };

      const rostoPreview = converter(canvas.width, canvas.height);
      const configMoldura = MOLDURAS.find((m) => m.id === atual.moldura);
      if (configMoldura) {
        const destinoBruto = calcularDestinoPalavra(
          quadroRoleta.palavraAtual,
          rostoPreview,
          canvas.width,
          canvas.height,
          configMoldura.areaSeguraPalavra,
        );
        destinoPalavraRef.current = garantirDestinoSeguro(quadroRoleta.palavraAtual,
          suavizadorPalavraRef.current.suavizar(destinoBruto, agora), rostoPreview,
          canvas.width, canvas.height, configMoldura.areaSeguraPalavra);
      }

      const dadosQuadro = {
        video,
        efeitos: atual,
        palavraAtual: quadroRoleta.palavraAtual,
        progressoBrilhoPalavra: quadroRoleta.progressoBrilho,
        flashAtivo: flashRef.current,
        destinoPalavra: destinoPalavraRef.current,
        recursos,
      };
      quadroMiniaturasRef.current = { dados: dadosQuadro, rosto: rostoValido, tempoMs: agora };

      // Preview 720x1280
      desenharQuadro(
        ctx,
        canvas.width,
        canvas.height,
        dadosQuadro,
        agora,
        rostoPreview,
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
  }, [finalizarGravacao, roletaRef, videoRef]);

  const handleTirarFoto = useCallback(async () => {
    if (capturandoFoto || gravacaoRef.current || finalizandoRef.current) return;
    setErroCaptura(null);
    setCapturandoFoto(true);
    setFlashObturador(true);
    window.setTimeout(() => setFlashObturador(false), 220);

    try {
      const agora = performance.now();
      const roletaAtual = roletaRef.current;
      if (!roletaAtual) return;
      const quadroRoleta = calcularQuadroRoleta(roletaAtual, palavrasRef.current, agora);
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
          destinoPalavra: destinoPalavraRef.current,
          recursos: obterRecursosSincrono(),
        },
        agora,
        rostoValido,
      );
      onAtualizarEfeitos({ palavraEscolhida: quadroRoleta.palavraAtual });
      onCapturar(midia);
    } catch {
      setErroCaptura("Não foi possível tirar a foto. Tente novamente.");
    } finally {
      setCapturandoFoto(false);
    }
  }, [capturandoFoto, onCapturar, onAtualizarEfeitos, roletaRef, videoRef]);

  const handleIniciarVideo = useCallback((): boolean => {
    if (!suporteVideo.suportado || !suporteVideo.mime || gravacaoRef.current ||
      finalizandoRef.current || capturandoFoto) return false;
    setErroCaptura(null);
    try {
      gravacaoRef.current = iniciarGravacaoVideo(suporteVideo.mime);
      setGravando(true);
      setProgressoVideo(0);
      return true;
    } catch {
      gravacaoRef.current = null;
      setGravando(false);
      setErroCaptura("Não foi possível gravar o vídeo neste aparelho.");
      return false;
    }
  }, [capturandoFoto, suporteVideo.mime, suporteVideo.suportado]);

  return (
    <main className="camera-screen relative flex h-dvh w-full flex-col items-center overflow-hidden">
      {/* A área restante contém o 9:16 inteiro; os controles ficam fora e nunca cobrem a peça. */}
      <div className="camera-preview-area">
        <div className="camera-preview-piece" {...gestosAplique}>
        <canvas
          ref={canvasRef}
          width={PARAMETROS_MIDIA.previewLargura}
          height={PARAMETROS_MIDIA.previewAltura}
          aria-label="Pré-visualização ao vivo do Filtro REVELAR"
          className="h-full w-full"
        />
        {gravando && <span role="status" aria-label="Tempo de gravação" className="camera-recording-time">
          {`0:${String(Math.floor(progressoVideo * PARAMETROS_MIDIA.videoDuracaoMaxMs / 1000)).padStart(2, "0")}`}
        </span>}
        </div>
        {erroCaptura && <p role="alert" className="camera-error">{erroCaptura}</p>}
      </div>

      {/* Flash branco + clique visual de obturador ao fotografar */}
      {flashObturador && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 bg-papel/85 transition-opacity duration-200"
        />
      )}

      {/* Barra inferior com abas de efeitos e disparo */}
      <section aria-label="Controles da câmera" className="camera-panel relative z-20 w-full shrink-0">
        <BarraEfeitos
          efeitos={efeitos}
          palavras={palavrasRef.current}
          quadroRef={quadroMiniaturasRef}
          gravando={gravando}
          onAtualizar={onAtualizarEfeitos}
          onSortearPalavra={handleSortearPalavra}
          onEscolherPalavra={handleEscolherPalavra}
        />

        <ControlesDisparo
          suportaVideo={suporteVideo.suportado}
          gravando={gravando}
          progressoVideo={progressoVideo}
          capturandoFoto={capturandoFoto}
          palavraAtiva={efeitos.palavraAtiva}
          onSortear={handleSortearPalavra}
          onTirarFoto={() => void handleTirarFoto()}
          onIniciarVideo={handleIniciarVideo}
          onPararVideo={() => void finalizarGravacao()}
        />
      </section>
    </main>
  );
}