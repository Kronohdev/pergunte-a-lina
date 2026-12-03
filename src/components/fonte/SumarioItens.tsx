import { ancoraItem, type ItemParseado } from "@/lib/contratos";
import estilos from "./Listas.module.css";

export function SumarioItens({ itens, alvo }: { itens: ItemParseado[]; alvo: string | null }) {
  return (
    <nav aria-label="Itens do documento" className={estilos.bloco}>
      <h2 className={`sobrelinha ${estilos.titulo}`}>Itens</h2>
      <ul className={estilos.lista}>
        {itens.map((item) => {
          const atual = item.numero === alvo;
          return (
            <li key={item.numero}>
              <a
                href={`#${ancoraItem(item.numero)}`}
                className={`${estilos.link} ${atual ? estilos.atual : ""}`}
                aria-current={atual ? "location" : undefined}
              >
                {atual ? <span className={`peca cor-manteiga ${estilos.seixo}`} aria-hidden="true" /> : <span className={estilos.vazio} aria-hidden="true" />}
                <span>
                  <span className="mono">{item.numero}</span> {item.titulo}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
