import { AVISO_PRIVACIDADE_SIMPLES } from "@/filtro/puros/versoes";

/** Aviso das versões que não coletam dados pessoais (Light e SC). */
export function AvisoPrivacidadeSimples() {
  return (
    <section aria-labelledby="titulo-aviso-privacidade" className="flex flex-col gap-3">
      <h1 id="titulo-aviso-privacidade" className="text-2xl font-semibold">Privacidade</h1>
      <p className="text-base leading-relaxed">{AVISO_PRIVACIDADE_SIMPLES}</p>
    </section>
  );
}
