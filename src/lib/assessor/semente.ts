/**
 * Exemplos FICTÍCIOS da fila do assessor, recriados para cada sessão de demonstração.
 * Nada aqui vem de usuário real. Puro: sem efeitos colaterais.
 */
import type { MotivoEncaminhamento, StatusFila } from "../contratos";

export interface SementeFila {
  pergunta: string;
  motivo: MotivoEncaminhamento;
  status: Extract<StatusFila, "pendente" | "respondida" | "descartada">;
  /** Há quantos minutos a pergunta chegou. */
  minutos_atras: number;
  resposta_assessor: string | null;
  /** Minutos entre a chegada e a resposta. */
  respondida_apos_min: number | null;
}

export const SEMENTE_FILA: readonly SementeFila[] = [
  {
    pergunta: "Quanto vou pagar de imposto de renda quando resgatar as cotas?",
    motivo: "sem_evidencia",
    status: "pendente",
    minutos_atras: 12,
    resposta_assessor: null,
    respondida_apos_min: null,
  },
  {
    pergunta: "O regulamento e a FAQ dizem prazos diferentes para o resgate. Qual vale?",
    motivo: "conflito",
    status: "pendente",
    minutos_atras: 26,
    resposta_assessor: null,
    respondida_apos_min: null,
  },
  {
    pergunta: "Quero falar com uma pessoa sobre a minha herança.",
    motivo: "pedido_usuario",
    status: "pendente",
    minutos_atras: 61,
    resposta_assessor: null,
    respondida_apos_min: null,
  },
  {
    pergunta: "Como atualizo o endereço que está no meu cadastro?",
    motivo: "sem_evidencia",
    status: "respondida",
    minutos_atras: 180,
    resposta_assessor:
      "Olá! A atualização de endereço é feita pelo atendimento. Enviamos o formulário para o seu e-mail de cadastro.",
    respondida_apos_min: 14,
  },
  {
    pergunta: "Posso indicar como beneficiária uma pessoa que mora em outro país?",
    motivo: "regra_manda_encaminhar",
    status: "respondida",
    minutos_atras: 300,
    resposta_assessor:
      "Sim, é possível indicar. A equipe de sucessão confirma quais documentos da pessoa indicada são necessários.",
    respondida_apos_min: 9,
  },
  {
    pergunta: "teste teste 123",
    motivo: "erro_interno",
    status: "descartada",
    minutos_atras: 360,
    resposta_assessor: null,
    respondida_apos_min: null,
  },
];
