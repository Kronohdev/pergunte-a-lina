const CAMINHOS = {
  microfone: "M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zM6 11.5a6 6 0 0 0 12 0M12 17.5V21",
  ouvir: "M4 10v4h4l5 4V6l-5 4zM16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11",
  parar: "M7 7h10v10H7z",
  simples: "M5 8h14M5 12h9M5 16h5",
  detalhado: "M5 6h14M5 10h14M5 14h14M5 18h9",
  calendario: "M7 3v4M17 3v4M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8 13l2 2 4-4",
  recibo: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  mais: "M6 12v.01M12 12v.01M18 12v.01",
  curtir: "M7 11v9H4v-9zM7 11l4-7a2 2 0 0 1 2 2v4h5.5a1.5 1.5 0 0 1 1.5 1.8l-1.2 6A2 2 0 0 1 17 20H7",
  voltar: "M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3",
  copiar: "M9 9h10v10H9zM5 15V5h10",
  baixar: "M12 4v11M7 11l5 5 5-5M5 20h14",
  x: "M6 6l12 12M18 6L6 18",
} as const;

export type NomeIconeOpcao = keyof typeof CAMINHOS;

export function IconeOpcao({ nome, tamanho = 20, girar }: { nome: NomeIconeOpcao; tamanho?: number; girar?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamanho}
      height={tamanho}
      fill={nome === "parar" ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      style={girar ? { transform: "rotate(180deg) scaleX(-1)" } : undefined}
    >
      <path d={CAMINHOS[nome]} />
    </svg>
  );
}
