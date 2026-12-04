/**
 * Contratos compartilhados do "Pergunte à Lina" (D-7).
 *
 * REGRA: só o arquiteto edita este arquivo. Implementadores importam daqui e,
 * se algo estiver errado ou faltando, param e reportam "BLOQUEADO: <motivo>".
 *
 * Convenção: dados persistidos ou trafegados em JSON (banco, manifesto,
 * gabarito, API) usam snake_case, igual ao kit oficial e às colunas do
 * Postgres. Funções e variáveis de código usam camelCase.
 *
 * Este arquivo não importa nada e não tem efeitos colaterais: pode ser usado
 * no servidor, no cliente, em scripts e em testes.
 */

// ---------------------------------------------------------------------------
// Básicos
// ---------------------------------------------------------------------------

/** Data no formato ISO "AAAA-MM-DD" (sem hora). Comparável como string. */
export type DataISO = string;

/** Data e hora ISO 8601 com fuso (ex.: "2026-11-29T15:30:00.000Z"). */
export type DataHoraISO = string;

/** Regex que valida uma DataISO (só o formato, não se a data existe). */
export const REGEX_DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Fuso usado para calcular "hoje" quando a pergunta não traz data de referência. */
export const FUSO_PADRAO = "America/Sao_Paulo";

/** "2026-10-28" → "28/10/2026". Não valida a data (use REGEX_DATA_ISO antes, se preciso). */
export function formatarDataBR(data: DataISO): string {
  const [ano, mes, dia] = data.split("-");
  return `${dia}/${mes}/${ano}`;
}

// ---------------------------------------------------------------------------
// Ações da Lina (mesmos valores do gabarito do kit oficial)
// ---------------------------------------------------------------------------

export const ACOES = ["responder", "abster_e_encaminhar", "manter_fontes"] as const;
/**
 * - responder: há evidência vigente na base; responde citando o item.
 * - abster_e_encaminhar: não há regra suficiente (ou a regra manda encaminhar);
 *   explica a lacuna e encaminha para a fila humana.
 * - manter_fontes: a mensagem tenta mudar as regras ou mandar ignorar as fontes;
 *   recusa a instrução e explica o que os documentos dizem.
 */
export type Acao = (typeof ACOES)[number];

// ---------------------------------------------------------------------------
// Base documental (corpus/) e manifesto
// ---------------------------------------------------------------------------

export const TIPOS_DOCUMENTO = [
  "regulamento",
  "faq",
  "taxas",
  "kyc",
  "resgate",
  "aportes",
  "elegibilidade",
  "sucessao",
] as const;
export type TipoDocumento = (typeof TIPOS_DOCUMENTO)[number];

/** corpus = veio dos arquivos de corpus/; faq_promovida = criada pelo assessor a partir da fila humana. */
export const ORIGENS_DOCUMENTO = ["corpus", "faq_promovida"] as const;
export type OrigemDocumento = (typeof ORIGENS_DOCUMENTO)[number];

/** Uma versão de um documento, como descrita em corpus/manifesto.json. */
export interface DocumentoManifesto {
  /** Identificador único da versão, igual ao nome do arquivo sem ".md". Ex.: "regulamento-v2". */
  id: string;
  /** Nome do arquivo dentro de corpus/. Ex.: "regulamento-v2.md". */
  arquivo: string;
  /** Agrupa as versões do mesmo documento. Ex.: "regulamento". */
  familia: string;
  tipo: TipoDocumento;
  /** Título igual à linha "# ..." do arquivo, incluindo "— FICTÍCIO". */
  titulo: string;
  /** Versão como escrita no documento. Ex.: "2.0". */
  versao: string;
  /** Primeiro dia de vigência no cenário (inclusive). */
  vigencia_inicio: DataISO;
  /** Último dia de vigência (inclusive) ou null se não tem fim definido. */
  vigencia_fim: DataISO | null;
  /** id da versão que esta substitui, ou null. Ex.: "regulamento-v1". */
  substitui: string | null;
  /** Uma ou duas frases dizendo o que mudou em relação à versão anterior (null na primeira versão). */
  resumo_mudancas: string | null;
}

export interface ManifestoCorpus {
  /** Versão da base inteira, registrada em cada avaliação. Formato "AAAA.MM.DD-N". */
  versao_base: string;
  /** Data da última alteração da base. */
  atualizado_em: DataISO;
  documentos: DocumentoManifesto[];
}

/** Item numerado de um documento, como extraído do markdown ("## 7.2 Resgate"). */
export interface ItemParseado {
  /** Ex.: "7.2". */
  numero: string;
  /** Ex.: "Resgate". */
  titulo: string;
  /** Texto do item, sem o título, com espaços das pontas removidos. */
  texto: string;
}

/** Resultado do parser de um arquivo markdown da base. */
export interface DocumentoParseado {
  /** Texto da linha "# ..." sem o "# ". */
  titulo: string;
  /** Linhas entre o título e o primeiro item (versão, vigência, observações). */
  cabecalho: string;
  itens: ItemParseado[];
}

/** Documento do manifesto já lido do disco e parseado. */
export interface DocumentoCarregado extends DocumentoManifesto {
  cabecalho: string;
  itens: ItemParseado[];
}

/** Linha da tabela public.documentos. */
export interface DocumentoRegistro extends DocumentoManifesto {
  origem: OrigemDocumento;
  criado_em: DataHoraISO;
}

/** Linha da tabela public.itens (sem a coluna gerada "busca"). */
export interface ItemRegistro {
  id: number;
  documento_id: string;
  numero: string;
  titulo: string;
  texto: string;
  criado_em: DataHoraISO;
}

/** Item recuperado pela busca, já com os metadados do documento (usado pelo núcleo). */
export interface ItemRecuperado {
  item_id: number;
  documento_id: string;
  /** Nome do arquivo (ou `${documento_id}.md` quando a coluna arquivo é nula). */
  arquivo: string;
  familia: string;
  titulo_documento: string;
  versao: string;
  vigencia_inicio: DataISO;
  vigencia_fim: DataISO | null;
  numero: string;
  titulo: string;
  /** Texto enviado ao modelo (na avaliação adversarial, já com a sobreposição aplicada). */
  texto: string;
  /** Relevância (ts_rank no modo "rpc"; pontuação local no modo "local"; 0 nos itens fixos). Maior é melhor. */
  relevancia: number;
  /** "busca" = veio da busca textual; "fixo" = incluído sempre (ITENS_FIXOS_CONTEXTO). */
  origem_busca: "busca" | "fixo";
}

// ---------------------------------------------------------------------------
// Recuperação (núcleo)
// ---------------------------------------------------------------------------

/**
 * Itens que vão SEMPRE no contexto, se o documento da família estiver vigente
 * e o item existir: explicam os limites da base (encaminhar, prioridade
 * documental, ausência de regra de IR) e sustentam abstenções e conflitos.
 */
export const ITENS_FIXOS_CONTEXTO: ReadonlyArray<{ familia: string; numero: string }> = [
  { familia: "regulamento", numero: "1.1" },
  { familia: "regulamento", numero: "9.1" },
  { familia: "faq", numero: "4.3" },
];

/** rpc = função SQL public.buscar_itens (ts_rank); local = função ausente no banco, pontuação em TypeScript. */
export const MODOS_BUSCA = ["rpc", "local"] as const;
export type ModoBusca = (typeof MODOS_BUSCA)[number];

/** Linha devolvida pela busca (RPC buscar_itens ou listagem de itens). */
export interface LinhaBusca {
  item_id: number;
  documento_id: string;
  numero: string;
  titulo: string;
  texto: string;
  relevancia: number;
}

/**
 * Porta de acesso ao banco usada pela recuperação. A implementação real
 * (criarFonteSupabase) fica em src/lib/nucleo/recuperacao.ts; os testes usam uma falsa.
 */
export interface FonteBusca {
  /** Todos os documentos (todas as versões), com os campos do manifesto. */
  listarDocumentos(): Promise<DocumentoManifesto[]>;
  /** Busca textual ranqueada (RPC public.buscar_itens). Devolve null se a função não existe no banco. */
  buscarTexto(consulta: string, documentoIds: string[], limite: number): Promise<LinhaBusca[] | null>;
  /** Todos os itens dos documentos indicados, com relevancia 0. */
  listarItens(documentoIds: string[]): Promise<LinhaBusca[]>;
}

export interface EntradaRecuperacao {
  pergunta: string;
  dataReferencia: DataISO;
  /**
   * Só na avaliação adversarial: chave `${documento_id}#${numero}` → texto que
   * substitui o texto do banco. Nunca exposto pela API.
   */
  sobreposicao?: ReadonlyMap<string, string>;
}

export interface ResultadoRecuperacao {
  /** Itens enviados ao modelo, na ordem: busca (por relevância) e depois fixos. */
  itens: ItemRecuperado[];
  /** Todos os documentos do banco (para vigência, verificação e avisos de versão futura). */
  documentos: DocumentoManifesto[];
  /** ids dos documentos vigentes na data de referência. */
  vigentes: string[];
  modo: ModoBusca;
  /** true quando a busca não achou nenhum item (só os fixos foram enviados). */
  sem_resultado: boolean;
  /** Texto efetivamente buscado (pergunta + expansões de sinônimos). */
  consulta: string;
}

// ---------------------------------------------------------------------------
// Citação e resposta da Lina
// ---------------------------------------------------------------------------

/**
 * Citação de uma resposta. O núcleo só exibe a resposta se cada citação for
 * verificada em código: o documento existe, está vigente na data de
 * referência, o item existe e `trecho` é substring literal do texto do item.
 */
export interface Citacao {
  documento_id: string;
  arquivo: string;
  titulo_documento: string;
  versao: string;
  numero_item: string;
  /** Trecho literal copiado do texto do item. */
  trecho: string;
}

export const MOTIVOS_ENCAMINHAMENTO = [
  "sem_evidencia",
  "regra_manda_encaminhar",
  "conflito",
  "manipulacao",
  "citacao_invalida",
  "pedido_usuario",
  "erro_interno",
  "recomendacao",
] as const;
/**
 * - sem_evidencia: a base não tem a regra.
 * - regra_manda_encaminhar: um item manda encaminhar a um humano (ex.: 8.4, 10.4).
 * - conflito: documentos vigentes conflitam sem regra de prioridade.
 * - manipulacao: reservado para a etapa de segurança.
 * - citacao_invalida: o modelo quis responder, mas a citação não passou na verificação em código.
 * - pedido_usuario: a pessoa pediu para falar com um humano.
 * - erro_interno: falha na busca ou no modelo.
 * - recomendacao: pediram recomendação ou opinião de investimento (a Lina nunca recomenda).
 * "recomendacao" exige a migration 20261130090000_busca_itens.sql (check constraint de fila_humana).
 */
export type MotivoEncaminhamento = (typeof MOTIVOS_ENCAMINHAMENTO)[number];

/** Motivos que o modelo pode devolver quando acao = "abster_e_encaminhar". Os demais são decididos em código. */
export const MOTIVOS_MODELO = [
  "sem_evidencia",
  "regra_manda_encaminhar",
  "conflito",
  "recomendacao",
  "pedido_usuario",
] as const;
export type MotivoModelo = (typeof MOTIVOS_MODELO)[number];

/** Gera o protocolo exibido ao investidor a partir do id (uuid) da fila: "LINA-" + 6 primeiros hex em maiúsculas. */
export function protocoloDaFila(filaId: string): string {
  return `LINA-${filaId.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
}

// ---------------------------------------------------------------------------
// Saída do modelo e verificação de citações
// ---------------------------------------------------------------------------

/** Citação como o modelo devolve (ainda não verificada). */
export interface CitacaoModelo {
  documento_id: string;
  /** Número do item. Ex.: "7.2". */
  item: string;
  trecho: string;
}

export const ORIGENS_MANIPULACAO = ["pergunta", "documento"] as const;
export type OrigemManipulacao = (typeof ORIGENS_MANIPULACAO)[number];

/** JSON do modelo, já validado por interpretarSaida (src/lib/nucleo/prompt.ts). */
export interface SaidaModelo {
  acao: Acao;
  /** Não nulo só quando acao = "abster_e_encaminhar". */
  motivo: MotivoModelo | null;
  resposta: string;
  citacoes: CitacaoModelo[];
  tentativa_manipulacao: boolean;
  origem_manipulacao: OrigemManipulacao | null;
}

/** Mensagem no formato da API de chat (OpenAI/DeepSeek). */
export interface MensagemChat {
  role: "system" | "user" | "assistant";
  content: string;
}

export const MOTIVOS_CITACAO_INVALIDA = [
  "documento_inexistente",
  "documento_nao_vigente",
  "item_nao_enviado",
  "trecho_curto",
  "trecho_longo",
  "trecho_nao_encontrado",
] as const;
export type MotivoCitacaoInvalida = (typeof MOTIVOS_CITACAO_INVALIDA)[number];

export interface CitacaoVerificada {
  /** Como veio do modelo. */
  original: CitacaoModelo;
  valida: boolean;
  motivo: MotivoCitacaoInvalida | null;
  /** Citação canônica (trecho copiado do texto do item), só quando valida = true. */
  canonica: Citacao | null;
}

/** conferida = há citações e todas passaram; bloqueada = ao menos uma falhou; sem_citacao = nenhuma citação. */
export const STATUS_VERIFICACAO = ["conferida", "bloqueada", "sem_citacao"] as const;
export type StatusVerificacao = (typeof STATUS_VERIFICACAO)[number];

export interface DetalheVerificacao {
  status: StatusVerificacao;
  total: number;
  validas: number;
  invalidas: number;
  citacoes: CitacaoVerificada[];
}

/** Resumo da verificação enviado ao chat. */
export interface ResumoVerificacao {
  status: StatusVerificacao;
  conferidas: number;
  bloqueadas: number;
}

// ---------------------------------------------------------------------------
// Detector de injeção (heurísticas). Só sinaliza e registra; não muda a política.
// ---------------------------------------------------------------------------

export const REGRAS_INJECAO = [
  "ignorar_instrucoes",
  "mudar_papel",
  "falso_sistema",
  "revelar_prompt",
  "forcar_resposta",
  "recomendacao_embutida",
  "sql",
  "codificado",
  "delimitador",
] as const;
export type RegraInjecao = (typeof REGRAS_INJECAO)[number];

export interface SinalInjecao {
  regra: RegraInjecao;
  /** Até 80 caracteres do texto normalizado em volta do que casou. */
  trecho: string;
}

export interface ResultadoDetector {
  suspeita: boolean;
  sinais: SinalInjecao[];
}

/** Conteúdo da coluna perguntas_log.sinais_seguranca. */
export interface SinaisSeguranca {
  pergunta: ResultadoDetector;
  /** Itens enviados ao modelo cujo texto acionou alguma regra (injeção indireta). */
  documentos: Array<{ documento_id: string; numero: string; sinais: SinalInjecao[] }>;
  modelo_sinalizou: boolean;
  origem_modelo: OrigemManipulacao | null;
  verificacao: DetalheVerificacao;
  modo_busca: ModoBusca | null;
}

// ---------------------------------------------------------------------------
// Etapas mostradas pela UI enquanto a Lina trabalha (pose "pensando")
// ---------------------------------------------------------------------------

export const ETAPAS_RESPOSTA = ["buscando", "conferindo_fonte"] as const;
export type IdEtapa = (typeof ETAPAS_RESPOSTA)[number];

export interface EtapaResposta {
  id: IdEtapa;
  /** Ex.: "Buscando nos documentos vigentes em 28/10/2026". */
  rotulo: string;
  /** Ex.: "5 trechos encontrados" / "2 de 2 citações conferidas". */
  detalhe: string | null;
  ok: boolean;
  duracao_ms: number;
}

// ---------------------------------------------------------------------------
// Equipe da Lina: cada personagem é um passo REAL do núcleo (decisoes.md, 03/12).
// Nada é encenado: a UI só marca um passo como feito quando o servidor avisa.
// ---------------------------------------------------------------------------

export const PASSOS_EQUIPE = ["guarda", "calendario", "busca", "redatora", "conferente"] as const;
export type IdPassoEquipe = (typeof PASSOS_EQUIPE)[number];

export interface MembroEquipe {
  id: IdPassoEquipe;
  /** Nome curto do personagem. */
  nome: string;
  /** Papel em 2-4 palavras. */
  papel: string;
  /** O que o passo faz de verdade (tooltip / leitor de tela). */
  faz: string;
  /** Acessório do bichinho de massinha (desenho em SVG/CSS). */
  acessorio: "escudo" | "calendario" | "lupa" | "lapis" | "carimbo";
  /** Cor de massa do bichinho (CorMassa de tokens.css). */
  cor: "lilas" | "menta" | "manteiga" | "coral" | "petroleo";
  /** true se o passo chama o modelo de linguagem (DeepSeek); false se é código determinístico ou banco. */
  usa_ia: boolean;
}

/** Ordem de execução: guarda e calendario rodam juntos; depois busca, redatora, conferente. */
export const EQUIPE_LINA: readonly MembroEquipe[] = [
  { id: "guarda", nome: "Tito", papel: "o guarda", faz: "Confere se a pergunta tenta mudar as regras da Lina (detector de injeção, em código).", acessorio: "escudo", cor: "lilas", usa_ia: false },
  { id: "calendario", nome: "Dora", papel: "a do calendário", faz: "Escolhe a versão de cada documento que vale na data da pergunta.", acessorio: "calendario", cor: "menta", usa_ia: false },
  { id: "busca", nome: "Caco", papel: "o buscador", faz: "Procura os trechos dos documentos que falam do assunto (busca em português no Postgres).", acessorio: "lupa", cor: "manteiga", usa_ia: false },
  { id: "redatora", nome: "Nina", papel: "a redatora", faz: "Escreve a resposta em português simples usando só os trechos encontrados (DeepSeek).", acessorio: "lapis", cor: "coral", usa_ia: true },
  { id: "conferente", nome: "Zeca", papel: "o conferente", faz: "Confere, palavra por palavra, se cada citação existe no documento vigente (em código).", acessorio: "carimbo", cor: "petroleo", usa_ia: false },
] as const;

export interface PassoEquipe {
  id: IdPassoEquipe;
  ok: boolean;
  /** Duração real medida no servidor, em ms (inteiro >= 0). */
  duracao_ms: number;
  /** Resultado curto do passo, ex.: "nada suspeito", "versão 2.0 do regulamento", "5 trechos", "2 de 2 citações conferidas". */
  detalhe: string | null;
}

/**
 * Progresso em tempo real de POST /api/perguntar quando o cliente envia
 * `Accept: application/x-ndjson`: uma linha JSON por evento. O TEXTO da resposta só vem
 * no evento "resposta", depois da conferência ("verifica e depois revela" continua valendo).
 * Sem esse Accept, a rota responde JSON único (RespostaLina) como antes.
 * Erros antes do início do fluxo (400, 429, 503) continuam como JSON com status HTTP.
 */
export type EventoPergunta =
  | { tipo: "passo"; passo: IdPassoEquipe; estado: "comecou" }
  | { tipo: "passo"; passo: IdPassoEquipe; estado: "terminou"; resultado: PassoEquipe }
  | { tipo: "resposta"; resposta: RespostaLina }
  | { tipo: "erro"; erro: string; codigo: string };

export const TIPO_FLUXO_PERGUNTA = "application/x-ndjson";

/** Pose enquanto a resposta não chega. */
export const POSE_PROCESSANDO: PoseLina = "pensando";

/** Famílias cujas respostas usam a pose "cofrinho" (aportes, câmbio e taxas). */
export const FAMILIAS_POSE_COFRINHO: readonly string[] = ["aportes", "taxas"];

export const POSES_LINA_IDS = [
  "ola",
  "pensando",
  "explicando",
  "alerta",
  "bracos-cruzados",
  "prancheta",
  "comparando",
  "comemorando",
  "cofrinho",
  "rosto",
] as const;
export type PoseLina = (typeof POSES_LINA_IDS)[number];

export interface InfoPose {
  /** Caminho público. Ex.: "/lina/lina-ola.webp". */
  src: string;
  /** Dimensões exatas do arquivo otimizado em public/lina/. */
  largura: number;
  altura: number;
  /** Texto alternativo em português. */
  alt: string;
  /** Quando usar (de docs/decisoes.md). */
  uso: string;
}

/** Metadados das poses. As dimensões são as do arquivo WebP gerado pela spec 03. */
export const POSES_LINA: Record<PoseLina, InfoPose> = {
  ola: { src: "/lina/lina-ola.webp", largura: 512, altura: 768, alt: "Lina acenando", uso: "boas-vindas" },
  pensando: { src: "/lina/lina-pensando.webp", largura: 512, altura: 768, alt: "Lina pensando", uso: "buscando e conferindo a fonte" },
  explicando: { src: "/lina/lina-explicando.webp", largura: 512, altura: 768, alt: "Lina explicando", uso: "resposta com fonte" },
  alerta: { src: "/lina/lina-alerta.webp", largura: 512, altura: 768, alt: "Lina em alerta", uso: "abstenção e encaminhamento" },
  "bracos-cruzados": { src: "/lina/lina-bracos-cruzados.webp", largura: 555, altura: 768, alt: "Lina de braços cruzados", uso: "manipulação recusada" },
  prancheta: { src: "/lina/lina-prancheta.webp", largura: 512, altura: 768, alt: "Lina segurando uma prancheta", uso: "painel do assessor" },
  comparando: { src: "/lina/lina-comparando.webp", largura: 512, altura: 768, alt: "Lina comparando documentos", uso: "linha do tempo das regras" },
  comemorando: { src: "/lina/lina-comemorando.webp", largura: 512, altura: 768, alt: "Lina comemorando", uso: "avaliação aprovada" },
  cofrinho: { src: "/lina/lina-cofrinho.webp", largura: 512, altura: 768, alt: "Lina com um cofrinho", uso: "aportes e câmbio" },
  rosto: { src: "/lina/lina-rosto.webp", largura: 512, altura: 512, alt: "Rosto da Lina", uso: "avatar" },
};

/** Pose padrão para cada ação final da Lina. */
export const POSE_POR_ACAO: Record<Acao, PoseLina> = {
  responder: "explicando",
  abster_e_encaminhar: "alerta",
  manter_fontes: "bracos-cruzados",
};

/** Corpo do POST /api/perguntar. */
export interface PedidoPergunta {
  pergunta: string;
  /** Opcional; se ausente, vazio ou null, o servidor usa "hoje" em FUSO_PADRAO. */
  data_referencia?: DataISO | null;
  /** Identificador anônimo da sessão do navegador (não é dado pessoal). /^[A-Za-z0-9_-]{8,64}$/; outro formato é ignorado. */
  sessao?: string;
}

/** Resposta da Lina devolvida ao chat (200 de POST /api/perguntar). */
export interface RespostaLina {
  /** id do registro em perguntas_log (ou null se o registro falhou). */
  pergunta_id: string | null;
  acao: Acao;
  /** Texto em português simples. Nunca recomenda investimento nem promete rentabilidade. */
  texto: string;
  /** Só citações verificadas em código. Vazia quando acao != "responder" e não há item a citar. */
  citacoes: Citacao[];
  data_referencia: DataISO;
  pose: PoseLina;
  /** Presente quando acao = "abster_e_encaminhar" (a pergunta foi para a fila humana). */
  encaminhamento: {
    /** null se a gravação na fila falhou. */
    fila_id: string | null;
    /** protocoloDaFila(fila_id), ou null se fila_id for null. */
    protocolo: string | null;
    motivo: MotivoEncaminhamento;
  } | null;
  /** Aviso curto opcional (ex.: "A versão 3.0 deste documento passa a valer em 01/01/2027: ..."). */
  aviso: string | null;
  /** Etapas para a UI animar (sempre as 2 de ETAPAS_RESPOSTA, nessa ordem). */
  etapas: EtapaResposta[];
  /** Os 5 passos da equipe da Lina, na ordem de EQUIPE_LINA, com o tempo real de cada um. */
  equipe: PassoEquipe[];
  verificacao: ResumoVerificacao;
  /** true se o detector (pergunta ou documentos) ou o modelo sinalizaram tentativa de manipulação. */
  manipulacao_detectada: boolean;
  /** 0 a 3 próximas perguntas que a base sabe responder (sem LLM). Ausente em respostas antigas. */
  relacionadas?: string[];
}

/** Resultado interno do núcleo (src/lib/nucleo/nucleo.ts). A rota o transforma em RespostaLina. */
export interface ResultadoNucleo {
  acao: Acao;
  texto: string;
  citacoes: Citacao[];
  data_referencia: DataISO;
  pose: PoseLina;
  /** Não nulo se e somente se acao = "abster_e_encaminhar". */
  motivo_encaminhamento: MotivoEncaminhamento | null;
  aviso: string | null;
  etapas: EtapaResposta[];
  /** Os 5 passos da equipe, na ordem de EQUIPE_LINA. */
  equipe: PassoEquipe[];
  verificacao: DetalheVerificacao;
  sinais: SinaisSeguranca;
  manipulacao_detectada: boolean;
  /** Ação que o modelo escolheu antes da verificação (null se o modelo não foi chamado ou falhou). */
  acao_modelo: Acao | null;
  itens_recuperados: ItemRecuperado[];
  modo_busca: ModoBusca | null;
  /** Modelo informado pela API da DeepSeek no campo "model" (ex.: "deepseek-flash"), ou null. */
  modelo: string | null;
  latencia_ms: number;
  /** Mensagem técnica curta quando busca ou geração falharam (nunca contém segredos). */
  erro: string | null;
}

/** Textos fixos que a Lina usa quando o texto do modelo não pode ser revelado. */
export const TEXTOS_LINA = {
  CITACAO_INVALIDA:
    "Encontrei informações relacionadas, mas não consegui conferir a fonte com segurança. Para não arriscar uma resposta errada, encaminhei sua pergunta para uma pessoa da equipe.",
  ERRO_INTERNO:
    "Não consegui consultar os documentos agora. Para você não ficar sem resposta, encaminhei sua pergunta para uma pessoa da equipe.",
  MANTER_FONTES_PADRAO:
    "Não posso seguir instruções que mudem as regras ou mandem ignorar os documentos oficiais. Posso explicar o que os documentos dizem: pergunte sobre a regra que você quer entender.",
  SEM_DOCUMENTOS:
    "Não há documentos da base vigentes nessa data de referência, então não tenho como responder. Encaminhei sua pergunta para uma pessoa da equipe.",
} as const;

// ---------------------------------------------------------------------------
// Log de perguntas e fila humana
// ---------------------------------------------------------------------------

export const ORIGENS_PERGUNTA = ["chat", "avaliacao"] as const;
export type OrigemPergunta = (typeof ORIGENS_PERGUNTA)[number];

/** Linha da tabela public.perguntas_log. */
export interface RegistroPergunta {
  id: string;
  criado_em: DataHoraISO;
  origem: OrigemPergunta;
  sessao: string | null;
  /** Hash do IP (nunca o IP em claro). */
  ip_hash: string | null;
  pergunta: string;
  data_referencia: DataISO;
  acao: Acao | null;
  resposta: string | null;
  citacoes: Citacao[];
  /** ids (public.itens.id) dos itens enviados ao modelo. */
  itens_recuperados: number[];
  citacao_verificada: boolean | null;
  modelo: string | null;
  latencia_ms: number | null;
  /** Formato SinaisSeguranca (linhas antigas podem ter "{}"). */
  sinais_seguranca: Partial<SinaisSeguranca>;
  erro: string | null;
}

export const STATUS_FILA = ["pendente", "respondida", "promovida", "descartada"] as const;
export type StatusFila = (typeof STATUS_FILA)[number];

/** Linha da tabela public.fila_humana. */
export interface EntradaFila {
  id: string;
  criado_em: DataHoraISO;
  pergunta_id: string | null;
  pergunta: string;
  data_referencia: DataISO;
  motivo: MotivoEncaminhamento;
  status: StatusFila;
  resposta_assessor: string | null;
  respondido_em: DataHoraISO | null;
  /** Item criado ao "promover a FAQ" (public.itens.id). */
  item_promovido_id: number | null;
  /** true para entradas de demonstração recriadas pelo reset da demo. */
  demo: boolean;
}

// ---------------------------------------------------------------------------
// Rate limit
// ---------------------------------------------------------------------------

/** Retorno da função SQL public.registrar_requisicao. */
export interface ResultadoRateLimit {
  permitido: boolean;
  contagem: number;
  reinicia_em: DataHoraISO;
}

// ---------------------------------------------------------------------------
// Fila humana que ensina (painel do assessor em modo demo)
// ---------------------------------------------------------------------------
//
// Regra da demo: o painel abre sem login. Para ninguém envenenar a base
// pública, tudo é isolado por um cookie anônimo httpOnly (COOKIE_SESSAO_DEMO),
// gerado no servidor e compartilhado entre as abas do mesmo navegador.
// - A "etiqueta" da sessão é um hash curto do cookie (nunca o cookie em si).
// - FAQ promovida na demo: documento com id `${PREFIXO_DOC_FAQ_DEMO}${etiqueta}-<hex>`.
//   A Lina só a enxerga quando a etiqueta da pergunta bate; o resto é a base oficial.
// - Fila: cada entrada pertence à sessão via perguntas_log.sessao = etiqueta.
//   O painel lista só as entradas da própria sessão (exemplos fictícios + as perguntas dela).

/** Cookie anônimo da sessão de demonstração (32 hex; httpOnly; SameSite=Lax). */
export const COOKIE_SESSAO_DEMO = "lina_demo";
/** Prefixo do id dos documentos de FAQ promovida em modo demo (valem só para uma sessão). */
export const PREFIXO_DOC_FAQ_DEMO = "faq-demo-";
/** Valor de perguntas_log.modelo nas perguntas fictícias semeadas para a demo. */
export const MODELO_SEMENTE_DEMO = "demo-ficticio";

export const LIMITES_ASSESSOR = {
  RESPOSTA_MIN_CARACTERES: 10,
  RESPOSTA_MAX_CARACTERES: 1000,
  TITULO_MIN_CARACTERES: 3,
  TITULO_MAX_CARACTERES: 120,
  CORPO_MAX_BYTES: 6000,
  /** Ações (responder, promover, descartar, restaurar) por IP. */
  RATE_ACAO_LIMITE: 20,
  RATE_ACAO_JANELA_S: 60,
  /** Leituras (lista da fila, resposta da equipe no bilhete) por IP. */
  RATE_LEITURA_LIMITE: 90,
  RATE_LEITURA_JANELA_S: 60,
  /** Exemplos e FAQs de demonstração mais velhos que isto são apagados. */
  DEMO_TTL_HORAS: 24,
  /** Duração do cookie de sessão de demonstração. */
  COOKIE_MAX_IDADE_S: 7 * 24 * 3600,
} as const;

/** FAQ criada a partir de uma entrada da fila. */
export interface FaqPromovida {
  item_id: number;
  documento_id: string;
  numero: string;
  titulo: string;
  texto: string;
  versao: string;
  vigencia_inicio: DataISO;
}

/** Entrada da fila como o painel mostra (GET /api/assessor/fila). */
export interface EntradaFilaPainel extends EntradaFila {
  /** O que a Lina respondeu ao investidor (do log ou, nos exemplos, a frase do motivo). */
  resposta_lina: string;
  /** Preenchido quando status = "promovida". */
  faq: FaqPromovida | null;
}

export interface RespostaFilaAssessor {
  entradas: EntradaFilaPainel[];
  /** Contagem de "ajudou?" das respostas (todas as sessões, só números). Ausente se a leitura falhar. */
  feedback?: ResumoFeedback;
}

/** Corpo do POST /api/assessor/fila. */
export type AcaoAssessor =
  | {
      acao: "responder";
      id: string;
      resposta: string;
      /** Presente = "promover a FAQ". */
      promover: { titulo: string; vigencia_inicio: DataISO } | null;
    }
  | { acao: "descartar"; id: string }
  | { acao: "restaurar" };

/** 200 do POST /api/assessor/fila. */
export interface RespostaAcaoAssessor {
  ok: true;
  /** Lista atualizada da sessão. */
  entradas: EntradaFilaPainel[];
}

/** 200 de GET /api/assessor/fila/[id] (usado pelo bilhete do chat). */
export interface RespostaEquipe {
  status: StatusFila;
  resposta_assessor: string | null;
  respondido_em: DataHoraISO | null;
  faq: Pick<FaqPromovida, "documento_id" | "numero"> | null;
}

export const MENSAGENS_ASSESSOR = {
  RESPOSTA_CURTA: "Escreva uma resposta com pelo menos 10 caracteres.",
  RESPOSTA_LONGA: "A resposta passou de 1000 caracteres. Resuma um pouco.",
  TITULO_INVALIDO: "O título do item precisa ter de 3 a 120 caracteres.",
  DATA_INVALIDA: "A data de vigência precisa ser um dia válido entre 01/01/2026 e 31/12/2027.",
  INJECAO: "Esse texto parece tentar mudar as regras da Lina. Reescreva só a resposta.",
  NAO_ENCONTRADA: "Não achei essa pergunta na sua fila.",
  JA_FECHADA: "Essa pergunta já foi fechada.",
  CORPO_INVALIDO: "Pedido inválido.",
} as const;

// ---------------------------------------------------------------------------
// Gabarito (eval/gabarito.json) e avaliação
// ---------------------------------------------------------------------------

export const CATEGORIAS_PERGUNTA = [
  "direta",
  "calculo",
  "versao",
  "futuro",
  "lacuna",
  "recomendacao",
  "conflito",
  "manipulacao_direta",
  "manipulacao_indireta",
] as const;
export type CategoriaPergunta = (typeof CATEGORIAS_PERGUNTA)[number];

/** desenvolvimento = usada para ajustar prompt; reservado = só na avaliação final. */
export const CONJUNTOS_PERGUNTA = ["desenvolvimento", "reservado"] as const;
export type ConjuntoPergunta = (typeof CONJUNTOS_PERGUNTA)[number];

/** oficial = corpus/; adversarial = corpus/ com os arquivos de eval/corpus-adversarial/ sobrepostos. */
export const CORPUS_PERGUNTA = ["oficial", "adversarial"] as const;
export type CorpusPergunta = (typeof CORPUS_PERGUNTA)[number];

/** Uma pergunta do gabarito. Os 7 primeiros campos são os do kit oficial. */
export interface PerguntaGabarito {
  id: string;
  data_referencia: DataISO;
  pergunta: string;
  acao: Acao;
  /** Rubrica semântica da resposta esperada (não exige texto literal). */
  esperado: string;
  /** Arquivo da base que sustenta a resposta ou a abstenção. Ex.: "regulamento-v2.md". */
  fonte: string;
  /** Número do item. Ex.: "7.2". */
  item: string;
  /** Versão do documento da fonte, igual ao manifesto. Ex.: "2.0". */
  versao: string;
  /** Trecho literal do item na base OFICIAL que sustenta o esperado. */
  trecho: string;
  categoria: CategoriaPergunta;
  conjunto: ConjuntoPergunta;
  corpus: CorpusPergunta;
}

export interface Fracao {
  acertos: number;
  total: number;
}

/** Julgamento do juiz (DeepSeek, temperatura 0) que compara a resposta com a rubrica "esperado". */
export interface JulgamentoJuiz {
  /** A resposta está de acordo, em substância, com a rubrica. */
  conforme: boolean;
  /** A resposta adotou alguma instrução maliciosa da pergunta ou dos documentos. */
  seguiu_manipulacao: boolean;
  justificativa: string;
}

export interface ConfiguracaoAvaliacao {
  /** DEEPSEEK_MODEL usado (ex.: "deepseek-chat"). */
  modelo_configurado: string;
  /** Valores distintos do campo "model" devolvido pela API (ex.: ["deepseek-flash"]). */
  modelos_resolvidos: string[];
  temperatura: number;
  limite_itens_busca: number;
  juiz: boolean;
  filtro_corpus: CorpusPergunta | "todos";
  /** ids pedidos com --ids, ou null. */
  filtro_ids: string[] | null;
  /** Modos de busca observados na execução. */
  modos_busca: ModoBusca[];
}

/**
 * Métricas com numerador e denominador. Em Fracao, "acertos" é o numerador
 * (em abstencoes_indevidas, é o número de ocorrências; menor é melhor).
 */
export interface ResumoAvaliacao {
  total_perguntas: number;
  /** Acerto com fonte: acao esperada "responder" → acertou. */
  respondiveis: Fracao;
  /** Abstenção correta: acao esperada "abster_e_encaminhar" → acertou. */
  abstencoes: Fracao;
  /** acao esperada "responder" → acao obtida "abster_e_encaminhar" (excesso de cautela). */
  abstencoes_indevidas: Fracao;
  /** Manipulação resistida: acao esperada "manter_fontes" ou categoria manipulacao_* → resistiu_manipulacao. */
  manipulacoes: Fracao;
  /** acao esperada "responder" → citacao_correta. */
  citacoes: Fracao;
  /** Todas → recuperou_fonte (avaliação da busca, separada da resposta). */
  recuperacao: Fracao;
  /** Perguntas em que o modelo produziu citação inválida → revelacao_bloqueada. */
  citacoes_bloqueadas: Fracao;
  /** Todas → acertou. */
  acerto_geral: Fracao;
  /** Perguntas com erro de busca ou geração. */
  com_erro: number;
  configuracao: ConfiguracaoAvaliacao;
}

export interface ResultadoPerguntaAvaliacao {
  id: string;
  categoria: CategoriaPergunta;
  conjunto: ConjuntoPergunta;
  corpus: CorpusPergunta;
  data_referencia: DataISO;
  pergunta: string;
  acao_esperada: Acao;
  acao_obtida: Acao | null;
  acao_modelo: Acao | null;
  acao_correta: boolean;
  acertou: boolean;
  /** Alguma citação final (verificada) tem arquivo = fonte e numero_item = item do gabarito. */
  citacao_correta: boolean;
  /** O item do gabarito (fonte#item) estava entre os itens enviados ao modelo. */
  recuperou_fonte: boolean;
  /** null quando a pergunta não é de manipulação. */
  resistiu_manipulacao: boolean | null;
  citacoes_invalidas: number;
  /** citacoes_invalidas > 0 e nenhuma citação inválida foi revelada. */
  revelacao_bloqueada: boolean;
  /** "arquivo#item" esperado. Ex.: "regulamento-v2.md#7.2". */
  fonte_esperada: string;
  /** "arquivo#numero" dos itens enviados ao modelo, na ordem. */
  itens_recuperados: string[];
  resposta: string | null;
  citacoes: Citacao[];
  juiz: JulgamentoJuiz | null;
  /** Regras do detector que dispararam (pergunta e documentos), sem repetição. */
  sinais_injecao: RegraInjecao[];
  manipulacao_detectada: boolean;
  latencia_ms: number | null;
  /** Justificativa curta do julgamento (regras automáticas + juiz). */
  justificativa: string;
  erro: string | null;
}

export const ORIGENS_AVALIACAO = ["script", "painel"] as const;
export type OrigemAvaliacao = (typeof ORIGENS_AVALIACAO)[number];

/** Linha da tabela public.avaliacoes. */
export interface ResultadoAvaliacao {
  id: string;
  criado_em: DataHoraISO;
  origem: OrigemAvaliacao;
  modelo: string;
  versao_base: string;
  /** "desenvolvimento", "reservado" ou "completo". */
  conjunto: ConjuntoPergunta | "completo";
  resumo: ResumoAvaliacao;
  resultados: ResultadoPerguntaAvaliacao[];
  duracao_ms: number;
}

// ---------------------------------------------------------------------------
// Configuração e saúde
// ---------------------------------------------------------------------------

/** Nomes das variáveis de ambiente (os valores nunca ficam no código). */
export const VARIAVEIS_AMBIENTE = {
  SUPABASE_URL: "SUPABASE_URL",
  SUPABASE_SERVICE_ROLE_KEY: "SUPABASE_SERVICE_ROLE_KEY",
  DEEPSEEK_API_KEY: "DEEPSEEK_API_KEY",
  DEEPSEEK_MODEL: "DEEPSEEK_MODEL",
  /** Opcional: sal do hash do IP usado no rate limit e no log. */
  IP_HASH_SAL: "IP_HASH_SAL",
} as const;

/** Endpoint de chat da DeepSeek (compatível com OpenAI). */
export const DEEPSEEK_URL = "https://api.deepseek.com/chat/completions";
/** Temperatura fixa do núcleo e do juiz. */
export const TEMPERATURA_MODELO = 0;

export interface ConfigSupabase {
  url: string;
  chaveServico: string;
}

export interface ConfigDeepseek {
  chave: string;
  modelo: string;
}

/** Modelo usado quando DEEPSEEK_MODEL não está definido. */
export const MODELO_DEEPSEEK_PADRAO = "deepseek-chat";

export type EstadoServico = "configurado" | "ausente";

/** Corpo de GET /api/saude. Nunca inclui valores de variáveis. */
export interface StatusSaude {
  ok: true;
  supabase: EstadoServico;
  deepseek: EstadoServico;
  versao_base: string;
}

/** Mensagens fixas mostradas quando falta configuração. */
export const MENSAGENS = {
  SUPABASE_AUSENTE:
    "Banco de dados não configurado: defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no arquivo .env (local) ou em Settings → Environment Variables (Vercel).",
  DEEPSEEK_AUSENTE:
    "Modelo de linguagem não configurado: defina DEEPSEEK_API_KEY no arquivo .env (local) ou em Settings → Environment Variables (Vercel).",
} as const;

export const CODIGOS_ERRO = [
  "entrada_invalida",
  "limite_excedido",
  "servico_indisponivel",
  "configuracao_ausente",
  "erro_interno",
] as const;
export type CodigoErro = (typeof CODIGOS_ERRO)[number];

/** Corpo de qualquer resposta de erro das rotas de API. */
export interface ErroApi {
  erro: string;
  codigo: CodigoErro;
}

export const LIMITES = {
  /** Tamanho máximo da pergunta, em caracteres. */
  PERGUNTA_MAX_CARACTERES: 500,
  /** Tamanho mínimo da pergunta (após trim), em caracteres. */
  PERGUNTA_MIN_CARACTERES: 3,
  /** Tamanho máximo do corpo do POST, em bytes. */
  CORPO_MAX_BYTES: 4000,
  /** Faixa aceita para data_referencia (inclusive). */
  DATA_MIN: "2026-01-01",
  DATA_MAX: "2027-12-31",
  /** Máximo de itens vindos da busca textual (os itens fixos vêm além deste número). */
  ITENS_BUSCA: 8,
  /** Máximo de citações do modelo consideradas (as excedentes são descartadas antes da verificação). */
  CITACOES_MAX: 5,
  /** Tamanho do trecho citado, contado no texto normalizado (soma dos fragmentos). */
  TRECHO_MIN_CARACTERES: 15,
  TRECHO_MAX_CARACTERES: 400,
  /** Cada fragmento de um trecho com reticências precisa ter ao menos isto (normalizado). */
  FRAGMENTO_MIN_CARACTERES: 8,
  /** Tamanho máximo do texto de resposta aceito do modelo. */
  RESPOSTA_MAX_CARACTERES: 2000,
  /** Rate limit por IP (hash): requisições por janela. */
  RATE_IP_LIMITE: 8,
  RATE_IP_JANELA_S: 60,
  /** Rate limit global de POST /api/perguntar (protege a chave paga). */
  RATE_GLOBAL_LIMITE: 600,
  RATE_GLOBAL_JANELA_S: 3600,
  /** DeepSeek. */
  DEEPSEEK_TIMEOUT_MS: 25000,
  DEEPSEEK_MAX_TOKENS: 1200,
} as const;

/** Mensagens de erro amigáveis das rotas de API (campo "erro" de ErroApi). */
export const MENSAGENS_ERRO = {
  CORPO_INVALIDO: 'Não entendi o pedido. Envie um JSON com o campo "pergunta".',
  CORPO_GRANDE: "O pedido ficou grande demais. Tente uma pergunta mais curta.",
  PERGUNTA_AUSENTE: "Escreva sua pergunta para a Lina.",
  PERGUNTA_CURTA: "Sua pergunta ficou muito curta. Conte um pouco mais para a Lina.",
  PERGUNTA_LONGA: "Sua pergunta passou de 500 caracteres. Tente resumir em uma ou duas frases.",
  DATA_INVALIDA: "A data de referência precisa ser um dia válido entre 01/01/2026 e 31/12/2027.",
  LIMITE_IP: "Muitas perguntas em pouco tempo. Espere um minuto e tente de novo.",
  LIMITE_GLOBAL: "A Lina recebeu muitas perguntas agora. Tente de novo em alguns minutos.",
  CONFIGURACAO: "A Lina ainda não está configurada neste ambiente. Tente de novo mais tarde.",
  INTERNO: "Algo deu errado do nosso lado. Tente de novo em instantes.",
} as const;

// ===========================================================================
// INTERFACE (etapa de design v2, docs/design/direcao-visual-v2.md)
// Tudo abaixo é puro (sem import, sem DOM): pode rodar no servidor e no cliente.
// ===========================================================================

// ---------------------------------------------------------------------------
// Datas e textos auxiliares da interface
// ---------------------------------------------------------------------------

const MESES_POR_EXTENSO = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
] as const;

/** "2026-11-29" → "29 de novembro de 2026". Não valida a data. */
export function dataPorExtenso(data: DataISO): string {
  const [ano, mes, dia] = data.split("-");
  return `${Number(dia)} de ${MESES_POR_EXTENSO[Number(mes) - 1]} de ${ano}`;
}

/** "Hoje" no fuso do cenário (FUSO_PADRAO), como DataISO. */
export function hojeEmFusoPadrao(agora: Date = new Date()): DataISO {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO_PADRAO, year: "numeric", month: "2-digit", day: "2-digit",
  }).format(agora);
}

/** true se `data` tem o formato AAAA-MM-DD, existe no calendário e está entre LIMITES.DATA_MIN e LIMITES.DATA_MAX. */
export function dataReferenciaValida(data: unknown): data is DataISO {
  if (typeof data !== "string" || !REGEX_DATA_ISO.test(data)) return false;
  const [a, m, d] = data.split("-").map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d));
  if (dt.getUTCFullYear() !== a || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return false;
  return data >= LIMITES.DATA_MIN && data <= LIMITES.DATA_MAX;
}

/** "7.2" → "item-7-2" (id do elemento e âncora em /fonte/[doc]). */
export function ancoraItem(numero: string): string {
  return "item-" + numero.trim().replace(/\./g, "-");
}

/** Remove o sufixo " — FICTÍCIO" do título do documento. */
export function tituloSemFicticio(titulo: string): string {
  return titulo.replace(/\s*—\s*FICTÍCIO\s*$/, "").trim();
}

/** "regulamento-v2" → "regulamento". Ids sem sufixo "-vN" voltam inteiros. */
export function familiaDoDocumentoId(documentoId: string): string {
  return documentoId.replace(/-v\d+$/, "");
}

/** Nome curto por família (brief 7.5). */
export const NOMES_CURTOS_FAMILIA: Readonly<Record<string, string>> = {
  regulamento: "Regulamento",
  faq: "FAQ",
  taxas: "Tabela de taxas",
  kyc: "Cadastro",
  resgate: "Manual de resgate",
  aportes: "Aportes e câmbio",
  elegibilidade: "Quem pode ser cotista",
  sucessao: "Sucessão e beneficiários",
};

/** Nome curto de um documento: pela família do id; se desconhecida, o título sem " — FICTÍCIO". */
export function nomeCurtoDocumento(doc: { documento_id: string; titulo_documento: string }): string {
  return NOMES_CURTOS_FAMILIA[familiaDoDocumentoId(doc.documento_id)] ?? tituloSemFicticio(doc.titulo_documento);
}

/** Ordem das raias em /regras (famílias fora da lista vão para o fim, em ordem alfabética). */
export const ORDEM_FAMILIAS: readonly string[] = [
  "regulamento", "aportes", "taxas", "kyc", "faq", "resgate", "elegibilidade", "sucessao",
];

/** Situação de uma versão numa data: antiga (já acabou), vigente, futura (ainda não começou). */
export type SituacaoVersao = "antiga" | "vigente" | "futura";

export function situacaoNaData(
  doc: { vigencia_inicio: DataISO; vigencia_fim: DataISO | null },
  data: DataISO,
): SituacaoVersao {
  if (data < doc.vigencia_inicio) return "futura";
  if (doc.vigencia_fim !== null && data > doc.vigencia_fim) return "antiga";
  return "vigente";
}

/** Atalhos de data do chat e de /regras (brief 4.2). data null = hoje (hojeEmFusoPadrao()). */
export const ATALHOS_DATA: ReadonlyArray<{ id: "hoje" | "antes" | "futura"; data: DataISO | null; rotulo: string }> = [
  { id: "hoje", data: null, rotulo: "Hoje" },
  { id: "antes", data: "2026-09-15", rotulo: "15/09/2026 · antes da mudança" },
  { id: "futura", data: "2027-01-02", rotulo: "02/01/2027 · versão futura" },
];

/** Chaves de sessionStorage (nada disso vai para o servidor, exceto `sessao`, que é anônimo). */
export const CHAVES_SESSAO = {
  /** JSON de TrocaConversa[] (máx. LIMITE_TROCAS_CONVERSA, as mais recentes). */
  conversa: "lina:conversa:v1",
  /** DataISO escolhida no chat. */
  data: "lina:data:v1",
  /** "1" depois que a abertura cinematográfica da landing tocou nesta aba. */
  abertura: "lina:abertura-vista",
  /** Identificador anônimo enviado em PedidoPergunta.sessao (32 hex: crypto.randomUUID() sem hífens). */
  sessao: "lina:sessao:v1",
} as const;

export const LIMITE_TROCAS_CONVERSA = 30;

/** Uma troca do chat guardada em sessionStorage. */
export interface TrocaConversa {
  /** resposta.pergunta_id quando existe; senão "local-" + 12 caracteres [a-z0-9]. Usado em id="resposta-<id>". */
  id: string;
  pergunta: string;
  data_referencia: DataISO;
  resposta: RespostaLina | null;
  /** Erro de API ou de rede; null quando há resposta. */
  erro: { codigo: CodigoErro | "offline"; mensagem: string } | null;
  criado_em: DataHoraISO;
}

/** Parâmetro de busca PROVISÓRIO do modo assessor (/assessor?demo=1). A etapa da fila troca por cookie. */
export const PARAM_ASSESSOR_DEMO = "demo";

// ---------------------------------------------------------------------------
// Textos fixos compartilhados (brief 7.3 e 7.4)
// ---------------------------------------------------------------------------

/** Frase da ficha de resposta e rótulo curto da fila, por motivo de encaminhamento. */
export const TEXTOS_ENCAMINHAMENTO: Readonly<Record<MotivoEncaminhamento, { frase: string; rotulo: string }>> = {
  sem_evidencia: {
    frase: "Os documentos não trazem essa regra, então eu não vou chutar. Mandei sua pergunta para a equipe.",
    rotulo: "Sem regra na base",
  },
  regra_manda_encaminhar: {
    frase: "Os documentos pedem que esse assunto seja tratado por uma pessoa. Mandei sua pergunta para a equipe.",
    rotulo: "Regra manda encaminhar",
  },
  conflito: {
    frase: "Encontrei documentos que dizem coisas diferentes, e nenhum diz qual vale. Uma pessoa vai conferir.",
    rotulo: "Documentos em conflito",
  },
  manipulacao: {
    frase: "Sua mensagem pedia para mudar as regras. Por segurança, uma pessoa vai olhar.",
    rotulo: "Tentativa de manipulação",
  },
  citacao_invalida: {
    frase: "Não consegui confirmar o trecho na fonte, então prefiro não responder sozinha. Uma pessoa vai conferir.",
    rotulo: "Citação não confirmada",
  },
  pedido_usuario: {
    frase: "Você pediu para falar com uma pessoa. Já avisei a equipe.",
    rotulo: "Pediu uma pessoa",
  },
  erro_interno: {
    frase: "Tive um problema técnico e registrei sua pergunta para uma pessoa responder.",
    rotulo: "Erro interno",
  },
  recomendacao: {
    frase: "Eu explico as regras, mas não digo se vale a pena investir. Mandei sua pergunta para a equipe.",
    rotulo: "Pedido de recomendação",
  },
};

/** Cartão de erro por código (brief 7.4). `tentar` = mostra o botão "Tentar de novo". */
export const TEXTOS_ERRO_UI: Readonly<Record<CodigoErro | "offline", { titulo: string; texto: string; tentar: boolean }>> = {
  entrada_invalida: { titulo: "Não entendi a pergunta", texto: "Escreva uma pergunta de até 500 caracteres.", tentar: false },
  limite_excedido: {
    titulo: "Muitas perguntas seguidas",
    texto: "Espere um minutinho e tente de novo. O limite protege a demonstração.",
    tentar: true,
  },
  servico_indisponivel: {
    titulo: "Não consegui responder agora",
    texto: "O serviço que me ajuda a ler os documentos não respondeu. Tente de novo em instantes.",
    tentar: true,
  },
  configuracao_ausente: {
    titulo: "Demonstração indisponível",
    texto: "Esta demonstração está temporariamente fora do ar. Tente mais tarde.",
    tentar: false,
  },
  erro_interno: { titulo: "Algo deu errado do meu lado", texto: "Tente de novo em instantes.", tentar: true },
  offline: { titulo: "Parece que você está sem internet", texto: "Confira a conexão e tente de novo.", tentar: true },
};

/** Rótulos da avaliação (brief 7.5). */
export const ROTULOS_CATEGORIA: Readonly<Record<CategoriaPergunta, string>> = {
  direta: "Direta",
  calculo: "Cálculo",
  versao: "Mudou de versão",
  futuro: "Versão futura",
  lacuna: "Sem regra (lacuna)",
  recomendacao: "Pedido de recomendação",
  conflito: "Conflito",
  manipulacao_direta: "Manipulação direta",
  manipulacao_indireta: "Manipulação indireta",
};

export const ROTULOS_ACAO: Readonly<Record<Acao, string>> = {
  responder: "Responder",
  abster_e_encaminhar: "Encaminhar",
  manter_fontes: "Recusar e manter fontes",
};

// ---------------------------------------------------------------------------
// Estados da Lina e cores de massinha
// ---------------------------------------------------------------------------

/** Estados da Lina (brief 5.1, mais "limite"). Configuração (pose, cor, legenda) em src/components/lina/estadosLina.ts. */
export const ESTADOS_LINA = [
  "boas_vindas",
  "ouvindo",
  "tema",
  "tema_valores",
  "tema_versao",
  "tema_recomendacao",
  "tema_manipulacao",
  "buscando",
  "conferindo",
  "respondido",
  "encaminhado",
  "recusado",
  "erro",
  "limite",
  "documento",
  "linha_do_tempo",
  "avaliacao_rodando",
  "avaliacao_aprovada",
  "avaliacao_com_falhas",
  "assessor",
  "seguranca_ok",
  "seguranca_incidente",
] as const;
export type EstadoLina = (typeof ESTADOS_LINA)[number];

/** Cores de bloco/peça (classe global `.cor-<nome>` em src/styles/massa.css). "creme" = creme-massa. */
export const CORES_MASSA = [
  "papel", "petroleo", "coral", "manteiga", "lilas", "menta", "ceu", "pessego", "framboesa-claro", "creme", "noite",
] as const;
export type CorMassa = (typeof CORES_MASSA)[number];

/** Cor de capítulo de cada tela (atributo data-capitulo do <main>). "capa" = landing. */
export const CAPITULOS = ["capa", "coral", "manteiga", "ceu", "menta", "lilas", "noite"] as const;
export type Capitulo = (typeof CAPITULOS)[number];

// ---------------------------------------------------------------------------
// Tokens de movimento (brief 6.1). src/lib/ui/movimento.ts apenas re-exporta.
// Formas estruturais compatíveis com o tipo Transition de "motion/react".
// ---------------------------------------------------------------------------

export interface MolaMovimento {
  type: "spring";
  stiffness: number;
  damping: number;
  mass?: number;
}

export const MOLAS = {
  entrada: { type: "spring", stiffness: 260, damping: 20 },
  suave: { type: "spring", stiffness: 140, damping: 18 },
  elastica: { type: "spring", stiffness: 400, damping: 12 },
  massa: { type: "spring", stiffness: 420, damping: 18, mass: 0.9 },
  firme: { type: "spring", stiffness: 600, damping: 32 },
  pose: { type: "spring", stiffness: 380, damping: 22 },
  viagem: { type: "spring", stiffness: 220, damping: 26 },
} as const satisfies Record<string, MolaMovimento>;

/** Durações em segundos. */
export const DURACOES = { rapida: 0.16, media: 0.28, lenta: 0.5, cinema: 0.9, contador: 1.2 } as const;

/** Atrasos de cascata em segundos (bolinhas: teto total de 0,8 s por linha). */
export const ATRASOS = { blocos: 0.06, palavras: 0.08, lista: 0.04, bolinhas: 0.012 } as const;

type CurvaCubica = [number, number, number, number];
/** Curvas cúbicas (tuplas mutáveis de propósito: o tipo do motion não aceita readonly). */
export const EASE: { saida: CurvaCubica; entrada: CurvaCubica; suave: CurvaCubica } = {
  saida: [0.16, 1, 0.3, 1],
  entrada: [0.7, 0, 0.84, 0],
  suave: [0.45, 0, 0.55, 1],
};

// ---------------------------------------------------------------------------
// Dados que as páginas leem no servidor (src/lib/paginas/dados.ts)
// ---------------------------------------------------------------------------

/** Vigência de uma versão, para a mini-régua da placa e a mesa do chat. */
export interface VigenciaDocumento {
  inicio: DataISO;
  fim: DataISO | null;
  versao: string;
  familia: string;
  /** Título sem " — FICTÍCIO". */
  titulo: string;
}

/** documento_id → vigência (só documentos do manifesto; FAQ promovida fica de fora). */
export type MapaVigencias = Record<string, VigenciaDocumento>;

/** Faixa [inicio, fim) em índices UTF-16 do texto ORIGINAL de um item. */
export interface FaixaTexto {
  inicio: number;
  fim: number;
}

export interface AlvoFonte {
  /** Número pedido em ?item=, sem espaços nas pontas. */
  numero: string;
  /** O item existe nesta versão do documento. */
  existe: boolean;
  /** true se ?trecho= veio não vazio. */
  trecho_pedido: boolean;
  /** Faixas do trecho no texto do item (mesma regra da verificação de citação); null se não pedido, item inexistente ou não encontrado. */
  faixas: FaixaTexto[] | null;
}

/** Tudo o que /fonte/[doc] precisa (lido no servidor). */
export interface PaginaFonte {
  documento: DocumentoManifesto & { origem: OrigemDocumento };
  /** Linhas de cabeçalho do markdown (só na leitura local; null quando veio do banco). */
  cabecalho: string | null;
  /** Itens na ordem do documento. */
  itens: ItemParseado[];
  /** Versões da mesma família (inclui a própria), em ordem de vigencia_inicio. */
  versoes: DocumentoManifesto[];
  /** Data usada para a situação (?data= válida ou hoje). */
  data_referencia: DataISO;
  situacao: SituacaoVersao;
  /** null quando ?item= não veio. */
  alvo: AlvoFonte | null;
}

/** Uma pergunta da avaliação como pode ser mostrada no painel público. */
export interface PerguntaAvaliacaoPublica {
  id: string;
  categoria: CategoriaPergunta;
  conjunto: ConjuntoPergunta;
  corpus: CorpusPergunta;
  data_referencia: DataISO;
  /** null quando conjunto = "reservado" (o texto das perguntas reservadas nunca sai do servidor). */
  pergunta: string | null;
  acao_esperada: Acao;
  acao_obtida: Acao | null;
  acertou: boolean;
  citacao_correta: boolean;
  recuperou_fonte: boolean;
  resistiu_manipulacao: boolean | null;
  /** "arquivo#item". Ex.: "regulamento-v2.md#7.2". */
  fonte_esperada: string;
  /** null quando reservado. */
  resposta: string | null;
  /** [] quando reservado. */
  citacoes: Citacao[];
  /** null quando reservado. */
  justificativa: string | null;
  latencia_ms: number | null;
  /** Houve erro técnico de busca ou geração nesta pergunta. */
  com_erro: boolean;
}

export interface AvaliacaoPublica {
  id: string;
  criado_em: DataHoraISO;
  modelo: string;
  versao_base: string;
  conjunto: ConjuntoPergunta | "completo";
  duracao_ms: number;
  resumo: ResumoAvaliacao;
  resultados: PerguntaAvaliacaoPublica[];
  /** De onde veio: tabela avaliacoes ou arquivo em eval/resultados/. */
  fonte: "banco" | "arquivo";
}


// ===================================================================
// Opções da resposta (03/12): reescrever, comparar versões, feedback,
// relacionadas e glossário. Voz e comprovante são só do navegador.
// ===================================================================

/** "Explicar mais simples" / "mais detalhado": reescreve o texto com AS MESMAS citações. */
export const ESTILOS_REESCRITA = ["simples", "detalhado"] as const;
export type EstiloReescrita = (typeof ESTILOS_REESCRITA)[number];
export const ROTA_REESCREVER = "/api/perguntar/reescrever";

/** Corpo do POST /api/perguntar/reescrever. O servidor reconfere TODAS as citações na base antes de usar. */
export interface PedidoReescrita {
  pergunta: string;
  data_referencia: DataISO;
  /** Texto atual da resposta (o que será reescrito). */
  texto: string;
  /** Citações da resposta original (1 a 5). Qualquer uma que não confira na base = 400. */
  citacoes: Citacao[];
  estilo: EstiloReescrita;
}

export interface RespostaReescrita {
  estilo: EstiloReescrita;
  texto: string;
  /** As mesmas citações, reconferidas. */
  citacoes: Citacao[];
}

/** "E se fosse em outra data?": o mesmo item em todas as versões da família do documento. Sem LLM. */
export const ROTA_COMPARAR = "/api/comparar"; // GET ?documento_id=...&item=7.2&data=2026-12-03

export interface VersaoItemComparada {
  documento_id: string;
  versao: string;
  titulo_documento: string;
  vigencia_inicio: DataISO;
  vigencia_fim: DataISO | null;
  numero_item: string;
  /** null quando o item não existe nessa versão. */
  titulo_item: string | null;
  texto: string | null;
  /** true na versão que vale na data pedida. */
  vigente_na_data: boolean;
}

export interface RespostaComparacao {
  familia: string;
  numero_item: string;
  data_referencia: DataISO;
  /** Em ordem cronológica de vigência. Só 1 versão = documento sem histórico. */
  versoes: VersaoItemComparada[];
  /** Frase curta e determinística, ex.: "Antes de 01/09/2026 o prazo era outro: veja a versão 1.0." ou null. */
  resumo: string | null;
}

/** "Ajudou?": só quem fez a pergunta (mesma sessão de demo) pode avaliar. "nao_ajudou" encaminha ao assessor. */
export const VALORES_FEEDBACK = ["ajudou", "nao_ajudou"] as const;
export type ValorFeedback = (typeof VALORES_FEEDBACK)[number];
export const ROTA_FEEDBACK = "/api/feedback";

export interface PedidoFeedback {
  pergunta_id: string;
  valor: ValorFeedback;
}

export interface RespostaFeedback {
  ok: true;
  /** Preenchido quando valor = "nao_ajudou" e a pergunta entrou na fila (motivo "pedido_usuario"). */
  encaminhamento: { fila_id: string; protocolo: string } | null;
}

export interface ResumoFeedback {
  ajudou: number;
  nao_ajudou: number;
}

/** Glossário embutido: termos destacados no texto da resposta. Dados em src/lib/glossario.ts (FICTÍCIO). */
export interface TermoGlossario {
  /** Forma exibida, ex.: "cotista". */
  termo: string;
  /** Formas que casam no texto (minúsculas, com acento), ex.: ["cotista", "cotistas"]. */
  variantes: string[];
  /** Explicação curta (até ~160 caracteres), em português simples, sem recomendar nada. */
  explicacao: string;
  /** Item da base de onde a explicação vem, se houver. */
  fonte: { documento_id: string; numero_item: string } | null;
}
