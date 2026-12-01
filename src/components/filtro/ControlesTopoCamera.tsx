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
              <div role="tablist" aria-label="Modo de captura" className="camera-mode-switch">
                <Button variant="camera" disabled={gravando || sequenciaAtiva}
                  type="button"
                  role="tab"
                  aria-selected={modo === "foto"}
                  className={cn("camera-mode-pill", modo === "foto" && "is-active")}
                  onClick={() => onMudarModo("foto")}
                >
                  FOTO
                </Button>
                <Button variant="camera" disabled={gravando || sequenciaAtiva}
                  type="button"
                  role="tab"
                  aria-selected={modo === "cabine"}
                  className={cn("camera-mode-pill", modo === "cabine" && "is-active")}
                  onClick={() => onMudarModo("cabine")}
                >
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