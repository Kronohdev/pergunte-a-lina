import type { Metadata, Viewport } from "next";
import { Fraunces, Atkinson_Hyperlegible_Next, Atkinson_Hyperlegible_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { ProvedorMovimento } from "@/components/ProvedorMovimento";
import { FaixaFicticio } from "@/components/moldura/FaixaFicticio";
import { Cabecalho } from "@/components/moldura/Cabecalho";
import { Rodape } from "@/components/moldura/Rodape";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz", "SOFT", "WONK"],
  variable: "--fonte-display-next",
  display: "swap",
});

const texto = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--fonte-texto-next",
  display: "swap",
});

const mono = Atkinson_Hyperlegible_Mono({
  subsets: ["latin"],
  variable: "--fonte-mono-next",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: { default: "Pergunte à Lina", template: "%s · Pergunte à Lina" },
  description:
    "Tire dúvidas sobre as regras de uma estrutura de investimento FICTÍCIA, em português simples e com a fonte de cada resposta.",
};

export const viewport: Viewport = {
  themeColor: "#FFF6E3",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${display.variable} ${texto.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <body>
        <a className="pular" href="#conteudo">
          Pular para o conteúdo
        </a>
        <FaixaFicticio />
        <ProvedorMovimento>
          <Cabecalho />
          {children}
          <Rodape />
        </ProvedorMovimento>
      </body>
    </html>
  );
}
