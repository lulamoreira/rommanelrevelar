import { useState, type ChangeEvent, type FormEvent } from "react";
import { ExternalLink, LoaderCircle, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { schemaProdutoInput, type ProdutoInput } from "@/lib/config-dinamica";
import type { Tables } from "@/integrations/supabase/types";

export interface ModalProdutoProps {
  produto: Tables<"produtos"> | null;
  palavrasDisponiveis: readonly string[];
  lojasDisponiveis: readonly { codigo: string; nome: string }[];
  ordemPadrao: number;
  salvando: boolean;
  onFechar: () => void;
  onSalvar: (payload: { id?: string; produto: ProdutoInput }) => Promise<void>;
}

async function comprimirImagemWebP(arquivo: File, ladoMaior = 800): Promise<Blob> {
  const bitmap = await createImageBitmap(arquivo);
  try {
    const escala = Math.min(1, ladoMaior / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * escala));
    const h = Math.max(1, Math.round(bitmap.height * escala));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas indisponível.");
    ctx.drawImage(bitmap, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/webp", 0.84),
    );
    if (!blob) throw new Error("Falha ao comprimir a imagem.");
    return blob;
  } finally {
    bitmap.close();
  }
}

export function ModalProduto({
  produto,
  palavrasDisponiveis,
  lojasDisponiveis,
  ordemPadrao,
  salvando,
  onFechar,
  onSalvar,
}: ModalProdutoProps) {
  const [nome, setNome] = useState(produto?.nome ?? "");
  const [precoTexto, setPrecoTexto] = useState(produto?.preco_texto ?? "");
  const [link, setLink] = useState(produto?.link ?? "https://www.rommanel.com.br/");
  const [imagemUrl, setImagemUrl] = useState(produto?.imagem_url ?? "");
  const [palavras, setPalavras] = useState<string[]>(produto?.palavras ?? []);
  const [lojas, setLojas] = useState<string[]>(produto?.lojas ?? []);
  const [destaque, setDestaque] = useState(produto?.destaque ?? false);
  const [ativo, setAtivo] = useState(produto?.ativo ?? true);
  const [ordem, setOrdem] = useState(produto?.ordem ?? ordemPadrao);
  const [enviandoImg, setEnviandoImg] = useState(false);
  const [erro, setErro] = useState("");

  const alternarItem = (lista: string[], item: string, setter: (v: string[]) => void) => {
    setter(lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item]);
  };

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;
    setEnviandoImg(true);
    setErro("");
    try {
      const webp = await comprimirImagemWebP(arquivo, 800);
      const caminho = `${Date.now()}-${crypto.randomUUID()}.webp`;
      const { error } = await supabase.storage
        .from("produtos")
        .upload(caminho, webp, { contentType: "image/webp", upsert: false });
      if (error) throw new Error(error.message);
      const { data } = supabase.storage.from("produtos").getPublicUrl(caminho);
      setImagemUrl(data.publicUrl);
      toast.success("Imagem comprimida em WebP e enviada.");
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível enviar a foto.");
    } finally {
      setEnviandoImg(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro("");
    const parsed = schemaProdutoInput.safeParse({
      nome,
      preco_texto: precoTexto,
      link,
      imagem_url: imagemUrl,
      palavras,
      lojas,
      destaque,
      ativo,
      ordem,
    });
    if (!parsed.success) {
      setErro(parsed.error.issues[0]?.message ?? "Confira os campos obrigatórios.");
      return;
    }
    try {
      await onSalvar({ ...(produto ? { id: produto.id } : {}), produto: parsed.data });
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível salvar o produto.");
    }
  };

  return (
    <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-label={produto ? "Editar produto" : "Novo produto"}>
      <div className="admin-modal-panel">
        <div className="admin-modal-header">
          <h2 className="text-lg font-semibold">{produto ? "Editar produto" : "Novo produto"}</h2>
          <Button type="button" variant="ghost" size="icon" aria-label="Fechar" onClick={onFechar}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="admin-modal-body space-y-5">
          <div className="grid gap-5 md:grid-cols-[1fr_180px]">
            <div className="space-y-3">
              <label className="admin-label">
                Nome do produto
                <Input value={nome} maxLength={120} onChange={(e) => setNome(e.target.value)} placeholder="Brinco Argola Coleção Revelar" required />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="admin-label">
                  Preço (opcional)
                  <Input value={precoTexto} maxLength={40} onChange={(e) => setPrecoTexto(e.target.value)} placeholder="R$ 189,90" />
                </label>
                <label className="admin-label">
                  Ordem
                  <Input type="number" min={0} max={9999} value={ordem} onChange={(e) => setOrdem(Math.max(0, Number(e.target.value) || 0))} />
                </label>
              </div>
              <label className="admin-label">
                Link na loja
                <Input type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://www.rommanel.com.br/..." required />
              </label>
              <div className="space-y-1.5">
                <span className="text-xs font-medium">Foto do produto (WebP até 800px)</span>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-xs font-medium hover:bg-accent">
                    {enviandoImg ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    <span>{enviandoImg ? "Comprimindo…" : "Enviar foto"}</span>
                    <input type="file" accept="image/*" className="hidden" disabled={enviandoImg} onChange={(e) => void handleUpload(e)} />
                  </label>
                  <Input value={imagemUrl} onChange={(e) => setImagemUrl(e.target.value)} placeholder="Ou cole a URL da imagem" className="min-w-[180px] flex-1 text-xs" />
                </div>
              </div>
            </div>

            {/* Prévia do cartão como a cliente vê */}
            <div className="flex flex-col items-center gap-2">
              <span className="admin-secondary text-xs">Prévia da cliente</span>
              <div className="flex w-[164px] flex-col overflow-hidden rounded-2xl border bg-papel text-ameixa-escura shadow-md">
                <div className="aspect-square w-full bg-ameixa-escura/5">
                  {imagemUrl ? (
                    <img src={imagemUrl} alt={nome || "Prévia"} className="h-full w-full object-cover" />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-xs text-muted-foreground">Sem foto</div>
                  )}
                </div>
                <div className="flex flex-col gap-2 p-2.5">
                  <p className="line-clamp-2 text-xs font-semibold">{nome || "Nome do produto"}</p>
                  {precoTexto && <p className="text-xs font-medium text-ameixa">{precoTexto}</p>}
                  <span className="inline-flex items-center justify-center gap-1 rounded-full bg-ameixa px-3 py-1.5 text-xs font-semibold text-papel">
                    Ver na loja <ExternalLink className="h-3 w-3" />
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold">Palavras de estilo ({palavras.length} selecionada(s))</span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {palavrasDisponiveis.map((p) => {
                const sel = palavras.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => alternarItem(palavras, p, setPalavras)}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${sel ? "border-ameixa bg-ameixa text-papel" : "bg-background hover:bg-accent"}`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold">Lojas (vazio = todas as lojas)</span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {lojasDisponiveis.length === 0 ? (
                <span className="admin-secondary text-xs">Nenhuma loja cadastrada (vale para todas).</span>
              ) : (
                lojasDisponiveis.map((l) => {
                  const sel = lojas.includes(l.codigo);
                  return (
                    <button
                      key={l.codigo}
                      type="button"
                      onClick={() => alternarItem(lojas, l.codigo, setLojas)}
                      className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${sel ? "border-ameixa bg-ameixa text-papel" : "bg-background hover:bg-accent"}`}
                    >
                      {l.nome} ({l.codigo})
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={destaque} onCheckedChange={setDestaque} />
              <span>Destaque (aparece quando não houver produto da palavra)</span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={ativo} onCheckedChange={setAtivo} />
              <span>Ativo</span>
            </label>
          </div>

          {erro && <p role="alert" className="admin-error">{erro}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onFechar} disabled={salvando}>Cancelar</Button>
            <Button type="submit" disabled={salvando || enviandoImg}>
              {salvando && <LoaderCircle className="h-4 w-4 animate-spin" />}
              Salvar produto
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}