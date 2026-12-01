export const DICA_POSE_GENERICA = "Mostre suas joias: mão perto do rosto";
export const MAX_DICA_POSE = 40;
export const DICAS_POSE_PADRAO: Readonly<Record<string, string>> = {
  "AUTÊNTICA": "Sorria do seu jeito",
  "LIVRE": "Solte o cabelo e mexa-se",
  "OUSADA": "Olhar firme para a câmera",
  "ROMÂNTICA": "Mão perto do rosto, olhar suave",
  "SOFISTICADA": "Queixo levemente erguido",
  "NATURAL": "Respire e sorria leve",
  "MARCANTE": "Vire de lado e olhe por cima do ombro",
  "ILUMINADA": "Rosto para a luz, sorriso aberto",
  "ÚNICA": "Faça a pose que é só sua",
  "ELEGANTE": "Postura reta, mãos à mostra",
  "MODERNA": "Incline a cabeça, atitude",
  "DELICADA": "Toque leve no colar ou no brinco",
};

export function obterDicaPose(palavra: string | null, dicas: Readonly<Record<string, string>>): string {
  const dica = palavra ? dicas[palavra.trim().toLocaleUpperCase("pt-BR")]?.trim() : undefined;
  return dica && dica.length <= MAX_DICA_POSE ? dica : DICA_POSE_GENERICA;
}

/** Public JSON is untrusted: a malformed hint cannot erase valid defaults or block the camera. */
export function mesclarDicasPose(base: Readonly<Record<string, string>>, camada: unknown): Record<string, string> {
  const dicas = { ...base };
  if (!camada || typeof camada !== "object" || Array.isArray(camada)) return dicas;
  for (const [chave, valor] of Object.entries(camada)) {
    const palavra = chave.trim().toLocaleUpperCase("pt-BR");
    if (palavra.length > 0 && palavra.length <= 12 && typeof valor === "string" && valor.trim().length <= MAX_DICA_POSE) dicas[palavra] = valor.trim();
  }
  return dicas;
}