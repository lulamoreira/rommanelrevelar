import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Edit2, LoaderCircle, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { listarCodigosLojasAdmin, obterConfiguracaoAdmin } from "@/lib/admin-painel.functions";
import {
  alternarAtivoProdutoAdmin,
  excluirProdutoAdmin,
  listarProdutosAdmin,
  reordenarProdutosAdmin,
  salvarProdutoAdmin,
} from "@/lib/admin-recursos.functions";
import type { ProdutoInput } from "@/lib/config-dinamica";
import type { Tables } from "@/integrations/supabase/types";
import { ModalProduto } from "./ModalProduto";

export function AbaProdutos() {
  const qc = useQueryClient();
  const [buscaInput, setBuscaInput] = useState("");
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(0);
  const [modalAberto, setModalAberto] = useState(false);
  const [editando, setEditando] = useState<Tables<"produtos"> | null>(null);
  const [salvando, setSalvando] = useState(false);

  const listar = useServerFn(listarProdutosAdmin);
  const salvar = useServerFn(salvarProdutoAdmin);
  const alternarAtivo = useServerFn(alternarAtivoProdutoAdmin);
  const reordenar = useServerFn(reordenarProdutosAdmin);
  const excluir = useServerFn(excluirProdutoAdmin);
  const obterCfg = useServerFn(obterConfiguracaoAdmin);
  const listarLojas = useServerFn(listarCodigosLojasAdmin);

  const lista = useQuery({
    queryKey: ["admin-produtos", busca, pagina],
    queryFn: () => listar({ data: { busca, pagina } }),
    staleTime: 15_000,
  });
  const cfg = useQuery({ queryKey: ["admin-configuracoes"], queryFn: () => obterCfg(), staleTime: 30_000 });
  const lojas = useQuery({ queryKey: ["admin-codigos-lojas"], queryFn: () => listarLojas(), staleTime: 30_000 });

  const rows = lista.data?.rows ?? [];
  const total = lista.data?.total ?? 0;

  const handleSalvar = async (payload: { id?: string; produto: ProdutoInput }) => {
    setSalvando(true);
    try {
      await salvar({ data: payload });
      await qc.invalidateQueries({ queryKey: ["admin-produtos"] });
      setModalAberto(false);
      setEditando(null);
      toast.success(payload.id ? "Produto atualizado." : "Produto criado.");
    } finally {
      setSalvando(false);
    }
  };

  const handleMover = async (indice: number, direcao: -1 | 1) => {
    const alvo = indice + direcao;
    if (alvo < 0 || alvo >= rows.length) return;
    const novaLista = [...rows];
    const atual = novaLista[indice];
    const outro = novaLista[alvo];
    if (!atual || !outro) return;
    novaLista[indice] = outro;
    novaLista[alvo] = atual;
    try {
      await reordenar({
        data: { itens: novaLista.map((item, idx) => ({ id: item.id, ordem: pagina * 50 + idx })) },
      });
      await qc.invalidateQueries({ queryKey: ["admin-produtos"] });
    } catch {
      toast.error("Não foi possível reordenar.");
    }
  };

  const handleExcluir = async (item: Tables<"produtos">) => {
    if (!window.confirm(`Excluir o produto "${item.nome}"?`)) return;
    try {
      await excluir({ data: { id: item.id } });
      await qc.invalidateQueries({ queryKey: ["admin-produtos"] });
      toast.success("Produto excluído.");
    } catch {
      toast.error("Não foi possível excluir o produto.");
    }
  };

  return (
    <div className="space-y-5 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Produtos ("Sua versão combina com…")</h2>
          <p className="admin-secondary">Associe joias às palavras de estilo e lojas. Imagens são comprimidas em WebP.</p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setEditando(null);
            setModalAberto(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Novo produto
        </Button>
      </div>

      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setPagina(0);
          setBusca(buscaInput.trim());
        }}
      >
        <Input
          aria-label="Buscar produto"
          placeholder="Buscar por nome do produto"
          value={buscaInput}
          onChange={(e) => setBuscaInput(e.target.value)}
          className="max-w-xs"
        />
        <Button type="submit" variant="outline">Buscar</Button>
      </form>

      {lista.isPending ? (
        <div className="flex justify-center py-12"><LoaderCircle className="animate-spin" /></div>
      ) : rows.length === 0 ? (
        <p className="admin-secondary py-8 text-center">Nenhum produto cadastrado ainda.</p>
      ) : (
        <div className="admin-settings-card divide-y">
          {rows.map((item, idx) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <img src={item.imagem_url} alt={item.nome} className="h-14 w-14 rounded-lg border object-cover" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-semibold text-sm">{item.nome}</span>
                    {item.destaque && <span className="admin-status-pill is-on">Destaque</span>}
                  </div>
                  <p className="admin-secondary text-xs">
                    {item.preco_texto ? `${item.preco_texto} · ` : ""}
                    {item.palavras.length > 0 ? item.palavras.join(", ") : "Sem palavras"}
                    {" · "}
                    {item.lojas.length > 0 ? `Lojas: ${item.lojas.join(", ")}` : "Todas as lojas"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" size="icon" aria-label="Subir ordem" disabled={idx === 0} onClick={() => void handleMover(idx, -1)}>
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Descer ordem" disabled={idx === rows.length - 1} onClick={() => void handleMover(idx, 1)}>
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Switch
                  aria-label={`Ativar ${item.nome}`}
                  checked={item.ativo}
                  onCheckedChange={(v) =>
                    void alternarAtivo({ data: { id: item.id, ativo: v } }).then(() =>
                      qc.invalidateQueries({ queryKey: ["admin-produtos"] }),
                    )
                  }
                />
                <Button type="button" variant="outline" size="icon" aria-label={`Editar ${item.nome}`} onClick={() => { setEditando(item); setModalAberto(true); }}>
                  <Edit2 className="h-4 w-4" />
                </Button>
                <Button type="button" variant="ghost" size="icon" aria-label={`Excluir ${item.nome}`} onClick={() => void handleExcluir(item)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <footer className="admin-pagination">
        <span>{total} produto(s) · Página {pagina + 1}</span>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" aria-label="Página anterior" disabled={pagina === 0} onClick={() => setPagina(pagina - 1)}>
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="icon" aria-label="Próxima página" disabled={(pagina + 1) * 50 >= total} onClick={() => setPagina(pagina + 1)}>
            <ChevronRight />
          </Button>
        </div>
      </footer>

      {modalAberto && (
        <ModalProduto
          produto={editando}
          palavrasDisponiveis={cfg.data?.dados.palavras ?? []}
          lojasDisponiveis={lojas.data ?? []}
          ordemPadrao={total}
          salvando={salvando}
          onFechar={() => { setModalAberto(false); setEditando(null); }}
          onSalvar={handleSalvar}
        />
      )}
    </div>
  );
}