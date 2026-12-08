import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConteudoPolitica } from "@/components/privacidade/ConteudoPolitica";
import { FormularioDireitos } from "@/components/privacidade/FormularioDireitos";
import { AvisoPrivacidadeSimples } from "@/components/privacidade/AvisoPrivacidadeSimples";
import { CONFIG_PADRAO } from "@/lib/config-dinamica";
import { VERSAO_POLITICA } from "@/lib/dados-legais";

export const Route = createFileRoute("/privacidade")({
  head: () => ({
    meta: [
      { property: "og:url", content: "https://rommanelrevelar.app/privacidade" },
      { title: "Política de Privacidade — APP REVELAR · Rommanel" },
      { name: "description", content: "Como o APP REVELAR da Rommanel trata seus dados pessoais, conforme a LGPD, e como exercer seus direitos." },
      { property: "og:title", content: "Política de Privacidade — APP REVELAR · Rommanel" },
      { property: "og:description", content: "Como o APP REVELAR trata seus dados pessoais e como exercer seus direitos." },
    ],
    links: [{ rel: "canonical", href: "https://rommanelrevelar.app/privacidade" }],
  }),
  component: PaginaPrivacidade,
});

function formatarData(iso: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split("-").reverse().join("/") : "a definir";
}

function PaginaPrivacidade() {
  const router = useRouter();
  const config = useQuery({
    queryKey: ["config-publica-privacidade"],
    queryFn: async () => {
      const { carregarConfiguracaoAtiva } = await import("@/filtro/configCliente");
      let loja: string | null = null;
      try { loja = sessionStorage.getItem("revelar_codigo_loja"); } catch { /* opcional */ }
      return carregarConfiguracaoAtiva(loja);
    },
    staleTime: 60_000,
  });
  const dados = config.data ?? CONFIG_PADRAO;
  const voltar = () => { if (window.history.length > 1) router.history.back(); else void router.navigate({ to: "/" }); };

  return (
    <main className="bg-campanha politica-pagina min-h-app px-4 py-5 safe-pt safe-pb">
      <div className="politica-acoes mx-auto flex max-w-3xl items-center justify-between gap-2">
        <Button type="button" variant="outline" className="politica-voltar" onClick={voltar}>
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />Voltar
        </Button>
        <Button type="button" variant="outline" className="politica-voltar" onClick={() => window.print()}>
          <Printer className="h-4 w-4" aria-hidden="true" />Imprimir/Salvar PDF
        </Button>
      </div>
      <div className="politica-papel mx-auto mt-4 max-w-3xl">
        {config.isPending ? <p className="politica-meta" role="status">Carregando…</p>
          : dados.versao !== "completa" ? <AvisoPrivacidadeSimples /> : <>
        <p className="politica-meta">Versão {VERSAO_POLITICA} · vigente desde {formatarData(dados.dados_legais.data_vigencia)}</p>
        <ConteudoPolitica dadosLegais={dados.dados_legais} validadeHoras={dados.recursos.quiosque.validade_horas} comSumario />
        <section id="exercer-meus-direitos" aria-labelledby="titulo-direitos" className="politica-direitos">
          <h2 id="titulo-direitos">Exercer meus direitos</h2>
          <p className="mb-4 text-sm">Escolha o pedido e informe o e-mail e o celular usados no cadastro. Responderemos em até 15 dias.</p>
          <FormularioDireitos />
        </section>
        </>}
      </div>
      <p className="politica-acoes mt-5 text-center text-xs text-papel/90"><Link to="/" className="underline">Ir para o APP REVELAR</Link></p>
    </main>
  );
}
