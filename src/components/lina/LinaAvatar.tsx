import Image from "next/image";
import { POSES_LINA, type CorMassa } from "@/lib/contratos";
import estilos from "./LinaExtras.module.css";

/** Avatar redondo (seixo) com o rosto da Lina. Decorativo. */
export function LinaAvatar({ tamanho = 56, cor = "coral" }: { tamanho?: number; cor?: CorMassa }) {
  const rosto = POSES_LINA.rosto;
  const lado = Math.round(tamanho * 0.86);
  return (
    <span
      className={["peca", `cor-${cor}`, estilos.avatar].join(" ")}
      style={{ width: tamanho, height: tamanho }}
      aria-hidden="true"
    >
      <Image
        className={estilos.rosto}
        src={rosto.src}
        alt=""
        width={rosto.largura}
        height={rosto.altura}
        style={{ width: lado, height: lado }}
        draggable={false}
      />
    </span>
  );
}
