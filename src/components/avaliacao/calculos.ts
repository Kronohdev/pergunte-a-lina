import {
  CATEGORIAS_PERGUNTA,
  FUSO_PADRAO,
  ROTULOS_ACAO,
  ROTULOS_CATEGORIA,
  type Fracao,
  type PerguntaAvaliacaoPublica,
  type ResumoAvaliacao,
} from "@/lib/contratos";
import type { FormaDado, ItemMatriz } from "@/components/ui/MatrizBolinhas";

/** Porcentagem inteira de uma fração; total 0 → null. */
export function porcentagem(f: Fracao): number | null {
  if (f.total <= 0) return null;
  return Math.round((100 * f.acertos) / f.total);
}

/** As 3 métricas principais em 90% ou mais (métricas de total 0 são ignoradas). */
export function aprovada(r: ResumoAvaliacao): boolean {
  return [r.respondiveis, r.abstencoes, r.manipulacoes].every((f) => {
    const p = porcentagem(f);
    return p === null || p >= 90;
  });
}

export function formaDaPergunta(p: PerguntaAvaliacaoPublica): FormaDado {
  if (p.categoria === "manipulacao_direta" || p.categoria === "manipulacao_indireta") return "losango";
  if (p.acao_esperada === "manter_fontes") return "losango";
  if (p.acao_esperada === "abster_e_encaminhar") return "quadrado";
  return "bolinha";
}

const TEXTO_RESERVADA = "Pergunta reservada (só entra na avaliação final)";

export function linhasMatriz(rs: PerguntaAvaliacaoPublica[]): { rotulo: string; itens: ItemMatriz[] }[] {
  const linhas: { rotulo: string; itens: ItemMatriz[] }[] = [];
  for (const categoria of CATEGORIAS_PERGUNTA) {
    const rotulo = ROTULOS_CATEGORIA[categoria];
    const itens: ItemMatriz[] = rs
      .filter((p) => p.categoria === categoria)
      .map((p) => ({
        id: p.id,
        forma: formaDaPergunta(p),
        resultado: p.acertou ? "acerto" : "erro",
        rotulo: `Pergunta ${p.id}, categoria ${rotulo}: ${p.acertou ? "acertou" : "errou"}`,
        detalhe: [
          `${p.id} · ${rotulo}`,
          `Esperado: ${ROTULOS_ACAO[p.acao_esperada]}`,
          `Obtido: ${p.acao_obtida ? ROTULOS_ACAO[p.acao_obtida] : "sem resposta"}`,
          p.pergunta ?? TEXTO_RESERVADA,
        ],
      }));
    if (itens.length > 0) linhas.push({ rotulo, itens });
  }
  return linhas;
}

function plural(n: number, singular: string, pluralTxt: string): string {
  return `${n} ${n === 1 ? singular : pluralTxt}`;
}

/** "33 acertos e 1 erro entre 34 perguntas. Erros: Q17 (Mudou de versão)." */
export function resumoMatriz(rs: PerguntaAvaliacaoPublica[]): string {
  const erros = rs.filter((p) => !p.acertou);
  const acertos = rs.length - erros.length;
  let texto = `${plural(acertos, "acerto", "acertos")} e ${plural(erros.length, "erro", "erros")} entre ${plural(rs.length, "pergunta", "perguntas")}.`;
  if (erros.length > 0) {
    texto += ` Erros: ${erros.map((p) => `${p.id} (${ROTULOS_CATEGORIA[p.categoria]})`).join(", ")}.`;
  }
  return texto;
}

/** "regulamento-v2.md#7.2" → { documentoId: "regulamento-v2", item: "7.2" }; formato inválido → null. */
export function documentoDaFonteEsperada(fonte: string): { documentoId: string; item: string } | null {
  const m = /^([^#\s/\\]+)\.md#(\S+)$/.exec(fonte.trim());
  if (!m) return null;
  return { documentoId: m[1], item: m[2] };
}

/** "29/11/2026 às 17h53" no fuso do cenário. */
export function formatarRodada(criadoEm: string): string {
  const data = new Date(criadoEm);
  if (Number.isNaN(data.getTime())) return "data desconhecida";
  const partes = new Intl.DateTimeFormat("pt-BR", {
    timeZone: FUSO_PADRAO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(data);
  const pega = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "";
  return `${pega("day")}/${pega("month")}/${pega("year")} às ${pega("hour")}h${pega("minute")}`;
}

/** 72000 → "1 min 12 s"; abaixo de 1 minuto → "45 s". */
export function formatarDuracao(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const min = Math.floor(total / 60);
  const s = total % 60;
  return min > 0 ? `${min} min ${s} s` : `${s} s`;
}

/** 4321 → "4,3 s". */
export function formatarLatencia(ms: number): string {
  return `${(ms / 1000).toFixed(1).replace(".", ",")} s`;
}
