import Link from "next/link";
import { Bloco } from "@/components/ui/Bloco";
import { Icone } from "@/components/ui/Icone";
import estilos from "./PorDentro.module.css";

export interface BlocoDeOndeVeioProps {
  /** Trecho citado, exatamente como está no documento. */
  trecho: string;
  /** Ex.: "Regulamento · v2.0 · item 7.2". */
  origem: string;
  href: string;
  indice: number;
}

export function BlocoDeOndeVeio({ trecho, origem, href, indice }: BlocoDeOndeVeioProps) {
  return (
    <Bloco cor="papel" tamanho="xg" as="article" entrar indice={indice} className={estilos.cartao} aria-labelledby="bloco-fonte-titulo">
      <p className={`sobrelinha ${estilos.sobreFonte}`}>De onde veio</p>
      <h3 id="bloco-fonte-titulo" className="display display-3">
        Toda resposta <em>cita a fonte.</em>
      </h3>

      <figure className={estilos.citacao}>
        <blockquote>
          …<mark className={estilos.marca}>{trecho}</mark>.
        </blockquote>
        <figcaption className="mono">{origem}</figcaption>
      </figure>

      <Link href={href} transitionTypes={["nav-frente"]} className="ir ir-esticado">
        Abrir o documento <Icone nome="seta" tamanho={18} className={estilos.seta} />
      </Link>
    </Bloco>
  );
}
