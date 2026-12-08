import { Suspense, lazy } from "react";
import { ClientOnly, createFileRoute } from "@tanstack/react-router";

const AppFiltroRevelar = lazy(() => import("@/components/filtro/AppFiltroRevelar"));

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { property: "og:url", content: "https://rommanelrevelar.app" },
      { title: "APP REVELAR — Coleção REVELAR Rommanel" },
      {
        name: "description",
        content:
          "Revele o que faz você ser única. Experimente o APP REVELAR da Coleção REVELAR da Rommanel direto no navegador do celular.",
      },
      { property: "og:title", content: "APP REVELAR — Coleção REVELAR Rommanel" },
      {
        property: "og:description",
        content:
          "Revele o que faz você ser única. Experimente o APP REVELAR da Coleção REVELAR da Rommanel direto no navegador do celular.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://rommanelrevelar.app" }],
  }),
  component: Index,
});

function CarregandoCampanha() {
  return (
    <main className="bg-campanha flex min-h-app w-full items-center justify-center text-papel">
      <span className="text-sm font-semibold tracking-widest uppercase opacity-85">
        Coleção REVELAR
      </span>
    </main>
  );
}

function Index() {
  return (
    <ClientOnly fallback={<CarregandoCampanha />}>
      <Suspense fallback={<CarregandoCampanha />}>
        <AppFiltroRevelar />
      </Suspense>
    </ClientOnly>
  );
}
