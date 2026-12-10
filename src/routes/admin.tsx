import { lazy, Suspense } from "react";
import { ClientOnly, createFileRoute } from "@tanstack/react-router";
const PainelAdmin = lazy(() => import("@/components/admin/PainelAdmin"));
export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [
    { title: "Painel de Controle — APP REVELAR" },
    { name: "description", content: "Acesso restrito ao painel do APP REVELAR da Coleção REVELAR Rommanel." },
    { property: "og:title", content: "Administração — APP REVELAR" },
    { property: "og:description", content: "Painel restrito do APP REVELAR da Coleção REVELAR." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: () => <ClientOnly fallback={<Carregando />}><Suspense fallback={<Carregando />}><PainelAdmin /></Suspense></ClientOnly>,
  errorComponent: () => <main className="admin-page min-h-dvh grid place-items-center"><p>Não foi possível abrir o painel. Tente atualizar a página.</p></main>,
});
function Carregando() { return <main className="admin-page min-h-dvh grid place-items-center"><p>Carregando…</p></main>; }