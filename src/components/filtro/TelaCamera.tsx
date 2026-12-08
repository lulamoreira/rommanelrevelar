import { agendarOcioso, podePreCarregarModelo, type ConexaoLike } from "@/filtro/puros/preCarregamento";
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
import { capturarQuadrosBoomerang, montarVideoBoomerang } from "@/filtro/captura/capturaBoomerang";
import { capturarPoseCabine, montarFotoCabine, type PoseCabine } from "@/filtro/captura/montarCabine";
import type { FlashPaparazzi } from "@/filtro/desenho/camadas";
import { desenharQuadro } from "@/filtro/desenho/desenharQuadro";
import { carregarRecursosFiltro, obterRecursosSincrono } from "@/filtro/desenho/recursos";
import { proximoValorTimer, sortearPalavraSemRepetir, type ValorTimer } from "@/filtro/puros/experiencia";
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
import { useReveleSe, type TokenReveleSe } from "./useReveleSe";
import { ControlesTopoCamera, type ModoCamera } from "./ControlesTopoCamera";
import { useContagemPose } from "./useContagemPose";
import { obterDicaPose } from "@/filtro/puros/dicasPose";
import { OverlaysCamera } from "./OverlaysCamera";
import type { QuadroMiniaturas } from "./MiniaturaEfeito";
import { useGestosAplique } from "./useGestosAplique";
import type { RecursosConfig } from "@/lib/config-dinamica";
import { registrarErroApp } from "@/filtro/errosApp";

export interface ResultadoCapturaCamera {
  midia: MidiaCapturada;
  modo: "foto" | "cabine" | "video";
  boomerangPromessa?: Promise<MidiaCapturada | null>;
  palavraPrimeiraPose?: string | null;
}

export interface TelaCameraProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  efeitos: EstadoEfeitos;
  palavras: readonly string[];
  dicasPose: Readonly<Record<string, string>>;
  recursos: RecursosConfig;
  onAtualizarEfeitos: (parcial: Partial<EstadoEfeitos>) => void;
  onCapturar: (resultado: ResultadoCapturaCamera) => void;
  roletaRef: React.RefObject<EstadoRoleta | null>;
  ultimaSurpresaRef: React.RefObject<EstadoEfeitos | null>;
  onInicio: () => void;
  modo: ModoCamera;
  onMudarModo: (modo: ModoCamera) => void;
  timerValor: ValorTimer;
  onMudarTimer: (timer: ValorTimer) => void;
  /** Versão Light: só molduras e foto (sem outras categorias nem vídeo). */
  apenasMolduras?: boolean;
}

export function TelaCamera({
  videoRef,
  efeitos,
  palavras,
  dicasPose,
  recursos,
  onAtualizarEfeitos,
  onCapturar,
  roletaRef,
  ultimaSurpresaRef,
  onInicio,
  modo: modoEscolhido,
  onMudarModo,
  timerValor: timerEscolhido,
  onMudarTimer,
  apenasMolduras = false,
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
  const pausarFlashesRef = useRef(false);
  const flashObturadorTimerRef = useRef<number | null>(null);
  const gravacaoRef = useRef<GravacaoEmAndamento | null>(null);
  const quadroMiniaturasRef = useRef<QuadroMiniaturas | null>(null);
  const finalizandoRef = useRef(false);
  const saiuRef = useRef(false);

  const [suporteVideo] = useState(() => detectarSuporteVideoMp4());
  const [gravando, setGravando] = useState(false);
  const [progressoVideo, setProgressoVideo] = useState(0);
  const [capturandoFoto, setCapturandoFoto] = useState(false);
  const [flashObturador, setFlashObturador] = useState(false);
  const [erroCaptura, setErroCaptura] = useState<string | null>(null);
  const gestosAplique = useGestosAplique(efeitos, quadroMiniaturasRef, onAtualizarEfeitos);
  const modo = recursos.cabine.ativo ? modoEscolhido : "foto";
  const timerValor = recursos.timer.ativo ? timerEscolhido : 0;
  const [rotuloTimer, setRotuloTimer] = useState<string | null>(null);
  const { contagem, executar: executarContagem, cancelar: cancelarContagem, pularAviso } = useContagemPose();
  const [miniaturasCabine, setMiniaturasCabine] = useState<string[]>([]);
  const [capturandoBoomerang, setCapturandoBoomerang] = useState(false);
  const [sequenciaAtiva, setSequenciaAtiva] = useState(false);
  const cancelamentoSeqRef = useRef<{ cancelado: boolean }>({ cancelado: false });
  const rotuloTimerRef = useRef<number | null>(null);
  const cancelarSurpresaRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    saiuRef.current = false;
    return () => {
      saiuRef.current = true;
      cancelamentoSeqRef.current.cancelado = true;
      if (rotuloTimerRef.current !== null) window.clearTimeout(rotuloTimerRef.current);
      if (flashObturadorTimerRef.current !== null) window.clearTimeout(flashObturadorTimerRef.current);
    };
  }, []);

  // Pré-carrega fontes, PNGs de marca/molduras e tiles de grão
  useEffect(() => {
    void carregarRecursosFiltro();
  }, []);

  // Aquece o modelo de rosto em segundo plano quando a prévia já está rodando
  useEffect(() => {
    const conexao = (navigator as Navigator & { connection?: ConexaoLike }).connection;
    if (!podePreCarregarModelo(conexao)) return;
    return agendarOcioso(() => { void obterDetectorRostoCompartilhado().preCarregar(); });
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
      if (midia && !saiuRef.current) {
        const palavra = quadroMiniaturasRef.current?.dados.palavraAtual;
        if (palavra) onAtualizarEfeitos({ palavraEscolhida: palavra });
        onCapturar({ midia, modo: "video" });
      } else if (midia) {
        URL.revokeObjectURL(midia.url);
      }
    } catch (erro) {
      registrarErroApp("video", erro);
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

      // Aviso, contagem e captura ficam livres de flashes paparazzi.
      if (atual.flash && !pausarFlashesRef.current) {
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

  const handleAlternarTimer = useCallback(() => {
    const proximo = proximoValorTimer(timerValor);
    onMudarTimer(proximo);
    setRotuloTimer(proximo === 0 ? "Desligado" : `${proximo} s`);
    if (rotuloTimerRef.current !== null) window.clearTimeout(rotuloTimerRef.current);
    rotuloTimerRef.current = window.setTimeout(() => setRotuloTimer(null), 1400);
  }, [timerValor, onMudarTimer]);

  const handleInicio = useCallback(() => {
    saiuRef.current = true;
    cancelamentoSeqRef.current.cancelado = true;
    cancelarContagem();
    cancelarSurpresaRef.current();
    gravacaoRef.current?.cancelar();
    gravacaoRef.current = null;
    onInicio();
  }, [onInicio, cancelarContagem]);

  const dispararFlashTela = useCallback(() => {
    if (flashObturadorTimerRef.current !== null) window.clearTimeout(flashObturadorTimerRef.current);
    setFlashObturador(true);
    flashObturadorTimerRef.current = window.setTimeout(() => {
      flashObturadorTimerRef.current = null;
      setFlashObturador(false);
    }, 350);
  }, []);

  const executarCabine = useCallback(async (surpresa?: TokenReveleSe) => {
    if (!videoRef.current || capturandoFoto || gravacaoRef.current || finalizandoRef.current) return;
    const token = surpresa ?? { cancelado: false };
    cancelamentoSeqRef.current = token;
    setCapturandoFoto(true);
    setSequenciaAtiva(true);
    setMiniaturasCabine([]);
    setErroCaptura(null);

    try {
      const poses: PoseCabine[] = [];
      const usadas: string[] = [];
      const contagemPose = recursos.cabine.contagem_segundos;

      for (let i = 0; i < 4; i++) {
        if (token.cancelado || !videoRef.current) return;
        // A surprise already showed the first word's hint: keep that word for its first pose.
        const palavraPose = i === 0 && surpresa ? efeitosRef.current.palavraEscolhida : sortearPalavraSemRepetir(palavrasRef.current, usadas);
        usadas.push(palavraPose);
        roletaRef.current = fixarPalavraRoleta(palavrasRef.current, palavraPose, performance.now());
        onAtualizarEfeitos({ palavraEscolhida: palavraPose });

        if (!(i === 0 && surpresa)) {
          const segundos = i === 0 && recursos.timer.ativo && timerValor > 0 ? timerValor : contagemPose;
          const okPose = await executarContagem(segundos, token, {
            titulo: i === 0 ? "Faça sua pose!" : "Próxima pose!",
            dica: obterDicaPose(palavraPose, dicasPose), subtitulo: `Pose ${i + 1} de 4`,
            avisoSegundos: i === 0
              ? recursos.cabine.aviso_segundos
              : recursos.cabine.aviso_segundos === 3 ? 2.5 : recursos.cabine.aviso_segundos,
          });
          if (!okPose || !videoRef.current) return;
        }

        dispararFlashTela();
        const agora = performance.now();
        const rostoValido =
          rostoNormRef.current && agora - rostoNormRef.current.detectadoEm <= PARAMETROS_MIDIA.semRostoFallbackMs
            ? rostoNormRef.current
            : null;
        const pose = capturarPoseCabine(videoRef.current, efeitosRef.current, agora, rostoValido, palavraPose);
        poses.push(pose);
        setMiniaturasCabine(poses.map((p) => p.miniaturaUrl));
      }

      if (token.cancelado) return;
      const midiaCabine = await montarFotoCabine(poses, efeitosRef.current);
      if (!token.cancelado) {
        onCapturar({
          midia: midiaCabine,
          modo: "cabine",
          palavraPrimeiraPose: poses[0]?.palavra ?? null,
        });
      } else {
        URL.revokeObjectURL(midiaCabine.url);
      }
    } catch (erro) {
      registrarErroApp("cabine", erro);
      if (!token.cancelado) {
        setErroCaptura("Não foi possível montar as 4 poses. Tente novamente.");
      }
    } finally {
      cancelarContagem();
      setMiniaturasCabine([]);
      setSequenciaAtiva(false);
      setCapturandoFoto(false);
    }
  }, [
    capturandoFoto,
    dispararFlashTela,
    executarContagem,
    cancelarContagem,
    dicasPose,
    onAtualizarEfeitos,
    onCapturar,
    recursos.cabine.contagem_segundos,
    recursos.cabine.aviso_segundos,
    recursos.timer.ativo,
    roletaRef,
    timerValor,
    videoRef,
  ]);

  const handleTirarFoto = useCallback(async (surpresa?: TokenReveleSe) => {
    if (capturandoFoto || gravacaoRef.current || finalizandoRef.current) return;
    if (modo === "cabine" && recursos.cabine.ativo) {
      await executarCabine(surpresa);
      return;
    }

    const token = surpresa ?? { cancelado: false };
    cancelamentoSeqRef.current = token;
    setErroCaptura(null);
    setCapturandoFoto(true);

    if (!surpresa && recursos.timer.ativo && timerValor > 0) {
      setSequenciaAtiva(true);
      const roletaAtual = roletaRef.current;
      const palavraAtual = efeitosRef.current.palavraAtiva
        ? roletaAtual ? calcularQuadroRoleta(roletaAtual, palavrasRef.current, performance.now()).palavraAtual : efeitosRef.current.palavraEscolhida
        : null;
      if (palavraAtual) {
        roletaRef.current = fixarPalavraRoleta(palavrasRef.current, palavraAtual, performance.now());
        onAtualizarEfeitos({ palavraEscolhida: palavraAtual });
      }
      const ok = await executarContagem(timerValor, token, {
        titulo: "Faça sua pose!", dica: obterDicaPose(palavraAtual, dicasPose),
        avisoSegundos: recursos.timer.aviso_segundos,
      });
      setSequenciaAtiva(false);
      if (!ok || !videoRef.current) {
        setCapturandoFoto(false);
        return;
      }
    }

    dispararFlashTela();

    try {
      const agora = performance.now();
      const roletaAtual = roletaRef.current;
      if (!roletaAtual) return;
      const quadroRoleta = calcularQuadroRoleta(roletaAtual, palavrasRef.current, agora);
      const rostoValido =
        rostoNormRef.current && agora - rostoNormRef.current.detectadoEm <= PARAMETROS_MIDIA.semRostoFallbackMs
          ? rostoNormRef.current
          : null;

      const dadosFoto = {
        efeitos: efeitosRef.current,
        palavraAtual: quadroRoleta.palavraAtual,
        progressoBrilhoPalavra: quadroRoleta.progressoBrilho,
        flashAtivo: pausarFlashesRef.current ? null : flashRef.current,
        destinoPalavra: destinoPalavraRef.current,
        recursos: obterRecursosSincrono(),
      };

      const midia = await capturarFotoAltaResolucao(
        { ...dadosFoto, video: videoRef.current },
        agora,
        rostoValido,
      );
      if (token.cancelado || saiuRef.current) {
        URL.revokeObjectURL(midia.url);
        return;
      }
      onAtualizarEfeitos({ palavraEscolhida: quadroRoleta.palavraAtual });

      // Boomerang opcional (só no modo Foto e se aparelho grava MP4)
      let boomerangPromessa: Promise<MidiaCapturada | null> | undefined;
      if (recursos.boomerang.ativo && suporteVideo.suportado && suporteVideo.mime && videoRef.current) {
        setCapturandoBoomerang(true);
        const quadros = await capturarQuadrosBoomerang(videoRef.current);
        if (token.cancelado || saiuRef.current) {
          for (const quadro of quadros) quadro.close();
          URL.revokeObjectURL(midia.url);
          return;
        }
        setCapturandoBoomerang(false);
        if (quadros.length >= 4) {
          boomerangPromessa = montarVideoBoomerang(
            quadros,
            suporteVideo.mime,
            dadosFoto,
            agora,
            rostoValido,
          );
        }
      }

      onCapturar({
        midia,
        modo: "foto",
        ...(boomerangPromessa ? { boomerangPromessa } : {}),
      });
    } catch (erro) {
      registrarErroApp("captura", erro);
      setErroCaptura("Não foi possível tirar a foto. Tente novamente.");
    } finally {
      setCapturandoBoomerang(false);
      setCapturandoFoto(false);
    }
  }, [
    capturandoFoto,
    dispararFlashTela,
    executarCabine,
    executarContagem,
    dicasPose,
    modo,
    onAtualizarEfeitos,
    onCapturar,
    recursos.boomerang.ativo,
    recursos.cabine.ativo,
    recursos.timer.ativo,
    recursos.timer.aviso_segundos,
    roletaRef,
    suporteVideo.mime,
    suporteVideo.suportado,
    timerValor,
    videoRef,
  ]);

  const surpresa = useReveleSe({ efeitosRef, anteriorRef: ultimaSurpresaRef,
    palavras: palavrasRef.current, config: recursos.revele_se, bloqueado: capturandoFoto || gravando || sequenciaAtiva,
    modo, onAtualizar: onAtualizarEfeitos, onPalavra: handleEscolherPalavra,
    onContagem: (segundos, token) => executarContagem(segundos, token, {
      titulo: "Faça sua pose!", dica: obterDicaPose(efeitosRef.current.palavraAtiva ? efeitosRef.current.palavraEscolhida : null, dicasPose), revelar: true,
      avisoSegundos: recursos.revele_se.aviso_segundos,
    }), onCapturar: handleTirarFoto });
  cancelarSurpresaRef.current = surpresa.cancelar;
  pausarFlashesRef.current = sequenciaAtiva || surpresa.ativo || contagem !== null || capturandoFoto;

  const handleIniciarVideo = useCallback((): boolean => {
    if (!suporteVideo.suportado || !suporteVideo.mime || gravacaoRef.current ||
      finalizandoRef.current || capturandoFoto || surpresa.ativo) return false;
    setErroCaptura(null);
    try {
      gravacaoRef.current = iniciarGravacaoVideo(suporteVideo.mime, () => void finalizarGravacao());
      setGravando(true);
      setProgressoVideo(0);
      return true;
    } catch (erro) {
      registrarErroApp("video", erro);
      gravacaoRef.current = null;
      setGravando(false);
      setErroCaptura("Não foi possível gravar o vídeo neste aparelho.");
      return false;
    }
  }, [capturandoFoto, surpresa.ativo, suporteVideo.mime, suporteVideo.suportado, finalizarGravacao]);

  return (
    <main className="camera-screen relative flex h-app w-full flex-col items-center overflow-hidden">
      <ControlesTopoCamera
        modo={modo}
        cabineAtiva={recursos.cabine.ativo}
        timerAtivo={recursos.timer.ativo}
        timerValor={timerValor}
        rotuloTimer={rotuloTimer}
        gravando={gravando || capturandoBoomerang}
        sequenciaAtiva={sequenciaAtiva || surpresa.ativo}
        miniaturasCabine={miniaturasCabine}
        onMudarModo={onMudarModo}
        onAlternarTimer={handleAlternarTimer}
        onInicio={handleInicio}
      />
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
        <OverlaysCamera contagem={contagem} capturandoBoomerang={capturandoBoomerang}
          sorteado={surpresa.seloSorteado} onPularAviso={pularAviso} />
        {gravando && <span role="status" aria-label="Tempo de gravação" className="camera-recording-time">
          {`0:${String(Math.floor(progressoVideo * PARAMETROS_MIDIA.videoDuracaoMaxMs / 1000)).padStart(2, "0")}`}
        </span>}
        </div>
        {erroCaptura && <p role="alert" className="camera-error">{erroCaptura}</p>}
      </div>

      {/* Flash suave de obturador; movimento reduzido usa só um leve escurecimento. */}
      {flashObturador && (
        <div
          aria-hidden="true"
          className="camera-shutter-flash pointer-events-none fixed inset-0 z-30"
        />
      )}

      {/* Barra inferior com abas de efeitos e disparo */}
      <section aria-label="Controles da câmera" className="camera-panel relative z-20 w-full shrink-0">
        <BarraEfeitos
          efeitos={efeitos}
          palavras={palavrasRef.current}
          quadroRef={quadroMiniaturasRef}
          gravando={gravando}
          progressoVideo={progressoVideo}
          capturandoFoto={capturandoFoto}
          ocultarLaterais={gravando || contagem !== null || capturandoFoto}
          sorteando={surpresa.ativo}
          categoriaSorteio={surpresa.categoria}
          reveleSeAtivo={recursos.revele_se.ativo}
          onReveleSe={() => { if (surpresa.ativo) cancelarContagem(); void surpresa.iniciar(); }}
          suportaVideo={!apenasMolduras && modo === "foto" && suporteVideo.suportado}
          categorias={apenasMolduras ? ["moldura"] : undefined}
          onTirarFoto={() => void handleTirarFoto()}
          onIniciarVideo={handleIniciarVideo}
          onPararVideo={() => void finalizarGravacao()}
          onAtualizar={onAtualizarEfeitos}
          onSortearPalavra={handleSortearPalavra}
          onEscolherPalavra={handleEscolherPalavra}
        />

      </section>
    </main>
  );
}