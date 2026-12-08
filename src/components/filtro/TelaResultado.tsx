import { lazy, Suspense, useEffect, useState } from "react";
import { Download, LoaderCircle, QrCode, RotateCcw, Share2 } from "lucide-react";
import { FRASES, type EstadoEfeitos } from "@/config/filtro";
import type { MidiaCapturada } from "@/filtro/captura/capturaMidia";
import { useSalvarMidia } from "./useSalvarMidia";
import { AvisosSalvar } from "./AvisosSalvar";
import { Button } from "@/components/ui/button";
import { registrarEvento } from "@/filtro/metricas";
import { CONFIG_PADRAO, type RecursosConfig } from "@/lib/config-dinamica";
import { cn } from "@/lib/utils";
import { BotaoRetorno } from "./BotaoRetorno";
import { FolhaPolitica } from "@/components/privacidade/FolhaPolitica";
import { DADOS_LEGAIS_PADRAO, type DadosLegais } from "@/lib/dados-legais";
const CadastroOpcional = lazy(() => import("./CadastroOpcional"));
const CarrosselProdutos = lazy(() => import("./CarrosselProdutos"));
const ModalQuiosqueQr = lazy(() => import("./ModalQuiosqueQr"));

export interface TelaResultadoProps {
  midia: MidiaCapturada;
  modoCaptura?: "foto" | "cabine" | "video";
  boomerangMidia?: MidiaCapturada | null;
  boomerangStatus?: "inativo" | "montando" | "pronto";
  revelacaoAnimada?: boolean;
  palavraRecomendacao?: string | null;
  recursos?: RecursosConfig;
  loja?: string | null;
  modoQuiosque?: boolean;
  onTirarOutra: () => void;
  onInicio: () => void;
  onConcluirQuiosque?: () => void;
  efeitos: EstadoEfeitos;
  mostrarCadastro?: boolean;
  cadastroAberto?: boolean;
  onCadastroChange?: (aberto: boolean) => void;
  dadosLegais?: DadosLegais;
  /** Light/SC: aviso simples em vez da política completa. */
  privacidadeSimples?: boolean;
  /** SC: produtos ignoram o filtro de lojas. */
  produtosSemLoja?: boolean;
}

export function TelaResultado({
  midia,
  modoCaptura = "foto",
  boomerangMidia = null,
  boomerangStatus = "inativo",
  revelacaoAnimada = true,
  palavraRecomendacao = null,
  recursos = CONFIG_PADRAO.recursos,
  loja = null,
  modoQuiosque = false,
  efeitos,
  mostrarCadastro = true,
  onTirarOutra,
  onInicio,
  onConcluirQuiosque,
  cadastroAberto = false,
  onCadastroChange,
  dadosLegais = DADOS_LEGAIS_PADRAO,
  privacidadeSimples = false,
  produtosSemLoja = false,
}: TelaResultadoProps) {
  const [politicaAberta, setPoliticaAberta] = useState(false);
  const [selecao, setSelecao] = useState<"foto" | "boomerang">("foto");
  const [pulouRevelacao, setPulouRevelacao] = useState(!revelacaoAnimada);
  const [modalQrAberto, setModalQrAberto] = useState(false);

  useEffect(() => {
    setSelecao("foto");
    setPulouRevelacao(!revelacaoAnimada);
  }, [midia.url, revelacaoAnimada]);

  const usarBoomerang = selecao === "boomerang" && boomerangStatus === "pronto" && boomerangMidia !== null;
  const midiaAtiva = usarBoomerang ? boomerangMidia : midia;
  const modoAtivo = usarBoomerang ? "boomerang" : modoCaptura;

  const salvar = useSalvarMidia(midiaAtiva, (resultado) => {
      if (resultado === "compartilhado") {
        registrarEvento({
          tipo: "compartilhou",
          modo: modoAtivo,
          moldura: efeitos.moldura,
          aplique: efeitos.aplique ?? "nenhum",
          palavra: efeitos.palavraAtiva ? efeitos.palavraEscolhida : null,
        });
      } else if (resultado === "baixado" || resultado === "salvo_menu" || resultado === "salvo_pasta" || resultado === "baixado_desktop") {
        registrarEvento({
          tipo: "baixou",
          modo: modoAtivo,
          moldura: efeitos.moldura,
          aplique: efeitos.aplique ?? "nenhum",
          palavra: efeitos.palavraAtiva ? efeitos.palavraEscolhida : null,
        });
      }
  });

  const mostrarSeletorBoomerang = boomerangStatus === "montando" || (boomerangStatus === "pronto" && boomerangMidia !== null);

  return (
    <main className="bg-campanha safe-pt safe-pb flex min-h-app w-full flex-col items-center justify-between overflow-hidden px-5 text-center text-papel">
      <header className="screen-return-bar justify-between"><BotaoRetorno destino="Câmera" className="resultado-retorno" onClick={onTirarOutra} /><BotaoRetorno className="resultado-retorno" onClick={onInicio} /></header>
      <AvisosSalvar midia={midiaAtiva} dica={salvar.dica} sobreposicao={salvar.sobreposicao} fechar={salvar.fechar} />
      {/* Peça final inclinada (-2°) com sombra suave, como uma foto apoiada na mesa */}
      <div className="my-auto flex w-full max-w-[330px] flex-col items-center gap-3 py-4">
        <div
          onClick={() => {
            if (!pulouRevelacao) setPulouRevelacao(true);
          }}
          className={cn(
            "resultado-peca relative -rotate-2 overflow-hidden rounded-2xl bg-papel/20 shadow-[0_22px_50px_rgba(78,48,77,0.42)] ring-1 ring-papel/40",
            revelacaoAnimada && !pulouRevelacao && "is-revelando",
          )}
        >
          {midiaAtiva.tipo === "foto" ? (
            <img
              src={midiaAtiva.url}
              alt="Sua foto no Filtro REVELAR"
              className="resultado-midia block max-h-[calc(var(--app-altura)*0.48)] w-auto object-contain"
            />
          ) : (
            <video
              key={midiaAtiva.url}
              src={midiaAtiva.url}
              autoPlay
              loop
              muted
              playsInline
              controls
              className="resultado-midia block max-h-[calc(var(--app-altura)*0.48)] w-auto object-contain"
            />
          )}
          {revelacaoAnimada && !pulouRevelacao && (
            <span aria-hidden="true" className="resultado-veu" />
          )}
        </div>

        {mostrarSeletorBoomerang && (
          <div role="tablist" aria-label="Formato da peça" className="resultado-seletor-midia">
            <button
              type="button"
              role="tab"
              aria-selected={selecao === "foto"}
              className={cn("resultado-seletor-pill", selecao === "foto" && "is-active")}
              onClick={() => setSelecao("foto")}
            >
              Foto
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selecao === "boomerang"}
              disabled={boomerangStatus === "montando"}
              className={cn("resultado-seletor-pill", selecao === "boomerang" && "is-active")}
              onClick={() => setSelecao("boomerang")}
            >
              {boomerangStatus === "montando" && (
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              Boomerang
            </button>
          </div>
        )}
      </div>

      {/* Ações principais */}
      <section className="flex w-full max-w-xs flex-col items-center gap-3 pb-1">
        <Button variant="camera"
          type="button"
          onClick={() => salvar.executar("compartilhar")}
          disabled={salvar.ocupado}
          className="btn-primario-campanha inline-flex w-full items-center justify-center gap-2 px-6 text-base disabled:opacity-70"
        >
          <Share2 className="h-5 w-5" aria-hidden="true" />
          <span>Compartilhar</span>
        </Button>

        <div className="grid w-full grid-cols-2 gap-2.5">
          {modoQuiosque ? (
            <Button variant="camera"
              type="button"
              onClick={() => setModalQrAberto(true)}
              className="btn-contorno-campanha inline-flex items-center justify-center gap-1.5 px-3 text-xs leading-tight"
            >
              <QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Levar para o meu celular</span>
            </Button>
          ) : (
            <Button variant="camera"
              type="button"
              onClick={() => salvar.executar("salvar")}
              disabled={salvar.ocupado}
              className="btn-contorno-campanha inline-flex items-center justify-center gap-2 px-4 text-sm"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Salvar</span>
            </Button>
          )}

          <button
            type="button"
            onClick={onTirarOutra}
            className="btn-contorno-campanha inline-flex items-center justify-center gap-2 px-4 text-sm"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Tirar outra</span>
          </button>
        </div>

        {recursos.combina_com.ativo && (
          <Suspense fallback={null}>
            <CarrosselProdutos
              palavra={palavraRecomendacao}
              loja={loja}
              ignorarLojas={produtosSemLoja}
              maxProdutos={recursos.combina_com.max_produtos}
              moldura={efeitos.moldura}
              aplique={efeitos.aplique ?? "nenhum"}
            />
          </Suspense>
        )}

        {mostrarCadastro && (
          <Suspense fallback={null}>
            <CadastroOpcional
              efeitos={efeitos}
              brinde={recursos.brinde}
              loja={loja}
              abertoControlado={cadastroAberto}
              onAbertoChange={onCadastroChange}
              dadosLegais={dadosLegais}
              validadeHoras={recursos.quiosque.validade_horas}
            />
          </Suspense>
        )}
        <p className="sombra-texto-campanha mt-2 text-xs font-normal text-papel/95">
          {FRASES.rodapeResultado}
        </p>
        <button type="button" className="link-privacidade sombra-texto-campanha min-h-11 text-xs font-semibold text-papel/95" onClick={() => setPoliticaAberta(true)}>
          Privacidade
        </button>
      </section>

      {modoQuiosque && modalQrAberto && (
        <Suspense fallback={null}>
          <ModalQuiosqueQr
            aberto={modalQrAberto}
            midia={midiaAtiva}
            validadeHoras={recursos.quiosque.validade_horas}
            loja={loja}
            moldura={efeitos.moldura}
            aplique={efeitos.aplique ?? "nenhum"}
            palavra={palavraRecomendacao}
            modo={modoAtivo}
            dadosLegais={dadosLegais}
            onFechar={() => setModalQrAberto(false)}
            onPronto={() => {
              setModalQrAberto(false);
              onConcluirQuiosque?.();
            }}
          />
        </Suspense>
      )}
      {politicaAberta && (
        <FolhaPolitica simples={privacidadeSimples} dadosLegais={dadosLegais} validadeHoras={recursos.quiosque.validade_horas} onVoltar={() => setPoliticaAberta(false)} />
      )}
    </main>
  );
}