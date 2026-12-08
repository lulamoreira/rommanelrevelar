import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, ChevronLeft, ChevronRight, LogOut, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { verificarAdmin, listarCadastros, totaisCadastros, excluirCadastro, exportarLote, type FiltrosAdmin } from "@/lib/admin.functions";
import { gerarCsvCadastros } from "@/lib/cadastro-schema";
import { supabase } from "@/integrations/supabase/client";
import { LoginAdmin } from "./LoginAdmin";
import { TabelaCadastros } from "./TabelaCadastros";
import { AbaResultados } from "./AbaResultados";
import { AbaLojas } from "./AbaLojas";
import { AbaProdutos } from "./AbaProdutos";
import { AbaConfiguracoes } from "./AbaConfiguracoes";
import { AbaDiagnostico } from "./AbaDiagnostico";
import { AbaErros } from "./AbaErros";
import { AbaLgpd } from "./AbaLgpd";
import { obterConfiguracaoAdmin } from "@/lib/admin-painel.functions";
import { pendenciasDadosLegais } from "@/lib/dados-legais";
import { NOMES_VERSAO, capacidadesDaVersao } from "@/filtro/puros/versoes";
import type { Tables } from "@/integrations/supabase/types";

type AbaAdmin = "resultados" | "cadastros" | "lojas" | "produtos" | "configuracoes" | "lgpd" | "erros" | "diagnostico";

const ABAS: readonly { id: AbaAdmin; rotulo: string }[] = [
  { id: "resultados", rotulo: "Resultados" },
  { id: "cadastros", rotulo: "Cadastros" },
  { id: "lojas", rotulo: "Lojas" },
  { id: "produtos", rotulo: "Produtos" },
  { id: "configuracoes", rotulo: "Configurações" },
  { id: "lgpd", rotulo: "LGPD" },
  { id: "erros", rotulo: "Erros" },
  { id: "diagnostico", rotulo: "Diagnóstico" },
];

export default function PainelAdmin() {
  const [sessao, setSessao] = useState<"carregando" | "ausente" | "presente">("carregando");
  const qc = useQueryClient();
  const verificar = useServerFn(verificarAdmin);
  useEffect(() => {
    let ativo = true;
    void supabase.auth.getSession().then(({ data }) => { if (ativo) setSessao(data.session ? "presente" : "ausente"); });
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => {
      if (!ativo) return;
      setSessao(s ? "presente" : "ausente");
      if (!s) qc.clear();
    });
    return () => { ativo = false; data.subscription.unsubscribe(); };
  }, [qc]);
  const admin = useQuery({ queryKey: ["admin-role"], queryFn: () => verificar(), enabled: sessao === "presente", staleTime: 30_000 });
  const sair = async () => { await qc.cancelQueries(); qc.clear(); await supabase.auth.signOut(); setSessao("ausente"); };
  if (sessao === "ausente") return <LoginAdmin />;
  if (sessao === "carregando" || admin.isPending) return <main className="admin-page min-h-dvh grid place-items-center"><LoaderCircle className="animate-spin" aria-label="Verificando acesso" /></main>;
  if (admin.error || !admin.data) return <main className="admin-page min-h-dvh grid place-items-center px-5"><div className="text-center"><h1 className="text-2xl font-semibold">Acesso restrito</h1><p className="mt-3">{admin.error ? "Não foi possível verificar seu acesso." : "Este e-mail não tem acesso administrativo."}</p><Button className="mt-6" onClick={() => void sair()}>Sair</Button></div></main>;
  return <ConteudoAdmin onSair={sair} />;
}

function ConteudoAdmin({ onSair }: { onSair: () => Promise<void> }) {
  const [aba, setAba] = useState<AbaAdmin>("resultados");
  const obterConfig = useServerFn(obterConfiguracaoAdmin);
  const config = useQuery({ queryKey: ["admin-configuracoes"], queryFn: () => obterConfig(), staleTime: 30_000 });
  const versao = config.data?.dados.versao ?? "completa";
  const capacidades = capacidadesDaVersao(versao);
  // A exigência de dados legais só vale na Completa (única versão que coleta dados).
  const faltasLegais = config.data && capacidades.lgpdCompleta ? pendenciasDadosLegais(config.data.dados.dados_legais) : [];
  const abas = ABAS.filter((a) => (a.id !== "lojas" || capacidades.lojas) && (a.id !== "lgpd" || capacidades.lgpdCompleta)
    && (a.id !== "produtos" || capacidades.produtos));
  const abaAtiva = abas.some((a) => a.id === aba) ? aba : "configuracoes";

  return (
    <main className="admin-page min-h-dvh">
      <header className="admin-header">
        <div>
          <p className="admin-eyebrow">ROMMANEL · COLEÇÃO REVELAR</p>
          <h1 className="mt-2 flex flex-wrap items-center gap-3 text-3xl font-semibold">Painel de Controle
            {config.data && <span className="rounded-full border border-primary bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">Versão no ar: {NOMES_VERSAO[versao]}</span>}
          </h1>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" aria-label="Sair do painel" title="Sair" onClick={() => void onSair()}>
            <LogOut />
          </Button>
        </div>
      </header>

      {faltasLegais.length > 0 && (
        <div role="alert" className="mx-auto max-w-6xl px-5 pt-4">
          <button type="button" onClick={() => setAba("configuracoes")}
            className="w-full rounded-xl border border-destructive bg-destructive/10 px-4 py-3 text-left text-sm font-semibold text-destructive">
            Preencha os dados legais para liberar o cadastro
            <span className="block text-xs font-normal">Faltando: {faltasLegais.join(", ")}. Abra Configurações › Dados legais (LGPD).</span>
          </button>
        </div>
      )}

      <nav aria-label="Seções do painel" className="admin-tabs-bar">
        <div className="admin-tabs-inner" role="tablist">
          {abas.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={abaAtiva === item.id}
              className={`admin-tab-btn ${abaAtiva === item.id ? "is-active" : ""}`}
              onClick={() => setAba(item.id)}
            >
              {item.rotulo}
            </button>
          ))}
        </div>
      </nav>

      <div className="admin-inner">
        {abaAtiva === "resultados" && <AbaResultados />}
        {abaAtiva === "cadastros" && <AbaCadastros />}
        {abaAtiva === "lojas" && <AbaLojas />}
        {abaAtiva === "produtos" && <AbaProdutos />}
        {abaAtiva === "configuracoes" && <AbaConfiguracoes />}
        {abaAtiva === "lgpd" && <AbaLgpd />}
        {abaAtiva === "erros" && <AbaErros />}
        {abaAtiva === "diagnostico" && <AbaDiagnostico />}
      </div>
    </main>
  );
}

function AbaCadastros() {
  const [filtros, setFiltros] = useState<FiltrosAdmin>({ busca: "", loja: "", inicio: "", fim: "", pagina: 0 });
  const [editando, setEditando] = useState(filtros);
  const [exportando, setExportando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState("");
  const qc = useQueryClient();
  const listar = useServerFn(listarCadastros), totaisFn = useServerFn(totaisCadastros);
  const excluir = useServerFn(excluirCadastro), lote = useServerFn(exportarLote);
  const lista = useQuery({ queryKey: ["cadastros", filtros], queryFn: () => listar({ data: filtros }), staleTime: 15_000 });
  const totais = useQuery({ queryKey: ["cadastros-totais"], queryFn: () => totaisFn(), staleTime: 30_000 });
  const exportar = async () => {
    setExportando(true); setErro("");
    try {
      const rows: Tables<"cadastros">[] = [];
      let cursor: { created_at: string; id: string } | null = null;
      const ate = new Date().toISOString();
      for (;;) {
        const dados = await lote({ data: { filtros, cursor, ate } });
        rows.push(...dados);
        const ultimo = dados.at(-1);
        if (dados.length < 1000 || !ultimo) break;
        cursor = { created_at: ultimo.created_at, id: ultimo.id };
      }
      const url = URL.createObjectURL(new Blob([gerarCsvCadastros(rows)], { type: "text/csv;charset=utf-8" }));
      const a = document.createElement("a"); a.href = url; a.download = "cadastros-revelar.csv"; a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { setErro("Não foi possível exportar. Tente novamente."); }
    finally { setExportando(false); }
  };
  const remover = async (id: string, nome: string) => {
    if (!window.confirm(`Excluir permanentemente o cadastro de ${nome}? Esta ação não pode ser desfeita.`)) return;
    setExcluindo(true); setErro("");
    try { await excluir({ data: { id } }); await qc.invalidateQueries({ queryKey: ["cadastros"] }); await qc.invalidateQueries({ queryKey: ["cadastros-totais"] }); }
    catch { setErro("Não foi possível excluir. Tente novamente."); } finally { setExcluindo(false); }
  };
  return (
    <div className="py-2">
      <div className="flex justify-end pt-4">
        <Button variant="outline" disabled={exportando || lista.isPending} onClick={() => void exportar()}>
          {exportando ? <LoaderCircle className="animate-spin" /> : <Download />}Exportar CSV
        </Button>
      </div>
      <section aria-label="Totais" className="admin-stats">
        <div><p>Hoje</p><strong>{totais.data?.hoje ?? "—"}</strong></div>
        <div><p>Últimos 7 dias</p><strong>{totais.data?.semana ?? "—"}</strong></div>
        <div className="admin-store-totals"><p>Por loja</p>{totais.data?.lojas.map((l) => <span key={l.loja ?? "sem-loja"}>{l.loja ?? "Sem loja"} <b>{l.total}</b></span>)}</div>
      </section>
      <form className="admin-filters" onSubmit={(e) => { e.preventDefault(); if (editando.inicio && editando.fim && editando.inicio > editando.fim) { setErro("Confira o período informado."); return; } setErro(""); setFiltros({ ...editando, pagina: 0 }); }}>
        <label className="admin-label">Buscar<Input aria-label="Buscar nome, e-mail ou telefone" placeholder="Nome, e-mail ou telefone" value={editando.busca} maxLength={80} onChange={(e) => setEditando({ ...editando, busca: e.target.value })} /></label>
        <label className="admin-label">Loja<select aria-label="Filtrar por loja" value={editando.loja} onChange={(e) => setEditando({ ...editando, loja: e.target.value })}><option value="">Todas</option>{totais.data?.lojas.filter((l) => l.loja).map((l) => <option key={l.loja} value={l.loja ?? ""}>{l.loja}</option>)}</select></label>
        <label className="admin-label">De<Input type="date" aria-label="Data inicial" value={editando.inicio} onChange={(e) => setEditando({ ...editando, inicio: e.target.value })} /></label>
        <label className="admin-label">Até<Input type="date" aria-label="Data final" value={editando.fim} onChange={(e) => setEditando({ ...editando, fim: e.target.value })} /></label>
        <Button type="submit">Filtrar</Button>
      </form>
      {(erro || lista.error || totais.error) && <p role="alert" className="admin-error">{erro || "Não foi possível carregar os cadastros. Tente novamente."}</p>}
      {lista.isPending ? <div className="py-12 flex justify-center"><LoaderCircle className="animate-spin" aria-label="Carregando cadastros" /></div> : <TabelaCadastros rows={lista.data?.rows ?? []} onExcluir={(id, nome) => void remover(id, nome)} desabilitado={excluindo} />}
      <footer className="admin-pagination"><span>{lista.data?.total ?? 0} cadastros · Página {filtros.pagina + 1}</span><div className="flex gap-2"><Button variant="outline" size="icon" aria-label="Página anterior" disabled={!filtros.pagina || lista.isFetching} onClick={() => setFiltros({ ...filtros, pagina: filtros.pagina - 1 })}><ChevronLeft /></Button><Button variant="outline" size="icon" aria-label="Próxima página" disabled={(filtros.pagina + 1) * 50 >= (lista.data?.total ?? 0) || lista.isFetching} onClick={() => setFiltros({ ...filtros, pagina: filtros.pagina + 1 })}><ChevronRight /></Button></div></footer>
    </div>
  );
}