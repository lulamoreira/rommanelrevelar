import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import type { IdAplique, IdMoldura } from "@/config/filtro";
import { supabase } from "@/integrations/supabase/client";
import { registrarEvento } from "@/filtro/metricas";
import {
  montarUrlProdutoComUtm,
  selecionarProdutosCombinaCom,
  type ProdutoVitrine,
} from "@/filtro/puros/recursosLoja";

export interface CarrosselProdutosProps {
  palavra: string | null;
  loja: string | null;
  /** SC: sem lojas, todos os produtos ativos com foto e link entram. */
  ignorarLojas?: boolean;
  maxProdutos: number;
  moldura: IdMoldura;
  aplique: IdAplique;
}

export default function CarrosselProdutos({
  palavra,
  loja,
  ignorarLojas = false,
  maxProdutos,
  moldura,
  aplique,
}: CarrosselProdutosProps) {
  const [itens, setItens] = useState<ProdutoVitrine[]>([]);

  useEffect(() => {
    let ativo = true;
    void (async () => {
      const { data, error } = await supabase
        .from("produtos")
        .select("id, nome, preco_texto, link, imagem_url, palavras, lojas, destaque, ativo, ordem")
        .eq("ativo", true)
        .order("ordem", { ascending: true })
        .limit(100);
      if (!ativo || error || !data) return;
      setItens(selecionarProdutosCombinaCom(data as ProdutoVitrine[], palavra, loja, maxProdutos, ignorarLojas));
    })();
    return () => {
      ativo = false;
    };
  }, [palavra, loja, maxProdutos, ignorarLojas]);

  if (itens.length === 0) return null;

  const titulo = palavra
    ? `Sua versão ${palavra} combina com`
    : "Sua versão combina com";

  return (
    <section aria-label={titulo} className="mt-2 w-full max-w-sm text-left">
      <h2 className="sombra-texto-campanha mb-2.5 text-center text-sm font-semibold tracking-wide text-papel">
        {titulo}
      </h2>
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {itens.map((produto) => {
          const href = montarUrlProdutoComUtm(produto.link, loja);
          return (
            <article
              key={produto.id}
              className="flex w-[164px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-papel/30 bg-papel/95 text-ameixa-escura shadow-md"
            >
              <div className="aspect-square w-full overflow-hidden bg-ameixa-escura/5">
                <img
                  src={produto.imagem_url}
                  alt={produto.nome}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between gap-2 p-2.5">
                <div>
                  <p className="line-clamp-2 text-xs leading-snug font-semibold text-ameixa-escura">
                    {produto.nome}
                  </p>
                  {produto.preco_texto && (
                    <p className="mt-0.5 text-xs font-medium text-ameixa">
                      {produto.preco_texto}
                    </p>
                  )}
                </div>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    registrarEvento({
                      tipo: "clicou_produto",
                      loja,
                      moldura,
                      aplique,
                      palavra,
                    })
                  }
                  className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-full bg-ameixa px-3 py-1.5 text-xs font-semibold text-papel transition-opacity hover:opacity-90"
                >
                  <span>Ver na loja</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}