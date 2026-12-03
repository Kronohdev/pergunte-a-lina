# Protocolo dos agentes

Um modelo forte (**arquiteto**, Opus) decide e escreve **specs fechadas**. Modelos mais baratos (**Sonnet/Haiku**) implementam exatamente o que está na spec, em paralelo, cada um nos **seus arquivos**. Um revisor forte confere o resultado.

```
             ┌────────────────────────── arquiteto (opus) ──────────────────────────┐
 objetivo ──►│ lê decisões + desafio → escreve specs + contratos de tipos + tarefas  │
             └──────────────┬───────────────────────────────────────────────────────┘
                            │ tarefas com dono de arquivos e dependências
        ┌───────────────────┼───────────────────┬──────────────────┬──────────────┐
        ▼                   ▼                   ▼                  ▼              ▼
  dev-backend         dev-frontend        redator-base        mecanico         qa
   (sonnet)             (sonnet)            (sonnet)           (haiku)       (sonnet)
        └───────────────────┴─────────┬─────────┴──────────────────┴──────────────┘
                                      ▼
                          revisor (opus): spec × código × edital
                                      │ achados
                                      ▼
                     correção pelo mesmo implementador (máx. 2 rodadas)
```

## Por que funciona
- **Economia:** o raciocínio caro (arquitetura, contratos, casos-limite) acontece uma vez, no Opus. A digitação de código, que é volumosa, roda em Sonnet/Haiku.
- **Qualidade:** a spec elimina a ambiguidade. O implementador não decide arquitetura, só executa. O revisor forte pega desvios.
- **Paralelismo sem conflito:** cada tarefa declara os arquivos que pode tocar (`arquivos`). Duas tarefas da mesma onda nunca compartilham arquivo. Os contratos (`src/lib/contratos.ts`) são escritos só pelo arquiteto, **antes** das implementações.

## Papéis
| Agente | Modelo | Faz | Não faz |
|---|---|---|---|
| `arquiteto` | opus | specs, contratos de tipos, plano de tarefas com donos e dependências | código de produto |
| `dev-backend` | sonnet | rotas de API, lib, SQL/Supabase, integração com a DeepSeek | UI, mudar contratos |
| `dev-frontend` | sonnet | telas, componentes, design system "massinha", animações (Framer Motion) | regras de negócio no cliente, mudar contratos |
| `redator-base` | sonnet | documentos fictícios da base e perguntas do gabarito | código |
| `mecanico` | haiku | tarefas repetitivas e bem definidas: copiar e otimizar assets, boilerplate, renomear, formatar | qualquer decisão de design |
| `qa` | sonnet | testes, script de avaliação, testes adversariais; roda e reporta | consertar código de produto |
| `revisor` | opus | revisão contra a spec, o checklist do edital e a segurança; lista achados | editar arquivos |

## Formato da spec (`docs/specs/NN-slug.md`)
```markdown
# NN · Título
Agente: dev-backend | dev-frontend | redator-base | mecanico | qa
Depende de: [ids] (ou nenhum)
Arquivos (só estes podem ser criados ou alterados):
- caminho/arquivo.ts

## Objetivo
Uma ou duas frases: o que existe quando a tarefa termina.

## Contexto necessário
Só o que o implementador precisa saber (links para decisões e contratos).

## Contrato
Assinaturas, tipos (referência a src/lib/contratos.ts), formato de entrada e saída, erros.

## Passos
Lista numerada e concreta. Sem "decida a melhor forma".

## Critérios de aceite
Itens verificáveis (comando que deve passar, comportamento observável).

## Fora de escopo
O que NÃO fazer.
```

## Regras para todos os implementadores
1. Ler a spec inteira e os contratos antes de começar. **Não alterar contratos**: se um contrato estiver errado, parar e reportar `BLOQUEADO: <motivo>`.
2. Tocar só os arquivos listados em `Arquivos`.
3. Nenhum segredo no código; chaves só via `process.env`. Só dependências de licença permissiva (MIT, Apache-2.0, BSD, ISC); copyleft é proibido.
4. Rodar os critérios de aceite que forem executáveis (typecheck, testes) antes de terminar.
5. Terminar com um relatório curto: arquivos alterados, critérios atendidos, pendências.

## Como rodar
- **Uma etapa inteira:** workflow `construir-etapa` com `args: { etapa: "nucleo", objetivo: "..." }`. O arquiteto planeja, as ondas de implementação rodam em paralelo, e depois vêm QA, revisão e correção.
- **Uma tarefa avulsa:** pedir ao agente pelo nome, por exemplo "use o dev-frontend para implementar a spec 07".
