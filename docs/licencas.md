# Componentes de terceiros e licenças

| Componente | Versão | Licença | Para quê |
|---|---|---|---|
| next | 16.4.6 | MIT | Framework web (App Router) |
| react | 19.3.1 | MIT | Biblioteca de interface |
| react-dom | 19.3.1 | MIT | Renderização do React no navegador e no servidor |
| motion (Framer Motion) | 14.14.0 | MIT | Animações (`motion/react`) |
| @supabase/supabase-js | 2.119.2 | MIT | Cliente do Supabase (Postgres) |
| server-only | 0.0.1 | MIT | Impede importar código de servidor no cliente |
| typescript | 5.9.3 | Apache-2.0 | Tipagem (desenvolvimento) |
| @types/node | 24.19.4 | MIT | Tipos do Node (desenvolvimento) |
| @types/react | 19.3.3 | MIT | Tipos do React (desenvolvimento) |
| @types/react-dom | 19.3.0 | MIT | Tipos do React DOM (desenvolvimento) |
| eslint | 9.39.5 | MIT | Lint (desenvolvimento) |
| @next/eslint-plugin-next | 16.4.6 | MIT | Regras de lint do Next.js (desenvolvimento) |
| typescript-eslint | 8.74.0 | MIT | Regras de lint para TypeScript (desenvolvimento) |
| eslint-plugin-react-hooks | 7.1.1 | MIT | Regras de lint para hooks do React (desenvolvimento) |
| vitest | 5.1.2 | MIT | Testes (desenvolvimento) |
| vite | 7.3.8 | MIT | Base do Vitest (desenvolvimento) |
| tsx | 4.23.15 | MIT | Executa scripts TypeScript, como o seed (desenvolvimento) |
| Pillow (Python) | n/a | MIT-CMU/HPND | Usado só localmente pelo script `scripts/otimizar-lina.py` para otimizar as imagens; não é distribuído com o app |
| Mascote Lina | n/a | Kit oficial | Kit oficial do Hacklab Glina 2026, fornecido aos participantes; uso conforme as regras do kit (manter proporções e cores) |

## Sem exceções de licença

O Next.js instala o `sharp` como dependência opcional transitiva, e seus binários `@img/sharp-libvips-*` são LGPL-3.0 (copyleft). Para não ter nenhum pacote copyleft no `package-lock.json`, o `package.json` usa `overrides` que troca o `sharp` pelo pacote vazio `empty-npm-package` (ISC). Isso é seguro: o projeto define `images.unoptimized: true` e as imagens já vão otimizadas em `public/`.

| empty-npm-package | 1.0.0 | ISC | Substitui o `sharp` (não usado) via `overrides` |

## Fontes

| Fonte | Licença | Autoria | Uso |
|---|---|---|---|
| Fraunces | SIL OFL 1.1 | Undercase Type (Phaedra Charles, Flavia Zimbardi) | títulos display |
| Atkinson Hyperlegible Next | SIL OFL 1.1 | Braille Institute of America | texto |
| Atkinson Hyperlegible Mono | SIL OFL 1.1 | Braille Institute of America | metadados verificáveis |

Usadas sem modificação via `next/font/google`; os arquivos são servidos pelo próprio site (sem requisição ao Google no navegador).

O projeto não usa o `eslint-config-next`: ele puxa, via `eslint-plugin-jsx-a11y`, o `axe-core` (MPL-2.0, copyleft fraco). O lint é montado direto com os três pacotes MIT acima, e a acessibilidade é coberta por checklist e testes.

Verificação automática: `npm run licencas`
