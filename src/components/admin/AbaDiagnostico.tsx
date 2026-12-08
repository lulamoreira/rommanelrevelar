import { ASSETS_MARCA } from "@/config/filtro";
import { useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, LoaderCircle, Play, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Database } from "@/integrations/supabase/types";
import { VERSAO_TERMO } from "@/config/filtro";
import { detectarPlataforma } from "@/filtro/metricas";
import { detectarSuporteVideoMp4 } from "@/filtro/captura/capturaMidia";
import { lerDadosLegais, pendenciasDadosLegais } from "@/lib/dados-legais";
import { contarArquivosVencidosQuiosqueAdmin } from "@/lib/admin-recursos.functions";

interface ItemDiagnostico {
  id: string;
  nome: string;
  status: "pendente" | "ok" | "erro";
  detalhe: string;
}

function criarClienteAnonimo() {
  const url = import.meta.env["VITE_SUPABASE_URL"];
  const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Credenciais públicas ausentes no ambiente.");
  return createClient<Database>(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: "revelar-diagnostico-anon",
    },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) {
          h.delete("Authorization");
        }
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export function AbaDiagnostico() {
  const [rodando, setRodando] = useState(false);
  const [itens, setItens] = useState<ItemDiagnostico[]>([]);
  const contarVencidosQuiosque = useServerFn(contarArquivosVencidosQuiosqueAdmin);

  const rodar = async () => {
    setRodando(true);
    const resultados: ItemDiagnostico[] = [];

    let anon: ReturnType<typeof criarClienteAnonimo>;
    try {
      anon = criarClienteAnonimo();
    } catch (e) {
      setItens([
        {
          id: "cliente",
          nome: "Inicializar cliente anônimo",
          status: "erro",
          detalhe: e instanceof Error ? e.message : "Erro desconhecido.",
        },
      ]);
      setRodando(false);
      return;
    }

    // 1. Ler configuração pública
    try {
      const { data, error } = await anon.from("configuracoes").select("id, dados").eq("id", 1).single();
      if (error || !data) throw new Error(error?.message ?? "Configuração id=1 não encontrada.");
      resultados.push({
        id: "config",
        nome: "Ler configuração geral (anônimo)",
        status: "ok",
        detalhe: "Leitura pública OK.",
      });
    } catch (e) {
      resultados.push({
        id: "config",
        nome: "Ler configuração geral (anônimo)",
        status: "erro",
        detalhe: e instanceof Error ? e.message : "Falha ao ler configuracoes.",
      });
    }

    // 2. Ler lojas ativas
    try {
      const { data, error } = await anon.from("lojas").select("codigo, ativa").eq("ativa", true).limit(5);
      if (error) throw new Error(error.message);
      resultados.push({
        id: "lojas",
        nome: "Ler lojas ativas (anônimo)",
        status: "ok",
        detalhe: `Leitura pública OK (${data?.length ?? 0} loja(s) retornada(s)).`,
      });
    } catch (e) {
      resultados.push({
        id: "lojas",
        nome: "Ler lojas ativas (anônimo)",
        status: "erro",
        detalhe: e instanceof Error ? e.message : "Falha ao ler lojas.",
      });
    }

    // 3. Inserir evento tipo diagnostico
    try {
      const { error } = await anon.from("eventos").insert({
        tipo: "diagnostico",
        plataforma: detectarPlataforma(navigator.userAgent, navigator.maxTouchPoints),
      });
      if (error) throw new Error(error.message);
      resultados.push({
        id: "evento",
        nome: "Inserir evento tipo diagnostico (anônimo)",
        status: "ok",
        detalhe: "Inserção anônima de métrica OK.",
      });
    } catch (e) {
      resultados.push({
        id: "evento",
        nome: "Inserir evento tipo diagnostico (anônimo)",
        status: "erro",
        detalhe: e instanceof Error ? e.message : "Falha ao inserir evento.",
      });
    }

    // 4. Garantir bloqueio de leitura anônima de cadastros
    try {
      const { data, error } = await anon.from("cadastros").select("id").limit(1);
      if (error || (data && data.length === 0)) {
        resultados.push({
          id: "cadastros-protegido",
          nome: "Proteção de leitura em cadastros (anônimo)",
          status: "ok",
          detalhe: "Visitante anônimo não consegue ler cadastros.",
        });
      } else {
        resultados.push({
          id: "cadastros-protegido",
          nome: "Proteção de leitura em cadastros (anônimo)",
          status: "erro",
          detalhe: "Atenção: leitura anônima retornou dados de cadastros!",
        });
      }
    } catch {
      resultados.push({
        id: "cadastros-protegido",
        nome: "Proteção de leitura em cadastros (anônimo)",
        status: "ok",
        detalhe: "Leitura anônima bloqueada.",
      });
    }

    // 5. Garantir bloqueio de leitura anônima de eventos
    try {
      const { data, error } = await anon.from("eventos").select("id").limit(1);
      if (error || (data && data.length === 0)) {
        resultados.push({
          id: "eventos-protegido",
          nome: "Proteção de leitura em eventos (anônimo)",
          status: "ok",
          detalhe: "Visitante anônimo não consegue ler eventos.",
        });
      } else {
        resultados.push({
          id: "eventos-protegido",
          nome: "Proteção de leitura em eventos (anônimo)",
          status: "erro",
          detalhe: "Atenção: leitura anônima retornou dados de eventos!",
        });
      }
    } catch {
      resultados.push({
        id: "eventos-protegido",
        nome: "Proteção de leitura em eventos (anônimo)",
        status: "ok",
        detalhe: "Leitura anônima bloqueada.",
      });
    }

    // 6. Rota pública do app da cliente e ativo da marca
    try {
      const res = await fetch(ASSETS_MARCA.wordmarkBranco, { method: "HEAD" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      resultados.push({
        id: "assets-cliente",
        nome: "Ativos públicos do filtro da cliente",
        status: "ok",
        detalhe: "PNGs da campanha acessíveis normalmente.",
      });
    } catch (e) {
      resultados.push({
        id: "assets-cliente",
        nome: "Ativos públicos do filtro da cliente",
        status: "erro",
        detalhe: e instanceof Error ? e.message : "Falha ao carregar ativo da marca.",
      });
    }

    // 7. Informativo: suporte a gravação MP4 neste aparelho
    const mp4 = detectarSuporteVideoMp4();
    resultados.push({
      id: "suporte-mp4",
      nome: "Gravação MP4 suportada neste aparelho",
      status: "ok",
      detalhe: mp4.suportado
        ? `Sim — formato ativo: ${mp4.mime ?? "video/mp4"} (Vídeo e Boomerang habilitados).`
        : "Não neste navegador (informativo: o app oculta vídeo e Boomerang e mantém apenas foto).",
    });

    // 8. Ler produtos ativos (anônimo)
    try {
      const { data, error } = await anon.from("produtos").select("id, nome").eq("ativo", true).limit(5);
      if (error) throw new Error(error.message);
      resultados.push({
        id: "produtos-publico",
        nome: "Ler produtos ativos (anônimo)",
        status: "ok",
        detalhe: `Leitura pública OK (${data?.length ?? 0} produto(s) ativo(s) retornado(s)).`,
      });
    } catch (e) {
      resultados.push({
        id: "produtos-publico",
        nome: "Ler produtos ativos (anônimo)",
        status: "erro",
        detalhe: e instanceof Error ? e.message : "Falha ao ler produtos.",
      });
    }

    // 9. Testar função registrar_cadastro com dry_run = true (anônimo)
    try {
      const { data, error } = await anon.rpc("registrar_cadastro", {
        p_nome: "Teste Diagnóstico",
        p_telefone: "11999999999",
        p_email: "diagnostico@exemplo.com",
        p_aceite_termos: true,
        p_aceite_comunicacoes: true,
        p_maioridade: true,
        p_versao_termo: VERSAO_TERMO,
        p_moldura: "polaroid",
        p_aplique: "nenhum",
        p_dry_run: true,
      });
      if (error) throw new Error(error.message);
      const ok = Boolean((data as { ok?: boolean; dry_run?: boolean } | null)?.ok);
      if (!ok) throw new Error("Resposta inesperada da função registrar_cadastro.");
      resultados.push({
        id: "registrar-cadastro-dry-run",
        nome: "Função registrar_cadastro (anônimo, dry_run = true)",
        status: "ok",
        detalhe: "Validação OK sem gravar cadastro nem consumir cupom.",
      });
    } catch (e) {
      resultados.push({
        id: "registrar-cadastro-dry-run",
        nome: "Função registrar_cadastro (anônimo, dry_run = true)",
        status: "erro",
        detalhe: e instanceof Error ? e.message : "Falha ao chamar registrar_cadastro.",
      });
    }

    // 9b. Sem os dois novos aceites, a função deve recusar (dry_run, nada é gravado)
    try {
      const { error } = await anon.rpc("registrar_cadastro", {
        p_nome: "Teste Diagnóstico", p_telefone: "11999999999", p_email: "diagnostico@exemplo.com",
        p_aceite_termos: true, p_versao_termo: VERSAO_TERMO, p_moldura: "polaroid", p_aplique: "nenhum", p_dry_run: true,
      });
      resultados.push({
        id: "registrar-cadastro-sem-aceites",
        nome: "Cadastro sem autorização de novidades e maioridade (deve ser recusado)",
        status: error ? "ok" : "erro",
        detalhe: error ? "Recusado corretamente." : "A função aceitou um cadastro sem as três confirmações.",
      });
    } catch (e) {
      resultados.push({ id: "registrar-cadastro-sem-aceites", nome: "Cadastro sem autorização de novidades e maioridade (deve ser recusado)", status: "erro", detalhe: e instanceof Error ? e.message : "Falha no teste." });
    }

    // 9c. Dados legais publicados (sem eles o cadastro fica oculto no app)
    try {
      const { data, error } = await anon.from("configuracoes").select("dados").eq("id", 1).maybeSingle();
      if (error) throw new Error(error.message);
      const bruto = (data?.dados as Record<string, unknown> | null | undefined)?.["dados_legais"];
      const faltas = pendenciasDadosLegais(lerDadosLegais(bruto));
      resultados.push({
        id: "dados-legais",
        nome: "Dados legais (LGPD) para liberar o cadastro",
        status: faltas.length ? "erro" : "ok",
        detalhe: faltas.length ? `Faltando: ${faltas.join(", ")}. O cadastro não aparece para as clientes.` : "Completos; a política está publicada com os dados da empresa.",
      });
    } catch (e) {
      resultados.push({ id: "dados-legais", nome: "Dados legais (LGPD) para liberar o cadastro", status: "erro", detalhe: e instanceof Error ? e.message : "Falha ao ler a configuração." });
    }

    // 10. Arquivos vencidos no bucket "quiosque" (monitoramento da limpeza horária)
    try {
      const { vencidos, ativos } = await contarVencidosQuiosque();
      resultados.push({
        id: "quiosque-limpeza",
        nome: "Limpeza automática do quiosque (arquivos vencidos)",
        status: vencidos === 0 ? "ok" : "erro",
        detalhe:
          vencidos === 0
            ? `Nenhum arquivo vencido pendente (${ativos} arquivo(s) ainda dentro do prazo).`
            : `${vencidos} arquivo(s) vencido(s) aguardando remoção (${ativos} ativo(s)). Se este número crescer, a limpeza horária não está rodando.`,
      });
    } catch (e) {
      resultados.push({
        id: "quiosque-limpeza",
        nome: "Limpeza automática do quiosque (arquivos vencidos)",
        status: "erro",
        detalhe: e instanceof Error ? e.message : "Falha ao consultar bucket quiosque.",
      });
    }

    try {
      const { error } = await anon.from("erros_app").insert({
        etapa: "outro", mensagem: "Teste diagnóstico anônimo", detalhe: "Diagnóstico administrativo, sem dados pessoais",
        plataforma: detectarPlataforma(navigator.userAgent, navigator.maxTouchPoints), navegador: "Diagnóstico",
        modelo_tela: `${window.innerWidth} x ${window.innerHeight} x ${window.devicePixelRatio || 1}`,
        versao_app: import.meta.env["VITE_APP_BUILD_DATE"] ?? "2026-12-01",
      });
      if (error) throw error;
      resultados.push({ id: "erro-app", nome: "Inserir erro de teste (anônimo)", status: "ok", detalhe: "Registro anônimo OK, sem dados pessoais." });
    } catch (e) {
      resultados.push({ id: "erro-app", nome: "Inserir erro de teste (anônimo)", status: "erro", detalhe: e instanceof Error ? e.message : "Não foi possível inserir erro de teste." });
    }
    // Storage: listagem de produtos não deve expor arquivos a visitantes
    try {
      const { data, error } = await anon.storage.from("produtos").list("", { limit: 5 });
      const ok = !!error || !data || data.length === 0;
      resultados.push({ id: "produtos-listagem", nome: "Listar produtos (deve ser recusado ou vazio)", status: ok ? "ok" : "erro",
        detalhe: ok ? "Listagem anônima bloqueada." : `Visitante listou ${data.length} arquivo(s).` });
    } catch {
      resultados.push({ id: "produtos-listagem", nome: "Listar produtos (deve ser recusado ou vazio)", status: "ok", detalhe: "Listagem anônima recusada." });
    }

    const caminhoQuiosque = (ext: string) => `${Math.floor(Date.now() / 1000) + 3600}/${crypto.randomUUID()}.${ext}`;
    try {
      const { error } = await anon.storage.from("quiosque")
        .upload(caminhoQuiosque("txt"), new Blob(["diagnostico"], { type: "text/plain" }), { contentType: "text/plain" });
      resultados.push({ id: "quiosque-texto", nome: "Enviar arquivo de texto ao quiosque (deve ser recusado)", status: error ? "ok" : "erro",
        detalhe: error ? "Envio recusado, como esperado." : "Arquivo de texto foi aceito — verifique as regras." });
    } catch {
      resultados.push({ id: "quiosque-texto", nome: "Enviar arquivo de texto ao quiosque (deve ser recusado)", status: "ok", detalhe: "Envio recusado." });
    }

    try {
      const [{ data: cfg }, { data: lojasQ }] = await Promise.all([
        anon.from("configuracoes").select("dados").eq("id", 1).maybeSingle(),
        anon.from("lojas").select("ajustes").eq("ativa", true).limit(1000),
      ]);
      const ligado = (d: unknown): boolean => {
        const r = (d as { recursos?: { quiosque?: { ativo?: unknown } } } | null)?.recursos?.quiosque?.ativo;
        return r === true;
      };
      const algumAtivo = ligado(cfg?.dados) || (lojasQ ?? []).some((l) => ligado(l.ajustes));
      if (algumAtivo) {
        resultados.push({ id: "quiosque-desligado", nome: "Quiosque desligado: envio JPEG recusado", status: "ok", detalhe: "Ignorado: há quiosque ativo." });
      } else {
        const { error } = await anon.storage.from("quiosque")
          .upload(caminhoQuiosque("jpg"), new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], { type: "image/jpeg" }), { contentType: "image/jpeg" });
        resultados.push({ id: "quiosque-desligado", nome: "Quiosque desligado: envio JPEG recusado", status: error ? "ok" : "erro",
          detalhe: error ? "Envio recusado, como esperado." : "JPEG aceito com quiosque desligado — verifique as regras." });
      }
    } catch (e) {
      resultados.push({ id: "quiosque-desligado", nome: "Quiosque desligado: envio JPEG recusado", status: "erro", detalhe: e instanceof Error ? e.message : "Falha no teste." });
    }

    setItens(resultados);
    setRodando(false);
  };

  return (
    <div className="space-y-6 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Diagnóstico do app da cliente</h2>
          <p className="admin-secondary">
            Executa cada chamada usando um cliente separado sem login, exatamente como uma visitante na loja.
          </p>
        </div>
        <Button type="button" disabled={rodando} onClick={() => void rodar()}>
          {rodando ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          Rodar diagnóstico
        </Button>
      </div>

      {itens.length > 0 && (
        <ul className="admin-settings-card divide-y" aria-label="Resultados do diagnóstico">
          {itens.map((item) => (
            <li key={item.id} className="admin-diag-item">
              <div className="flex items-start gap-3">
                {item.status === "ok" ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" aria-label="Aprovado" />
                ) : (
                  <XCircle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" aria-label="Erro" />
                )}
                <div>
                  <p className="text-sm font-medium">{item.nome}</p>
                  <p className={`text-xs mt-1 ${item.status === "ok" ? "admin-secondary !mt-1" : "text-rose-700"}`}>
                    {item.detalhe}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}