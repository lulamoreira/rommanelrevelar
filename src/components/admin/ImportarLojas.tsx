import { useMemo, useState } from "react";
import { LoaderCircle, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { analisarImportacaoLojas, type LojaExistente, type LojaImportada } from "@/filtro/puros/importacaoLojas";

export interface ImportarLojasProps {
  existentes: readonly LojaExistente[];
  onFechar: () => void;
  onConfirmar: (lojas: LojaImportada[]) => Promise<void>;
}

/** Colar "Nome; Cidade; UF" (ou CSV), ver a prévia nomeada e só gravar após confirmar. */
export function ImportarLojas({ existentes, onFechar, onConfirmar }: ImportarLojasProps) {
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const previa = useMemo(() => analisarImportacaoLojas(texto, existentes), [texto, existentes]);
  const confirmar = async () => {
    setEnviando(true);
    try { await onConfirmar(previa.criar); } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível importar.");
    } finally { setEnviando(false); }
  };
  return (
    <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-label="Importar lista de lojas">
      <div className="admin-modal-panel">
        <div className="admin-modal-header">
          <h3 className="text-lg font-semibold">Importar lista de lojas</h3>
          <Button type="button" variant="ghost" size="icon" aria-label="Fechar" onClick={onFechar}><X className="h-4 w-4" /></Button>
        </div>
        <div className="admin-modal-body space-y-4">
          <label className="admin-label">
            Uma loja por linha: Nome; Cidade; UF (ou CSV com essas colunas)
            <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={8}
              placeholder={"Rommanel Morumbi; São Paulo; SP\nRommanel Iguatemi; Porto Alegre; RS"}
              className="w-full rounded-md border bg-background p-3 font-mono text-sm" />
          </label>
          {texto.trim() && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <h4 className="text-sm font-semibold">Será criado ({previa.criar.length})</h4>
                <ul className="mt-2 max-h-56 space-y-1 overflow-auto text-sm">
                  {previa.criar.map((l) => <li key={l.codigo}>{l.nome} — {l.cidade}/{l.uf} <code className="admin-secondary">{l.codigo}</code></li>)}
                </ul>
              </div>
              <div>
                <h4 className="text-sm font-semibold">Será ignorado ({previa.ignoradas.length})</h4>
                <ul className="mt-2 max-h-56 space-y-1 overflow-auto text-sm">
                  {previa.ignoradas.map((l) => <li key={l.linha}>Linha {l.linha}: {l.texto} <span className="admin-secondary">({l.motivo})</span></li>)}
                </ul>
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={onFechar} disabled={enviando}>Cancelar</Button>
            <Button type="button" disabled={enviando || previa.criar.length === 0} onClick={() => void confirmar()}>
              {enviando ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              Criar {previa.criar.length} {previa.criar.length === 1 ? "loja" : "lojas"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
