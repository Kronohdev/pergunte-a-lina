# 05 · Fundação visual "massinha clara" e página inicial provisória
> **Substituída** pelas specs 14 e 15 (direção visual v2, docs/design/direcao-visual-v2.md). Mantida só como histórico.

Agente: dev-frontend
Depende de: 01 (projeto), 03 (imagens da Lina)
Arquivos (só estes podem ser criados ou alterados):
- src/styles/tokens.css
- src/app/globals.css
- src/app/layout.tsx (substitui o temporário da spec 01)
- src/app/page.tsx (substitui o temporário da spec 01)
- src/app/page.module.css
- src/components/ProvedorMovimento.tsx
- src/components/lina/Lina.tsx
- src/components/lina/Lina.module.css
- src/lib/ui/movimento.ts

## Objetivo
Existem os design tokens da direção "massinha clara" (paleta da Lina), um componente `<Lina pose>` reutilizável e animado com Framer Motion, e uma página inicial provisória bonita e simples com a Lina acenando. É só a fundação: landing completa, chat e painéis são de outras etapas.

## Contexto necessário
- Direção visual em `docs/decisoes.md` (seção "Identidade e design") e no seu arquivo de agente.
- Poses e dimensões: `POSES_LINA`, `PoseLina` em `src/lib/contratos.ts` (imagens em `public/lina/*.webp`, geradas pela spec 03).
- Framer Motion = pacote `motion` (já instalado). Importe de `"motion/react"`: `motion`, `MotionConfig`, `useReducedMotion`. Todo arquivo que usa `motion/react` começa com `"use client";`.
- `next.config.ts` já tem `images.unoptimized: true`; use `next/image` normalmente (com `width`/`height` de `POSES_LINA`).
- **Sem Tailwind e sem bibliotecas novas.** CSS puro: variáveis em `tokens.css`, estilos globais em `globals.css`, componentes com CSS Modules.
- **Fontes:** por enquanto só pilhas do sistema (nada de `next/font/google` nesta etapa; a escolha de fonte web fica para a etapa de design, por causa da conferência de licença).
- Ícone do site: `src/app/icon.png` já existe (spec 03). Não crie favicon.

## Contrato

### `src/styles/tokens.css` (valores exatos)
```css
:root {
  /* Paleta da Lina (amostrada das poses do kit) */
  --cor-petroleo-900: #163f42;
  --cor-petroleo-700: #1f5a5e;
  --cor-petroleo-500: #2f7478;
  --cor-petroleo-100: #d3e6e4;
  --cor-laranja-700: #a8482c;
  --cor-laranja-500: #d8622f;
  --cor-laranja-100: #f8d9c8;
  --cor-marrom-900: #3a2416;
  --cor-marrom-700: #5c3a22;
  --cor-bege-50: #fff9f1;
  --cor-bege-100: #f8eee1;
  --cor-bege-200: #efdfcb;
  --cor-bege-300: #e2c9ae;
  --cor-pele: #d8b89c;

  /* Semânticos (use estes nos componentes) */
  --cor-fundo: var(--cor-bege-100);
  --cor-superficie: var(--cor-bege-50);
  --cor-superficie-elevada: #ffffff;
  --cor-texto: var(--cor-marrom-900);
  --cor-texto-suave: var(--cor-marrom-700);
  --cor-primaria: var(--cor-petroleo-700);
  --cor-primaria-hover: var(--cor-petroleo-900);
  --cor-primaria-contraste: #ffffff;
  --cor-destaque: var(--cor-laranja-500);      /* só decoração ou texto grande */
  --cor-destaque-texto: var(--cor-laranja-700); /* texto pequeno sobre fundo claro (AA) */
  --cor-borda: var(--cor-bege-300);
  --cor-foco: var(--cor-laranja-500);
  --cor-sucesso: #2f6b3f;
  --cor-alerta: #8a5a12;
  --cor-erro: #a3322a;

  /* Forma */
  --raio-p: 12px;
  --raio-m: 20px;
  --raio-g: 32px;
  --raio-pilula: 999px;
  --raio-bolha: 28px 28px 28px 8px;
  --raio-blob: 42% 58% 63% 37% / 41% 44% 56% 59%;

  /* Sombras "massinha": volume macio + brilho interno */
  --sombra-suave: 0 8px 24px rgba(58, 36, 22, 0.08);
  --sombra-massinha: 0 6px 0 rgba(58, 36, 22, 0.08), 0 14px 28px rgba(58, 36, 22, 0.1),
    inset 0 -4px 0 rgba(58, 36, 22, 0.06), inset 0 3px 0 rgba(255, 255, 255, 0.7);
  --sombra-massinha-pressionada: 0 2px 0 rgba(58, 36, 22, 0.08), 0 6px 14px rgba(58, 36, 22, 0.1),
    inset 0 -2px 0 rgba(58, 36, 22, 0.06), inset 0 2px 0 rgba(255, 255, 255, 0.6);

  /* Espaço */
  --esp-1: 4px; --esp-2: 8px; --esp-3: 12px; --esp-4: 16px;
  --esp-5: 24px; --esp-6: 32px; --esp-7: 48px; --esp-8: 64px;

  /* Tipografia (pilhas do sistema por enquanto) */
  --fonte-texto: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --fonte-titulo: ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", system-ui, -apple-system, "Segoe UI", sans-serif;
  --texto-p: 0.875rem;
  --texto-m: 1rem;
  --texto-g: 1.125rem;
  --titulo-m: 1.5rem;
  --titulo-g: clamp(2rem, 7vw, 3.25rem);
  --altura-linha: 1.55;

  /* Movimento (transições CSS; molas JS ficam em src/lib/ui/movimento.ts) */
  --transicao-rapida: 160ms cubic-bezier(0.34, 1.56, 0.64, 1);
  --transicao-suave: 280ms cubic-bezier(0.22, 1, 0.36, 1);

  /* Largura útil */
  --largura-conteudo: 1080px;
}
```

### `src/lib/ui/movimento.ts`
```ts
import type { Transition } from "motion/react";
export const MOLAS: { entrada: Transition; suave: Transition; elastica: Transition };
```
Valores: `entrada = { type: "spring", stiffness: 260, damping: 20 }`, `suave = { type: "spring", stiffness: 140, damping: 18 }`, `elastica = { type: "spring", stiffness: 400, damping: 12 }`. (Este arquivo não usa hooks; não precisa de `"use client"`.)

### `src/components/ProvedorMovimento.tsx`
`"use client"`; exporta `ProvedorMovimento({ children })` que envolve com `<MotionConfig reducedMotion="user">`.

### `src/components/lina/Lina.tsx`
```ts
"use client";
export type AnimacaoLina = "nenhuma" | "flutuar" | "acenar";
export interface LinaProps {
  pose: PoseLina;
  /** Altura em px na tela (a largura sai da proporção de POSES_LINA). Padrão 240. */
  altura?: number;
  animacao?: AnimacaoLina;   // padrão "flutuar"
  prioridade?: boolean;      // repassa para next/image `priority`; padrão false
  className?: string;
}
export function Lina(props: LinaProps); // sem anotar o tipo de retorno (no React 19 o namespace global JSX não existe)
```
Comportamento:
1. Lê `POSES_LINA[pose]`; largura na tela = `Math.round(altura * info.largura / info.altura)`.
2. Renderiza `next/image` com `src`, `alt`, `width`/`height` de `POSES_LINA` (dimensões intrínsecas) e `style={{ width: <largura na tela>, height: <altura> }}`; `draggable={false}`.
3. Animação de entrada (sempre que `animacao !== "nenhuma"`): `initial={{ opacity: 0, y: 24, scale: 0.92 }}`, `animate={{ opacity: 1, y: 0, scale: 1 }}`, `transition={MOLAS.entrada}`.
4. `"flutuar"`: depois da entrada, um `motion.div` interno faz `y: [0, -8, 0]` em loop (`duration: 4`, `ease: "easeInOut"`, `repeat: Infinity`).
5. `"acenar"`: igual a flutuar e, além disso, um balanço leve `rotate: [0, -2.5, 2, 0]` com `transformOrigin: "50% 100%"` (`duration: 2.4`, `repeat: Infinity`, `repeatDelay: 1.2`).
6. Se `useReducedMotion()` for `true`: sem loops e sem deslocamento na entrada (só `opacity` 0 → 1).
7. Wrapper com `className` de `Lina.module.css` (`display: inline-block; line-height: 0;`) + `className` recebido. Sombra no chão: pseudo-elemento elíptico sob a Lina com `background: radial-gradient(closest-side, rgba(58,36,22,.18), transparent)`, altura ~6% da imagem.
8. Troca de pose: envolva a imagem em `AnimatePresence mode="wait"` com `key={pose}` (sai com `opacity: 0, scale: 0.96`; entra com a mola de entrada). As etapas seguintes vão trocar de pose por estado.

### `src/app/layout.tsx`
- Importa `./globals.css` (que importa os tokens).
- `metadata`: `title: "Pergunte à Lina"`, `description: "Tire dúvidas sobre as regras de uma estrutura de investimento FICTÍCIA, em português simples e com a fonte de cada resposta."`.
- `viewport` exportado: `themeColor: "#f8eee1"`.
- `<html lang="pt-BR">`, `<body>` envolvendo `children` com `<ProvedorMovimento>`.

### `src/app/globals.css`
- Primeira linha: `@import "../styles/tokens.css";`.
- Reset leve: `box-sizing: border-box` em tudo; `margin: 0` no body; imagens `max-width: 100%`.
- `body`: `background: var(--cor-fundo)`, `color: var(--cor-texto)`, `font-family: var(--fonte-texto)`, `font-size: var(--texto-m)`, `line-height: var(--altura-linha)`, `-webkit-font-smoothing: antialiased`, `min-height: 100dvh`.
- `h1, h2, h3`: `font-family: var(--fonte-titulo)`, `line-height: 1.15`, `letter-spacing: -0.01em`.
- `a`: cor `var(--cor-primaria)`; `:focus-visible` global: `outline: 3px solid var(--cor-foco); outline-offset: 3px; border-radius: var(--raio-p)`.
- `@media (prefers-reduced-motion: reduce)`: `*, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }`.
- Utilitário `.visualmente-oculto` (texto só para leitor de tela).

### `src/app/page.tsx` + `page.module.css` (página provisória)
Server Component (sem `"use client"`; a animação vem do `<Lina>`). Estrutura:
1. `<main>` ocupando a tela (`min-height: 100dvh`), conteúdo centralizado, padding `var(--esp-5)`; em telas ≥ 768px, duas colunas (texto à esquerda, Lina à direita); abaixo disso, uma coluna com a Lina acima do texto.
2. Fundo: 2 ou 3 "blobs" decorativos (`aria-hidden`), `position: absolute`, com `border-radius: var(--raio-blob)`, cores `--cor-petroleo-100`, `--cor-laranja-100` e `--cor-bege-200`, `filter: blur(2px)`, opacidade ~0.7, uma animação CSS lenta de "respirar" (`scale` 1 → 1.04, 12s, alternate). `overflow: hidden` no main para não criar rolagem horizontal.
3. Selo no topo do texto: pílula com borda `--cor-borda`, fundo `--cor-superficie`, texto pequeno em `--cor-destaque-texto`: "Cenário FICTÍCIO · Hacklab Glina 2026".
4. `<h1>` "Pergunte à Lina" (tamanho `--titulo-g`, cor `--cor-petroleo-900`).
5. Parágrafo (`--texto-g`, `--cor-texto-suave`, máx. ~36ch): "Tire dúvidas sobre as regras de uma estrutura de investimento fictícia, em português simples. Cada resposta mostra de qual documento ela veio — e, quando a Lina não tem certeza, ela chama uma pessoa."
6. Um cartão "massinha" (fundo `--cor-superficie`, `--raio-g`, `--sombra-massinha`, padding `--esp-5`) com o texto: "Em construção: o chat chega na próxima etapa." e, abaixo, em `--texto-p`: "A Lina explica e ensina; ela não recomenda investimentos."
7. `<Lina pose="ola" animacao="acenar" altura={360} prioridade />` (em telas < 768px, altura visual 260px: use um wrapper com classe que limita a altura via CSS `height`/`width:auto` **ou** renderize com `altura={300}`; escolha a segunda opção, `altura={300}`, para não brigar com o estilo inline).
8. Rodapé pequeno (`--texto-p`, `--cor-texto-suave`): "Dados 100% fictícios. Nenhuma informação aqui é recomendação de investimento."

Sem botões nesta etapa (a landing com Perguntar / Ver avaliação / Entrar como assessor é de outra etapa).

## Passos
1. Leia `src/lib/contratos.ts` e confira que `public/lina/lina-ola.webp` existe.
2. Crie `tokens.css`, `globals.css`, `movimento.ts`, `ProvedorMovimento.tsx`.
3. Crie `Lina.tsx` e `Lina.module.css`.
4. Substitua `layout.tsx` e `page.tsx`; crie `page.module.css`.
5. Rode `npm run typecheck`, `npm run lint` e `npm run build`. Corrija o que for seu. Se falhar **só** por arquivo de outra tarefa (ex.: `src/lib/corpus/*`, `src/app/api/*`), registre em pendências e não mexa.
6. Rode `npm run dev` e abra `http://localhost:3000` em largura 360px e 1280px; confira os critérios visuais.

## Critérios de aceite
- `npm run typecheck`, `npm run lint` e `npm run build` passam.
- Nenhuma cor literal (`#...`, `rgb(`) nos CSS Modules e componentes, exceto as sombras/gradientes com `rgba(58, 36, 22, …)` e `rgba(255,255,255,…)`: `grep -nE "#[0-9a-fA-F]{3,6}" src/app/page.module.css src/components -r` não encontra nada.
- A página em 360px não tem rolagem horizontal; a Lina aparece inteira, com proporção correta (sem esticar).
- Com "reduzir movimento" ligado no sistema (ou emulado no DevTools), a Lina não flutua nem balança e os blobs não animam.
- `alt` da imagem = "Lina acenando"; `<html lang="pt-BR">`; foco visível nos links (se houver).
- Nenhum texto sugere recomendação de investimento ou rentabilidade.

## Fora de escopo
- Landing final, botões, chat, painel do assessor, painel de avaliação, linha do tempo.
- Fontes web, Tailwind, bibliotecas novas, GSAP.
- Qualquer chamada de API ou regra de negócio no cliente.
