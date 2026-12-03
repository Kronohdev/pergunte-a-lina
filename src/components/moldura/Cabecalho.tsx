"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { MOLAS, POSES_LINA } from "@/lib/contratos";
import { ROTAS_MENU, rotaAtiva, tipoTransicao } from "@/lib/ui/navegacao";
import { Botao } from "@/components/ui/Botao";
import { Sumario } from "./Sumario";
import estilos from "./Cabecalho.module.css";

export function Cabecalho() {
  const pathname = usePathname();
  const sentinela = useRef<HTMLDivElement | null>(null);
  const botaoMenu = useRef<HTMLSpanElement | null>(null);
  const [rolado, setRolado] = useState(false);
  // O Sumário fica aberto só na rota em que foi aberto: ao navegar, fecha sozinho.
  const [abertoEm, setAbertoEm] = useState<string | null>(null);
  const [caminhoAnterior, setCaminhoAnterior] = useState(pathname);
  if (caminhoAnterior !== pathname) {
    setCaminhoAnterior(pathname);
    setAbertoEm(null);
  }
  const aberto = abertoEm === pathname;
  const ativa = rotaAtiva(pathname);

  useEffect(() => {
    const alvo = sentinela.current;
    if (!alvo || typeof IntersectionObserver === "undefined") return;
    const observador = new IntersectionObserver(([entrada]) => setRolado(!entrada.isIntersecting), {
      rootMargin: "-8px 0px 0px 0px",
    });
    observador.observe(alvo);
    return () => observador.disconnect();
  }, []);

  function fechar() {
    setAbertoEm(null);
    botaoMenu.current?.querySelector("button")?.focus();
  }

  const marca = (
    <Link href="/" className={estilos.marca} transitionTypes={[tipoTransicao(pathname, "/")]}>
      <span className={`peca cor-coral ${estilos.avatar}`}>
        <Image
          src={POSES_LINA.rosto.src}
          alt=""
          width={POSES_LINA.rosto.largura}
          height={POSES_LINA.rosto.altura}
          className={estilos.rosto}
        />
      </span>
      <span className={estilos.nome}>Pergunte à Lina</span>
    </Link>
  );

  const naPerguntar = pathname === "/perguntar" || pathname.startsWith("/perguntar/");
  const naCapa = pathname === "/";

  return (
    <>
      <div ref={sentinela} className={estilos.sentinela} aria-hidden="true" />
      <header
        className={`${estilos.cabecalho} ${rolado ? estilos.rolado : ""}`}
        style={{ viewTransitionName: "cabecalho" }}
      >
        <div className={`envelope ${estilos.linha}`}>
          {marca}

          <nav className={estilos.nav} aria-label="Principal">
            {ROTAS_MENU.map((rota) => {
              const ativo = ativa?.href === rota.href;
              return (
                <Link
                  key={rota.href}
                  href={rota.href}
                  className={estilos.link}
                  transitionTypes={[tipoTransicao(pathname, rota.href)]}
                  aria-current={ativo ? "page" : undefined}
                >
                  {ativo ? (
                    <motion.span
                      layoutId="nav-ativo"
                      className={`peca cor-${rota.capitulo} ${estilos.pilula}`}
                      transition={MOLAS.suave}
                    />
                  ) : null}
                  <span className={estilos.rotulo}>
                    {rota.rotulo}
                    {rota.demo ? <span className={estilos.demo}>demo</span> : null}
                  </span>
                </Link>
              );
            })}
          </nav>

          <div className={estilos.acoes}>
            {naPerguntar ? null : (
              <span className={naCapa ? estilos.soDesktop : estilos.perguntar}>
                <Botao
                  href="/perguntar"
                  tamanho="p"
                  icone="balao"
                  transitionTypes={[tipoTransicao(pathname, "/perguntar")]}
                >
                  Perguntar
                </Botao>
              </span>
            )}
            <span ref={botaoMenu} className={estilos.soCelular}>
              <Botao
                variante="creme"
                tamanho="p"
                icone="menu"
                aria-haspopup="dialog"
                aria-expanded={aberto}
                onClick={() => setAbertoEm(pathname)}
              >
                Menu
              </Botao>
            </span>
          </div>
        </div>
      </header>
      {aberto ? <Sumario marca={marca} onFechar={fechar} /> : null}
    </>
  );
}
