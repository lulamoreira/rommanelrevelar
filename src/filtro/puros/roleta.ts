/**
 * Lógica pura da roleta de palavras ("Revele seu estilo").
 * Gira rápido, desacelera suavemente e termina exatamente na palavra sorteada.
 */

export interface EstadoRoleta {
  /** Palavra alvo que será exibida ao terminar o giro. */
  palavraAlvo: string;
  /** Índice da palavra alvo dentro da lista. */
  indiceAlvo: number;
  /** Timestamp (ms) de início do giro. */
  inicioMs: number;
  /** Duração total do giro (ms). */
  duracaoMs: number;
  /** Quantidade total de passos percorridos até parar no índice alvo. */
  totalPassos: number;
  /** Índice inicial de onde o giro parte. */
  indiceInicial: number;
  /** Se está atualmente girando ou parada. */
  girando: boolean;
}

export interface ResultadoQuadroRoleta {
  palavraAtual: string;
  parada: boolean;
  /** Progresso de 0..1 após parar, usado para animar brilhos de 4 pontas em volta. */
  progressoBrilho: number;
}

/**
 * Cria um novo giro da roleta escolhendo uma palavra alvo (preferencialmente diferente da anterior).
 */
export function iniciarRoleta(
  palavras: readonly string[],
  inicioMs: number,
  duracaoMs: number,
  palavraAnterior?: string,
  aleatorio: () => number = Math.random,
): EstadoRoleta {
  const total = palavras.length;
  if (total === 0) {
    return {
      palavraAlvo: "",
      indiceAlvo: 0,
      inicioMs,
      duracaoMs,
      totalPassos: 0,
      indiceInicial: 0,
      girando: false,
    };
  }

  const indiceInicial = Math.max(0, palavraAnterior ? palavras.indexOf(palavraAnterior) : 0);
  let indiceAlvo = Math.floor(aleatorio() * total) % total;
  if (total > 1 && indiceAlvo === indiceInicial) {
    indiceAlvo = (indiceAlvo + 1 + Math.floor(aleatorio() * (total - 1))) % total;
  }

  const voltasCompletas = 2;
  const delta = (indiceAlvo - indiceInicial + total) % total;
  const totalPassos = voltasCompletas * total + (delta === 0 ? total : delta);

  return {
    palavraAlvo: palavras[indiceAlvo] ?? palavras[0] ?? "",
    indiceAlvo,
    inicioMs,
    duracaoMs: Math.max(1, duracaoMs),
    totalPassos,
    indiceInicial,
    girando: true,
  };
}

/**
 * Cria um estado de roleta já parado em uma palavra escolhida manualmente pelo chip.
 */
export function fixarPalavraRoleta(
  palavras: readonly string[],
  palavra: string,
  agoraMs: number,
): EstadoRoleta {
  const indice = Math.max(0, palavras.indexOf(palavra));
  return {
    palavraAlvo: palavra,
    indiceAlvo: indice,
    inicioMs: agoraMs - 10_000,
    duracaoMs: 1,
    totalPassos: 0,
    indiceInicial: indice,
    girando: false,
  };
}

/**
 * Calcula qual palavra deve aparecer no instante `agoraMs`.
 * Usa desaceleração ease-out cúbica; ao atingir `duracaoMs`, retorna sempre `palavraAlvo`.
 */
export function calcularQuadroRoleta(
  estado: EstadoRoleta,
  palavras: readonly string[],
  agoraMs: number,
  duracaoBrilhoMs = 1400,
): ResultadoQuadroRoleta {
  if (palavras.length === 0) {
    return { palavraAtual: estado.palavraAlvo, parada: true, progressoBrilho: 0 };
  }

  const decorrido = agoraMs - estado.inicioMs;
  if (!estado.girando || decorrido >= estado.duracaoMs) {
    const tempoPosParada = Math.max(0, decorrido - estado.duracaoMs);
    const progressoBrilho =
      estado.girando && tempoPosParada < duracaoBrilhoMs
        ? Math.min(1, tempoPosParada / duracaoBrilhoMs)
        : 0;
    return {
      palavraAtual: estado.palavraAlvo,
      parada: true,
      progressoBrilho,
    };
  }

  const t = Math.max(0, Math.min(1, decorrido / estado.duracaoMs));
  // Ease-out cúbico: começa rápido e desacelera suavemente até o alvo
  const easeOut = 1 - Math.pow(1 - t, 3);
  const passoAtual = Math.min(estado.totalPassos, Math.floor(easeOut * estado.totalPassos));
  const indiceAtual = (estado.indiceInicial + passoAtual) % palavras.length;

  return {
    palavraAtual: palavras[indiceAtual] ?? estado.palavraAlvo,
    parada: false,
    progressoBrilho: 0,
  };
}