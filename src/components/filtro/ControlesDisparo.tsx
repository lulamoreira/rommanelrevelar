import { Square, Video } from "lucide-react";

export interface ControlesDisparoProps {
  suportaVideo: boolean;
  gravando: boolean;
  progressoVideo: number;
  capturandoFoto: boolean;
  onTirarFoto: () => void;
  onAlternarVideo: () => void;
}

/**
 * Botão de disparo redondo branco com anel ameixa (toque = foto)
 * e botão "Vídeo" ao lado (anel de progresso no degradê da campanha, até 10 s).
 */
export function ControlesDisparo({
  suportaVideo,
  gravando,
  progressoVideo,
  capturandoFoto,
  onTirarFoto,
  onAlternarVideo,
}: ControlesDisparoProps) {
  const raio = 27;
  const circunferencia = 2 * Math.PI * raio;
  const dashOffset = circunferencia * (1 - Math.max(0, Math.min(1, progressoVideo)));

  return (
    <div className="relative flex w-full items-center justify-center px-6 pt-1">
      {/* Botão principal de FOTO */}
      <button
        type="button"
        onClick={onTirarFoto}
        disabled={gravando || capturandoFoto}
        aria-label="Tirar foto"
        className="relative flex h-[74px] w-[74px] items-center justify-center rounded-full border-[4px] border-ameixa bg-papel shadow-lg transition-transform active:scale-95 disabled:opacity-50"
      >
        <span className="h-[58px] w-[58px] rounded-full border-2 border-ameixa/30 bg-papel" />
      </button>

      {/* Botão VÍDEO ao lado direito (exibido apenas quando o aparelho suporta MP4) */}
      {suportaVideo && (
        <div className="absolute right-6 flex flex-col items-center gap-1">
          <button
            type="button"
            onClick={onAlternarVideo}
            disabled={capturandoFoto}
            aria-label={gravando ? "Parar gravação de vídeo" : "Gravar vídeo de até 10 segundos"}
            className="relative flex h-[58px] w-[58px] items-center justify-center rounded-full bg-papel/85 text-ameixa-escura shadow-md backdrop-blur-md transition-transform active:scale-95"
          >
            {gravando && (
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
                viewBox="0 0 60 60"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="degrade-progresso-video" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#AC90B5" />
                    <stop offset="50%" stopColor="#CEA3BC" />
                    <stop offset="100%" stopColor="#EBB4C2" />
                  </linearGradient>
                </defs>
                <circle
                  cx="30"
                  cy="30"
                  r={raio}
                  fill="none"
                  stroke="rgba(123,85,124,0.22)"
                  strokeWidth="4"
                />
                <circle
                  cx="30"
                  cy="30"
                  r={raio}
                  fill="none"
                  stroke="url(#degrade-progresso-video)"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={circunferencia}
                  strokeDashoffset={dashOffset}
                />
              </svg>
            )}
            {gravando ? (
              <Square className="h-5 w-5 fill-ameixa text-ameixa" aria-hidden="true" />
            ) : (
              <Video className="h-5 w-5 text-ameixa" aria-hidden="true" />
            )}
          </button>
          <span className="sombra-texto-campanha text-[11px] font-semibold text-papel">
            {gravando ? "Parar" : "Vídeo"}
          </span>
        </div>
      )}
    </div>
  );
}