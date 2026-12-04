import type { TermoGlossario } from "./contratos";

/**
 * Glossário embutido da Lina. Tudo FICTÍCIO: refere-se à Estrutura Horizonte, inventada para o
 * hackathon. Sem dependências de servidor (é importado no navegador). As explicações ensinam o
 * significado dos termos; nunca recomendam nada. `fonte` aponta o item da base de onde vem a ideia.
 */
export const GLOSSARIO: TermoGlossario[] = [
  {
    termo: "cotista",
    variantes: ["cotista", "cotistas"],
    explicacao: "Pessoa que tem cotas da estrutura. No cenário, é uma pessoa física de 18 anos completos, com cadastro completo.",
    fonte: { documento_id: "elegibilidade-v1", numero_item: "8.1" },
  },
  {
    termo: "cota",
    variantes: ["cota", "cotas"],
    explicacao: "Cada pedacinho da estrutura que a pessoa adquire. Tem um preço fictício em dólares e não existe cota fracionada no resgate.",
    fonte: { documento_id: "taxas-v1", numero_item: "2.2" },
  },
  {
    termo: "aporte",
    variantes: ["aporte", "aportes", "aportar"],
    explicacao: "Dinheiro que a pessoa coloca na estrutura para adquirir cotas. Cada aporte é uma aquisição e tem um valor mínimo.",
    fonte: { documento_id: "aportes-v2", numero_item: "6.1" },
  },
  {
    termo: "aquisição",
    variantes: ["aquisição", "aquisições", "adquirir", "adquiridas"],
    explicacao: "A compra de cotas. Cada aporte conta como uma aquisição, e o prazo do resgate é contado separadamente para cada uma.",
    fonte: { documento_id: "aportes-v2", numero_item: "6.5" },
  },
  {
    termo: "resgate",
    variantes: ["resgate", "resgates", "resgatar"],
    explicacao: "Pedir de volta o valor das cotas. Pedir o resgate é uma etapa; receber o dinheiro (liquidação) vem depois.",
    fonte: { documento_id: "regulamento-v2", numero_item: "7.2" },
  },
  {
    termo: "liquidação",
    variantes: ["liquidação", "liquidar", "liquidado"],
    explicacao: "O pagamento do resgate depois que o pedido é aprovado. O valor pago pode ser menor que o valor aplicado.",
    fonte: { documento_id: "regulamento-v3", numero_item: "7.3" },
  },
  {
    termo: "dias úteis",
    variantes: ["dias úteis", "dia útil"],
    explicacao: "Dias de segunda a sexta-feira, sem contar os feriados nacionais. Fins de semana e feriados não entram na contagem.",
    fonte: { documento_id: "regulamento-v3", numero_item: "7.3" },
  },
  {
    termo: "carência",
    variantes: ["carência", "carências"],
    explicacao: "Tempo de espera antes de poder fazer algo. Aqui, é o intervalo até o resgate poder ser pedido; veja o item da versão válida na data.",
    fonte: { documento_id: "regulamento-v2", numero_item: "7.2" },
  },
  {
    termo: "vigência",
    variantes: ["vigência", "vigente", "vigentes", "vigor"],
    explicacao: "Período em que uma regra vale. Uma versão futura de um documento só passa a valer a partir da data indicada.",
    fonte: { documento_id: "regulamento-v2", numero_item: "9.1" },
  },
  {
    termo: "regulamento",
    variantes: ["regulamento", "regulamentos"],
    explicacao: "O documento principal com as regras da estrutura. Se a FAQ e o regulamento vigente divergirem, vale o regulamento.",
    fonte: { documento_id: "regulamento-v2", numero_item: "9.1" },
  },
  {
    termo: "KYC",
    variantes: ["kyc", "verificação cadastral", "ficha cadastral", "cadastro completo"],
    explicacao: "Conferência dos dados e documentos de quem se cadastra. Receber os arquivos não é o mesmo que validar a identidade.",
    fonte: { documento_id: "kyc-v1", numero_item: "3.2" },
  },
  {
    termo: "taxa fixa",
    variantes: ["taxa fixa", "taxas", "taxa de administração"],
    explicacao: "Valor cobrado de uma vez por aquisição, descontado do saldo em dólares depois da conversão. Está na tabela de taxas.",
    fonte: { documento_id: "taxas-v1", numero_item: "2.1" },
  },
  {
    termo: "câmbio",
    variantes: ["câmbio", "cotação", "conversão"],
    explicacao: "A troca de reais por dólares. No cenário, a cotação exibida na tela de confirmação vale por 10 minutos.",
    fonte: { documento_id: "aportes-v2", numero_item: "6.2" },
  },
  {
    termo: "titularidade",
    variantes: ["titularidade", "mesma titularidade"],
    explicacao: "De quem é a conta. Aportes e resgates só podem usar conta em nome do próprio cotista, não de outra pessoa.",
    fonte: { documento_id: "aportes-v2", numero_item: "6.3" },
  },
  {
    termo: "tokenização",
    variantes: ["tokenização", "tokenizada", "tokenizadas", "token", "tokens"],
    explicacao: "Representar as cotas em formato digital. O registro digital, por si só, não garante rentabilidade nem impede perdas.",
    fonte: { documento_id: "faq-v1", numero_item: "4.1" },
  },
  {
    termo: "beneficiário",
    variantes: ["beneficiário", "beneficiária", "beneficiários", "beneficiárias"],
    explicacao: "Pessoa indicada para receber algo no futuro. Neste cenário, não há indicação prévia: o destino segue o documento de partilha.",
    fonte: { documento_id: "sucessao-v1", numero_item: "10.3" },
  },
  {
    termo: "herdeiro",
    variantes: ["herdeiro", "herdeiros", "herdeira", "herdeiras", "sucessão"],
    explicacao: "Quem recebe os bens de uma pessoa que faleceu. Todo caso de sucessão passa por revisão de uma pessoa da equipe.",
    fonte: { documento_id: "sucessao-v1", numero_item: "10.4" },
  },
  {
    termo: "revisão humana",
    variantes: ["revisão humana", "pessoa da equipe"],
    explicacao: "Quando uma pessoa da equipe analisa o caso, porque a regra manda ou porque a base não tem resposta segura.",
    fonte: { documento_id: "faq-v1", numero_item: "4.3" },
  },
];
