import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Tables } from "@/integrations/supabase/types";

export interface TabelaCadastrosProps { rows: Tables<"cadastros">[]; onExcluir: (id: string, nome: string) => void; desabilitado: boolean }
export function TabelaCadastros({ rows, onExcluir, desabilitado }: TabelaCadastrosProps) {
  return <div className="admin-table-scroll"><table className="admin-table">
    <thead><tr><th>Data</th><th>Nome</th><th>Contato</th><th>Loja</th><th>Escolhas</th><th><span className="sr-only">Ações</span></th></tr></thead>
    <tbody>{rows.map((r) => <tr key={r.id}>
      <td>{new Date(r.created_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" })}</td>
      <td className="font-semibold">{r.nome}</td><td><div>{r.email}</div><div className="admin-secondary">{r.telefone}</div></td>
      <td>{r.loja ?? "—"}</td><td><div>{r.moldura} · {r.aplique}</div><div className="admin-secondary">{r.palavra ?? "Sem palavra"}</div></td>
      <td><Button variant="ghost" size="icon" title="Excluir cadastro" aria-label={`Excluir cadastro de ${r.nome}`} disabled={desabilitado} onClick={() => onExcluir(r.id, r.nome)}><Trash2 strokeWidth={1.5} /></Button></td>
    </tr>)}</tbody>
  </table>{!rows.length && <p className="py-12 text-center admin-secondary">Nenhum cadastro neste período.</p>}</div>;
}