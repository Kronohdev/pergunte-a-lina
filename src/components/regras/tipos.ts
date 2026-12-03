import type { DocumentoManifesto } from "@/lib/contratos";

/** Uma família de documentos (todas as versões, em ordem de vigência). */
export interface FamiliaRegras {
  familia: string;
  /** Nome curto para mostrar (NOMES_CURTOS_FAMILIA ou o título sem " — FICTÍCIO"). */
  rotulo: string;
  versoes: DocumentoManifesto[];
}
