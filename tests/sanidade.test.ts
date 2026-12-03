import { describe, expect, it } from "vitest";
import { ACOES, POSES_LINA } from "@/lib/contratos";

describe("sanidade", () => {
  it("ACOES tem 3 itens", () => {
    expect(ACOES).toHaveLength(3);
  });

  it("POSES_LINA tem 10 poses com src em /lina/*.webp", () => {
    const poses = Object.values(POSES_LINA);
    expect(Object.keys(POSES_LINA)).toHaveLength(10);
    for (const pose of poses) {
      expect(pose.src.startsWith("/lina/")).toBe(true);
      expect(pose.src.endsWith(".webp")).toBe(true);
    }
  });
});
