import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { LoaderCircle } from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listarCodigosLojasAdmin, obterMetricasAdmin } from "@/lib/admin-painel.functions";

/** Séries do gráfico diário; "Cadastros" só quando a versão tem cadastro. */
export function seriesAtividade(comLojaECadastro: boolean): { dataKey: string; name: string; stroke: string }[] {
  const series = [
    { dataKey: "abriu", name: "Aberturas", stroke: "#AC90B5" },
    { dataKey: "foto", name: "Fotos", stroke: "#7B557C" },
    { dataKey: "video", name: "Vídeos", stroke: "#EBB4C2" },
    { dataKey: "cadastro", name: "Cadastros", stroke: "#4E304D" },
  ];
  return comLojaECadastro ? series : series.filter((l) => l.dataKey !== "cadastro");
}

function RankingCard({ titulo, itens }: { titulo: string; itens: { item: string; total: number }[] }) {
  return (
    <div className="admin-settings-card p-4">
      <h3 className="text-sm font-semibold mb-3">{titulo}</h3>
      {itens.length === 0 ? (
        <p className="admin-secondary">Sem dados no período.</p>
      ) : (
        <ol className="space-y-2 text-sm">
          {itens.map((r, i) => (
            <li key={r.item} className="flex items-center justify-between gap-2">
              <span className="truncate">
                <span className="admin-secondary mr-2">{i + 1}.</span>
                {r.item}
              </span>
              <strong>{r.total}</strong>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** comLojaECadastro=false (Light/SC ou versão ainda carregando) esconde loja e cadastro. */
export function AbaResultados({ comLojaECadastro = true }: { comLojaECadastro?: boolean }) {
  const [editando, setEditando] = useState({ inicio: "", fim: "", loja: "" });
  const [filtros, setFiltros] = useState(editando);
  const [erroFiltro, setErroFiltro] = useState("");

  const obterMetricas = useServerFn(obterMetricasAdmin);
  const listarLojas = useServerFn(listarCodigosLojasAdmin);

  const lojas = useQuery({
    queryKey: ["admin-codigos-lojas"],
    queryFn: () => listarLojas(),
    enabled: comLojaECadastro,
    staleTime: 60_000,
  });

  const metricas = useQuery({
    queryKey: ["admin-metricas", filtros],
    queryFn: () => obterMetricas({ data: filtros }),
    staleTime: 20_000,
  });

  const t = metricas.data?.totais;
  const todosCartoes = [
    { rotulo: "Aberturas", valor: t?.abriu ?? "—" },
    { rotulo: "Câmeras liberadas", valor: t?.camera_ok ?? "—" },
    { rotulo: "Fotos", valor: t?.foto ?? "—" },
    { rotulo: "Vídeos", valor: t?.video ?? "—" },
    { rotulo: "Cabines", valor: t?.cabine ?? "—" },
    { rotulo: "Boomerangs", valor: t?.boomerang ?? "—" },
    { rotulo: "Compartilhamentos", valor: t?.compartilhou ?? "—" },
    { rotulo: "Downloads", valor: t?.baixou ?? "—" },
    { rotulo: "Visitas à página de espera", valor: t?.espera_abriu ?? "—" },
    { rotulo: "Cliques para a loja", valor: t?.espera_loja ?? "—" },
    { rotulo: "Cadastros", valor: t?.cadastro ?? "—" },
    {
      rotulo: "Taxa cadastro/foto",
      valor: t !== undefined ? `${t.taxa_cadastro_foto.toLocaleString("pt-BR")}%` : "—",
    },
  ];
  const cartoes = comLojaECadastro ? todosCartoes : todosCartoes.filter((c) => c.rotulo !== "Cadastros" && c.rotulo !== "Taxa cadastro/foto");

  return (
    <div className="space-y-6 py-6">
      <form
        className="admin-filters !py-0"
        onSubmit={(e) => {
          e.preventDefault();
          if (editando.inicio && editando.fim && editando.inicio > editando.fim) {
            setErroFiltro("Confira o período informado.");
            return;
          }
          setErroFiltro("");
          setFiltros(editando);
        }}
      >
        {comLojaECadastro && <label className="admin-label">
          Loja
          <select
            aria-label="Filtrar resultados por loja"
            value={editando.loja}
            onChange={(e) => setEditando({ ...editando, loja: e.target.value })}
          >
            <option value="">Todas as lojas</option>
            {(lojas.data ?? []).map((l) => (
              <option key={l.codigo} value={l.codigo}>
                {l.nome} ({l.codigo})
              </option>
            ))}
          </select>
        </label>}
        <label className="admin-label">
          De
          <Input
            type="date"
            value={editando.inicio}
            onChange={(e) => setEditando({ ...editando, inicio: e.target.value })}
          />
        </label>
        <label className="admin-label">
          Até
          <Input
            type="date"
            value={editando.fim}
            onChange={(e) => setEditando({ ...editando, fim: e.target.value })}
          />
        </label>
        <Button type="submit">Aplicar</Button>
      </form>

      {(erroFiltro || metricas.error) && (
        <p role="alert" className="admin-error">
          {erroFiltro || "Não foi possível carregar as métricas."}
        </p>
      )}

      {metricas.isPending ? (
        <div className="py-12 flex justify-center">
          <LoaderCircle className="animate-spin" aria-label="Carregando resultados" />
        </div>
      ) : (
        <>
          <section aria-label="Resumo de métricas" className="admin-kpi-grid">
            {cartoes.map((c) => (
              <div key={c.rotulo} className="admin-kpi-card">
                <p className="admin-secondary !mt-0">{c.rotulo}</p>
                <strong className="mt-2 block text-2xl font-semibold">{c.valor}</strong>
              </div>
            ))}
          </section>

          <section className="admin-settings-card p-4" aria-label="Evolução por dia">
            <h3 className="text-sm font-semibold mb-4">Atividade por dia</h3>
            {(metricas.data?.por_dia.length ?? 0) === 0 ? (
              <p className="admin-secondary">Ainda não há eventos registrados no período.</p>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={metricas.data?.por_dia ?? []}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
                    <XAxis dataKey="dia" fontSize={12} />
                    <YAxis allowDecimals={false} fontSize={12} />
                    <Tooltip />
                    <Legend />
                    {seriesAtividade(comLojaECadastro).map((l) => (
                      <Line key={l.dataKey} type="monotone" dataKey={l.dataKey} name={l.name} stroke={l.stroke} strokeWidth={2} />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {comLojaECadastro && <section className="admin-settings-card p-4" aria-label="Desempenho por loja">
            <h3 className="text-sm font-semibold mb-3">Por loja</h3>
            <div className="admin-table-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Loja</th>
                    <th>Aberturas</th>
                    <th>Câmeras</th>
                    <th>Fotos</th>
                    <th>Vídeos</th>
                    <th>Compart.</th>
                    <th>Downloads</th>
                    <th>Cadastros</th>
                  </tr>
                </thead>
                <tbody>
                  {(metricas.data?.por_loja.length ?? 0) === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center admin-secondary">
                        Nenhum dado por loja no período.
                      </td>
                    </tr>
                  ) : (
                    metricas.data?.por_loja.map((linha) => (
                      <tr key={linha.loja}>
                        <td className="font-medium">{linha.loja}</td>
                        <td>{linha.abriu}</td>
                        <td>{linha.camera_ok}</td>
                        <td>{linha.foto}</td>
                        <td>{linha.video}</td>
                        <td>{linha.compartilhou}</td>
                        <td>{linha.baixou}</td>
                        <td>{linha.cadastro}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>}

          <section className="grid grid-cols-1 gap-4 md:grid-cols-3" aria-label="Rankings">
            <RankingCard titulo="Ranking de palavras" itens={metricas.data?.ranking_palavras ?? []} />
            <RankingCard titulo="Ranking de molduras" itens={metricas.data?.ranking_molduras ?? []} />
            <RankingCard titulo="Ranking de apliques" itens={metricas.data?.ranking_apliques ?? []} />
          </section>
        </>
      )}
    </div>
  );
}