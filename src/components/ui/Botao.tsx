import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { Icone, type NomeIcone } from "./Icone";
import estilos from "./Botao.module.css";

type Variante = "coral" | "petroleo" | "creme" | "fantasma";

interface Comuns {
  variante?: Variante;
  tamanho?: "m" | "p" | "g";
  icone?: NomeIcone;
  iconeDepois?: boolean;
  larguraTotal?: boolean;
  className?: string;
  children: ReactNode;
}

type BotaoProps = Comuns &
  (
    | ({ href: string; transitionTypes?: string[]; prefetch?: boolean } & Omit<
        AnchorHTMLAttributes<HTMLAnchorElement>,
        "href" | "className" | "children"
      >)
    | ({ href?: undefined } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children">)
  );

export function Botao(props: BotaoProps) {
  const { variante = "coral", tamanho = "m", icone, iconeDepois, larguraTotal, className, children } = props;

  const classes = [
    estilos.botao,
    variante === "fantasma" ? estilos.fantasma : `peca cor-${variante}`,
    estilos[`t-${tamanho}`],
    larguraTotal ? estilos.total : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  const conteudo = (
    <>
      {icone && !iconeDepois ? <Icone nome={icone} tamanho={20} /> : null}
      <span>{children}</span>
      {icone && iconeDepois ? <Icone nome={icone} tamanho={20} /> : null}
    </>
  );

  if (props.href !== undefined) {
    const {
      variante: _v,
      tamanho: _t,
      icone: _i,
      iconeDepois: _id,
      larguraTotal: _l,
      className: _c,
      children: _ch,
      href,
      transitionTypes,
      prefetch,
      ...resto
    } = props;
    void [_v, _t, _i, _id, _l, _c, _ch];
    return (
      <Link href={href} transitionTypes={transitionTypes} prefetch={prefetch} className={classes} {...resto}>
        {conteudo}
      </Link>
    );
  }

  const {
    variante: _v,
    tamanho: _t,
    icone: _i,
    iconeDepois: _id,
    larguraTotal: _l,
    className: _c,
    children: _ch,
    href: _h,
    type,
    ...resto
  } = props;
  void [_v, _t, _i, _id, _l, _c, _ch, _h];
  return (
    <button type={type ?? "button"} className={classes} {...resto}>
      {conteudo}
    </button>
  );
}
