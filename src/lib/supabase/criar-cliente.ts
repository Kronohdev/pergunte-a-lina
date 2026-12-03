import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ConfigSupabase } from "../contratos";

export function criarClienteSupabase(config: ConfigSupabase): SupabaseClient {
  return createClient(config.url, config.chaveServico, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
