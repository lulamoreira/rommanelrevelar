import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { LoaderCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { contarDadosTesteAdmin, zerarDadosTesteAdmin } from "@/lib/admin-painel.functions";

/** Cartão do dono para limpar dados de teste antes do lançamento. */
export function ZerarDadosTeste() {
  const qc = useQueryClient();
  const contar = useServerFn(contarDadosTesteAdmin);
  const zerar = useServerFn(zerarDadosTesteAdmin);
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState("");
  const [executando, setExecutando] = useState(false);
  const contagem = useQuery({ queryKey: ["admin-contagem-teste"], queryFn: () => contar(), enabled: aberto, staleTime: 0 });

  const confirmar = async () => {
    setExecutando(true);
    try {
      const r = await zerar();
      toast.success(`Dados de teste zerados: ${r.eventos} métricas, ${r.erros} erros, ${r.cadastros} cadastros.`);
      setAberto(false); setTexto("");
      await Promise.all(["admin-metricas", "cadastros", "cadastros-totais", "erros-app", "admin-contagem-teste", "admin-cupons-estoque"]
        .map((k) => qc.invalidateQueries({ queryKey: [k] })));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível zerar os dados.");
    } finally { setExecutando(false); }
  };

  return (
    <section className="admin-settings-group" aria-label="Zerar dados de teste">
      <h3 className="admin-settings-title">Zerar dados de teste</h3>
      <div className="admin-settings-card space-y-3 p-4">
        <p className="admin-secondary">Apaga métricas, registro de erros e cadastros. Configurações, lojas, produtos e códigos de cupom ficam. Não dá para desfazer.</p>
        <Button type="button" variant="destructive" onClick={() => setAberto(true)}><Trash2 className="h-4 w-4" />Zerar dados de teste</Button>
      </div>
      <Dialog open={aberto} onOpenChange={(v) => { if (!executando) { setAberto(v); setTexto(""); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Zerar dados de teste?</DialogTitle>
            <DialogDescription>Serão apagados definitivamente:</DialogDescription>
          </DialogHeader>
          {contagem.isPending ? <LoaderCircle className="animate-spin" aria-label="Contando registros" /> : contagem.error ? (
            <p role="alert" className="admin-error">Não foi possível contar os registros.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              <li>Métricas: <b>{contagem.data.eventos}</b></li>
              <li>Registro de erros: <b>{contagem.data.erros}</b></li>
              <li>Cadastros: <b>{contagem.data.cadastros}</b></li>
              <li>Cupons que voltam a ficar livres: <b>{contagem.data.cupons_liberados}</b></li>
            </ul>
          )}
          <label className="admin-label">Digite ZERAR para confirmar
            <Input value={texto} onChange={(e) => setTexto(e.target.value)} autoComplete="off" />
          </label>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={executando} onClick={() => setAberto(false)}>Cancelar</Button>
            <Button type="button" variant="destructive" disabled={texto !== "ZERAR" || executando || !contagem.data} onClick={() => void confirmar()}>
              {executando && <LoaderCircle className="h-4 w-4 animate-spin" />}Apagar definitivamente
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
