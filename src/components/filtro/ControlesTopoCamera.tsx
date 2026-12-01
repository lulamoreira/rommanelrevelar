import { ChevronLeft, Timer } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ValorTimer } from "@/filtro/puros/experiencia";

export type ModoCamera = "foto" | "cabine";

export interface ContagemOverlay {
  numero: number;
  progresso: number;
  subtitulo?: string;
}

export interface ControlesTopoCameraProps {
  modo: ModoCamera;
  cabineAtiva: boolean;
  timerAtivo: boolean;
  timerValor: ValorTimer;
  rotuloTimer: string | null;
  gravando: boolean;
  capturandoBoomerang: boolean;
  sequenciaAtiva: boolean;
  miniaturasCabine: readonly string[];
  contagem: ContagemOverlay | null;
  onMudarModo: (modo: ModoCamera) => void;
  onAlternarTimer: () => void;
  onCancelarSequencia: () => void;
}

export function ControlesTopoCamera({
  modo,
  cabineAtiva,
  timerAtivo,
  timerValor,
  rotuloTimer,
  gravando,
  capturandoBoomerang,
  sequenciaAtiva,
  miniaturasCabine,
  contagem,
  onMudarModo,
  onAlternarTimer,
  onCancelarSequencia,
}: ControlesTopoCameraProps) {
  const raio = 54;
  const circ = Math.PI * 2 * raio;

  return (
    <>
      {/* Barra superior em vidro sobre a prévia */}
      <div className="camera-top-bar">
        <div className="camera-top-side">
          {sequenciaAtiva && (
            <button
              type="button"
              aria-label="Cancelar e voltar"
              onClick={onCancelarSequencia}
              className="camera-glass-circle"
            >
              <ChevronLeft size={22} strokeWidth={1.5} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="camera-top-center">
          {capturandoBoomerang ? (
            <span role="status" className="camera-boomerang-pill">
              <span className="camera-boomerang-dot" aria-hidden="true" />
              BOOMERANG
            </span>
          ) : miniaturasCabine.length > 0 ? (
            <div className="camera-cabine-thumbs" aria-label="Poses capturadas">
              {miniaturasCabine.map((src, i) => (
                <img
                  key={src}
                  src={src}
                  alt={`Pose ${i + 1}`}
                  className="camera-cabine-thumb"
                />
              ))}
            </div>
          ) : (
            cabineAtiva &&
            !gravando &&
            !sequenciaAtiva && (
              <div role="tablist" aria-label="Modo de captura" className="camera-mode-switch">
                <button
                  type="button"
                  role="tab"
                  aria-selected={modo === "foto"}
                  className={cn("camera-mode-pill", modo === "foto" && "is-active")}
                  onClick={() => onMudarModo("foto")}
                >
                  Foto
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={modo === "cabine"}
                  className={cn("camera-mode-pill", modo === "cabine" && "is-active")}
                  onClick={() => onMudarModo("cabine")}
                >
                  Cabine
                </button>
              </div>
            )
          )}
        </div>

        <div className="camera-top-side justify-end">
          {timerAtivo && !gravando && !sequenciaAtiva && !capturandoBoomerang && (
            <div className="relative">
              <button
                type="button"
                aria-label={
                  timerValor === 0
                    ? "Temporizador desligado. Toque para ativar 3 segundos"
                    : `Temporizador em ${timerValor} segundos. Toque para alternar`
                }
                onClick={onAlternarTimer}
                className={cn("camera-glass-circle", timerValor > 0 && "is-lit")}
              >
                <Timer size={20} strokeWidth={1.5} aria-hidden="true" />
                {timerValor > 0 && <span className="camera-timer-badge">{timerValor}s</span>}
              </button>
              {rotuloTimer && (
                <span role="status" className="camera-timer-toast">
                  {rotuloTimer}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Contagem regressiva grande em Anton branco com anel de progresso */}
      {contagem && (
        <div className="camera-countdown-overlay" role="status" aria-live="assertive">
          <div className="camera-countdown-ring-wrap">
            <svg viewBox="0 0 120 120" className="camera-countdown-svg" aria-hidden="true">
              <circle cx="60" cy="60" r={raio} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="5" />
              <circle
                cx="60"
                cy="60"
                r={raio}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={circ * (1 - Math.max(0, Math.min(1, contagem.progresso)))}
              />
            </svg>
            <span className="camera-countdown-number">{contagem.numero}</span>
          </div>
          {contagem.subtitulo && <p className="camera-countdown-sub">{contagem.subtitulo}</p>}
        </div>
      )}
    </>
  );
}