import { Suspense, lazy } from "react";
import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { PaginaEspera } from "@/components/espera/PaginaEspera";
import { PilulaPreviaAdmin } from "@/components/espera/PilulaPreviaAdmin";
import { obterEstadoPublico } from "@/lib/estado-publico.functions";
import { usePreviaAdmin } from "@/lib/previa-admin";
import { decidirTela } from "@/filtro/puros/telaInicial";

const AppFiltroRevelar = lazy(() => import("@/components/filtro/AppFiltroRevelar"));

export const Route = createFileRoute("/")({
  // Any failure falls back to the waiting page; the app never shows by accident.
  loader: () => obterEstadoPublico().catch(() => ({ app_no_ar: false })),
  // The on/off switch must take effect immediately: never cache this page.
  headers: () => ({ "Cache-Control": "no-store" }),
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
  errorComponent: () => <PaginaEspera />,
  notFoundComponent: () => <PaginaEspera />,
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
  const { app_no_ar } = Route.useLoaderData();
  const previa = usePreviaAdmin();
  const tela = decidirTela({ appNoAr: app_no_ar, previaPedida: previa, ehAdmin: previa });
  if (tela === "espera") {
    return (
      <>
        <PaginaEspera />
        <ClientOnly fallback={null}><PilulaPreviaAdmin /></ClientOnly>
      </>
    );
  }
  return (
    <>
    {!app_no_ar && <div role="status" className="espera-faixa-previa">Prévia — o app está desligado para o público</div>}
    <ClientOnly fallback={<CarregandoCampanha />}>
      <Suspense fallback={<CarregandoCampanha />}>
        <AppFiltroRevelar />
      </Suspense>
    </ClientOnly>
    </>
  );
}
