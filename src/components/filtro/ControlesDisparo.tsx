import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface ControlesDisparoProps {
  gravando: boolean;
  progressoVideo: number;
  capturandoFoto: boolean;
  pressionado: boolean;
  onTirarFoto: () => void;
}
export function ControlesDisparo({ gravando, progressoVideo, capturandoFoto, pressionado, onTirarFoto }: ControlesDisparoProps) {
  const raio = 36;
  const circunferencia = Math.PI * 2 * raio;
  return (
    <>
      <div aria-hidden="true" className={cn("camera-capture-ring", pressionado && "is-pressed", gravando && "is-recording")}>
        {gravando && <span className="camera-recording-core" />}
        {gravando && <svg viewBox="0 0 76 76" className="camera-capture-progress">
          <circle cx="38" cy="38" r={raio} fill="none" stroke="currentColor" strokeWidth="4"
            strokeDasharray={circunferencia} strokeDashoffset={circunferencia * (1 - Math.min(1, Math.max(0, progressoVideo)))} />
        </svg>}
      </div>
      <Button variant="camera" className="sr-only" disabled={capturandoFoto || gravando} onClick={onTirarFoto}>Tirar foto</Button>
    </>
  );
}
