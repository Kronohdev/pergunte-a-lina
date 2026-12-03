const CAMINHOS = {
  enviar: "M12 19V5M5 12l7-7 7 7",
  calendario:
    "M7 3v4M17 3v4M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z",
  check: "M5 12.5l4.5 4.5L19 7.5",
  documento: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4",
  pessoa: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  escudo: "M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6zM9 12l2 2 4-4",
  alerta: "M12 4l9 16H3zM12 10v4M12 17.5v.01",
  x: "M6 6l12 12M18 6L6 18",
  "seta-esquerda": "M19 12H5M11 6l-6 6 6 6",
  menu: "M4 7h16M4 12h16M4 17h16",
  lupa: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  relogio: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  play: "M8 5v14l11-7z",
  copiar: "M9 9h10v10H9zM5 15V5h10",
  externo: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8v.01",
  cadeado: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  filtro: "M4 5h16l-6 7v6l-4 2v-8z",
  recarregar: "M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4",
  sair: "M10 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M15 8l4 4-4 4M19 12H10",
  balao: "M4 5h16v11H9l-5 4z",
  aneis:
    "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
  prancheta: "M9 4h6v3H9zM7 5H5v16h14V5h-2M8.5 12h7M8.5 16h5",
  seta: "M5 12h14M13 6l6 6-6 6",
  "seta-baixo": "M6 9l6 6 6-6",
  "escudo-x": "M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6zM8 8l8 8",
  "linha-tempo": "M3 12h18M7 8v8M12 6v12M17 9v6",
  "escudo-cheio": "M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z",
} as const;

export type NomeIcone = keyof typeof CAMINHOS;

export function Icone({
  nome,
  tamanho = 24,
  className,
}: {
  nome: NomeIcone;
  tamanho?: number;
  className?: string;
}) {
  const cheio = nome === "play";
  const escudoCheio = nome === "escudo-cheio";
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamanho}
      height={tamanho}
      fill={cheio ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {escudoCheio ? (
        <>
          <path d={CAMINHOS[nome]} fill="currentColor" />
          <path d="M8.5 12.5l2.5 2.5 4.5-5" stroke="#fff" fill="none" />
        </>
      ) : (
        <path d={CAMINHOS[nome]} />
      )}
    </svg>
  );
}
