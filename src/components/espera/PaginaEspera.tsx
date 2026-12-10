import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { BotaoLoja } from "./BotaoLoja";
import { registrarAberturaEspera } from "./conteudoEspera";
import { HeroEspera } from "./HeroEspera";
import { FechoEspera, NovidadesEspera, VitrineEspera } from "./SecoesEspera";
import { usePassouDoHero, useRevelarAoRolar } from "./useAnimacoesEspera";

/** Server-rendered waiting page shown while the app is off. Never imports camera code. */
export function PaginaEspera() {
  const raiz = useRef<HTMLDivElement | null>(null);
  const [marcadorBotao, passouDoHero] = usePassouDoHero();
  useRevelarAoRolar(raiz);
  useEffect(() => { registrarAberturaEspera(); }, []);

  return (
    <div ref={raiz} className="espera-pagina">
      <div className="espera-aurora" aria-hidden="true"><span /><span /><span /></div>
      <div className="espera-filme" aria-hidden="true" />
      <main className="espera-conteudo">
        <HeroEspera marcadorBotao={marcadorBotao} />
        <VitrineEspera />
        <NovidadesEspera />
        <FechoEspera />
      </main>
      <div className={cn("espera-fixo", passouDoHero && "is-visivel")} aria-hidden={!passouDoHero}>
        <BotaoLoja tabIndex={passouDoHero ? 0 : -1} />
      </div>
    </div>
  );
}
