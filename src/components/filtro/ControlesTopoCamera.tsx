import { useState } from "react";
import { Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BotaoRetorno } from "./BotaoRetorno";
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
  sequenciaAtiva: boolean;
  miniaturasCabine: readonly string[];
  onMudarModo: (modo: ModoCamera) => void;
  onAlternarTimer: () => void;
  onInicio: () => void;
}

export function ControlesTopoCamera({
  modo,
  cabineAtiva,
  timerAtivo,
  timerValor,
  rotuloTimer,
  gravando,
  sequenciaAtiva,
  miniaturasCabine,
  onMudarModo,
  onAlternarTimer,
  onInicio,
}: ControlesTopoCameraProps) {
  const [modoAnimado, setModoAnimado] = useState<ModoCamera | null>(null);
  const selecionarModo = (novo: ModoCamera) => {
    if (novo !== modo) setModoAnimado(novo);
    onMudarModo(novo);
  };
  return (
      <header className="camera-top-bar" aria-label="Controles superiores da câmera">
        <div className="camera-top-side">
          <BotaoRetorno onClick={onInicio} />
        </div>

        <div className="camera-top-center">
          {miniaturasCabine.length > 0 ? (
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
            (
              <div role="radiogroup" aria-label="Modo de captura" className="camera-mode-switch">
                <Button variant="camera" disabled={gravando || sequenciaAtiva}
                  type="button"
                  role="radio"
                  aria-checked={modo === "foto"}
                  className={cn("camera-mode-pill", modo === "foto" && "is-active", modo === "foto" && modoAnimado === "foto" && "animate-mode-icon")}
                  onClick={() => selecionarModo("foto")}
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="5" y="3" width="14" height="18" rx="2" />
                    <rect x="7.5" y="5.5" width="9" height="9" rx="1" />
                  </svg>
                  FOTO
                </Button>
                <Button variant="camera" disabled={gravando || sequenciaAtiva}
                  type="button"
                  role="radio"
                  aria-checked={modo === "cabine"}
                  className={cn("camera-mode-pill", modo === "cabine" && "is-active", modo === "cabine" && modoAnimado === "cabine" && "animate-mode-icon")}
                  onClick={() => selecionarModo("cabine")}
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="6" y="2" width="12" height="20" rx="2" />
                    <rect x="8.5" y="4.5" width="7" height="4" rx="0.75" />
                    <rect x="8.5" y="10" width="7" height="4" rx="0.75" />
                    <rect x="8.5" y="15.5" width="7" height="4" rx="0.75" />
                  </svg>
                  CABINE
                </Button>
              </div>
            )
          )}
        </div>

        <div className="camera-top-side justify-end">
          {timerAtivo && (
            <div className="relative">
              <Button variant="camera" disabled={gravando || sequenciaAtiva}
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
              </Button>
              {rotuloTimer && (
                <span role="status" className="camera-timer-toast">
                  {rotuloTimer}
                </span>
              )}
            </div>
          )}
        </div>
      </header>
  );
}