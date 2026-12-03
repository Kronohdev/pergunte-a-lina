import Link from "next/link";
import { Botao } from "@/components/ui/Botao";
import { ROTA_FILA_DEMO, ROTA_SEGURANCA_DEMO } from "./rotas";
import estilos from "./Assessor.module.css";

export function SubBarraAssessor({ ativa }: { ativa: "fila" | "seguranca" }) {
  return (
    <div className={`papel ${estilos.subBarra}`}>
      <nav aria-label="Área do assessor" className={estilos.abasLinks}>
        <Link
          href={ROTA_FILA_DEMO}
          className={estilos.abaLink}
          aria-current={ativa === "fila" ? "page" : undefined}
          transitionTypes={[ativa === "fila" ? "nav-lado" : "nav-volta"]}
        >
          Fila
        </Link>
        <Link
          href={ROTA_SEGURANCA_DEMO}
          className={estilos.abaLink}
          aria-current={ativa === "seguranca" ? "page" : undefined}
          transitionTypes={[ativa === "seguranca" ? "nav-lado" : "nav-frente"]}
        >
          Segurança
        </Link>
      </nav>
      <span className={`peca cor-lilas ${estilos.selo}`}>Demo</span>
      <Botao href="/assessor" variante="fantasma" tamanho="p" icone="sair" transitionTypes={["nav-volta"]}>
        Sair
      </Botao>
    </div>
  );
}
