import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronLeft, ChevronRight, LoaderCircle, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ETAPAS_ERRO, type FiltrosErros } from "@/lib/erros-app-schema";
import { listarErrosAdmin } from "@/lib/admin-erros.functions";
import { listarCodigosLojasAdmin } from "@/lib/admin-painel.functions";

const INICIAIS: FiltrosErros = { inicio: "", fim: "", etapa: "", plataforma: "", loja: "", pagina: 0 };
export function AbaErros() {
  const [filtros, setFiltros] = useState(INICIAIS);
  const [editando, setEditando] = useState(INICIAIS);
  const [erro, setErro] = useState("");
  const listar = useServerFn(listarErrosAdmin), codigos = useServerFn(listarCodigosLojasAdmin);
  const lista = useQuery({ queryKey: ["erros-app", filtros], queryFn: () => listar({ data: filtros }), staleTime: 10_000 });
  const lojas = useQuery({ queryKey: ["lojas-codigos"], queryFn: () => codigos(), staleTime: 30_000 });
  return <section className="space-y-6 py-6">
    <h2 className="text-xl font-semibold">Erros do app</h2>
    <section aria-label="Erros mais frequentes" className="space-y-2">
      <h3 className="font-medium">Mais frequentes no período</h3>
      {lista.data?.resumo.map((item) => <div key={`${item.etapa}:${item.mensagem}`} className="flex items-start justify-between gap-4 border-b border-border py-3">
        <div className="min-w-0"><span className="text-xs text-muted-foreground">{item.etapa.replaceAll("_", " ")}</span><p className="break-words text-sm">{item.mensagem}</p></div><strong>{item.total}</strong>
      </div>)}
      {lista.data && !lista.data.resumo.length && <p className="text-sm text-muted-foreground">Nenhum erro neste período.</p>}
    </section>
    <form className="admin-filters" onSubmit={(e) => { e.preventDefault(); if (editando.inicio && editando.fim && editando.inicio > editando.fim) { setErro("Confira o período informado."); return; } setErro(""); setFiltros({ ...editando, pagina: 0 }); }}>
      <label className="admin-label">De<Input type="date" aria-label="Erros desde" value={editando.inicio} onChange={(e) => setEditando({ ...editando, inicio: e.target.value })} /></label>
      <label className="admin-label">Até<Input type="date" aria-label="Erros até" value={editando.fim} onChange={(e) => setEditando({ ...editando, fim: e.target.value })} /></label>
      <label className="admin-label">Etapa<select aria-label="Etapa do erro" value={editando.etapa} onChange={(e) => { const etapa = ETAPAS_ERRO.find((v) => v === e.target.value) ?? ""; setEditando({ ...editando, etapa }); }}><option value="">Todas</option>{ETAPAS_ERRO.map((v) => <option key={v} value={v}>{v.replaceAll("_", " ")}</option>)}</select></label>
      <label className="admin-label">Plataforma<select aria-label="Plataforma do erro" value={editando.plataforma} onChange={(e) => { const v = e.target.value; if (v === "" || v === "ios" || v === "android" || v === "outro") setEditando({ ...editando, plataforma: v }); }}><option value="">Todas</option><option value="ios">iPhone / iPad</option><option value="android">Android</option><option value="outro">Outro</option></select></label>
      <label className="admin-label">Loja<select aria-label="Loja do erro" value={editando.loja} onChange={(e) => setEditando({ ...editando, loja: e.target.value })}><option value="">Todas</option>{lojas.data?.map((l) => <option key={l.codigo} value={l.codigo}>{l.nome}</option>)}</select></label>
      <Button type="submit"><Search size={16} />Filtrar</Button>
    </form>
    {(erro || lista.error) && <p role="alert" className="admin-error">{erro || "Não foi possível carregar os erros. Tente novamente."}</p>}
    {lista.isPending ? <LoaderCircle className="mx-auto animate-spin" aria-label="Carregando erros" /> : <div className="overflow-x-auto">
      <table className="w-full text-left text-sm"><thead><tr className="border-b border-border"><th className="p-3">Data / etapa</th><th className="p-3">Erro</th><th className="p-3">Aparelho</th><th className="p-3">Loja / versão</th></tr></thead><tbody>
        {lista.data?.rows.map((row) => <tr key={row.id} className="border-b border-border align-top">
          <td className="p-3"><time className="whitespace-nowrap">{new Date(row.created_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</time><p>{row.etapa.replaceAll("_", " ")}</p></td>
          <td className="min-w-60 max-w-md break-words p-3"><p>{row.mensagem}</p><details className="mt-2"><summary className="cursor-pointer text-muted-foreground">Detalhe</summary><pre className="mt-2 whitespace-pre-wrap break-all text-xs">{row.detalhe}</pre></details></td>
          <td className="p-3"><p>{row.navegador}</p><p className="text-xs text-muted-foreground">{row.plataforma} · {row.modelo_tela}</p></td>
          <td className="p-3"><p>{row.loja ?? "Sem loja"}</p><span className="text-xs text-muted-foreground">{row.versao_app}</span></td>
        </tr>)}
      </tbody></table>
    </div>}
    <footer className="admin-pagination"><span>{lista.data?.total ?? 0} erros · Página {filtros.pagina + 1}</span><div className="flex gap-2">
      <Button variant="outline" size="icon" aria-label="Página anterior de erros" disabled={!filtros.pagina || lista.isFetching} onClick={() => setFiltros({ ...filtros, pagina: filtros.pagina - 1 })}><ChevronLeft /></Button>
      <Button variant="outline" size="icon" aria-label="Próxima página de erros" disabled={(filtros.pagina + 1) * 50 >= (lista.data?.total ?? 0) || lista.isFetching} onClick={() => setFiltros({ ...filtros, pagina: filtros.pagina + 1 })}><ChevronRight /></Button>
    </div></footer>
  </section>;
}