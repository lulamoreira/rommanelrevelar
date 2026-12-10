import anelSolitario from "@/assets/espera/anel-solitario.webp";
import brincoZirconias from "@/assets/espera/brinco-zirconias.webp";
import anelSkinny from "@/assets/espera/anel-skinny-abc.webp";
import kitArgolas from "@/assets/espera/kit-argolas.webp";
import gargantilha from "@/assets/espera/gargantilha-cadeado.webp";
import anelPrata from "@/assets/espera/anel-aparador-prata.webp";
import { descarregarEventos, registrarEvento } from "@/filtro/metricas";

export const UTM_ESPERA = {
  utm_source: "app_revelar",
  utm_medium: "pagina_espera",
  utm_campaign: "colecao_revelar",
} as const;

export const LOJA_ROMMANEL = "https://www.rommanel.com.br/";

/** Adds the waiting-page UTMs, keeping any existing query. */
export function linkComUtm(url: string): string {
  const u = new URL(url);
  for (const [k, v] of Object.entries(UTM_ESPERA)) u.searchParams.set(k, v);
  return u.toString();
}

export interface ProdutoEspera {
  id: string;
  nome: string;
  imagem: string;
  link: string;
}

export const PRODUTOS_ESPERA: readonly ProdutoEspera[] = [
  { id: "anel-solitario", nome: "Anel solitário banhado a ouro 18k com zircônia", imagem: anelSolitario,
    link: "https://www.rommanel.com.br/anel-solitario-banhado-a-ouro-18k-com-zirconia--branco-51305306/p" },
  { id: "brinco-zirconias", nome: "Brinco banhado a ouro 18k com zircônias", imagem: brincoZirconias,
    link: "https://www.rommanel.com.br/brinco-banhado-a-ouro-18k-com-zirconias--colorido-52768414/p" },
  { id: "anel-skinny", nome: "Anel skinny ABC banhado a ouro 18k com zircônias", imagem: anelSkinny,
    link: "https://www.rommanel.com.br/anel-skinny-abc-banhado-a-ouro-18k-com-zirconias--rosa-claro-rosa-51371397/p" },
  { id: "kit-argolas", nome: "Kit brinco argolas geométricas banhado a ouro 18k", imagem: kitArgolas,
    link: "https://www.rommanel.com.br/kit-brinco-argolas-geometricas-banhado-a-ouro-18k---52770300/p" },
  { id: "gargantilha", nome: "Gargantilha banhada a ouro 18k fio cadeado", imagem: gargantilha,
    link: "https://www.rommanel.com.br/gargantilha-banhada-a-ouro-18k-fio-cadeado--53163800/p" },
  { id: "anel-prata", nome: "Anel aparador de prata maciça 925 com zircônias", imagem: anelPrata,
    link: "https://www.rommanel.com.br/anel-aparador-de-prata-macica-925-com-zirconias-branco-81043806/p" },
];

const CHAVE_SESSAO = "revelar_espera_abriu";

/** Anonymous; sent with keepalive so it never delays the click navigation. */
export function registrarCliqueLoja(): void {
  registrarEvento({ tipo: "espera_loja", loja: null });
  descarregarEventos(true);
}

export function registrarAberturaEspera(): void {
  try {
    if (sessionStorage.getItem(CHAVE_SESSAO)) return;
    sessionStorage.setItem(CHAVE_SESSAO, "1");
  } catch {
    // Storage blocked: still count once per page load.
  }
  registrarEvento({ tipo: "espera_abriu", loja: null });
  descarregarEventos(true);
}
