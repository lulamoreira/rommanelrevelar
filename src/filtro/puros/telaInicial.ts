/** Decide what "/" shows. Anything other than an explicit `true` is treated as off (fail closed). */
export type TelaInicial = "app" | "espera";

export interface EntradaTelaInicial {
  appNoAr: boolean | null | undefined;
  /** The visitor asked for the admin preview (pill click or ?previa=1). */
  previaPedida: boolean;
  /** Verified admin role for the current session. */
  ehAdmin: boolean;
}

export function decidirTela({ appNoAr, previaPedida, ehAdmin }: EntradaTelaInicial): TelaInicial {
  if (appNoAr === true) return "app";
  return previaPedida && ehAdmin ? "app" : "espera";
}

export interface EstadoPublico {
  app_no_ar: boolean;
}

/** Maps the stored JSON value to the only public field. A missing key keeps the schema default (true). */
export function estadoPublicoDe(valor: unknown): EstadoPublico {
  return { app_no_ar: valor === undefined || valor === null ? true : valor === true };
}
