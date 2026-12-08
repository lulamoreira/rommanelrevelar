import type { ContagemPose } from "@/filtro/puros/contagemPose";
import { cn } from "@/lib/utils";

export interface OverlaysCameraProps {
  contagem: ContagemPose | null;
  capturandoBoomerang: boolean;
  sorteado: boolean;
  onPularAviso: () => void;
}

export function OverlaysCamera({ contagem, capturandoBoomerang, sorteado, onPularAviso }: OverlaysCameraProps) {
  const circ = Math.PI * 2 * 54;
  const aviso = contagem?.fase === "aviso";
  return <>
    {capturandoBoomerang && <span role="status" className="camera-boomerang-pill camera-transient-top">
      <span className="camera-boomerang-dot" aria-hidden="true" />BOOMERANG
    </span>}
    {sorteado && !contagem && <span role="status" className="camera-sorteado-selo camera-transient-top">Sorteado!</span>}
    {contagem && <div className={cn("camera-countdown-overlay", aviso && "is-pose-notice")}>
      <button
        type="button"
        className={cn("camera-pose-card", !aviso && "is-counting")}
        onClick={() => { if (aviso) onPularAviso(); }}
        disabled={!aviso}
        aria-label={aviso ? "Pular aviso e começar a contagem" : contagem.titulo}
      >
        <span className="camera-pose-title" role="status" aria-live="polite">{contagem.titulo}</span>
        <span className="camera-pose-tip">{contagem.dica}</span>
        {aviso && <>
          <progress className="camera-pose-progress" max={1} value={contagem.progresso} aria-label="Tempo até a contagem" />
          <span className="camera-pose-wait">a contagem já vai começar</span>
        </>}
      </button>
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
