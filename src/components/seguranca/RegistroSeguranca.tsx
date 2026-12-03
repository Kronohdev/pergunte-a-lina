import { Bloco } from "@/components/ui/Bloco";
import type { LinhaRegistro } from "@/components/assessor/dadosDemo";
import estilos from "./Seguranca.module.css";

const CLASSE_TIPO: Record<LinhaRegistro["tipo"], string> = {
  injeção: estilos.tipoInjecao,
  limite: estilos.tipoLimite,
  varredura: estilos.tipoInjecao,
  normal: estilos.tipoNormal,
};

export function RegistroSeguranca({ linhas }: { linhas: LinhaRegistro[] }) {
  return (
    <Bloco cor="noite" as="section" aria-labelledby="titulo-registro" entrar indice={2}>
      <h2 id="titulo-registro" className={`display display-3 ${estilos.tituloEscuro}`}>
        Registro
      </h2>
      <div className={estilos.tabelaCaixa}>
        <table className={estilos.tabela} role="table">
          <caption className="visualmente-oculto">
            Últimos {linhas.length} eventos de segurança (dados de demonstração)
          </caption>
          <thead role="rowgroup">
            <tr role="row">
              <th scope="col" role="columnheader">hora</th>
              <th scope="col" role="columnheader">tipo</th>
              <th scope="col" role="columnheader">origem</th>
              <th scope="col" role="columnheader">ação</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {linhas.map((l, i) => (
              <tr key={i} role="row">
                <td role="cell">{l.hora}</td>
                <td role="cell" className={CLASSE_TIPO[l.tipo]}>{l.tipo}</td>
                <td role="cell">{l.origem}</td>
                <td role="cell">{l.acao}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Bloco>
  );
}
