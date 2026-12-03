"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { MOLAS } from "@/lib/contratos";
import { ROTAS_MENU, rotaAtiva, tipoTransicao } from "@/lib/ui/navegacao";
import { Botao } from "@/components/ui/Botao";
import estilos from "./Sumario.module.css";

export function Sumario({ marca, onFechar }: { marca: ReactNode; onFechar: () => void }) {
  const pathname = usePathname();
  const ref = useRef<HTMLDialogElement | null>(null);
  const reduzir = useReducedMotion();
  const ativa = rotaAtiva(pathname);

  useEffect(() => {
    const dialogo = ref.current;
    if (dialogo && !dialogo.open) dialogo.showModal();
  }, []);

  return (
    <dialog ref={ref} className={estilos.dialogo} aria-label="Menu principal" onClose={onFechar}>
      <motion.div
        className={estilos.folha}
        initial={reduzir ? false : { y: "-100%" }}
        animate={{ y: 0 }}
        transition={MOLAS.suave}
      >
        <div className={`envelope ${estilos.conteudo}`}>
          <div className={estilos.topo}>
            {marca}
            <Botao variante="creme" tamanho="p" icone="x" onClick={() => ref.current?.close()}>
              Fechar
            </Botao>
          </div>

          <motion.ol
            className={estilos.lista}
            initial={reduzir ? false : "oculto"}
            animate="visivel"
            variants={{ visivel: { transition: { staggerChildren: 0.05, delayChildren: 0.12 } } }}
          >
            {ROTAS_MENU.map((rota) => {
              const aqui = ativa?.href === rota.href;
              return (
                <motion.li
                  key={rota.href}
                  variants={{ oculto: { opacity: 0, y: 12 }, visivel: { opacity: 1, y: 0 } }}
                  transition={MOLAS.entrada}
                >
                  <Link
                    href={rota.href}
                    className={estilos.entrada}
                    transitionTypes={[tipoTransicao(pathname, rota.href)]}
                    aria-current={aqui ? "page" : undefined}
                    onClick={() => ref.current?.close()}
                  >
                    <span className={`mono ${estilos.numero}`}>{rota.numero}</span>
                    <span className={estilos.textos}>
                      <span className={estilos.titulo}>
                        {rota.rotulo}
                        {rota.demo ? <span className={estilos.demo}>demo</span> : null}
                      </span>
                      <span className={estilos.descricao}>{rota.descricao}</span>
                      {aqui ? <span className={`mono ${estilos.aqui}`}>você está aqui</span> : null}
                    </span>
                    <span className={`seixo bolinha-dado cor-${rota.capitulo}`} aria-hidden="true" />
                  </Link>
                </motion.li>
              );
            })}
          </motion.ol>

          <p className={`mono ${estilos.rodape}`}>Dados fictícios · a Lina explica, não recomenda</p>
        </div>
      </motion.div>
    </dialog>
  );
}
