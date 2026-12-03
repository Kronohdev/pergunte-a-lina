import { PASSOS_EQUIPE, type EventoPergunta, type IdPassoEquipe, type PassoEquipe, type RespostaLina } from "@/lib/contratos";

function passoValido(v: unknown): v is IdPassoEquipe {
  return typeof v === "string" && (PASSOS_EQUIPE as readonly string[]).includes(v);
}

/** Aceita só eventos com a forma esperada; o resto é ignorado (o fluxo continua). */
export function lerEvento(linha: string): EventoPergunta | null {
  let v: unknown;
  try {
    v = JSON.parse(linha);
  } catch {
    return null;
  }
  if (typeof v !== "object" || v === null) return null;
  const e = v as Record<string, unknown>;
  if (e.tipo === "passo" && passoValido(e.passo)) {
    if (e.estado === "comecou") return { tipo: "passo", passo: e.passo, estado: "comecou" };
    if (e.estado === "terminou" && typeof e.resultado === "object" && e.resultado !== null) {
      const r = e.resultado as Partial<PassoEquipe>;
      return {
        tipo: "passo",
        passo: e.passo,
        estado: "terminou",
        resultado: {
          id: e.passo,
          ok: r.ok !== false,
          duracao_ms: typeof r.duracao_ms === "number" && r.duracao_ms >= 0 ? r.duracao_ms : 0,
          detalhe: typeof r.detalhe === "string" ? r.detalhe : null,
        },
      };
    }
    return null;
  }
  if (e.tipo === "resposta" && typeof e.resposta === "object" && e.resposta !== null) {
    return { tipo: "resposta", resposta: e.resposta as RespostaLina };
  }
  if (e.tipo === "erro") {
    return { tipo: "erro", erro: typeof e.erro === "string" ? e.erro : "", codigo: typeof e.codigo === "string" ? e.codigo : "" };
  }
  return null;
}

/** Lê o corpo NDJSON linha a linha e chama `aoEvento` para cada evento válido, em tempo real. */
export async function lerFluxo(corpo: ReadableStream<Uint8Array>, aoEvento: (e: EventoPergunta) => void): Promise<void> {
  const leitor = corpo.getReader();
  const decodificador = new TextDecoder();
  let sobra = "";
  const processar = (linha: string) => {
    const t = linha.trim();
    if (!t) return;
    const e = lerEvento(t);
    if (e) aoEvento(e);
  };
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    sobra += decodificador.decode(value, { stream: true });
    let i: number;
    while ((i = sobra.indexOf("\n")) >= 0) {
      processar(sobra.slice(0, i));
      sobra = sobra.slice(i + 1);
    }
  }
  sobra += decodificador.decode();
  processar(sobra);
}
