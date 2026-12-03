# 21 · QA da etapa de design: verificações automáticas e capturas de todas as rotas
Agente: qa
Depende de: 14, 15, 16, 17, 18, 19, 20
Arquivos (só estes podem ser criados ou alterados):
- scripts/capturar-telas.mjs (novo)
- docs/design/capturas/** (novo: só as imagens PNG geradas)

## Objetivo
Provar que a etapa de design compila, passa no lint e nos testes, gera o build de produção sem dependência copyleft, e entregar capturas de cada rota em desktop (1440) e celular (390) em `docs/design/capturas/` para o usuário revisar. O QA **não conserta código de produto**: reporta cada falha com arquivo, linha e a spec responsável.

## Contexto necessário
- Specs da etapa: 14 (fundação), 15 (Lina e visualizações), 16 (dados), 17 (landing), 18 (chat), 19 (fonte e regras), 20 (avaliação e assessor). Brief: `docs/design/direcao-visual-v2.md` (7.1: palavras proibidas; 8.1: acessibilidade).
- Scripts do `package.json`: `typecheck`, `lint`, `test`, `build`, `start`, `licencas`. No Windows, rode a partir de `C:/Users/kauap/hacklab-glina` (letra maiúscula; ver `docs/deploy.md`).
- Navegador: Microsoft Edge em modo headless. Caminhos prováveis: `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` ou `C:\Program Files\Microsoft\Edge\Application\msedge.exe`.
- O Edge headless pode não aceitar janela de 390 px de largura: para o celular, use um HTML auxiliar com um `<iframe>` de 390 px, gravado no diretório temporário do sistema (`os.tmpdir()`) com **nome exclusivo** e apagado no fim.

## Contrato

### `scripts/capturar-telas.mjs` (Node 24, ESM, só módulos nativos)
Uso: `node scripts/capturar-telas.mjs [--base http://localhost:3100]` (servidor já rodando).
1. Acha o `msedge.exe` nos dois caminhos acima (ou em `process.env.EDGE_PATH`); se não achar, sai com código 1 e mensagem clara.
2. Rotas (nome → caminho):
   - `inicio` → `/`
   - `perguntar` → `/perguntar`
   - `perguntar-data` → `/perguntar?data=2026-09-15`
   - `fonte` → `/fonte/regulamento-v2?item=7.2&trecho=` + `encodeURIComponent("a partir de 30 dias corridos após a aquisição")` + `#item-7-2`
   - `fonte-futura` → `/fonte/regulamento-v3?item=7.3&data=2026-11-29`
   - `regras` → `/regras`
   - `avaliacao` → `/avaliacao`
   - `assessor-porta` → `/assessor`
   - `assessor` → `/assessor?demo=1`
   - `seguranca` → `/assessor/seguranca?demo=1`
   - `404` → `/esta-pagina-nao-existe`
3. Desktop: `spawnSync(edge, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run", "--window-size=1440,2600", "--virtual-time-budget=9000", "--screenshot=" + caminhoAbsoluto, url], { timeout: 90000 })` → `docs/design/capturas/<nome>-desktop.png`.
4. Celular: escreve `path.join(os.tmpdir(), \`lina-captura-${nome}-${process.pid}-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.html\`)` com `<!doctype html><html><body style="margin:0;background:#fff"><iframe src="${url}" style="width:390px;height:2600px;border:0;display:block"></iframe></body></html>` e captura com `--window-size=390,2600` (mesmos demais argumentos), passando a URL `file:///…` do HTML (use `pathToFileURL`) → `docs/design/capturas/<nome>-celular.png`. Apaga o HTML no `finally`.
5. Cria `docs/design/capturas/` se não existir. Imprime uma linha por arquivo gerado (com o tamanho em KB) e, no fim, o total; sai com 1 se alguma captura falhar ou gerar arquivo < 5 KB.

## Passos
1. `npm run typecheck` · `npm run lint` · `npm test` · `npm run licencas` · `npm run build` (anote a tabela de rotas do build: `/`, `/avaliacao` como ISR; `/perguntar`, `/fonte/[doc]`, `/regras`, `/assessor`, `/assessor/seguranca` dinâmicas). Qualquer falha: registre e continue com o que der.
2. Verificações por busca (reporte cada ocorrência; não corrija):
   - `src/app/dev` não existe.
   - Nenhuma ocorrência de `tailwind` em `src/` e `package.json`; nenhuma dependência nova além das já existentes.
   - Palavras proibidas (7.1) em textos de interface: `grep -rniE "recomendo|aconselho|sugiro investir|melhor op[cç][aã]o|oportunidade|garantid|garantia de retorno|lucro|sem risco|imperd[ií]vel" src/app src/components` — ignore `src/components/lina/temaDigitacao.ts` (regex do detector) e textos que **negam** ("não digo se vale a pena investir", "nem promete rentabilidade").
   - Todo componente com `repeat: Infinity` ou digitação usa `useReducedMotion` (`grep -rln "repeat: Infinity" src | xargs grep -L useReducedMotion`).
   - Nenhum segredo: `grep -rnE "sk-[A-Za-z0-9]{20,}|eyJhbGci" src scripts` vazio.
   - Nenhum `dangerouslySetInnerHTML` além do script de abertura em `src/app/page.tsx`.
3. Suba o servidor de produção em segundo plano: `npx next start -p 3100`; espere `GET http://localhost:3100/api/saude` responder 200 (até 60 s).
4. Verificações HTTP (com `curl -s -o /dev/null -w "%{http_code}"`): `/`, `/perguntar`, `/regras`, `/avaliacao`, `/assessor`, `/assessor?demo=1`, `/assessor/seguranca?demo=1`, `/fonte/regulamento-v2?item=7.2` → 200; `/fonte/nao-existe` e `/esta-pagina-nao-existe` → 404; `/dev/perguntar` → 404. No HTML de `/avaliacao`, confira que nenhuma pergunta do conjunto `reservado` de `eval/gabarito.json` aparece em texto (se o resultado salvo só tiver `desenvolvimento`, registre "sem reservadas no resultado").
5. `node scripts/capturar-telas.mjs --base http://localhost:3100`.
6. Encerre o servidor (mate o processo do `next start`).
7. Abra (Read) cada PNG gerado e descreva em uma linha o que se vê (ex.: "inicio-celular: título, palco com a Lina, 3 botões em coluna; sem rolagem horizontal aparente"). Aponte problemas visuais evidentes (texto cortado, sobreposição, imagem esticada, faixa FICTÍCIO ausente, conteúdo invisível por animação que não terminou).

## Critérios de aceite
- `scripts/capturar-telas.mjs` existe e gerou 22 PNGs (11 rotas × 2) em `docs/design/capturas/`.
- Relatório final com: resultado de cada comando (passou/falhou + trecho do erro), tabela de rotas do build, resultado de cada verificação por busca e HTTP, e a lista de capturas com a descrição de uma linha e os problemas visuais encontrados, cada um atribuído à spec responsável (14–20).

## Fora de escopo
- Corrigir código de produto, CSS ou specs; alterar testes existentes; chamar a API `/api/perguntar` (gasta a chave paga).
