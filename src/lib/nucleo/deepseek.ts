import {
  DEEPSEEK_URL,
  LIMITES,
  TEMPERATURA_MODELO,
  type ConfigDeepseek,
  type MensagemChat,
  type SaidaModelo,
} from "../contratos";
import { ErroSaidaModelo, interpretarSaida } from "./prompt";

export class ErroDeepseek extends Error {
  constructor(
    mensagem: string,
    readonly status: number | null,
  ) {
    super(mensagem);
    this.name = "ErroDeepseek";
  }
}

export interface RespostaDeepseek {
  conteudo: string;
  modelo: string;
  tokens_entrada: number | null;
  tokens_saida: number | null;
}

export interface OpcoesDeepseek {
  fetch?: typeof fetch;
  timeoutMs?: number;
  maxTokens?: number;
  esperaMs?: number;
}

const dormir = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export async function chamarDeepseek(
  mensagens: MensagemChat[],
  config: ConfigDeepseek,
  opcoes: OpcoesDeepseek = {},
): Promise<RespostaDeepseek> {
  const fazerFetch = opcoes.fetch ?? fetch;
  const body = JSON.stringify({
    model: config.modelo,
    messages: mensagens,
    temperature: TEMPERATURA_MODELO,
    response_format: { type: "json_object" },
    // Sem "thinking": JSON curto não precisa de raciocínio e fica ~2x mais rápido.
    // "deepseek-chat" já é o modo sem raciocínio; o parâmetro mantém o mesmo
    // comportamento quando o alias for aposentado e DEEPSEEK_MODEL for "deepseek-flash".
    thinking: { type: "disabled" },
    max_tokens: opcoes.maxTokens ?? LIMITES.DEEPSEEK_MAX_TOKENS,
    stream: false,
  });

  let ultimoStatus: number | null = null;
  let resposta: Response | null = null;

  for (let tentativa = 0; tentativa < 2; tentativa++) {
    if (tentativa > 0) await dormir(opcoes.esperaMs ?? 800);
    try {
      const r = await fazerFetch(DEEPSEEK_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.chave}`,
        },
        body,
        signal: AbortSignal.timeout(opcoes.timeoutMs ?? LIMITES.DEEPSEEK_TIMEOUT_MS),
      });
      if (r.status === 429 || r.status >= 500) {
        ultimoStatus = r.status;
        resposta = null;
        continue;
      }
      resposta = r;
      break;
    } catch {
      ultimoStatus = null;
      resposta = null;
    }
  }

  if (!resposta) {
    throw new ErroDeepseek(
      ultimoStatus === null ? "DeepSeek indisponível (rede)" : `DeepSeek indisponível (status ${ultimoStatus})`,
      ultimoStatus,
    );
  }

  if (!resposta.ok) {
    let detalhe = "";
    try {
      const corpo = (await resposta.json()) as { error?: { message?: unknown } };
      if (typeof corpo?.error?.message === "string") detalhe = `: ${corpo.error.message.slice(0, 200)}`;
    } catch {
      // corpo ausente ou não-JSON: segue sem detalhe
    }
    throw new ErroDeepseek(
      `DeepSeek recusou a requisição (status ${resposta.status})${detalhe}`.replaceAll(config.chave, "[chave]"),
      resposta.status,
    );
  }

  let json: {
    choices?: Array<{ message?: { content?: unknown } }>;
    model?: unknown;
    usage?: { prompt_tokens?: unknown; completion_tokens?: unknown };
  };
  try {
    json = await resposta.json();
  } catch {
    throw new ErroDeepseek("DeepSeek devolveu uma resposta ilegível", resposta.status);
  }

  const conteudo = json.choices?.[0]?.message?.content;
  return {
    conteudo: typeof conteudo === "string" ? conteudo : "",
    modelo: typeof json.model === "string" ? json.model : config.modelo,
    tokens_entrada: typeof json.usage?.prompt_tokens === "number" ? json.usage.prompt_tokens : null,
    tokens_saida: typeof json.usage?.completion_tokens === "number" ? json.usage.completion_tokens : null,
  };
}

export async function gerarSaida(
  mensagens: MensagemChat[],
  config: ConfigDeepseek,
  opcoes: OpcoesDeepseek = {},
): Promise<{ saida: SaidaModelo; modelo: string }> {
  let r = await chamarDeepseek(mensagens, config, opcoes);
  try {
    return { saida: interpretarSaida(r.conteudo), modelo: r.modelo };
  } catch (e) {
    if (!(e instanceof ErroSaidaModelo)) throw e;
  }
  r = await chamarDeepseek(mensagens, config, opcoes);
  return { saida: interpretarSaida(r.conteudo), modelo: r.modelo };
}
