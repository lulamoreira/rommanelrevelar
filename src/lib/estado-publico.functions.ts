import { createServerFn } from "@tanstack/react-start";
import { lerEstadoPublico } from "./estado-publico.server";

/** Public: exposes only whether the app is live. */
export const obterEstadoPublico = createServerFn({ method: "GET" }).handler(async () => lerEstadoPublico());
