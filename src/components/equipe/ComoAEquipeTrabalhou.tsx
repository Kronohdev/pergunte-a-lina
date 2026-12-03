import { EQUIPE_LINA, type PassoEquipe } from "@/lib/contratos";
import { BichinhoEquipe } from "./BichinhoEquipe";
import { formatarDuracao } from "./tempo";
import estilos from "./ComoAEquipeTrabalhou.module.css";

/** Linha recolhível "Como a equipe trabalhou": 5 bichinhos minúsculos; aberta, o tempo e o resultado de cada passo. */
export function ComoAEquipeTrabalhou({ equipe }: { equipe: PassoEquipe[] | undefined }) {
  if (!Array.isArray(equipe) || equipe.length === 0) return null;
  const total = equipe.reduce((soma, p) => soma + (p.duracao_ms || 0), 0);

  return (
    <details className={estilos.caixa}>
      <summary className={estilos.resumo}>
        <span className={estilos.titulo}>Como a equipe trabalhou</span>
        <span className={estilos.mini} aria-hidden="true">
          {EQUIPE_LINA.map((m) => {
            const p = equipe.find((x) => x.id === m.id);
            return <BichinhoEquipe key={m.id} membro={m} estado={p && !p.ok ? "falhou" : "feito"} tamanho={22} />;
          })}
        </span>
        <span className={estilos.total}>{formatarDuracao(total)}</span>
        <span className={estilos.seta} aria-hidden="true" />
      </summary>
      <ul className={estilos.lista}>
        {EQUIPE_LINA.map((m) => {
          const p = equipe.find((x) => x.id === m.id);
          if (!p) return null;
          return (
            <li key={m.id} className={estilos.item}>
              <BichinhoEquipe membro={m} estado={p.ok ? "feito" : "falhou"} tamanho={32} />
              <span className={estilos.texto}>
                <span className={estilos.nome}>
                  {m.nome}, {m.papel}
                  {m.usa_ia ? <span className={estilos.ia}>usa IA</span> : null}
                </span>
                <span className={estilos.detalhe} title={m.faz}>{p.detalhe ?? m.faz}</span>
              </span>
              <span className={estilos.tempo}>{formatarDuracao(p.duracao_ms)}</span>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
