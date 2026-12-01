import { useEffect, useRef, useState } from "react";
import { Dices } from "lucide-react";
import { PARAMETROS_MIDIA } from "@/config/filtro";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface ControlesDisparoProps {
  suportaVideo: boolean;
  gravando: boolean;
  progressoVideo: number;
  capturandoFoto: boolean;
  palavraAtiva: boolean;
  onSortear: () => void;
  onTirarFoto: () => void;
  onIniciarVideo: () => boolean;
  onPararVideo: () => void;
}
export function ControlesDisparo({ suportaVideo, gravando, progressoVideo, capturandoFoto,
  palavraAtiva, onSortear, onTirarFoto, onIniciarVideo, onPararVideo }: ControlesDisparoProps) {
  const timerRef = useRef<number | null>(null);
  const ponteiroRef = useRef<number | null>(null);
  const iniciouVideoRef = useRef(false);
  const [pressionado, setPressionado] = useState(false);
  const [dica, setDica] = useState(false);
  useEffect(() => {
    let mostrar = true;
    try {
      mostrar = !sessionStorage.getItem("revelar-dica-disparo");
      sessionStorage.setItem("revelar-dica-disparo", "1");
    } catch { /* Modo privado não impede a captura. */ }
    setDica(mostrar);
    const timer = window.setTimeout(() => setDica(false), 3000);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => () => { if (timerRef.current !== null) window.clearTimeout(timerRef.current); }, []);
  const encerrar = (cancelado: boolean) => {
    if (ponteiroRef.current === null) return;
    ponteiroRef.current = null;
    if (timerRef.current !== null) { window.clearTimeout(timerRef.current); timerRef.current = null; }
    setPressionado(false);
    if (iniciouVideoRef.current) {
      iniciouVideoRef.current = false;
      onPararVideo();
    } else if (!cancelado) onTirarFoto();
  };
  const raio = 34;
  const circunferencia = Math.PI * 2 * raio;
  return (
    <div className="camera-shoot-row">
      {dica && !gravando && <span className="camera-shoot-hint">{suportaVideo ? "Toque para foto · segure para vídeo" : "Toque para tirar a foto"}</span>}
      <div className="camera-shoot-side">
        {palavraAtiva && !gravando && <Button variant="camera" aria-label="Sortear de novo" title="Sortear"
          disabled={capturandoFoto} onClick={onSortear} className="camera-dice">
          <span className="camera-dice-circle"><Dices size={22} strokeWidth={1.5} aria-hidden="true" /></span>
          <span className="camera-dice-label">Sortear</span>
        </Button>}
      </div>
      <Button variant="camera" aria-label={gravando ? "Gravando vídeo; solte para encerrar" : "Tirar foto"}
        disabled={capturandoFoto} className={cn("camera-shutter", pressionado && "is-pressed", gravando && "is-recording")}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (e.button !== 0 || ponteiroRef.current !== null || gravando) return;
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          ponteiroRef.current = e.pointerId;
          iniciouVideoRef.current = false;
          setPressionado(true);
          if (suportaVideo) timerRef.current = window.setTimeout(() => {
            iniciouVideoRef.current = onIniciarVideo();
          }, PARAMETROS_MIDIA.quickTakeEsperaMs);
        }}
        onPointerUp={(e) => { if (e.pointerId === ponteiroRef.current) encerrar(false); }}
        onPointerCancel={(e) => { if (e.pointerId === ponteiroRef.current) encerrar(true); }}
        onLostPointerCapture={() => encerrar(true)}
        onClick={(e) => { if (e.detail === 0 && !gravando) onTirarFoto(); }}>
        <span className="camera-shutter-core" />
        {gravando && <svg viewBox="0 0 74 74" className="camera-progress" aria-hidden="true">
          <circle cx="37" cy="37" r={raio} fill="none" stroke="currentColor" strokeWidth="4"
            strokeDasharray={circunferencia} strokeDashoffset={circunferencia * (1 - Math.min(1, Math.max(0, progressoVideo)))} />
        </svg>}
      </Button>
      <div className="camera-shoot-side" aria-hidden="true" />
    </div>
  );
}
