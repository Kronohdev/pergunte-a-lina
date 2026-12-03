# 01 · Setup do projeto Next.js + TypeScript
Agente: dev-backend
Depende de: nenhum
Arquivos (só estes podem ser criados ou alterados):
- package.json
- package-lock.json
- tsconfig.json
- next.config.ts
- eslint.config.mjs
- vitest.config.ts
- tests/stubs/server-only.ts
- tests/sanidade.test.ts
- src/app/layout.tsx (temporário; a spec 05 substitui)
- src/app/page.tsx (temporário; a spec 05 substitui)
- .gitignore
- .nvmrc
- vercel.json
- scripts/verificar-licencas.mjs
- docs/licencas.md
- docs/deploy.md

## Objetivo
O repositório vira um projeto Next.js 16 (App Router) + TypeScript na raiz, com todas as dependências desta etapa instaladas e os scripts `dev`, `build`, `typecheck`, `lint`, `test`, `db:seed` e `licencas` funcionando, pronto para deploy na Vercel (sem fazer deploy).

## Contexto necessário
- Já existem na raiz e **devem ser preservados sem alteração**: `CLAUDE.md`, `docs/`, `.claude/`, `.env`, `.env.example`, `.git/`. Só `.gitignore` é alterado (passo 9). **Nunca leia nem imprima o conteúdo de `.env`.**
- **Não use `create-next-app`** (a pasta não está vazia). Crie os arquivos à mão, como descrito abaixo.
- Node 24 e npm 11 estão instalados. Não crie repositório no GitHub, não faça commit, não faça deploy.
- Regra do edital: só licenças permissivas. Por isso:
  - TypeScript fica na **5.9** (a 7 exige aliases extras para o ESLint).
  - Vite fica na **7.x** (a 8 traz `lightningcss`, licença MPL-2.0).
  - **Não instale Tailwind** (o v4 depende de `lightningcss`, MPL-2.0). O CSS do projeto é CSS puro com variáveis + CSS Modules.
  - O Next.js instala `sharp` como dependência opcional, e os binários `@img/sharp-libvips-*` são LGPL-3.0. Não usamos otimização de imagem do Next (`images.unoptimized: true`, passo 5) e as imagens já vão otimizadas para `public/`. O script de licenças (passo 11) trata esse caso como exceção declarada.
- Framer Motion hoje é publicado como pacote `motion` (mesma biblioteca, MIT); importa-se de `motion/react`.
- Contratos em `src/lib/contratos.ts` (já existe; não alterar).

## Contrato
Scripts finais de `package.json` (exatamente):
```json
{
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "typecheck": "next typegen && tsc --noEmit",
  "lint": "eslint .",
  "test": "vitest run",
  "test:watch": "vitest",
  "db:seed": "tsx scripts/seed.ts",
  "licencas": "node scripts/verificar-licencas.mjs"
}
```
`scripts/seed.ts` será criado pela spec 04; o script `db:seed` só precisa existir no `package.json`.

## Passos
1. Crie `package.json` com: `"name": "pergunte-a-lina"`, `"version": "0.1.0"`, `"private": true`, `"type": "module"`, `"engines": { "node": "24.x" }`, `"license": "UNLICENSED"` e os scripts do Contrato.
2. Instale as dependências de produção (versões exatas abaixo; use `npm install --save-exact` para fixá-las):
   ```
   npm install --save-exact next@16.4.6 react@19.3.1 react-dom@19.3.1 motion@14.14.0 @supabase/supabase-js@2.119.2 server-only@0.0.1
   ```
3. Instale as de desenvolvimento:
   ```
   npm install --save-dev --save-exact typescript@5.9.3 @types/node@24 @types/react@19.3.3 @types/react-dom@19 eslint@9.39.5 eslint-config-next@16.4.6 vitest@5.1.2 vite@7.3.8 tsx@4.23.15
   ```
   Para `@types/node@24` e `@types/react-dom@19`, aceite a última versão dessas linhas e fixe a versão instalada. Se o npm acusar conflito de peer dependency, **não** use `--force`; reporte em pendências.
4. Crie `tsconfig.json`:
   - `compilerOptions`: `target: "ES2022"`, `lib: ["dom", "dom.iterable", "esnext"]`, `allowJs: false`, `skipLibCheck: true`, `strict: true`, `noEmit: true`, `esModuleInterop: true`, `module: "esnext"`, `moduleResolution: "bundler"`, `resolveJsonModule: true`, `isolatedModules: true`, `jsx: "react-jsx"`, `incremental: true`, `plugins: [{ "name": "next" }]`, `paths: { "@/*": ["./src/*"] }`.
   - `include`: `["next-env.d.ts", "src/**/*.ts", "src/**/*.tsx", "scripts/**/*.ts", "tests/**/*.ts", "vitest.config.ts", "next.config.ts", ".next/types/**/*.ts", ".next/dev/types/**/*.ts"]`.
   - `exclude`: `["node_modules"]`.
   - Se `next build` ou `next typegen` reescrever campos do tsconfig, aceite a alteração automática do Next.
5. Crie `next.config.ts`:
   ```ts
   import type { NextConfig } from "next";

   const nextConfig: NextConfig = {
     poweredByHeader: false,
     images: { unoptimized: true },
   };

   export default nextConfig;
   ```
6. Crie `eslint.config.mjs` (formato flat do Next 16; `next lint` não existe mais):
   ```js
   import { defineConfig, globalIgnores } from "eslint/config";
   import nextVitals from "eslint-config-next/core-web-vitals";
   import nextTs from "eslint-config-next/typescript";

   export default defineConfig([
     ...nextVitals,
     ...nextTs,
     globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", ".claude/**", "docs/**", "corpus/**", "eval/**", "public/**", "supabase/**", "node_modules/**"]),
   ]);
   ```
   `.claude/**` é obrigatório: o workflow em `.claude/workflows/` usa globais do orquestrador e não é código do produto.
7. Crie `vitest.config.ts`:
   ```ts
   import { defineConfig } from "vitest/config";
   import { fileURLToPath } from "node:url";

   export default defineConfig({
     resolve: {
       alias: {
         "@": fileURLToPath(new URL("./src", import.meta.url)),
         "server-only": fileURLToPath(new URL("./tests/stubs/server-only.ts", import.meta.url)),
       },
     },
     test: {
       environment: "node",
       include: ["tests/**/*.test.ts"],
     },
   });
   ```
   Crie `tests/stubs/server-only.ts` com uma linha de comentário explicando que substitui o pacote `server-only` nos testes, seguida de `export {};`.
8. Crie `tests/sanidade.test.ts`: um teste que importa `ACOES` e `POSES_LINA` de `@/lib/contratos` e verifica que `ACOES` tem 3 itens e que `POSES_LINA` tem 10 chaves e todo `src` começa com `/lina/` e termina com `.webp`. (Garante que `npm test` não falha por falta de testes e que o alias `@` funciona.)
9. Edite `.gitignore`: mantenha tudo que existe e acrescente ao final, numa seção `# Next.js / TypeScript / testes`: `next-env.d.ts`, `*.tsbuildinfo`, `/out/`, `/build/`, `coverage/`, `npm-debug.log*`, `__pycache__/`. Não remova nenhuma linha existente (em especial `.env` e `.env.*` com a exceção `!.env.example`).
10. Crie `.nvmrc` contendo `24`. Crie `vercel.json`:
    ```json
    {
      "$schema": "https://openapi.vercel.sh/vercel.json",
      "framework": "nextjs",
      "regions": ["gru1"]
    }
    ```
    (`gru1` = São Paulo, perto do Supabase, que também será criado na região de São Paulo.)
11. Crie `scripts/verificar-licencas.mjs` (Node puro, sem dependências):
    1. Lê `package-lock.json` (formato v3) e percorre `packages`, ignorando a chave `""` (o próprio projeto).
    2. Para cada pacote, nome = parte do caminho depois do último `node_modules/`; licença = campo `license` (se for objeto, use `.type`; se não existir, `"DESCONHECIDA"`).
    3. Proibidas: licença que casa com `/\b(A?GPL|LGPL|MPL|EPL|EUPL|CDDL|OSL|SSPL|CC-BY-SA)\b/i` ou contém `GPL`.
    4. Exceções declaradas (lista no topo do arquivo, com comentário do motivo): nomes que começam com `@img/sharp-` (binários do `sharp`, dependência opcional do Next.js; não usados porque `images.unoptimized: true`).
    5. Imprime um resumo: total de pacotes, contagem por licença (ordenada por quantidade), lista de exceções encontradas, lista de pacotes com licença `DESCONHECIDA` (aviso, não erro) e lista de proibidas.
    6. Sai com código 1 se houver proibida fora das exceções; senão, 0.
12. Crie `src/app/layout.tsx` e `src/app/page.tsx` **temporários e mínimos** (a spec 05 vai substituí-los): layout com `<html lang="pt-BR"><body>{children}</body></html>` e `metadata` com `title: "Pergunte à Lina"`; página que renderiza um `<main>` com o texto "Pergunte à Lina (em construção)". Sem CSS.
13. Rode `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` e `npm run licencas`. Corrija até passarem (exceto o caso do passo 3).
14. Crie `docs/licencas.md` com a tabela "Componentes de terceiros e licenças": uma linha para cada dependência **direta** do `package.json` (nome, versão, licença, para quê), mais estas linhas fixas:
    - "Pillow (Python), usado só localmente pelo script `scripts/otimizar-lina.py` para otimizar as imagens; não é distribuído com o app" (licença MIT-CMU/HPND).
    - "Mascote Lina: kit oficial do Hacklab Glina 2026, fornecido aos participantes; uso conforme as regras do kit (manter proporções e cores)".
    - Uma seção "Exceção declarada" explicando o caso do `sharp`/libvips (dependência opcional transitiva do Next.js, LGPL-3.0 nos binários, não usada: `images.unoptimized: true` e imagens pré-otimizadas).
    - Uma linha final: "Verificação automática: `npm run licencas`".
    Preencha a coluna de licença com o que `npm run licencas` ou `npm view <pacote> license` mostrar, não de memória.
15. Crie `docs/deploy.md` com o passo a passo para a Vercel (sem executar): importar o repositório do GitHub; framework detectado Next.js; Node 24 (vem do `engines`); região `gru1` (vem do `vercel.json`); variáveis em Settings → Environment Variables: `DEEPSEEK_API_KEY`, `DEEPSEEK_MODEL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (marcar como Sensitive; nunca com prefixo `NEXT_PUBLIC_`); depois do deploy, abrir `/api/saude` numa aba anônima e conferir que `supabase` e `deepseek` aparecem como `configurado`. Inclua um aviso: "a rota `/api/saude` é criada na spec 04".

## Critérios de aceite
- `npm run typecheck` passa.
- `npm run lint` passa sem erros.
- `npm test` passa (1 arquivo, testes do passo 8).
- `npm run build` passa.
- `npm run licencas` sai com código 0 e lista as exceções `@img/sharp-*` (se instaladas).
- `package.json` não contém `tailwindcss`, `lightningcss` nem nenhuma dependência fora das listadas nos passos 2 e 3.
- `.env`, `.env.example`, `CLAUDE.md`, `docs/decisoes.md` e `.claude/` estão intactos (`git status` mostra só arquivos novos e `.gitignore` alterado, se houver git).
- `git check-ignore .env` imprime `.env` (o `.env` continua ignorado).

## Fora de escopo
- Design, tokens, Lina, componentes (spec 05). Supabase, corpus, seed (spec 04). Deploy real, repositório GitHub, commits.
- Não alterar `.env.example` (é da spec 04) nem `src/lib/contratos.ts`.
