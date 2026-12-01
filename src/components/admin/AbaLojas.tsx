import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import QRCode from "qrcode";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  LoaderCircle,
  Pencil,
  Plus,
  Power,
  QrCode,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  alternarAtivaLojaAdmin,
  listarLojasAdmin,
  obterConfiguracaoAdmin,
  salvarLojaAdmin,
} from "@/lib/admin-painel.functions";
import { CONFIG_PADRAO, urlLoja } from "@/lib/config-dinamica";
import type { Tables } from "@/integrations/supabase/types";
import { ModalLoja } from "./ModalLoja";

export function AbaLojas() {
  const [buscaInput, setBuscaInput] = useState("");
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(0);
  const [editando, setEditando] = useState<{ aberta: boolean; loja: Tables<"lojas"> | null }>({
    aberta: false,
    loja: null,
  });
  const [qrLoja, setQrLoja] = useState<Tables<"lojas"> | null>(null);
  const [qrPreview, setQrPreview] = useState<string>("");
  const [salvando, setSalvando] = useState(false);

  const qc = useQueryClient();
  const listar = useServerFn(listarLojasAdmin);
  const salvar = useServerFn(salvarLojaAdmin);
  const alternarAtiva = useServerFn(alternarAtivaLojaAdmin);
  const obterConfig = useServerFn(obterConfiguracaoAdmin);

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

  useEffect(() => {
    if (!qrLoja) {
      setQrPreview("");
      return;
    }
    let ativo = true;
    void QRCode.toDataURL(urlLoja(qrLoja.codigo), { width: 320, margin: 2 }).then((dataUrl) => {
      if (ativo) setQrPreview(dataUrl);
    });
    return () => {
      ativo = false;
    };
  }, [qrLoja]);

  const baixarPng = async (codigo: string) => {
    const dataUrl = await QRCode.toDataURL(urlLoja(codigo), { width: 1024, margin: 2 });
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `qr-revelar-${codigo}.png`;
    a.click();
  };

  const baixarSvg = async (codigo: string) => {
    const svg = await QRCode.toString(urlLoja(codigo), { type: "svg", margin: 2 });
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `qr-revelar-${codigo}.svg`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const copiarLink = async (codigo: string) => {
    try {
      await navigator.clipboard.writeText(urlLoja(codigo));
      toast.success("Link copiado!");
    } catch {
      toast.error("Não foi possível copiar o link.");
    }
  };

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
                        <Button type="button" variant="outline" size="sm" onClick={() => setQrLoja(loja)}>
                          <QrCode className="h-4 w-4" />
                          QR Code
                        </Button>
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

      {qrLoja && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-label={`QR Code de ${qrLoja.nome}`}>
          <div className="admin-modal-panel max-w-md">
            <div className="admin-modal-header">
              <h3 className="text-lg font-semibold">QR Code — {qrLoja.nome}</h3>
              <Button type="button" variant="ghost" size="icon" aria-label="Fechar" onClick={() => setQrLoja(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="admin-modal-body flex flex-col items-center gap-4 text-center">
              {qrPreview && (
                <img
                  src={qrPreview}
                  alt={`QR Code da loja ${qrLoja.nome}`}
                  className="h-56 w-56 rounded-lg border p-2 bg-white"
                />
              )}
              <p className="text-xs break-all admin-secondary">{urlLoja(qrLoja.codigo)}</p>
              <div className="flex flex-col w-full gap-2">
                <Button type="button" onClick={() => void baixarPng(qrLoja.codigo)}>
                  <Download className="h-4 w-4" />
                  Baixar PNG (1024px)
                </Button>
                <Button type="button" variant="outline" onClick={() => void baixarSvg(qrLoja.codigo)}>
                  <Download className="h-4 w-4" />
                  Baixar SVG (para gráfica)
                </Button>
                <Button type="button" variant="outline" onClick={() => void copiarLink(qrLoja.codigo)}>
                  <Copy className="h-4 w-4" />
                  Copiar link
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}