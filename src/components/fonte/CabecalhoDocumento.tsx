import { Carimbo } from "@/components/ui/Carimbo";
import {
  formatarDataBR,
  tituloSemFicticio,
  type DataISO,
  type DocumentoManifesto,
  type OrigemDocumento,
  type SituacaoVersao,
} from "@/lib/contratos";
import estilos from "./CabecalhoDocumento.module.css";

const ROTULO: Record<SituacaoVersao, string> = {
  vigente: "Vigente",
  antiga: "Substituída",
  futura: "Ainda não vale",
};

export function CabecalhoDocumento({
  documento,
  situacao,
  data,
}: {
  documento: DocumentoManifesto & { origem: OrigemDocumento };
  situacao: SituacaoVersao;
  data: DataISO;
}) {
  const faq = documento.origem === "faq_promovida";
  const vigencia = documento.vigencia_fim
    ? `${formatarDataBR(documento.vigencia_inicio)} a ${formatarDataBR(documento.vigencia_fim)}`
    : `desde ${formatarDataBR(documento.vigencia_inicio)}`;

  const classePilula =
    situacao === "vigente"
      ? `peca cor-menta ${estilos.pilula}`
      : situacao === "antiga"
        ? `${estilos.pilula} ${estilos.antiga}`
        : `${estilos.pilula} ${estilos.futura}`;

  return (
    <header className={estilos.cabecalho}>
      <h1 className={`display display-1 ${estilos.titulo}`}>
        {tituloSemFicticio(documento.titulo)}, <em>versão {documento.versao}</em>
      </h1>
      <p className={estilos.situacao}>
        <span className={classePilula}>{ROTULO[situacao]}</span>
        <span className="mono">
          {vigencia} · em {formatarDataBR(data)}
        </span>
        {faq ? <Carimbo tipo="pessoa">Aprovada por uma pessoa</Carimbo> : null}
      </p>
    </header>
  );
}
