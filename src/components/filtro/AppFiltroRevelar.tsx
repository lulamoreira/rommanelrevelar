import { dadosLegaisCompletos } from "@/lib/dados-legais";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  PALAVRAS_ESTILO,
  PARAMETROS_MIDIA,
  type EstadoEfeitos,
} from "@/config/filtro";
import {
  ErroCamera,
  GerenciadorCamera,
  type ErroCameraTipo,
} from "@/filtro/camera/gerenciadorCamera";
import type { MidiaCapturada } from "@/filtro/captura/capturaMidia";
import { aplicarCodigoLojaDaVersao, ehNavegadorDeApp, extrairCodigoLoja } from "@/filtro/puros/ambiente";
import { capacidadesDaVersao } from "@/filtro/puros/versoes";
import { iniciarRoleta, type EstadoRoleta } from "@/filtro/puros/roleta";
import { TelaAbertura } from "./TelaAbertura";
import { TelaCamera, type ResultadoCapturaCamera } from "./TelaCamera";
import { TelaDescansoQuiosque } from "./TelaDescansoQuiosque";
import { TelaErroCamera } from "./TelaErroCamera";
import { TelaNavegadorApp } from "./TelaNavegadorApp";
import { TelaResultado } from "./TelaResultado";
import { useEfeitosVisita } from "./useEfeitosVisita";
import { lerModoQuiosqueDaUrl } from "@/filtro/puros/recursosLoja";
import { carregarConfiguracaoAtiva } from "@/filtro/configCliente";
import { definirMetricasAtivas, iniciarColetorMetricas, registrarEvento } from "@/filtro/metricas";
import { CONFIG_PADRAO, type ConfiguracaoSistema } from "@/lib/config-dinamica";
import { useNavegacaoFiltro } from "./useNavegacaoFiltro";
import type { TelaFiltro } from "@/filtro/puros/navegacao";
import { useRetencaoCamera } from "./useRetencaoCamera";
import { LimiteErroApp } from "./LimiteErroApp";
import { definirContextoErros, registrarErroApp } from "@/filtro/errosApp";

type TelaAtiva = TelaFiltro;

export default function AppFiltroRevelar() {
  const [quiosquePorUrl] = useState<boolean>(() =>
    typeof window !== "undefined" ? lerModoQuiosqueDaUrl(window.location.search) : false,
  );
  const [telaInicial] = useState<TelaAtiva>(() => {
    if (typeof window !== "undefined" && lerModoQuiosqueDaUrl(window.location.search)) {
      return "descanso";
    }
    return typeof navigator !== "undefined" && (ehNavegadorDeApp(navigator.userAgent, navigator.maxTouchPoints)
      || typeof navigator.mediaDevices?.getUserMedia !== "function")
      ? "navegador_app"
      : "abertura";
  });
  const { tela, navegar, voltar, inicio } = useNavegacaoFiltro(telaInicial);
  const [erroCamera, setErroCamera] = useState<ErroCameraTipo>("permissao_negada");
  const [orientarPermissao, setOrientarPermissao] = useState(false);
  const [abrindoCamera, setAbrindoCamera] = useState(false);
  const visita = useEfeitosVisita();
  const { efeitos, atualizar: atualizarEfeitos, aplicarConfiguracao, resetar: resetarEfeitos } = visita;
  const [config, setConfig] = useState<ConfiguracaoSistema>(CONFIG_PADRAO);
  const [codigoLoja, setCodigoLoja] = useState<string | null>(null);
  const [midia, setMidia] = useState<MidiaCapturada | null>(null);
  const [modoMidia, setModoMidia] = useState<"foto" | "cabine" | "video">("foto");
  const [palavraCabine, setPalavraCabine] = useState<string | null>(null);
  const [boomerangMidia, setBoomerangMidia] = useState<MidiaCapturada | null>(null);
  const [boomerangStatus, setBoomerangStatus] = useState<"inativo" | "montando" | "pronto">("inativo");
  const boomerangIdRef = useRef(0);
  const telaNavegadorRegistradaRef = useRef(false);
  const capacidades = capacidadesDaVersao(config.versao);
  const modoQuiosque = capacidades.quiosque && (quiosquePorUrl || config.recursos.quiosque.ativo);

  const gerenciadorRef = useRef<GerenciadorCamera | null>(null);
  const aberturaEmAndamentoRef = useRef(false);
  const aberturaAutomaticaRef = useRef<() => boolean>(() => false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const roletaRef = useRef<EstadoRoleta | null>(null);
  const ultimaSurpresaRef = useRef<EstadoEfeitos | null>(null);
  const telaRef = useRef<TelaAtiva>(tela);
  telaRef.current = tela;
  definirContextoErros(tela === "descanso" ? "quiosque" : tela === "erro" ? "camera" : tela === "navegador_app" ? "abertura" : tela, codigoLoja);

  if (!gerenciadorRef.current) {
    gerenciadorRef.current = new GerenciadorCamera();
  }

  const { recuperar: recuperarCamera, permitirNovaTentativa } = useRetencaoCamera({
    tela, modoQuiosque, gerenciador: gerenciadorRef.current,
    onRetomar: () => aberturaAutomaticaRef.current(),
  });

  // Lê ?loja=CODIGO da URL e guarda em sessionStorage
  useEffect(() => {
    // A loja só é lida/guardada depois de saber a versão (Light e SC ignoram ?loja=).
    let lojaLembrada: string | null = null;
    try { lojaLembrada = sessionStorage.getItem("revelar_codigo_loja"); } catch { /* opcional */ }
    const lojaCandidata = extrairCodigoLoja(window.location.search) ?? lojaLembrada;
    const pararMetricas = iniciarColetorMetricas();
    let ativo = true;
    void carregarConfiguracaoAtiva(lojaCandidata).then((carregada) => {
      if (!ativo) return;
      const loja = aplicarCodigoLojaDaVersao(capacidadesDaVersao(carregada.versao).lojas);
      setCodigoLoja(loja);
      registrarEvento({ tipo: "abriu", loja });
      setConfig(carregada);
      if (aplicarConfiguracao(carregada.efeitos_iniciais)) roletaRef.current = null;
      definirMetricasAtivas(carregada.recursos.metricas.ativo);
      if (!capacidadesDaVersao(carregada.versao).quiosque && telaRef.current === "descanso") {
        navegar("abertura", true);
      } else if (carregada.recursos.quiosque.ativo && telaRef.current === "abertura") {
        navegar("descanso", true);
      }
    });
    return () => {
      ativo = false;
      pararMetricas();
    };
  }, [navegar, aplicarConfiguracao]);

  useEffect(() => {
    if (tela !== "navegador_app") { telaNavegadorRegistradaRef.current = false; return; }
    if (telaNavegadorRegistradaRef.current) return;
    telaNavegadorRegistradaRef.current = true;
    registrarEvento({ tipo: "navegador_app" });
  }, [tela]);

  // Reseta completamente o quiosque e limpa a memória do tablet
  const resetarParaDescanso = useCallback(() => {
    boomerangIdRef.current += 1;
    setMidia(null);
    setBoomerangMidia(null);
    setBoomerangStatus("inativo");
    setPalavraCabine(null);
    resetarEfeitos(config.efeitos_iniciais);
    roletaRef.current = null;
    ultimaSurpresaRef.current = null;
    try {
      sessionStorage.removeItem("revelar-cadastro-dispensado");
    } catch {
      // ignora em ambiente sem storage
    }
    navegar("descanso", true);
  }, [navegar, resetarEfeitos, config.efeitos_iniciais]);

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

  const abrirOuReaproveitarCamera = useCallback(async (automatica = false) => {
    const gerenciador = gerenciadorRef.current;
    if (!gerenciador || aberturaEmAndamentoRef.current) return;
    const telaOrigem = telaRef.current;
    if (typeof navigator.mediaDevices?.getUserMedia !== "function") {
      registrarErroApp("camera", new Error("Acesso à câmera não disponível neste navegador"));
      navegar("navegador_app", true);
      return;
    }

    if (!automatica) permitirNovaTentativa();
    aberturaEmAndamentoRef.current = true;
    setAbrindoCamera(true);
    setOrientarPermissao(false);
    try {
      const stream = await gerenciador.garantirStream(recuperarCamera);

      if (videoRef.current) {
        await gerenciador.anexarAoVideo(videoRef.current, stream);
      }
      // A pending camera request must not bring a user back after navigation.
      if (document.hidden || telaRef.current !== telaOrigem) return;
      registrarEvento({ tipo: "camera_ok" });
      navegar("camera", telaOrigem === "camera" || telaOrigem === "erro");
    } catch (erro) {
      registrarErroApp("camera", erro);
      setOrientarPermissao(automatica);
      if (erro instanceof ErroCamera) {
        setErroCamera(erro.tipo);
        if (erro.tipo === "permissao_negada") registrarEvento({ tipo: "camera_negada" });
      } else {
        setErroCamera("indisponivel");
      }
      if (!document.hidden && telaRef.current === telaOrigem) {
        const embutido = telaOrigem === "navegador_app" || ehNavegadorDeApp(navigator.userAgent, navigator.maxTouchPoints);
        navegar(embutido ? "navegador_app" : "erro", embutido || telaOrigem === "camera" || telaOrigem === "erro");
      }
    } finally {
      aberturaEmAndamentoRef.current = false;
      setAbrindoCamera(false);
      // Um retorno rápido pode ocorrer enquanto video.play ainda está terminando.
      if (telaRef.current === "camera" && gerenciador.precisaRecuperar()) recuperarCamera();
    }
  }, [navegar, recuperarCamera, permitirNovaTentativa]);
  aberturaAutomaticaRef.current = () => {
    if (aberturaEmAndamentoRef.current) return false;
    void abrirOuReaproveitarCamera(true);
    return true;
  };

  // Retorno da página de compartilhamento para a câmera.
  useEffect(() => {
    try {
      if (sessionStorage.getItem("revelar-abrir-camera") !== "1") return;
      sessionStorage.removeItem("revelar-abrir-camera");
      void abrirOuReaproveitarCamera();
    } catch { /* A storage restriction never prevents opening normally. */ }
  }, [abrirOuReaproveitarCamera]);

  useEffect(() => {
    if (tela !== "camera" && tela !== "resultado" && tela !== "cadastro") {
      boomerangIdRef.current += 1;
      setMidia(null);
      setBoomerangMidia(null);
      setBoomerangStatus("inativo");
    }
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
    atualizarEfeitos(parcial);
  }, [config.palavras, efeitos.palavraAtiva, efeitos.palavraEscolhida, atualizarEfeitos]);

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
    navegar("resultado");
  }, [efeitos, navegar]);

  const handleTirarOutra = useCallback(() => {
    voltar();
  }, [voltar]);
  const recomecar = useCallback(() => {
    boomerangIdRef.current += 1;
    setMidia(null); setBoomerangMidia(null); setBoomerangStatus("inativo");
    navegar("abertura", true);
  }, [navegar]);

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

      <LimiteErroApp onRecomecar={recomecar} etapa={tela === "camera" ? "camera" : "resultado"}>
      {tela === "navegador_app" && (
        <TelaNavegadorApp onInicio={inicio} carregando={abrindoCamera} onContinuarMesmoAssim={() => void abrirOuReaproveitarCamera()} />
      )}

      {tela === "descanso" && (
        <TelaDescansoQuiosque onComecar={() => navegar("abertura", true)} />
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
          dicasPose={config.dicas_pose}
          recursos={config.recursos}
          modo={visita.modo}
          onMudarModo={visita.setModo}
          timerValor={visita.timer}
          onMudarTimer={visita.setTimer}
          onAtualizarEfeitos={handleAtualizarEfeitos}
          onCapturar={handleCapturar}
          roletaRef={roletaRef}
          ultimaSurpresaRef={ultimaSurpresaRef}
          onInicio={inicio}
          apenasMolduras={!capacidades.efeitosExtras}
        />
      )}

      {(tela === "resultado" || tela === "cadastro") && midia && (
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
          mostrarCadastro={capacidades.cadastro && config.recursos.cadastro.ativo && dadosLegaisCompletos(config.dados_legais)}
          privacidadeSimples={!capacidades.lgpdCompleta}
          produtosSemLoja={!capacidades.lojas}
          dadosLegais={config.dados_legais}
          onTirarOutra={handleTirarOutra}
          onInicio={inicio}
          onConcluirQuiosque={resetarParaDescanso}
          cadastroAberto={tela === "cadastro"}
          onCadastroChange={(aberto) => {
            if (aberto) navegar("cadastro");
            else if (telaRef.current === "cadastro") voltar();
          }}
        />
      )}

      {tela === "erro" && (
        <TelaErroCamera
          tipo={erroCamera}
          orientarPermissao={orientarPermissao}
          onTentarDeNovo={() => void abrirOuReaproveitarCamera()}
          onInicio={inicio}
        />
      )}
      </LimiteErroApp>
    </>
  );
}