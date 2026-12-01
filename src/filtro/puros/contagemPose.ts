export const AVISO_POSE_MS = 1200;
export const REVELAR_POSE_MS = 300;

export type FaseContagemPose =
  | { fase: "aviso"; progresso: 0 }
  | { fase: "contagem"; numero: number; progresso: number }
  | { fase: "revelar"; progresso: 1 }
  | { fase: "fim"; progresso: 1 };

/** The final 300ms belongs to the last countdown second, preserving 1.2s + configured countdown. */
export function calcularFasePose(decorridoMs: number, segundos: number, revelar: boolean): FaseContagemPose {
  const contagemMs = Math.max(0, segundos) * 1000;
  if (decorridoMs >= AVISO_POSE_MS + contagemMs) return { fase: "fim", progresso: 1 };
  if (decorridoMs < AVISO_POSE_MS) return { fase: "aviso", progresso: 0 };
  const decorridoContagem = decorridoMs - AVISO_POSE_MS;
  if (revelar && decorridoContagem >= contagemMs - REVELAR_POSE_MS) return { fase: "revelar", progresso: 1 };
  return { fase: "contagem", numero: Math.max(1, Math.ceil((contagemMs - decorridoContagem) / 1000)),
    progresso: contagemMs > 0 ? decorridoContagem / contagemMs : 1 };
}

export interface DadosAvisoPose {
  titulo: "Faça sua pose!" | "Próxima pose!";
  dica: string;
  subtitulo?: string;
}
export type ContagemPose = Exclude<FaseContagemPose, { fase: "fim" }> & DadosAvisoPose;
export interface OpcoesContagemPose extends DadosAvisoPose { revelar?: boolean }