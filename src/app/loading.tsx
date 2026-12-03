import Image from "next/image";
import { POSES_LINA } from "@/lib/contratos";
import estilos from "./sistema.module.css";

export default function Carregando() {
  return (
    <div className={estilos.carregando}>
      <span className={`peca cor-coral ${estilos.avatar}`}>
        <Image
          src={POSES_LINA.rosto.src}
          alt=""
          width={POSES_LINA.rosto.largura}
          height={POSES_LINA.rosto.altura}
          className={estilos.rosto}
        />
      </span>
      <div className={estilos.bolinhas} aria-hidden="true">
        <span className={estilos.bolinha} />
        <span className={estilos.bolinha} />
        <span className={estilos.bolinha} />
      </div>
      <span className="visualmente-oculto" role="status">
        Carregando
      </span>
    </div>
  );
}
