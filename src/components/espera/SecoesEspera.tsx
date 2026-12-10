import { Clapperboard, Frame, Sparkles } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { ASSETS_MARCA } from "@/config/filtro";
import { BotaoLoja } from "./BotaoLoja";
import { PRODUTOS_ESPERA, linkComUtm, registrarCliqueLoja } from "./conteudoEspera";

export function VitrineEspera() {
  return (
    <section id="vitrine" className="espera-secao espera-vitrine-faixa" aria-labelledby="vitrine-titulo">
      <img src={ASSETS_MARCA.rommanelBranco} alt="Rommanel" width={1068} height={362} loading="lazy" className="espera-vitrine-logo" data-revelar />
      <h2 id="vitrine-titulo" className="espera-h2" data-revelar>Enquanto isso, na loja Rommanel</h2>
      <p className="espera-p" data-revelar>Joias que você já encontra hoje em rommanel.com.br.</p>
      <ul className="espera-vitrine" aria-label="Joias Rommanel">
        {PRODUTOS_ESPERA.map((p) => (
          <li key={p.id} data-revelar>
            <a href={linkComUtm(p.link)} onClick={registrarCliqueLoja} className="espera-produto">
              <span className="espera-produto-foto">
                <span className="espera-etiqueta">Na loja</span>
                <img src={p.imagem} alt={p.nome} width={700} height={700} loading="lazy" decoding="async" />
              </span>
              <span className="espera-produto-nome">{p.nome}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

const NOVIDADES = [
  { Icone: Frame, texto: "Molduras exclusivas da Coleção REVELAR" },
  { Icone: Sparkles, texto: "Efeitos de luz e brilho na hora" },
  { Icone: Clapperboard, texto: "Fotos, vídeos e boomerangs para compartilhar" },
] as const;

export function NovidadesEspera() {
  return (
    <section className="espera-secao" aria-labelledby="novidades-titulo">
      <h2 id="novidades-titulo" className="espera-h2" data-revelar>O que vem por aí</h2>
      <ul className="espera-novidades">
        {NOVIDADES.map(({ Icone, texto }) => (
          <li key={texto} className="espera-vidro" data-revelar>
            <Icone className="h-6 w-6 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>{texto}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function FechoEspera() {
  return (
    <>
      <section className="espera-secao espera-fecho" aria-label="Fevereiro">
        <img src={ASSETS_MARCA.wordmarkBranco} alt="REVELAR" width={1636} height={482} loading="lazy" className="espera-wordmark-menor" data-revelar />
        <p className="espera-frase" data-revelar>Fevereiro. Guarde este link.</p>
        <div data-revelar><BotaoLoja /></div>
      </section>
      <footer className="espera-rodape">
        <img src={ASSETS_MARCA.rommanelBranco} alt="Rommanel" width={1068} height={362} loading="lazy" />
        <Link to="/privacidade" className="espera-link">Privacidade</Link>
        <span>© Rommanel</span>
      </footer>
    </>
  );
}
