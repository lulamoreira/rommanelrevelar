import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, LoaderCircle, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { importarCuponsAdmin, obterEstoqueCuponsAdmin } from "@/lib/admin-recursos.functions";
import { extrairCodigosCupomEmLote } from "@/filtro/puros/recursosLoja";

export function GestaoCupons() {
  const qc = useQueryClient();
  const [texto, setTexto] = useState("");
  const [importando, setImportando] = useState(false);

  const obterEstoque = useServerFn(obterEstoqueCuponsAdmin);
  const importar = useServerFn(importarCuponsAdmin);

  const estoque = useQuery({
    queryKey: ["admin-cupons-estoque"],
    queryFn: () => obterEstoque(),
    staleTime: 15_000,
  });

  const disponiveis = estoque.data?.disponiveis ?? 0;
  const alertaBaixo = estoque.data !== undefined && disponiveis < 20;

  const handleImportar = async () => {
    const codigos = extrairCodigosCupomEmLote(texto);
    if (codigos.length === 0) {
      toast.error("Cole pelo menos um código válido (2 a 64 caracteres, um por linha).");
      return;
    }
    setImportando(true);
    try {
      const res = await importar({ data: { codigos } });
      await qc.invalidateQueries({ queryKey: ["admin-cupons-estoque"] });
      setTexto("");
      toast.success(`${res.inseridos} cupom(ns) adicionado(s)${res.ignorados > 0 ? ` (${res.ignorados} duplicado(s) ignorado(s))` : ""}.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível importar os cupons.");
    } finally {
      setImportando(false);
    }
  };

  return (
    <section className="admin-settings-group" aria-label="Estoque de cupons individuais">
      <h3 className="admin-settings-title">Estoque de cupons individuais</h3>
      <div className="admin-settings-card space-y-4 p-4">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <div>Disponíveis: <strong>{estoque.isPending ? "…" : disponiveis}</strong></div>
          <div>Usados: <strong>{estoque.isPending ? "…" : estoque.data?.usados ?? 0}</strong></div>
          <div>Total: <strong>{estoque.isPending ? "…" : estoque.data?.total ?? 0}</strong></div>
        </div>

        {alertaBaixo && (
          <div role="alert" className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-900 dark:text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Estoque baixo: restam menos de 20 cupons disponíveis ({disponiveis}).</span>
          </div>
        )}

        <label className="admin-label">
          Colar novos códigos (um por linha)
          <textarea
            rows={4}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder={"REVELAR-001\nREVELAR-002\nREVELAR-003"}
            className="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-xs"
          />
        </label>

        <div className="flex justify-end">
          <Button type="button" disabled={importando || !texto.trim()} onClick={() => void handleImportar()}>
            {importando ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            Importar cupons
          </Button>
        </div>
      </div>
    </section>
  );
}