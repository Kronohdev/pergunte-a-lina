import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MENSAGENS } from "../contratos";
import { lerConfigSupabase } from "../env";
import { criarClienteSupabase } from "./criar-cliente";

export class ErroConfiguracao extends Error {
  readonly codigo = "configuracao_ausente" as const;
}

let cliente: SupabaseClient | null = null;

export function supabaseConfigurado(): boolean {
  return cliente !== null || lerConfigSupabase() !== null;
}

export function obterSupabase(): SupabaseClient {
  if (cliente) return cliente;
  const config = lerConfigSupabase();
  if (!config) throw new ErroConfiguracao(MENSAGENS.SUPABASE_AUSENTE);
  cliente = criarClienteSupabase(config);
  return cliente;
}
