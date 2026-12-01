import { useEffect, useRef, type RefObject, type ComponentProps } from "react";
import { Dice5, Zap, ZapOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { desenharQuadro, type DadosQuadro } from "@/filtro/desenho/desenharQuadro";
import { cn } from "@/lib/utils";
import type { RostoNoCanvas } from "@/filtro/puros/cover";
import { converterRostoParaEspelhado, type RostoNormalizado } from "@/filtro/puros/cover";
import type { CategoriaEfeito, OpcaoCamera } from "./opcoesCamera";
import { obterApliquePadrao } from "@/filtro/puros/apliques";

export interface QuadroMiniaturas {
  dados: DadosQuadro;
  rosto: RostoNormalizado | null;
  tempoMs: number;
}
export interface MiniaturaEfeitoProps extends ComponentProps<"button"> {
  opcao: OpcaoCamera;
  categoria: CategoriaEfeito;
  selecionada: boolean;
  quadroRef: RefObject<QuadroMiniaturas | null>;
  onSelecionar: NonNullable<ComponentProps<"button">["onClick"]>;
}
export function MiniaturaEfeito({ opcao, categoria, selecionada, quadroRef, onSelecionar, className, ...props }: MiniaturaEfeitoProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const origem = document.createElement("canvas");
    origem.width = categoria === "grao" ? 720 : 180;
    origem.height = categoria === "grao" ? 1280 : 320;
    const ctxOrigem = origem.getContext("2d");
    const atualizar = () => {
      if (document.hidden) return;
      const quadro = quadroRef.current;
      const ctx = canvasRef.current?.getContext("2d");
      if (!quadro || !ctx || !ctxOrigem) return;
      const video = quadro.dados.video;
      const vw = video instanceof HTMLVideoElement ? video.videoWidth : video?.width ?? 0;
      const vh = video instanceof HTMLVideoElement ? video.videoHeight : video?.height ?? 0;
      let rosto: RostoNoCanvas | null = null;
      if (quadro.rosto && vw > 0 && vh > 0) rosto = converterRostoParaEspelhado(quadro.rosto, vw, vh, origem.width, origem.height);
      const dados: DadosQuadro = { ...quadro.dados,
        efeitos: { ...quadro.dados.efeitos, ...opcao.parcial,
          ...(opcao.parcial.moldura || categoria === "aplique" ? { transformacaoAplique: obterApliquePadrao(opcao.parcial.moldura ?? quadro.dados.efeitos.moldura) } : {}) },
        palavraAtual: opcao.palavra ?? quadro.dados.palavraAtual,
        destinoPalavra: null,
      };
      desenharQuadro(ctxOrigem, origem.width, origem.height, dados, quadro.tempoMs, rosto);
      ctx.clearRect(0, 0, 120, 120);
      const lado = origem.width;
      ctx.drawImage(origem, 0, (origem.height - lado) / 2, lado, lado, 0, 0, 120, 120);
    };
    atualizar();
    const timer = window.setInterval(atualizar, 500);
    return () => window.clearInterval(timer);
  }, [categoria, opcao, quadroRef]);
  const Icone = opcao.icone === "dado" ? Dice5 : opcao.icone === "raio" ? Zap : ZapOff;
  return (
    <Button variant="camera" data-option={opcao.id} onClick={onSelecionar} aria-label={opcao.nome}
      role="option" aria-selected={selecionada} className={cn("camera-option", selecionada && "is-selected", className)} {...props}>
      <span className="camera-thumbnail">
        <canvas ref={canvasRef} width={120} height={120} aria-hidden="true" />
        {opcao.icone && <span className="camera-thumbnail-overlay"><Icone size={24} strokeWidth={1.5} aria-hidden="true" /></span>}
        {!opcao.icone && ["nenhum", "nenhuma", "desligado", "off"].includes(opcao.id) && <span className="camera-thumbnail-none" aria-hidden="true">⌀</span>}
        {opcao.palavra && <span className="camera-thumbnail-word">{opcao.palavra}</span>}
      </span>
    </Button>
  );
}
