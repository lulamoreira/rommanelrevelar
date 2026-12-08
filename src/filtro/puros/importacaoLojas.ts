/** Geração de código de loja e prévia de importação em lote ("Nome; Cidade; UF"). */
import { UFS_BRASIL } from "@/lib/config-dinamica";

export function slugificar(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/** Slug único a partir de nome+cidade (máx. 32), com sufixo -2, -3… se já existir. */
export function gerarCodigoLoja(nome: string, cidade: string, existentes: ReadonlySet<string>): string {
  const nomeSlug = slugificar(nome);
  const cidadeSlug = slugificar(cidade);
  const base = (nomeSlug.includes(cidadeSlug) || !cidadeSlug ? nomeSlug : `${nomeSlug}-${cidadeSlug}`)
    .slice(0, 28).replace(/-+$/g, "") || "loja";
  if (!existentes.has(base)) return base;
  for (let i = 2; i < 1000; i += 1) {
    const candidato = `${base}-${i}`;
    if (!existentes.has(candidato)) return candidato;
  }
  return `${base}-${Date.now().toString(36)}`.slice(0, 32);
}

export interface LojaImportada { nome: string; cidade: string; uf: string; codigo: string }
export interface LinhaIgnorada { linha: number; texto: string; motivo: "duplicada" | "linha inválida" }
export interface PreviaImportacao { criar: LojaImportada[]; ignoradas: LinhaIgnorada[] }

export interface LojaExistente { codigo: string; nome: string; cidade: string; uf: string }

function chave(nome: string, cidade: string, uf: string): string {
  return `${slugificar(nome)}|${slugificar(cidade)}|${uf.toUpperCase()}`;
}

export function analisarImportacaoLojas(texto: string, existentes: readonly LojaExistente[]): PreviaImportacao {
  const codigos = new Set(existentes.map((l) => l.codigo));
  const vistas = new Set(existentes.map((l) => chave(l.nome, l.cidade, l.uf)));
  const criar: LojaImportada[] = [];
  const ignoradas: LinhaIgnorada[] = [];
  texto.split(/\r?\n/).forEach((bruta, i) => {
    const linha = bruta.trim();
    if (!linha) return;
    const partes = linha.split(linha.includes(";") ? ";" : ",").map((p) => p.trim().replace(/^"|"$/g, ""));
    const [nome = "", cidade = "", ufBruta = ""] = partes;
    const uf = ufBruta.toUpperCase();
    // Ignora cabeçalho de CSV.
    if (i === 0 && slugificar(nome) === "nome" && slugificar(cidade) === "cidade") return;
    const valida = partes.length === 3 && nome.length >= 2 && nome.length <= 100 && cidade.length >= 2
      && cidade.length <= 80 && (UFS_BRASIL as readonly string[]).includes(uf);
    if (!valida) { ignoradas.push({ linha: i + 1, texto: linha, motivo: "linha inválida" }); return; }
    const k = chave(nome, cidade, uf);
    if (vistas.has(k)) { ignoradas.push({ linha: i + 1, texto: linha, motivo: "duplicada" }); return; }
    vistas.add(k);
    const codigo = gerarCodigoLoja(nome, cidade, codigos);
    codigos.add(codigo);
    criar.push({ nome, cidade, uf, codigo });
  });
  return { criar, ignoradas };
}
