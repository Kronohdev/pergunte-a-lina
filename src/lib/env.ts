import {
  MODELO_DEEPSEEK_PADRAO,
  VARIAVEIS_AMBIENTE,
  type ConfigDeepseek,
  type ConfigSupabase,
} from "./contratos";

type Ambiente = Record<string, string | undefined>;

/** Valor sem espaços nas pontas; vazio conta como ausente. */
function ler(env: Ambiente, nome: string): string | null {
  const valor = env[nome]?.trim();
  return valor ? valor : null;
}

function urlValida(url: string): boolean {
  return (
    url.startsWith("https://") ||
    url.startsWith("http://localhost") ||
    url.startsWith("http://127.0.0.1")
  );
}

export function lerConfigSupabase(env: Ambiente = process.env): ConfigSupabase | null {
  const url = ler(env, VARIAVEIS_AMBIENTE.SUPABASE_URL);
  const chaveServico = ler(env, VARIAVEIS_AMBIENTE.SUPABASE_SERVICE_ROLE_KEY);
  if (!url || !chaveServico || !urlValida(url)) return null;
  return { url, chaveServico };
}

export function lerConfigDeepseek(env: Ambiente = process.env): ConfigDeepseek | null {
  const chave = ler(env, VARIAVEIS_AMBIENTE.DEEPSEEK_API_KEY);
  if (!chave) return null;
  const modelo = ler(env, VARIAVEIS_AMBIENTE.DEEPSEEK_MODEL) ?? MODELO_DEEPSEEK_PADRAO;
  return { chave, modelo };
}
