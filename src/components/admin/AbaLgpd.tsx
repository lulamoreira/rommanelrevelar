import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronLeft, ChevronRight, LoaderCircle, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  atualizarSolicitacaoAdmin, eliminarVencidosAdmin, excluirTitularAdmin, listarSolicitacoesAdmin,
  localizarTitularAdmin, resumoRetencaoAdmin,
} from "@/lib/admin-lgpd.functions";
import { diasRestantesPrazo } from "@/lib/dados-legais";
import { STATUS_SOLICITACAO, TIPOS_SOLICITACAO, type StatusSolicitacao } from "@/lib/solicitacoes-lgpd-schema";

const ROTULO_STATUS: Record<StatusSolicitacao, string> = { aberta: "Aberta", em_andamento: "Em andamento", concluida: "Concluída" };
const rotuloTipo = (t: string) => TIPOS_SOLICITACAO.find((x) => x.id === t)?.rotulo ?? t;
const dataBr = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });

interface CadastroTitular { id: string; created_at: string; nome: string; telefone: string; email: string; loja: string | null }

export function AbaLgpd() {
  const [pagina, setPagina] = useState(0);
  const [titular, setTitular] = useState<{ pedido: string; cadastros: CadastroTitular[] } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const qc = useQueryClient();
  const listar = useServerFn(listarSolicitacoesAdmin), atualizar = useServerFn(atualizarSolicitacaoAdmin);
  const localizar = useServerFn(localizarTitularAdmin), excluir = useServerFn(excluirTitularAdmin);
  const resumoFn = useServerFn(resumoRetencaoAdmin), eliminar = useServerFn(eliminarVencidosAdmin);
  const lista = useQuery({ queryKey: ["lgpd-pedidos", pagina], queryFn: () => listar({ data: { pagina } }), staleTime: 10_000 });
  const retencao = useQuery({ queryKey: ["lgpd-retencao"], queryFn: () => resumoFn(), staleTime: 30_000 });
  const recarregar = async () => {
    await Promise.all([qc.invalidateQueries({ queryKey: ["lgpd-pedidos"] }), qc.invalidateQueries({ queryKey: ["lgpd-retencao"] }),
      qc.invalidateQueries({ queryKey: ["cadastros"] }), qc.invalidateQueries({ queryKey: ["cadastros-totais"] })]);
  };
  const executar = async (acao: () => Promise<void>) => {
    setOcupado(true);
    try { await acao(); } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível concluir."); } finally { setOcupado(false); }
  };
  const mudarStatus = (id: string, status: StatusSolicitacao) => executar(async () => {
    await atualizar({ data: { id, status } }); await recarregar(); toast.success("Situação atualizada.");
  });
  const buscarTitular = (pedido: string) => executar(async () => {
    setTitular({ pedido, cadastros: await localizar({ data: { id: pedido } }) });
  });
  const excluirTitular = (pedido: string) => executar(async () => {
    const cadastros = titular?.pedido === pedido ? titular.cadastros : await localizar({ data: { id: pedido } });
    const lista = cadastros.length ? cadastros.map((c) => `• ${c.nome} · ${c.email} · ${c.telefone} (${dataBr(c.created_at)})`).join("\n") : "Nenhum cadastro encontrado.";
    if (!window.confirm(`Excluir permanentemente os dados deste titular?\n\n${lista}\n\nCupons vinculados ficam sem dono. O pedido será marcado como concluído.`)) return;
    const r = await excluir({ data: { id: pedido, ids: cadastros.map((c) => c.id) } });
    setTitular({ pedido, cadastros: [] }); await recarregar();
    toast.success(`${r.excluidos} cadastro(s) excluído(s); pedido concluído.`);
  });
  const eliminarVencidos = () => executar(async () => {
    const n = retencao.data?.vencidos ?? 0;
    if (!window.confirm(`Eliminar permanentemente ${n} cadastro(s) vencido(s)? Esta ação não pode ser desfeita.`)) return;
    const r = await eliminar(); await recarregar(); toast.success(`${r.excluidos} cadastro(s) eliminado(s).`);
  });
  const total = lista.data?.total ?? 0;

  return <section className="space-y-6 py-6">
    <h2 className="text-xl font-semibold">Pedidos de titulares (LGPD)</h2>
    <section aria-label="Retenção" className="admin-settings-card space-y-2 p-4">
      <h3 className="font-medium">Retenção</h3>
      {retencao.isPending ? <LoaderCircle className="animate-spin" aria-label="Calculando retenção" /> : retencao.error ? <p className="admin-error">Não foi possível calcular a retenção.</p> : !retencao.data.limite ? (
        <p className="text-sm text-muted-foreground">Defina o fim da campanha em Configurações › Dados legais (LGPD).</p>
      ) : <>
        <p className="text-sm">Cadastros são guardados até {retencao.data.retencao_meses} meses após o fim da campanha: eliminação a partir de {dataBr(retencao.data.limite)}.</p>
        <p className="text-sm"><strong>{retencao.data.vencidos}</strong> cadastro(s) vencido(s).</p>
        <Button variant="destructive" disabled={ocupado || !retencao.data.vencidos} onClick={() => void eliminarVencidos()}><Trash2 className="h-4 w-4" />Eliminar cadastros vencidos</Button>
      </>}
    </section>
    {lista.error && <p role="alert" className="admin-error">Não foi possível carregar os pedidos. Tente novamente.</p>}
    {lista.isPending ? <LoaderCircle className="mx-auto animate-spin" aria-label="Carregando pedidos" /> : <div className="overflow-x-auto">
      <table className="w-full text-left text-sm"><thead><tr className="border-b border-border"><th className="p-3">Recebido / prazo</th><th className="p-3">Pedido</th><th className="p-3">Titular</th><th className="p-3">Situação</th><th className="p-3">Ações</th></tr></thead><tbody>
        {lista.data?.rows.map((row) => {
          const dias = diasRestantesPrazo(row.created_at);
          const vencido = row.status !== "concluida" && dias < 0;
          return <tr key={row.id} className="border-b border-border align-top">
            <td className="p-3"><time className="whitespace-nowrap">{dataBr(row.created_at)}</time>
              <p className={vencido ? "font-semibold text-destructive" : "text-muted-foreground"}>
                {row.status === "concluida" ? `Concluído ${row.concluida_em ? dataBr(row.concluida_em) : ""}` : vencido ? `Vencido há ${-dias} dia(s)` : `${dias} dia(s) restantes`}
              </p></td>
            <td className="min-w-48 max-w-md break-words p-3"><p className="font-medium">{rotuloTipo(row.tipo)}</p>{row.mensagem && <p className="mt-1 text-muted-foreground">{row.mensagem}</p>}</td>
            <td className="p-3"><p className="break-all">{row.email}</p><p className="text-muted-foreground">{row.telefone}</p></td>
            <td className="p-3"><select aria-label="Situação do pedido" value={row.status} disabled={ocupado}
              onChange={(e) => { const v = STATUS_SOLICITACAO.find((s) => s === e.target.value); if (v) void mudarStatus(row.id, v); }}>
              {STATUS_SOLICITACAO.map((s) => <option key={s} value={s}>{ROTULO_STATUS[s]}</option>)}
            </select></td>
            <td className="space-y-2 p-3">
              <Button size="sm" variant="outline" disabled={ocupado} onClick={() => void buscarTitular(row.id)}><Search className="h-4 w-4" />Localizar dados deste titular</Button>
              <Button size="sm" variant="destructive" disabled={ocupado} onClick={() => void excluirTitular(row.id)}><Trash2 className="h-4 w-4" />Excluir dados deste titular</Button>
              {titular?.pedido === row.id && <div className="rounded-lg border border-border p-2 text-xs">
                {titular.cadastros.length ? titular.cadastros.map((c) => <p key={c.id}>{c.nome} · {c.email} · {c.telefone} · {c.loja ?? "sem loja"} · {dataBr(c.created_at)}</p>) : <p>Nenhum cadastro com este e-mail ou celular.</p>}
              </div>}
            </td>
          </tr>;
        })}
        {lista.data && !lista.data.rows.length && <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">Nenhum pedido recebido.</td></tr>}
      </tbody></table>
    </div>}
    <footer className="admin-pagination"><span>{total} pedidos · Página {pagina + 1}</span><div className="flex gap-2">
      <Button variant="outline" size="icon" aria-label="Página anterior" disabled={!pagina || lista.isFetching} onClick={() => setPagina(pagina - 1)}><ChevronLeft /></Button>
      <Button variant="outline" size="icon" aria-label="Próxima página" disabled={(pagina + 1) * 50 >= total || lista.isFetching} onClick={() => setPagina(pagina + 1)}><ChevronRight /></Button>
    </div></footer>
  </section>;
}
