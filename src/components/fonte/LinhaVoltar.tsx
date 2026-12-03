import Link from "next/link";
import { Icone } from "@/components/ui/Icone";
import estilos from "./LinhaVoltar.module.css";

/** Destino do "voltar": a conversa de origem (quando há `de`) ou o chat. */
function destinoVoltar(de: string | null): { href: string; rotulo: string } {
  return de
    ? { href: `/perguntar#resposta-${de}`, rotulo: "Voltar para a conversa" }
    : { href: "/perguntar", rotulo: "Perguntar à Lina" };
}

export function LinhaVoltar({ de }: { de: string | null }) {
  const { href, rotulo } = destinoVoltar(de);
  return (
    <p className={estilos.linha}>
      <Link href={href} transitionTypes={["nav-volta"]} className={estilos.link}>
        <Icone nome="seta-esquerda" tamanho={20} />
        <span>{rotulo}</span>
      </Link>
    </p>
  );
}

/** Barra fixa inferior (só em telas pequenas, só com `de`). */
export function BarraVoltarBase({ de }: { de: string }) {
  const { href, rotulo } = destinoVoltar(de);
  return (
    <nav className={estilos.barra} aria-label="Voltar">
      <Link href={href} transitionTypes={["nav-volta"]} className={estilos.link}>
        <Icone nome="seta-esquerda" tamanho={20} />
        <span>{rotulo}</span>
      </Link>
    </nav>
  );
}
