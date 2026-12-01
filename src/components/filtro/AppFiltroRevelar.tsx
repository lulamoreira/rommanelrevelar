import { useCallback, useEffect, useRef, useState } from "react";
import {
  PALAVRAS_ESTILO,
  PARAMETROS_MIDIA,
  PRESET_INICIAL,
  type EstadoEfeitos,
} from "@/config/filtro";
import {
  ErroCamera,
  GerenciadorCamera,
  type ErroCameraTipo,
} from "@/filtro/camera/gerenciadorCamera";
import type { MidiaCapturada } from "@/filtro/captura/capturaMidia";
import { ehNavegadorDeApp, salvarCodigoLojaDaUrl } from "@/filtro/puros/ambiente";
import { iniciarRoleta, type EstadoRoleta } from "@/filtro/puros/roleta";
import { TelaAbertura } from "./TelaAbertura";
import { TelaCamera, type ResultadoCapturaCamera } from "./TelaCamera";
import { TelaDescansoQuiosque } from "./TelaDescansoQuiosque";
import { TelaErroCamera } from "./TelaErroCamera";
import { TelaNavegadorApp } from "./TelaNavegadorApp";
import { TelaResultado } from "./TelaResultado";
import { obterApliquePadrao } from "@/filtro/puros/apliques";
import { lerModoQuiosqueDaUrl } from "@/filtro/puros/recursosLoja";
import { carregarConfiguracaoAtiva } from "@/filtro/configCliente";
import { definirMetricasAtivas, iniciarColetorMetricas, registrarEvento } from "@/filtro/metricas";
import { CONFIG_PADRAO, type ConfiguracaoSistema } from "@/lib/config-dinamica";

type TelaAtiva = "descanso" | "abertura" | "navegador_app" | "camera" | "resultado" | "erro";

export default function AppFiltroRevelar() {
  const [quiosquePorUrl] = useState<boolean>(() =>
    typeof window !== "undefined" ? lerModoQuiosqueDaUrl(window.location.search) : false,
  );
  const [tela, setTela] = useState<TelaAtiva>(() => {
    if (typeof window !== "undefined" && lerModoQuiosqueDaUrl(window.location.search)) {
      return "descanso";
    }
    return typeof navigator !== "undefined" && ehNavegadorDeApp(navigator.userAgent)
      ? "navegador_app"
      : "abertura";
  });
  const [erroCamera, setErroCamera] = useState<ErroCameraTipo>("permissao_negada");
  const [abrindoCamera, setAbrindoCamera] = useState(false);
  const [efeitos, setEfeitos] = useState<EstadoEfeitos>(PRESET_INICIAL);
  const [config, setConfig] = useState<ConfiguracaoSistema>(CONFIG_PADRAO);
  const [codigoLoja, setCodigoLoja] = useState<string | null>(null);
  const [midia, setMidia] = useState<MidiaCapturada | null>(null);
  const [modoMidia, setModoMidia] = useState<"foto" | "cabine" | "video">("foto");
  const [palavraCabine, setPalavraCabine] = useState<string | null>(null);
  const [boomerangMidia, setBoomerangMidia] = useState<MidiaCapturada | null>(null);
  const [boomerangStatus, setBoomerangStatus] = useState<"inativo" | "montando" | "pronto">("inativo");
  const boomerangIdRef = useRef(0);
  const modoQuiosque = quiosquePorUrl || config.recursos.quiosque.ativo;

  const gerenciadorRef = useRef<GerenciadorCamera | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const roletaRef = useRef<EstadoRoleta | null>(null);
  const telaRef = useRef<TelaAtiva>(tela);
  telaRef.current = tela;

  if (!gerenciadorRef.current) {
    gerenciadorRef.current = new GerenciadorCamera();
  }

  // Lê ?loja=CODIGO da URL e guarda em sessionStorage
  useEffect(() => {
    const loja = salvarCodigoLojaDaUrl();
    setCodigoLoja(loja);
    const pararMetricas = iniciarColetorMetricas();
    registrarEvento({ tipo: "abriu", loja });
    let ativo = true;
    void carregarConfiguracaoAtiva(loja).then((carregada) => {
      if (!ativo) return;
      setConfig(carregada);
      definirMetricasAtivas(carregada.recursos.metricas.ativo);
      if (carregada.recursos.quiosque.ativo && telaRef.current === "abertura") {
        setTela("descanso");
      }
    });
    return () => {
      ativo = false;
      pararMetricas();
    };
  }, []);

  // Reseta completamente o quiosque e limpa a memória do tablet
  const resetarParaDescanso = useCallback(() => {
    boomerangIdRef.current += 1;
    gerenciadorRef.current?.desligar();
    setMidia(null);
    setBoomerangMidia(null);
    setBoomerangStatus("inativo");
    setPalavraCabine(null);
    setEfeitos(PRESET_INICIAL);
    try {
      sessionStorage.removeItem("revelar-cadastro-dispensado");
    } catch {
      // ignora em ambiente sem storage
    }
    setTela("descanso");
  }, []);

  // Inatividade global no modo quiosque: após descanso_segundos sem toque, volta ao descanso
  useEffect(() => {
    if (!modoQuiosque || tela === "descanso") return;
    const timeoutMs = Math.max(10, config.recursos.quiosque.descanso_segundos) * 1000;
    let timerId = window.setTimeout(resetarParaDescanso, timeoutMs);

    const reiniciar = () => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(resetarParaDescanso, timeoutMs);
    };

    const eventos = ["pointerdown", "touchstart", "keydown", "click"] as const;
    for (const ev of eventos) window.addEventListener(ev, reiniciar, { passive: true });
    return () => {
      window.clearTimeout(timerId);
      for (const ev of eventos) window.removeEventListener(ev, reiniciar);
    };
  }, [modoQuiosque, tela, config.recursos.quiosque.descanso_segundos, resetarParaDescanso]);

  const abrirOuReaproveitarCamera = useCallback(async () => {
    const gerenciador = gerenciadorRef.current;
    if (!gerenciador) return;

    setAbrindoCamera(true);
    try {
      const stream = await gerenciador.garantirStream(() => {
        // Track encerrada em segundo plano pelo iOS: reconecta ao voltar para a câmera
        if (!document.hidden && telaRef.current === "camera") {
          void abrirOuReaproveitarCamera();
        }
      });

      if (videoRef.current) {
        await gerenciador.anexarAoVideo(videoRef.current, stream);
      }
      registrarEvento({ tipo: "camera_ok" });
      setTela("camera");
    } catch (erro) {
      if (erro instanceof ErroCamera) {
        setErroCamera(erro.tipo);
        if (erro.tipo === "permissao_negada") registrarEvento({ tipo: "camera_negada" });
      } else {
        setErroCamera("indisponivel");
      }
      setTela("erro");
    } finally {
      setAbrindoCamera(false);
    }
  }, []);

  // Ciclo de vida da câmera: pagehide, 30 s em segundo plano e reconexão ao voltar
  useEffect(() => {
    let timerOculto: number | null = null;

    const onPageHide = () => {
      gerenciadorRef.current?.desligar();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        timerOculto = window.setTimeout(() => {
          gerenciadorRef.current?.desligar();
        }, PARAMETROS_MIDIA.cameraTimeoutOcultoMs);
      } else {
        if (timerOculto !== null) {
          window.clearTimeout(timerOculto);
          timerOculto = null;
        }
        // Se estava na câmera e a track foi morta pelo iOS, reconecta sem perder efeitos
        if (telaRef.current === "camera" && !gerenciadorRef.current?.estaAtiva()) {
          void abrirOuReaproveitarCamera();
        }
      }
    };

    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      if (timerOculto !== null) window.clearTimeout(timerOculto);
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      gerenciadorRef.current?.desligar();
    };
  }, [abrirOuReaproveitarCamera]);

  // Desliga a câmera após 3 min parado na tela de resultado
  useEffect(() => {
    if (tela !== "resultado") return;
    const timer = window.setTimeout(() => {
      gerenciadorRef.current?.desligar();
    }, PARAMETROS_MIDIA.cameraTimeoutResultadoMs);
    return () => window.clearTimeout(timer);
  }, [tela]);

  // Revoga ObjectURL anterior quando muda ou desmonta
  useEffect(() => {
    return () => {
      if (midia) URL.revokeObjectURL(midia.url);
    };
  }, [midia]);

  useEffect(() => {
    return () => {
      if (boomerangMidia) URL.revokeObjectURL(boomerangMidia.url);
    };
  }, [boomerangMidia]);

  const handleAtualizarEfeitos = useCallback((parcial: Partial<EstadoEfeitos>) => {
    // Reinicia sincronicamente, antes de uma escolha explícita fixar sua palavra.
    // Um efeito pós-render sobrescreveria a escolha ao sair de "Sem palavra".
    if (parcial.palavraAtiva && !efeitos.palavraAtiva && !parcial.palavraEscolhida) {
      roletaRef.current = iniciarRoleta(config.palavras.length > 0 ? config.palavras : PALAVRAS_ESTILO, performance.now(),
        PARAMETROS_MIDIA.roletaDuracaoMs, efeitos.palavraEscolhida);
    }
    setEfeitos((anterior) => ({ ...anterior, ...parcial,
      ...(parcial.moldura && parcial.moldura !== anterior.moldura ? { transformacaoAplique: obterApliquePadrao(parcial.moldura) } : {}) }));
  }, [config.palavras, efeitos.palavraAtiva, efeitos.palavraEscolhida]);

  const handleCapturar = useCallback((resultado: ResultadoCapturaCamera) => {
    registrarEvento({
      tipo: resultado.modo,
      modo: resultado.modo,
      moldura: efeitos.moldura,
      aplique: efeitos.aplique ?? "nenhum",
      palavra: resultado.palavraPrimeiraPose ?? (efeitos.palavraAtiva ? efeitos.palavraEscolhida : null),
    });
    setMidia(resultado.midia);
    setModoMidia(resultado.modo);
    setPalavraCabine(resultado.palavraPrimeiraPose ?? null);
    setBoomerangMidia(null);
    const idAtual = ++boomerangIdRef.current;
    if (resultado.boomerangPromessa) {
      setBoomerangStatus("montando");
      void resultado.boomerangPromessa.then((videoBoom) => {
        if (boomerangIdRef.current !== idAtual) {
          if (videoBoom) URL.revokeObjectURL(videoBoom.url);
          return;
        }
        if (videoBoom) {
          setBoomerangMidia(videoBoom);
          setBoomerangStatus("pronto");
          registrarEvento({
            tipo: "boomerang",
            modo: "boomerang",
            moldura: efeitos.moldura,
            aplique: efeitos.aplique ?? "nenhum",
            palavra: efeitos.palavraAtiva ? efeitos.palavraEscolhida : null,
          });
        } else {
          setBoomerangStatus("inativo");
        }
      });
    } else {
      setBoomerangStatus("inativo");
    }
    setTela("resultado");
  }, [efeitos]);

  const handleTirarOutra = useCallback(() => {
    boomerangIdRef.current += 1;
    setMidia(null);
    setBoomerangMidia(null);
    setBoomerangStatus("inativo");
    // Reaproveita a mesma stream se ainda ativa (evita novo popup de permissão no iOS)
    if (gerenciadorRef.current?.estaAtiva()) {
      setTela("camera");
      const stream = gerenciadorRef.current.obterStreamAtual();
      if (stream && videoRef.current) {
        void gerenciadorRef.current.anexarAoVideo(videoRef.current, stream);
      }
    } else {
      void abrirOuReaproveitarCamera();
    }
  }, [abrirOuReaproveitarCamera]);

  return (
    <>
      {/* Elemento <video> oculto persistente para reaproveitar a mesma stream sem novo pedido no iOS */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        aria-hidden="true"
        className="pointer-events-none fixed h-px w-px opacity-0"
      />

      {tela === "navegador_app" && (
        <TelaNavegadorApp onContinuarMesmoAssim={() => setTela("abertura")} />
      )}

      {tela === "descanso" && (
        <TelaDescansoQuiosque onComecar={() => setTela("abertura")} />
      )}

      {tela === "abertura" && (
        <TelaAbertura
          carregando={abrindoCamera}
          modoQuiosque={modoQuiosque}
          validadeQuiosqueHoras={config.recursos.quiosque.validade_horas}
          onIniciar={() => void abrirOuReaproveitarCamera()}
        />
      )}

      {tela === "camera" && (
        <TelaCamera
          videoRef={videoRef}
          efeitos={efeitos}
          palavras={config.palavras}
          recursos={config.recursos}
          onAtualizarEfeitos={handleAtualizarEfeitos}
          onCapturar={handleCapturar}
          roletaRef={roletaRef}
        />
      )}

      {tela === "resultado" && midia && (
        <TelaResultado
          midia={midia}
          modoCaptura={modoMidia}
          boomerangMidia={boomerangMidia}
          boomerangStatus={boomerangStatus}
          revelacaoAnimada={config.recursos.revelacao_animada}
          efeitos={efeitos}
          palavraRecomendacao={
            modoMidia === "cabine"
              ? palavraCabine
              : efeitos.palavraAtiva
                ? efeitos.palavraEscolhida
                : null
          }
          recursos={config.recursos}
          loja={codigoLoja}
          modoQuiosque={modoQuiosque}
          mostrarCadastro={config.recursos.cadastro.ativo}
          onTirarOutra={handleTirarOutra}
          onConcluirQuiosque={resetarParaDescanso}
        />
      )}

      {tela === "erro" && (
        <TelaErroCamera
          tipo={erroCamera}
          onTentarDeNovo={() => void abrirOuReaproveitarCamera()}
        />
      )}
    </>
  );
}