import { PARAM_ASSESSOR_DEMO } from "@/lib/contratos";

/** Provisório: modo assessor ativo com ?demo=1. A próxima etapa troca por cookie, só aqui. */
export function modoDemoAtivo(sp: Record<string, string | string[] | undefined>): boolean {
  return sp[PARAM_ASSESSOR_DEMO] === "1";
}
