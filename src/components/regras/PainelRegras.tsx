"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { Bloco } from "@/components/ui/Bloco";
import { Botao } from "@/components/ui/Botao";
import { TrilhoVersoes, type RaiaTrilho } from "@/components/ui/TrilhoVersoes";
import {
  ATALHOS_DATA,
  LIMITES,
  dataPorExtenso,
  dataReferenciaValida,
  formatarDataBR,
  type DataISO,
} from "@/lib/contratos";
import { ListaFamilias } from "./ListaFamilias";
import type { FamiliaRegras } from "./tipos";
import estilos from "./PainelRegras.module.css";

const INICIO_ESCALA = "2026-01-01";
const FIM_ESCALA = "2027-03-31";
const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"] as const;

/** 1º dia de cada mês no eixo, com rótulo mono "jan/26". */
const MARCAS_MENSAIS = (() => {
  const marcas: { data: DataISO; rotulo: string }[] = [];
  for (let a = 2026, m = 1; `${a}-${String(m).padStart(2, "0")}-01` <= FIM_ESCALA; ) {
    const data = `${a}-${String(m).padStart(2, "0")}-01`;
    marcas.push({ data, rotulo: `${MESES_CURTOS[m - 1]}/${String(a).slice(2)}` });
    m += 1;
    if (m > 12) {
      m = 1;
      a += 1;
    }
  }
  return marcas;
})();

// Alturas do TrilhoVersoes (modo não compacto): cabeça do eixo = seixo (34) + 10; raia = 52.
const CABECA_TRILHO = 44;
const ALTURA_RAIA = 52;

export function PainelRegras({
  familias,
  dataInicial,
  hoje,
  familiaDestacada,
  children,
}: {
  familias: FamiliaRegras[];
  dataInicial: DataISO;
  hoje: DataISO;
  familiaDestacada: string | null;
  children: ReactNode;
}) {
  const [data, setData] = useState<DataISO>(dataInicial);
  const [anuncio, setAnuncio] = useState("");
  const reduzir = useReducedMotion() ?? false;
  const raiaRef = useRef<HTMLDivElement>(null);
  const cartaoRef = useRef<HTMLElement>(null);

  // Anuncia a data 400 ms depois da última mudança (leitor de tela).
  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    const t = setTimeout(() => setAnuncio(`Regras de ${dataPorExtenso(data)}`), 400);
    return () => clearTimeout(t);
  }, [data]);

  // Raia/cartão destacado: rola até a vista ao montar (o que estiver visível no tamanho atual).
  useEffect(() => {
    if (!familiaDestacada) return;
    const t = setTimeout(() => {
      const alvo = [raiaRef.current, cartaoRef.current].find((el) => el && el.offsetParent !== null);
      alvo?.scrollIntoView({ block: "center", behavior: reduzir ? "auto" : "smooth" });
    }, 300);
    return () => clearTimeout(t);
  }, [familiaDestacada, reduzir]);

  const indiceDestacada = familiaDestacada ? familias.findIndex((f) => f.familia === familiaDestacada) : -1;

  const raias: RaiaTrilho[] = familias.map((f) => ({
    id: f.familia,
    rotulo: f.rotulo,
    versoes: f.versoes.map((v) => ({
      id: v.id,
      rotulo: `v${v.versao}`,
      inicio: v.vigencia_inicio,
      fim: v.vigencia_fim,
      href: `/fonte/${encodeURIComponent(v.id)}?data=${data}`,
    })),
  }));

  const escolher = (nova: string) => {
    if (dataReferenciaValida(nova)) setData(nova);
  };

  const hrefPerguntar = data === hoje ? "/perguntar" : `/perguntar?data=${data}`;

  return (
    <div className={`envelope ${estilos.painel}`}>
      <div className={estilos.seletor}>
        <label className={estilos.campo}>
          <span className={estilos.rotuloCampo}>Regras de</span>
          <input
            className={estilos.data}
            type="date"
            value={data}
            min={LIMITES.DATA_MIN}
            max={LIMITES.DATA_MAX}
            onChange={(e) => escolher(e.target.value)}
          />
        </label>
        <div className={estilos.atalhos} role="group" aria-label="Datas de exemplo">
          {ATALHOS_DATA.map((a) => {
            const alvo = a.data ?? hoje;
            const ativo = data === alvo;
            return (
              <button
                key={a.id}
                type="button"
                className={`${estilos.atalho} ${ativo ? estilos.atalhoAtivo : ""}`}
                aria-pressed={ativo}
                onClick={() => setData(alvo)}
              >
                {a.rotulo}
              </button>
            );
          })}
        </div>
      </div>

      <div className={estilos.trilhoLg}>
        <Bloco cor="papel" tamanho="faixa">
          <h2 className={`display display-3 ${estilos.tituloTrilho}`}>Linha do tempo</h2>
          <div className={estilos.trilhoCaixa}>
            <TrilhoVersoes
              raias={raias}
              inicioEscala={INICIO_ESCALA}
              fimEscala={FIM_ESCALA}
              data={data}
              onMudarData={setData}
              marcas={MARCAS_MENSAIS}
            />
            {indiceDestacada >= 0 ? (
              <div
                ref={raiaRef}
                className={estilos.raiaDestaque}
                style={{ top: CABECA_TRILHO + indiceDestacada * ALTURA_RAIA, height: ALTURA_RAIA }}
                aria-hidden="true"
              />
            ) : null}
          </div>
        </Bloco>
      </div>

      <div className={estilos.listaBase}>
        <ListaFamilias
          familias={familias}
          data={data}
          familiaDestacada={familiaDestacada}
          destaqueRef={cartaoRef}
        />
      </div>

      {children}

      <div className="bento">
        <Bloco cor="manteiga" tamanho="g">
          <h2 className={estilos.pergunteTitulo}>Pergunte com as regras de {formatarDataBR(data)}</h2>
          <div>
            <Botao href={hrefPerguntar} icone="balao" transitionTypes={["nav-lado"]}>
              Perguntar à Lina
            </Botao>
          </div>
        </Bloco>
      </div>

      <p className="visualmente-oculto" role="status" aria-live="polite">
        {anuncio}
      </p>
    </div>
  );
}
