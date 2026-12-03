import { PARAM_ASSESSOR_DEMO, ancoraItem, type Capitulo } from "../contratos";

export type TipoTransicao = "nav-frente" | "nav-volta" | "nav-lado";

export interface RotaMenu {
  numero: "01" | "02" | "03" | "04";
  href: string;
  rotulo: string;
  descricao: string;
  capitulo: Capitulo;
  demo?: boolean;
}

export const ROTAS_MENU: readonly RotaMenu[] = [
  { numero: "01", href: "/perguntar", rotulo: "Perguntar", descricao: "Tire uma dúvida e veja a fonte", capitulo: "coral" },
  { numero: "02", href: "/regras", rotulo: "Regras", descricao: "O que mudou e quando", capitulo: "ceu" },
  { numero: "03", href: "/avaliacao", rotulo: "Avaliação", descricao: "Como a Lina se saiu na prova", capitulo: "menta" },
  { numero: "04", href: "/assessor", rotulo: "Assessor", descricao: "Fila humana e segurança", capitulo: "lilas", demo: true },
];

export const ROTA_ENTRAR_ASSESSOR = `/assessor?${PARAM_ASSESSOR_DEMO}=1`;

/** Provisório: o repositório público ainda vai ser criado; trocar só aqui. */
export const URL_REPOSITORIO = "https://github.com/Kronohdev/pergunte-a-lina";

function semQueryEHash(caminho: string): string {
  const fim = caminho.search(/[?#]/);
  const base = fim === -1 ? caminho : caminho.slice(0, fim);
  const limpo = base.length > 1 ? base.replace(/\/+$/, "") : base;
  return limpo === "" ? "/" : limpo;
}

export function profundidade(caminho: string): number {
  const c = semQueryEHash(caminho);
  if (c === "/") return 0;
  if (c === "/assessor/seguranca" || c === "/fonte" || c.startsWith("/fonte/")) return 2;
  return 1;
}

export function tipoTransicao(de: string, para: string): TipoTransicao {
  const a = profundidade(de);
  const b = profundidade(para);
  if (b > a) return "nav-frente";
  if (b < a) return "nav-volta";
  return "nav-lado";
}

export function rotaAtiva(caminho: string): RotaMenu | null {
  const c = semQueryEHash(caminho);
  for (const rota of ROTAS_MENU) {
    if (c === rota.href || c.startsWith(rota.href + "/")) return rota;
  }
  return null;
}

export function rotaFonte(p: {
  documentoId: string;
  item: string;
  trecho?: string | null;
  de?: string | null;
  data?: string | null;
}): string {
  const params = new URLSearchParams();
  params.set("item", p.item);
  if (p.trecho) params.set("trecho", p.trecho.slice(0, 300));
  if (p.de) params.set("de", p.de);
  if (p.data) params.set("data", p.data);
  return `/fonte/${encodeURIComponent(p.documentoId)}?${params.toString()}#${ancoraItem(p.item)}`;
}
