import { useEffect, useRef, type PointerEvent, type RefObject } from "react";
import type { EstadoEfeitos, TransformacaoAplique } from "@/config/filtro";
import { apliqueSeguro, bloqueiosAplique, normalizarAplique, obterApliquePadrao, resolverColisaoAplique, retanguloAplique } from "@/filtro/puros/apliques";
import { converterRostoParaEspelhado, type RostoNoCanvas } from "@/filtro/puros/cover";
import type { QuadroMiniaturas } from "./MiniaturaEfeito";

interface Ponto { x: number; y: number }
export function useGestosAplique(efeitos: EstadoEfeitos, quadroRef: RefObject<QuadroMiniaturas | null>,
  atualizar: (parcial: Partial<EstadoEfeitos>) => void) {
  const pontos = useRef(new Map<number, Ponto>());
  const inicio = useRef<{ pontos: Ponto[]; transformacao: TransformacaoAplique } | null>(null);
  const pedido = useRef<TransformacaoAplique | null>(null);
  const ultimoToque = useRef(0);
  const animacao = useRef(0);
  useEffect(() => () => cancelAnimationFrame(animacao.current), []);
  const id = efeitos.aplique ?? "nenhum";
  const transformacao = efeitos.transformacaoAplique ?? obterApliquePadrao(efeitos.moldura);
  const rostoAtual = (): RostoNoCanvas | null => {
    const q = quadroRef.current;
    const video = q?.dados.video;
    if (!q?.rosto || !(video instanceof HTMLVideoElement) || !video.videoWidth) return null;
    return converterRostoParaEspelhado(q.rosto, video.videoWidth, video.videoHeight, 720, 1280);
  };
  const ponto = (e: PointerEvent<HTMLElement>): Ponto => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - r.x) / r.width, y: (e.clientY - r.y) / r.height };
  };
  const terminar = (e: PointerEvent<HTMLElement>) => {
    if (!pontos.current.has(e.pointerId)) return;
    pontos.current.delete(e.pointerId);
    if (pontos.current.size) { inicio.current = { pontos: [...pontos.current.values()], transformacao }; return; }
    inicio.current = null;
    const alvo = resolverColisaoAplique(id, pedido.current ?? transformacao, efeitos.moldura, rostoAtual(), 720, 1280);
    if (!alvo) return;
    const de = transformacao;
    const agora = performance.now();
    const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const passo = (t: number) => {
      const p = reduzido ? 1 : Math.min(1, (t - agora) / 220);
      const ease = 1 - Math.pow(1 - p, 3);
      atualizar({ transformacaoAplique: { ...alvo, x: de.x + (alvo.x - de.x) * ease, y: de.y + (alvo.y - de.y) * ease } });
      if (p < 1) animacao.current = requestAnimationFrame(passo);
    };
    cancelAnimationFrame(animacao.current); animacao.current = requestAnimationFrame(passo);
  };
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (id === "nenhum") return;
      const p = ponto(e);
      const visivel = resolverColisaoAplique(id, transformacao, efeitos.moldura, rostoAtual(), 720, 1280);
      if (!visivel) return;
      const r = retanguloAplique(id, visivel);
      if (!pontos.current.size && (p.x < r.x || p.x > r.x + r.largura || p.y < r.y || p.y > r.y + r.altura)) return;
      e.preventDefault(); e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId);
      cancelAnimationFrame(animacao.current);
      const agora = performance.now();
      if (!pontos.current.size && agora - ultimoToque.current < 300) {
        atualizar({ transformacaoAplique: obterApliquePadrao(efeitos.moldura) }); ultimoToque.current = 0; return;
      }
      ultimoToque.current = agora;
      pontos.current.set(e.pointerId, p);
      pedido.current = visivel;
      inicio.current = { pontos: [...pontos.current.values()], transformacao: visivel };
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (!pontos.current.has(e.pointerId) || !inicio.current) return;
      e.preventDefault(); e.stopPropagation(); pontos.current.set(e.pointerId, ponto(e));
      const atuais = [...pontos.current.values()];
      const base = inicio.current;
      const a = atuais[0], b = atuais[1], a0 = base.pontos[0], b0 = base.pontos[1];
      if (!a || !a0) return;
      let t = { ...base.transformacao, x: base.transformacao.x + a.x - a0.x, y: base.transformacao.y + a.y - a0.y };
      if (b && b0) {
        const d = Math.hypot(a.x - b.x, (a.y - b.y) * 16 / 9);
        const d0 = Math.hypot(a0.x - b0.x, (a0.y - b0.y) * 16 / 9);
        const ang = Math.atan2((b.y - a.y) * 16 / 9, b.x - a.x);
        const ang0 = Math.atan2((b0.y - a0.y) * 16 / 9, b0.x - a0.x);
        const delta = Math.atan2(Math.sin(ang - ang0), Math.cos(ang - ang0));
        t = { x: base.transformacao.x + (a.x + b.x - a0.x - b0.x) / 2,
          y: base.transformacao.y + (a.y + b.y - a0.y - b0.y) / 2,
          largura: base.transformacao.largura * d / Math.max(.001, d0), rotacao: base.transformacao.rotacao + delta * 180 / Math.PI };
      }
      pedido.current = normalizarAplique(t);
      // Mantém a última posição válida durante o gesto; ao soltar projeta à borda próxima.
      if (apliqueSeguro(id, pedido.current, bloqueiosAplique(efeitos.moldura, rostoAtual(), 720, 1280)))
        atualizar({ transformacaoAplique: pedido.current });
    },
    onPointerUp: terminar, onPointerCancel: terminar, onLostPointerCapture: terminar,
    onDoubleClick: () => { if (id !== "nenhum") atualizar({ transformacaoAplique: obterApliquePadrao(efeitos.moldura) }); },
    onContextMenu: (e: React.MouseEvent<HTMLElement>) => e.preventDefault(),
  };
}