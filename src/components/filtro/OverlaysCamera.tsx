import type { ContagemPose } from "@/filtro/puros/contagemPose";
import { cn } from "@/lib/utils";

export interface OverlaysCameraProps {
  contagem: ContagemPose | null;
  capturandoBoomerang: boolean;
}

export function OverlaysCamera({ contagem, capturandoBoomerang }: OverlaysCameraProps) {
  const circ = Math.PI * 2 * 54;
  return <>
    {capturandoBoomerang && <span role="status" className="camera-boomerang-pill camera-transient-top">
      <span className="camera-boomerang-dot" aria-hidden="true" />BOOMERANG
    </span>}
    {contagem && <div className={cn("camera-countdown-overlay", contagem.fase === "aviso" && "is-pose-notice")}>
      <div className={cn("camera-pose-card", contagem.fase !== "aviso" && "is-counting")} role="status" aria-live="polite">
        <h2 className="camera-pose-title">{contagem.titulo}</h2>
        <p className="camera-pose-tip">{contagem.dica}</p>
      </div>
      {contagem.fase !== "aviso" && <>
      <div className="camera-countdown-ring-wrap">
        {contagem.fase === "contagem" && <svg viewBox="0 0 120 120" className="camera-countdown-svg" aria-hidden="true">
          <circle cx="60" cy="60" r="54" fill="none" className="camera-countdown-track" strokeWidth="5" />
          <circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round"
            strokeDasharray={circ} strokeDashoffset={circ * (1 - Math.max(0, Math.min(1, contagem.progresso)))} />
        </svg>}
        <span key={contagem.fase === "contagem" ? contagem.numero : "revelar"}
          className={cn("camera-countdown-number", contagem.fase === "revelar" && "camera-countdown-reveal")}
          role="status" aria-live="assertive">{contagem.fase === "contagem" ? contagem.numero : "Revele-se!"}</span>
      </div>
      {contagem.subtitulo && <p className="camera-countdown-sub">{contagem.subtitulo}</p>}
      </>}
    </div>}
  </>;
}