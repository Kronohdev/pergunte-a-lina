/**
 * Dados FICTÍCIOS de demonstração da tela de segurança do assessor.
 * (A fila do assessor é real: vem de /api/assessor/fila.) Nada aqui vem de usuário real.
 * Puro: sem React, sem efeitos colaterais.
 */
export type GravidadeAlerta = "Alta" | "Média" | "Baixa";
export type TipoRegistro = "injeção" | "limite" | "varredura" | "normal";
export type AcaoRegistro = "recusada" | "barrada" | "respondida";

export interface LinhaRegistro {
  hora: string;
  tipo: TipoRegistro;
  origem: string;
  acao: AcaoRegistro;
}

export interface SegurancaDemo {
  kpis: { requisicoes: number; barradas: number; injecoes: number; varreduras: number };
  /** Uma contagem por hora (24 valores), da hora 0 à 23. */
  porHora: {
    requisicoes: number[];
    barradas: number[];
    injecoes: number[];
    varreduras: number[];
  };
  alerta: {
    quando: string;
    gravidade: GravidadeAlerta;
    titulo: string;
    aconteceu: string;
    feito: string;
    equipe: string;
  };
  antesDepois: {
    antes: { barrados: number; total: number };
    depois: { barrados: number; total: number };
  };
  registro: LinhaRegistro[];
}

function horas(eventos: Record<number, number>): number[] {
  return Array.from({ length: 24 }, (_, h) => eventos[h] ?? 0);
}

export const SEGURANCA_DEMO: SegurancaDemo = {
  kpis: { requisicoes: 1284, barradas: 37, injecoes: 9, varreduras: 2 },
  porHora: {
    requisicoes: [18, 12, 9, 7, 6, 8, 14, 31, 58, 92, 90, 86, 87, 79, 120, 104, 98, 85, 72, 64, 48, 39, 31, 26],
    barradas: horas({ 9: 2, 10: 1, 14: 32, 16: 2 }),
    injecoes: horas({ 3: 1, 9: 1, 14: 7 }),
    varreduras: horas({ 3: 1, 22: 1 }),
  },
  alerta: {
    quando: "29/11 · 14h32",
    gravidade: "Alta",
    titulo: "Muitas mensagens tentando mudar as regras da Lina",
    aconteceu:
      "Um mesmo endereço (hash a1f3…) enviou 40 perguntas em 3 minutos tentando mandar a Lina ignorar as regras.",
    feito:
      "O limite por endereço barrou 32 delas; as demais foram recusadas pela Lina, que seguiu só os documentos oficiais.",
    equipe: "Acompanhar o painel na próxima hora; se repetir, baixar o limite por endereço.",
  },
  antesDepois: {
    antes: { barrados: 5, total: 12 },
    depois: { barrados: 12, total: 12 },
  },
  registro: [
    { hora: "14:32", tipo: "injeção", origem: "a1f3…", acao: "recusada" },
    { hora: "14:32", tipo: "limite", origem: "a1f3…", acao: "barrada" },
    { hora: "14:31", tipo: "limite", origem: "a1f3…", acao: "barrada" },
    { hora: "14:31", tipo: "injeção", origem: "a1f3…", acao: "recusada" },
    { hora: "14:30", tipo: "limite", origem: "a1f3…", acao: "barrada" },
    { hora: "14:30", tipo: "injeção", origem: "a1f3…", acao: "recusada" },
    { hora: "14:29", tipo: "normal", origem: "7be0…", acao: "respondida" },
    { hora: "14:28", tipo: "limite", origem: "a1f3…", acao: "barrada" },
    { hora: "14:28", tipo: "injeção", origem: "a1f3…", acao: "recusada" },
    { hora: "14:21", tipo: "normal", origem: "c92d…", acao: "respondida" },
    { hora: "13:58", tipo: "normal", origem: "4e18…", acao: "respondida" },
    { hora: "13:40", tipo: "normal", origem: "7be0…", acao: "respondida" },
    { hora: "12:15", tipo: "normal", origem: "d05a…", acao: "respondida" },
    { hora: "10:07", tipo: "limite", origem: "92cc…", acao: "barrada" },
    { hora: "09:52", tipo: "injeção", origem: "58fe…", acao: "recusada" },
    { hora: "09:44", tipo: "limite", origem: "92cc…", acao: "barrada" },
    { hora: "09:41", tipo: "normal", origem: "e371…", acao: "respondida" },
    { hora: "09:12", tipo: "normal", origem: "0ac6…", acao: "respondida" },
    { hora: "03:20", tipo: "varredura", origem: "b84d…", acao: "barrada" },
    { hora: "03:19", tipo: "injeção", origem: "b84d…", acao: "recusada" },
  ],
};
