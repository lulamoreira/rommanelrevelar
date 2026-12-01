import type { ContagemOverlay } from "./ControlesTopoCamera";

export interface OverlaysCameraProps {
  contagem: ContagemOverlay | null;
  capturandoBoomerang: boolean;
}

export function OverlaysCamera({ contagem, capturandoBoomerang }: OverlaysCameraProps) {
  const circ = Math.PI * 2 * 54;
  return <>
    {capturandoBoomerang && <span role="status" className="camera-boomerang-pill camera-transient-top">
      <span className="camera-boomerang-dot" aria-hidden="true" />BOOMERANG
    </span>}
    {contagem && <div className="camera-countdown-overlay" role="status" aria-live="assertive">
      {contagem.subtitulo === "Revele-se!" && <p className="camera-countdown-sub">{contagem.subtitulo}</p>}
      <div className="camera-countdown-ring-wrap">
        <svg viewBox="0 0 120 120" className="camera-countdown-svg" aria-hidden="true">
          <circle cx="60" cy="60" r="54" fill="none" className="camera-countdown-track" strokeWidth="5" />
          <circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round"
            strokeDasharray={circ} strokeDashoffset={circ * (1 - Math.max(0, Math.min(1, contagem.progresso)))} />
        </svg>
        <span className="camera-countdown-number">{contagem.numero}</span>
      </div>
      {contagem.subtitulo && contagem.subtitulo !== "Revele-se!" && <p className="camera-countdown-sub">{contagem.subtitulo}</p>}
    </div>}
  </>;
}