import estilos from "./FaixaFicticio.module.css";

export function FaixaFicticio() {
  return (
    <div className={estilos.faixa}>
      <b>DADOS FICTÍCIOS</b>
      <span className={estilos.meio}> · estrutura de investimento de demonstração</span>
      {" · a Lina explica, não recomenda investimentos"}
    </div>
  );
}
