export const AVISO_POSE_PADRAO_SEGUNDOS = 3;
export const AVISO_POSE_MS = AVISO_POSE_PADRAO_SEGUNDOS * 1000;
export const REVELAR_POSE_MS = 300;

export type FaseContagemPose =
  | { fase: "aviso"; progresso: number }
  | { fase: "contagem"; numero: number; progresso: number }
  | { fase: "revelar"; progresso: 1 }
  | { fase: "fim"; progresso: 1 };

/** The final 300ms belongs to the last countdown second, preserving notice + configured countdown. */
export function calcularFasePose(
  decorridoMs: number,
  segundos: number,
  revelar: boolean,
  avisoSegundos = AVISO_POSE_PADRAO_SEGUNDOS,
): FaseContagemPose {
  const avisoMs = Math.max(0, avisoSegundos) * 1000;
  const contagemMs = Math.max(0, segundos) * 1000;
  if (decorridoMs >= avisoMs + contagemMs) return { fase: "fim", progresso: 1 };
  if (decorridoMs < avisoMs) {
    return { fase: "aviso", progresso: avisoMs > 0 ? Math.min(1, decorridoMs / avisoMs) : 1 };
  }
  const decorridoContagem = decorridoMs - avisoMs;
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
export interface OpcoesContagemPose extends DadosAvisoPose {
  revelar?: boolean;
  /** Aceita 2,5 s internamente entre poses; o admin salva valores inteiros de 2 a 6. */
  avisoSegundos?: number;
}
