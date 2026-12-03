/** "0,3 s", "12 s". Menos de 50 ms vira "<0,1 s". */
export function formatarDuracao(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "";
  if (ms < 50) return "<0,1 s";
  const s = ms / 1000;
  if (s >= 10) return `${Math.round(s)} s`;
  return `${s.toFixed(1).replace(".", ",")} s`;
}
