import { Children, isValidElement, useMemo, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import politicaMd from "@/content/politica-privacidade.md?raw";
import { extrairSumario, renderizarPolitica, slugTitulo, type DadosLegais } from "@/lib/dados-legais";

export interface ConteudoPoliticaProps {
  dadosLegais: DadosLegais;
  validadeHoras: number;
  /** Mostra o sumário clicável antes do texto. */
  comSumario?: boolean;
}

function textoDe(no: ReactNode): string {
  return Children.toArray(no).map((c) => {
    if (typeof c === "string" || typeof c === "number") return String(c);
    if (isValidElement<{ children?: ReactNode }>(c)) return textoDe(c.props.children);
    return "";
  }).join("");
}

/** Renderiza a política oficial, sem reescrita, preenchendo apenas as variáveis da configuração. */
export function ConteudoPolitica({ dadosLegais, validadeHoras, comSumario = false }: ConteudoPoliticaProps) {
  const md = useMemo(() => renderizarPolitica(politicaMd, dadosLegais, validadeHoras), [dadosLegais, validadeHoras]);
  const sumario = useMemo(() => extrairSumario(md), [md]);
  const irPara = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  return (
    <>
      {comSumario && (
        <nav aria-label="Sumário da política" className="politica-sumario">
          <p className="politica-sumario-titulo">Sumário</p>
          <ol>
            {sumario.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`} onClick={(e) => { e.preventDefault(); irPara(item.id); }}>{item.titulo}</a>
              </li>
            ))}
          </ol>
        </nav>
      )}
      <article className="politica-texto">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h2: ({ children }) => <h2 id={slugTitulo(textoDe(children))}>{children}</h2>,
            table: ({ children }) => <div className="politica-tabela"><table>{children}</table></div>,
            a: ({ children, href }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>,
          }}
        >
          {md}
        </ReactMarkdown>
      </article>
    </>
  );
}
