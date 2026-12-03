import { NextResponse } from "next/server";
import type { StatusSaude } from "../../../lib/contratos";
import { lerConfigDeepseek, lerConfigSupabase } from "../../../lib/env";
import manifesto from "../../../../corpus/manifesto.json";

export const dynamic = "force-dynamic";

export function GET() {
  const corpo: StatusSaude = {
    ok: true,
    supabase: lerConfigSupabase() ? "configurado" : "ausente",
    deepseek: lerConfigDeepseek() ? "configurado" : "ausente",
    versao_base: manifesto.versao_base,
  };
  return NextResponse.json(corpo, { headers: { "Cache-Control": "no-store" } });
}
