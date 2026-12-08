import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ChevronLeft,
  ChevronRight,
  FileUp,
  LoaderCircle,
  Pencil,
  Plus,
  Power,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  alternarAtivaLojaAdmin,
  importarLojasAdmin,
  listarCodigosLojasAdmin,
  listarLojasAdmin,
  obterConfiguracaoAdmin,
  salvarLojaAdmin,
} from "@/lib/admin-painel.functions";
import { CONFIG_PADRAO, LINK_CAMPANHA } from "@/lib/config-dinamica";
import type { Tables } from "@/integrations/supabase/types";
import { ModalLoja } from "./ModalLoja";
import { QrLink } from "./QrLink";
import { ImportarLojas } from "./ImportarLojas";

export function AbaLojas() {
  const [buscaInput, setBuscaInput] = useState("");
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(0);
  const [editando, setEditando] = useState<{ aberta: boolean; loja: Tables<"lojas"> | null }>({
    aberta: false,
    loja: null,
  });
  const [importando, setImportando] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const qc = useQueryClient();
  const listar = useServerFn(listarLojasAdmin);
  const salvar = useServerFn(salvarLojaAdmin);
  const alternarAtiva = useServerFn(alternarAtivaLojaAdmin);
  const obterConfig = useServerFn(obterConfiguracaoAdmin);
  const importar = useServerFn(importarLojasAdmin);
  const listarCodigos = useServerFn(listarCodigosLojasAdmin);
  const todas = useQuery({ queryKey: ["admin-codigos-lojas"], queryFn: () => listarCodigos(), staleTime: 15_000 });

  const lista = useQuery({
    queryKey: ["admin-lojas", busca, pagina],
    queryFn: () => listar({ data: { busca, pagina } }),
    staleTime: 15_000,
  });

  const configQuery = useQuery({
    queryKey: ["admin-configuracoes"],
    queryFn: () => obterConfig(),
    staleTime: 30_000,
  });

  const handleAlternarAtiva = async (loja: Tables<"lojas">) => {
    try {
      await alternarAtiva({ data: { id: loja.id, ativa: !loja.ativa } });
      await qc.invalidateQueries({ queryKey: ["admin-lojas"] });
      await qc.invalidateQueries({ queryKey: ["admin-codigos-lojas"] });
      toast.success(loja.ativa ? "Loja desativada." : "Loja reativada.");
    } catch {
      toast.error("Não foi possível atualizar o status da loja.");
    }
  };

  return (
    <div className="space-y-6 py-6">
      <section className="admin-settings-group" aria-labelledby="titulo-qr-campanha">
        <h3 id="titulo-qr-campanha" className="admin-settings-title">QR code da campanha</h3>
        <div className="admin-settings-card p-4">
          <p className="admin-secondary mb-4">Um único QR para todos os displays. A cliente informa a loja no cadastro, se quiser.</p>
          <QrLink url={LINK_CAMPANHA} nomeArquivo="qr-revelar-campanha" titulo="QR code da campanha" />
        </div>
      </section>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <form
          className="flex flex-wrap items-end gap-2 flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            setPagina(0);
            setBusca(buscaInput.trim());
          }}
        >
          <label className="admin-label flex-1 min-w-[200px] max-w-sm">
            Buscar loja
            <Input
              placeholder="Código, nome ou cidade"
              value={buscaInput}
              onChange={(e) => setBuscaInput(e.target.value)}
            />
          </label>
          <Button type="submit" variant="outline">
            Buscar
          </Button>
        </form>

        <Button type="button" variant="outline" onClick={() => setImportando(true)}>
          <FileUp className="h-4 w-4" />
          Importar lista
        </Button>
        <Button type="button" onClick={() => setEditando({ aberta: true, loja: null })}>
          <Plus className="h-4 w-4" />
          Nova loja
        </Button>
      </div>

      {lista.error && (
        <p role="alert" className="admin-error">
          Não foi possível carregar as lojas.
        </p>
      )}

      {lista.isPending ? (
        <div className="py-12 flex justify-center">
          <LoaderCircle className="animate-spin" aria-label="Carregando lojas" />
        </div>
      ) : (
        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Loja</th>
                <th>Código</th>
                <th>Cidade / UF</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {(lista.data?.rows ?? []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center admin-secondary">
                    Nenhuma loja cadastrada ainda.
                  </td>
                </tr>
              ) : (
                (lista.data?.rows ?? []).map((loja) => (
                  <tr key={loja.id}>
                    <td className="font-medium">{loja.nome}</td>
                    <td>
                      <code>{loja.codigo}</code>
                    </td>
                    <td>
                      {loja.cidade} / {loja.uf}
                    </td>
                    <td>
                      <span className={`admin-status-pill ${loja.ativa ? "is-on" : "is-off"}`}>
                        {loja.ativa ? "Ativa" : "Inativa"}
                      </span>
                    </td>
                    <td>
                      <div className="flex flex-wrap gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setEditando({ aberta: true, loja })}
                        >
                          <Pencil className="h-4 w-4" />
                          Editar
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleAlternarAtiva(loja)}
                        >
                          <Power className="h-4 w-4" />
                          {loja.ativa ? "Desativar" : "Ativar"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <footer className="admin-pagination">
        <span>
          {lista.data?.total ?? 0} lojas · Página {pagina + 1}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Página anterior"
            disabled={!pagina || lista.isFetching}
            onClick={() => setPagina(pagina - 1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Próxima página"
            disabled={(pagina + 1) * 50 >= (lista.data?.total ?? 0) || lista.isFetching}
            onClick={() => setPagina(pagina + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </footer>

      {editando.aberta && (
        <ModalLoja
          lojaInicial={editando.loja}
          configGeral={configQuery.data?.dados ?? CONFIG_PADRAO}
          codigosExistentes={(todas.data ?? []).map((l) => l.codigo)}
          salvando={salvando}
          onFechar={() => setEditando({ aberta: false, loja: null })}
          onSalvar={async (payload) => {
            setSalvando(true);
            try {
              await salvar({ data: payload });
              await qc.invalidateQueries({ queryKey: ["admin-lojas"] });
              await qc.invalidateQueries({ queryKey: ["admin-codigos-lojas"] });
              toast.success("Loja salva com sucesso.");
              setEditando({ aberta: false, loja: null });
            } finally {
              setSalvando(false);
            }
          }}
        />
      )}

      {importando && (
        <ImportarLojas
          existentes={todas.data ?? []}
          onFechar={() => setImportando(false)}
          onConfirmar={async (lojas) => {
            const r = await importar({ data: { lojas } });
            await qc.invalidateQueries({ queryKey: ["admin-lojas"] });
            await qc.invalidateQueries({ queryKey: ["admin-codigos-lojas"] });
            toast.success(`${r.criadas} ${r.criadas === 1 ? "loja criada" : "lojas criadas"}.`);
            setImportando(false);
          }}
        />
      )}
    </div>
  );
}