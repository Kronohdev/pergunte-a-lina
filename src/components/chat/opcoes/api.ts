import {
  ROTA_COMPARAR,
  ROTA_FEEDBACK,
  ROTA_REESCREVER,
  type Citacao,
  type DataISO,
  type EstiloReescrita,
  type PedidoFeedback,
  type PedidoReescrita,
  type RespostaComparacao,
  type RespostaFeedback,
  type RespostaReescrita,
  type ValorFeedback,
} from "@/lib/contratos";

async function pedir<T>(url: string, init?: RequestInit): Promise<T> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 30000);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal, credentials: "same-origin" });
    if (!res.ok) throw new Error("http-" + res.status);
    return (await res.json()) as T;
  } finally {
    clearTimeout(t);
  }
}

export function reescrever(p: {
  pergunta: string;
  data: DataISO;
  texto: string;
  citacoes: Citacao[];
  estilo: EstiloReescrita;
}): Promise<RespostaReescrita> {
  const corpo: PedidoReescrita = {
    pergunta: p.pergunta,
    data_referencia: p.data,
    texto: p.texto,
    citacoes: p.citacoes,
    estilo: p.estilo,
  };
  return pedir<RespostaReescrita>(ROTA_REESCREVER, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });
}

export function comparar(documentoId: string, item: string, data: DataISO): Promise<RespostaComparacao> {
  const q = new URLSearchParams({ documento_id: documentoId, item, data });
  return pedir<RespostaComparacao>(`${ROTA_COMPARAR}?${q.toString()}`, { cache: "no-store" });
}

export function enviarFeedback(perguntaId: string, valor: ValorFeedback): Promise<RespostaFeedback> {
  const corpo: PedidoFeedback = { pergunta_id: perguntaId, valor };
  return pedir<RespostaFeedback>(ROTA_FEEDBACK, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });
}

export interface VotoGuardado {
  valor: ValorFeedback;
  encaminhamento: { fila_id: string; protocolo: string } | null;
}

const CHAVE_VOTOS = "lina:feedback:v1";

export function lerVotos(): Record<string, VotoGuardado> {
  try {
    const bruto = sessionStorage.getItem(CHAVE_VOTOS);
    const v: unknown = bruto ? JSON.parse(bruto) : {};
    return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, VotoGuardado>) : {};
  } catch {
    return {};
  }
}

export function guardarVoto(perguntaId: string, voto: VotoGuardado) {
  try {
    sessionStorage.setItem(CHAVE_VOTOS, JSON.stringify({ ...lerVotos(), [perguntaId]: voto }));
  } catch {
    /* modo privado: o voto vale só enquanto a tela estiver aberta */
  }
}
