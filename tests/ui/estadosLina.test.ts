import { describe, expect, it } from "vitest";
import { ESTADOS_LINA } from "@/lib/contratos";
import { CONFIG_ESTADOS, poseDoEstado } from "@/components/lina/estadosLina";

describe("CONFIG_ESTADOS", () => {
  it("todo estado tem entrada", () => {
    for (const e of ESTADOS_LINA) expect(CONFIG_ESTADOS[e], e).toBeDefined();
  });

  it("nenhuma legenda usa palavras proibidas", () => {
    const proibidas = [
      "recomendo", "aconselho", "sugiro investir", "vale a pena", "melhor opção", "oportunidade",
      "garantido", "garantia de retorno", "rentabilidade", "lucro", "sem risco", "imperdível",
    ];
    for (const e of ESTADOS_LINA) {
      const legenda = (CONFIG_ESTADOS[e].legenda ?? "").replace("não digo se vale a pena investir", "").toLowerCase();
      for (const p of proibidas) expect(legenda, `${e}: ${p}`).not.toContain(p);
    }
  });
});

describe("poseDoEstado", () => {
  it("mantém a pose atual quando o estado não define pose", () => {
    expect(poseDoEstado("ouvindo", "explicando")).toBe("explicando");
  });
  it("respondido usa a pose da resposta", () => {
    expect(poseDoEstado("respondido", "ola", "cofrinho")).toBe("cofrinho");
  });
  it("recusado cruza os braços", () => {
    expect(poseDoEstado("recusado", "ola")).toBe("bracos-cruzados");
  });
});
