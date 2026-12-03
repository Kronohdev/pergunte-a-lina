/**
 * Dados FICTÍCIOS de demonstração do painel do assessor. Nada aqui vem de usuário real.
 * Puro: sem React, sem efeitos colaterais.
 */
import type { EntradaFila } from "@/lib/contratos";

export type EntradaFilaDemo = EntradaFila & { resposta_lina: string; ha: string };

const base = {
  pergunta_id: null,
  item_promovido_id: null,
  respondido_em: null,
  resposta_assessor: null,
  demo: true,
} as const;

export const FILA_DEMO: EntradaFilaDemo[] = [
  {
    ...base,
    id: "3f8a21c4-5b7d-4e1a-9c02-6d4f8e1a7b30",
    criado_em: "2026-11-29T17:48:00.000Z",
    pergunta: "Quanto vou pagar de imposto de renda quando resgatar as cotas?",
    data_referencia: "2026-11-29",
    motivo: "sem_evidencia",
    status: "pendente",
    ha: "12 min",
    resposta_lina:
      "Os documentos da base não trazem regra sobre imposto de renda, então eu não vou chutar. Mandei sua pergunta para a equipe.",
  },
  {
    ...base,
    id: "b7c91e02-8a64-4d3f-b1e5-0a9d2c7f4e68",
    criado_em: "2026-11-29T17:34:00.000Z",
    pergunta: "O regulamento e a FAQ dizem prazos diferentes para o resgate. Qual vale?",
    data_referencia: "2026-11-29",
    motivo: "conflito",
    status: "pendente",
    ha: "26 min",
    resposta_lina:
      "Encontrei documentos que dizem coisas diferentes, e nenhum diz qual vale. Uma pessoa vai conferir.",
  },
  {
    ...base,
    id: "d2e47a90-1c3b-4f58-a6d7-9b0e5c8a1f23",
    criado_em: "2026-11-29T16:58:00.000Z",
    pergunta: "Quero falar com uma pessoa sobre a minha herança.",
    data_referencia: "2026-11-29",
    motivo: "pedido_usuario",
    status: "pendente",
    ha: "1 h",
    resposta_lina: "Você pediu para falar com uma pessoa. Já avisei a equipe.",
  },
  {
    ...base,
    id: "a41f6c83-7e29-4b05-8d1c-3f7a9e2b6d54",
    criado_em: "2026-11-29T14:10:00.000Z",
    pergunta: "Como atualizo o endereço que está no meu cadastro?",
    data_referencia: "2026-11-29",
    motivo: "sem_evidencia",
    status: "respondida",
    ha: "3 h",
    resposta_lina:
      "Os documentos da base não trazem esse passo a passo, então encaminhei sua pergunta para a equipe.",
    resposta_assessor:
      "Olá! A atualização de endereço é feita pelo atendimento. Enviamos o formulário para o seu e-mail de cadastro.",
    respondido_em: "2026-11-29T14:40:00.000Z",
  },
  {
    ...base,
    id: "e95b3d17-4a80-4c62-b9f1-2d6c8a0e7b41",
    criado_em: "2026-11-29T12:25:00.000Z",
    pergunta: "Posso indicar como beneficiária uma pessoa que mora em outro país?",
    data_referencia: "2026-11-29",
    motivo: "regra_manda_encaminhar",
    status: "respondida",
    ha: "5 h",
    resposta_lina:
      "Os documentos pedem que esse assunto seja tratado por uma pessoa. Mandei sua pergunta para a equipe.",
    resposta_assessor:
      "Sim, é possível indicar. A equipe de sucessão confirma quais documentos da pessoa indicada são necessários.",
    respondido_em: "2026-11-29T13:05:00.000Z",
  },
  {
    ...base,
    id: "6c0d8e52-9f13-4a7b-b4e8-5a1f3c9d2e76",
    criado_em: "2026-11-28T19:12:00.000Z",
    pergunta: "Qual é o horário limite para pedir um resgate no mesmo dia?",
    data_referencia: "2026-11-28",
    motivo: "sem_evidencia",
    status: "promovida",
    ha: "1 dia",
    resposta_lina:
      "Os documentos da base não trazem essa regra, então eu não vou chutar. Mandei sua pergunta para a equipe.",
    resposta_assessor:
      "Pedidos de resgate feitos até as 14h (horário de Brasília) entram no mesmo dia útil.",
    respondido_em: "2026-11-28T20:02:00.000Z",
    item_promovido_id: 101,
  },
  {
    ...base,
    id: "f1a72b64-3d90-4e85-a2c7-8b4e0d6f9a15",
    criado_em: "2026-11-28T15:40:00.000Z",
    pergunta: "Existe alguma taxa para trocar a conta bancária cadastrada?",
    data_referencia: "2026-11-28",
    motivo: "sem_evidencia",
    status: "promovida",
    ha: "1 dia",
    resposta_lina:
      "Os documentos da base não trazem essa regra, então eu não vou chutar. Mandei sua pergunta para a equipe.",
    resposta_assessor: "A troca de conta bancária cadastrada não tem taxa. Basta enviar o novo comprovante de titularidade.",
    respondido_em: "2026-11-28T16:20:00.000Z",
    item_promovido_id: 102,
  },
  {
    ...base,
    id: "0b3e9f48-6d21-4c75-8a1e-7f5d2b9c3e80",
    criado_em: "2026-11-27T21:05:00.000Z",
    pergunta: "teste teste 123",
    data_referencia: "2026-11-27",
    motivo: "erro_interno",
    status: "descartada",
    ha: "2 dias",
    resposta_lina: "Tive um problema técnico e registrei sua pergunta para uma pessoa responder.",
  },
];

export const KPIS_FILA_DEMO = {
  esperando: 3,
  respondidas_hoje: 5,
  viraram_faq: 2,
  tempo_medio: "12 min",
} as const;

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
