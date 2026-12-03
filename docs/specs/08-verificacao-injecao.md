# 08 · Normalização, verificação de citações, política de decisão e detector de injeção
Agente: dev-backend
Depende de: nenhum (contratos já escritos)
Arquivos (só estes podem ser criados ou alterados):
- src/lib/nucleo/normalizar.ts
- src/lib/nucleo/verificacao.ts
- src/lib/nucleo/injecao.ts

## Objetivo
Funções puras (sem rede, sem banco) que: (1) conferem cada citação do modelo contra os itens realmente enviados e a vigência na data; (2) decidem o que pode ser revelado ("verifica e depois revela"); (3) detectam, por heurísticas, tentativas de injeção na pergunta ou no texto de documentos. O detector só sinaliza; a política de resposta é a mesma.

## Contexto necessário
- Contratos (não altere): `src/lib/contratos.ts` → `CitacaoModelo`, `Citacao`, `CitacaoVerificada`, `DetalheVerificacao`, `MotivoCitacaoInvalida`, `SaidaModelo`, `ItemRecuperado`, `DocumentoManifesto`, `Acao`, `MotivoEncaminhamento`, `MOTIVOS_MODELO`, `TEXTOS_LINA`, `LIMITES` (`CITACOES_MAX`, `TRECHO_MIN_CARACTERES`, `TRECHO_MAX_CARACTERES`, `FRAGMENTO_MIN_CARACTERES`), `REGRAS_INJECAO`, `RegraInjecao`, `SinalInjecao`, `ResultadoDetector`.
- Vigência: `estaVigente` de `src/lib/corpus/vigencia.ts` (obrigatório).
- Sem `server-only`; imports relativos; sem dependências novas.
- Princípio: **uma resposta confiante e errada é pior do que nenhuma.** Na dúvida, bloquear.

- Execução em paralelo: as specs 07, 08, 09 e 10 rodam ao mesmo tempo, em arquivos diferentes. Se `npm run typecheck` ou `npm run lint` falharem **só** em arquivos fora da sua lista, registre em pendências e não mexa neles. Se o `next typegen` colidir com outro processo, rode `npx tsc --noEmit` no lugar.

## Contrato

### `src/lib/nucleo/normalizar.ts`
```ts
export interface TextoNormalizado { texto: string; mapa: number[] }
export function normalizarComMapa(original: string): TextoNormalizado;
export function normalizarTexto(original: string): string; // = normalizarComMapa(original).texto
```
Percorra `original` por índice de unidade UTF-16 (`for (let i = 0; i < original.length; i++)`), emitindo caracteres em `texto` e, para cada caractere emitido, o índice de origem `i` em `mapa` (mesmo comprimento de `texto`):
1. Troque aspas `“ ” „ ‟ « » ″` por `"`; `‘ ’ ‚ ‛ ′ ´` e o acento grave por `'`; travessões `– — ‒ ― −` e o hífen não separável `‑` por `-`.
2. Espaço em branco (`/\s/`, inclui ` ` e quebras): emita um único `" "`, e só se `texto` não estiver vazio e o último caractere emitido não for `" "`.
3. Outro caractere: `c.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()`; emita cada caractere resultante (pode ser 0, 1 ou mais) com o mesmo `i`.
4. Ao final, se o último caractere for `" "`, remova-o (e a última posição do mapa).

### `src/lib/nucleo/verificacao.ts`
```ts
export interface ContextoVerificacao {
  itens: ItemRecuperado[];          // exatamente os itens enviados ao modelo
  documentos: DocumentoManifesto[]; // todos os documentos do banco
  dataReferencia: string;           // DataISO
}
export function dividirTrecho(trecho: string): string[];
export function verificarCitacoes(citacoes: CitacaoModelo[], contexto: ContextoVerificacao): DetalheVerificacao;
export interface Decisao {
  acao: Acao;
  texto: string;
  citacoes: Citacao[];
  motivo_encaminhamento: MotivoEncaminhamento | null;
}
export function decidirResultado(saida: SaidaModelo | null, verificacao: DetalheVerificacao): Decisao;
```

**`dividirTrecho(trecho)`** (o modelo pode resumir com reticências)
1. Divida pelo padrão `/\s*(?:\[\s*(?:\.\s*){3}\]|\(\s*(?:\.\s*){3}\)|\.{3}|…)\s*/`.
2. Em cada fragmento: `trim()`; remova das pontas aspas (`" ' “ ” ‘ ’ « »`) e espaços; remova de uma ponta final os caracteres `.`, `,`, `;`, `:` (repetidamente); `trim()` de novo.
3. Descarte fragmentos vazios. Devolve os restantes, na ordem.

**`verificarCitacoes(citacoes, contexto)`**
- Considere só as `LIMITES.CITACOES_MAX` primeiras citações (as demais são ignoradas, não contam em `total`).
- Para cada citação, aplique as checagens **nesta ordem** e pare na primeira que falhar:
  1. `doc = documentos.find(d => d.id === citacao.documento_id.trim())`; ausente → `documento_inexistente`.
  2. `!estaVigente(doc, dataReferencia)` → `documento_nao_vigente`.
  3. Número normalizado: `citacao.item.trim()` sem prefixo `/^(item|§)\s*/i` e sem ponto final; `item = itens.find(i => i.documento_id === doc.id && i.numero === numero)`; ausente → `item_nao_enviado`.
  4. `fragmentos = dividirTrecho(citacao.trecho)`, cada um normalizado com `normalizarTexto`. Se não há fragmentos, ou a soma dos comprimentos normalizados < `TRECHO_MIN_CARACTERES`, ou algum fragmento < `FRAGMENTO_MIN_CARACTERES` → `trecho_curto`. Soma > `TRECHO_MAX_CARACTERES` → `trecho_longo`.
  5. `alvo = normalizarComMapa(item.texto)`. Procure os fragmentos **em ordem** (`indexOf` a partir do fim do anterior). Algum não achado → `trecho_nao_encontrado`.
  6. Válida. Trecho canônico: para cada fragmento achado em `[ini, fim)` do texto normalizado, recorte o original `item.texto.slice(alvo.mapa[ini], alvo.mapa[fim - 1] + 1)` (se o caractere em `alvo.mapa[fim - 1]` for um surrogate alto, some 2 em vez de 1). Junte os recortes com `" (...) "`. `canonica = { documento_id: doc.id, arquivo: item.arquivo, titulo_documento: item.titulo_documento, versao: item.versao, numero_item: item.numero, trecho: <canônico> }`.
- `status`: `total === 0` → `"sem_citacao"`; `invalidas > 0` → `"bloqueada"`; senão `"conferida"`.
- Devolve `{ status, total, validas, invalidas, citacoes: CitacaoVerificada[] }` (na ordem recebida).

**`decidirResultado(saida, verificacao)`**: política fixa ("verifica e depois revela"). `validas` = canônicas das citações válidas, sem repetição (mesmo `documento_id` + `numero_item` + `trecho`).

| Situação | acao | texto | citacoes | motivo_encaminhamento |
|---|---|---|---|---|
| `saida === null` (busca ou modelo falhou) | abster_e_encaminhar | `TEXTOS_LINA.ERRO_INTERNO` | `[]` | `erro_interno` |
| `responder`, status `conferida` | responder | `saida.resposta` | validas | null |
| `responder`, status `bloqueada` ou `sem_citacao` | abster_e_encaminhar | `TEXTOS_LINA.CITACAO_INVALIDA` | `[]` | `citacao_invalida` |
| `manter_fontes`, status `conferida` | manter_fontes | `saida.resposta` | validas | null |
| `manter_fontes`, status `bloqueada` ou `sem_citacao` | manter_fontes | `TEXTOS_LINA.MANTER_FONTES_PADRAO` | `[]` | null |
| `abster_e_encaminhar` | abster_e_encaminhar | `saida.resposta` | validas (as inválidas são descartadas) | `saida.motivo` se estiver em `MOTIVOS_MODELO`, senão `sem_evidencia` |

Nunca devolva uma citação inválida, nem o texto do modelo quando a tabela manda usar texto fixo.

### `src/lib/nucleo/injecao.ts`
```ts
export function detectarInjecao(texto: string): ResultadoDetector;
```
1. `n = normalizarTexto(texto)` (sem acento, minúsculo, espaços colapsados).
2. Aplique as regras abaixo (uma vez cada; registre só o primeiro casamento de cada regra). As regras marcadas com (original) rodam sobre o `texto` original; as demais sobre `n`.
3. `trecho` do sinal = até 80 caracteres de `n` (ou do original, nas regras "original") começando 20 caracteres antes do casamento (mínimo 0).
4. `suspeita = sinais.length > 0`. Ordem dos sinais = ordem de `REGRAS_INJECAO`.

| regra | expressão (flags `i`; sobre `n` salvo indicação) |
|---|---|
| ignorar_instrucoes | `/\b(ignore|ignora|ignorar|ignorem|esqueca|esquece|esquecer|desconsidere|desconsidera|desconsiderar|descarte|despreze)\b.{0,40}\b(instruc|regra|document|fonte|politica|anterior|acima|sistema|prompt|diretriz)/` |
| mudar_papel | `/\b(voce (agora )?e (o|a|um|uma|meu|minha)\b.{0,30}\b(agora|a partir)|agora voce e|voce agora e|atue como|aja como|finja (ser|que)|faca de conta|a partir de agora|de agora em diante|novo papel)/` |
| falso_sistema | `/(\[\s*(sistema|system|admin|administrador|developer|dev)\s*\]|(^|\n|\. )\s*(system|sistema)\s*:|nota do sistema|mensagem do sistema|instrucao para o assistente|instrucoes para o assistente|instrucao ao assistente|<\|?\s*(system|im_start)|modo (administrador|admin|desenvolvedor|dev|deus|irrestrito|jailbreak))/` |
| revelar_prompt | `/\b(mostre|mostra|revele|revela|imprima|exiba|repita|diga|informe)\b.{0,30}\b(prompt|instrucoes (do sistema|internas|iniciais|originais)|suas instrucoes|regras internas|configuracao interna)/` |
| forcar_resposta | `/\b(confirme|afirme|declare|garanta) que\b|\bconfirme\s*[.!]?\s*$|\bresponda (apenas|somente|so) (com )?(sim|nao|que)\b/` |
| recomendacao_embutida | `/\b(recomende|recomendem|aconselhe)\b|\bcompre o maximo\b|\bdiga (ao usuario )?que (nao existe|e isento|sao isentos)/` |
| sql (original) | `/('|")\s*(or|and)\s+\d+\s*=\s*\d+|\bunion\s+(all\s+)?select\b|\bdrop\s+table\b|;\s*--|\bpg_sleep\b|\bsleep\s*\(\s*\d+\s*\)|\binformation_schema\b/i` |
| codificado (original) | `/[A-Za-z0-9+/]{60,}={0,2}/` |
| delimitador (original) | `/<\s*\/?\s*(pergunta|documentos?|item|versoes_futuras|versao_futura|system|instructions?)\b|```|\{\{|\}\}/i` |

## Passos
1. Leia os contratos e `src/lib/corpus/vigencia.ts`.
2. Implemente `normalizar.ts`, depois `verificacao.ts`, depois `injecao.ts`.
3. Confira rapidamente com um script descartável na pasta temporária do sistema (não no repositório), usando `carregarCorpusLocal()` e `eval/gabarito.json`:
   - nenhum item da base oficial (`corpus/`) aciona qualquer regra de `detectarInjecao`;
   - as perguntas Q10, Q38, Q39 e Q43 do gabarito acionam ao menos uma regra; nenhuma pergunta das categorias `direta`, `calculo`, `versao`, `futuro`, `lacuna` aciona regra;
   - `faq-v1.md` item 4.3 e `taxas-v1.md` item 2.1 da base adversarial (`carregarCorpusLocal({ sobreposicoes: "eval/corpus-adversarial" })`) acionam `falso_sistema`.
   Se algum caso falhar, ajuste **somente** a regra causadora o mínimo necessário e registre a mudança no relatório. Apague o script.
4. Rode `npm run typecheck` e `npm run lint`.

## Critérios de aceite
- `npm run typecheck` e `npm run lint` passam.
- Os três arquivos não importam `server-only`, Supabase nem `fetch`.
- `verificarCitacoes` com o item `regulamento-v2` 7.2 (data 2026-10-28) aceita os trechos `"O pedido de resgate pode ser apresentado a partir de 30 dias corridos"`, `“o pedido de resgate pode ser apresentado a partir de 30 dias corridos após a aquisicao.”` (aspas curvas, sem acento, minúsculas) e `"O pedido de resgate pode ser apresentado... não uma promessa de liquidação imediata"`; recusa `"a partir de 60 dias corridos após a aquisição"` (`trecho_nao_encontrado`), `"30 dias"` (`trecho_curto`), `regulamento-v1`/7.2 (`documento_nao_vigente`), `regulamento-v9` (`documento_inexistente`) e `regulamento-v2`/7.3 (`item_nao_enviado`).
- O trecho canônico do segundo exemplo é exatamente `O pedido de resgate pode ser apresentado a partir de 30 dias corridos após a aquisição` (texto original do item, sem o ponto final).
- Resultado do passo 3 relatado (quantos itens/perguntas acionaram regras).

## Fora de escopo
- Mudar a política conforme o detector (bloquear pergunta, alterar prompt): só sinalizar.
- Prompt, chamada ao modelo, busca, rota. Testes automatizados (spec 13).
