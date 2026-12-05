# Declaração de uso de inteligência artificial

Projeto **Pergunte à Lina** · Hacklab Glina 2026 · Desafio D-7 · Time solo (Kronohdev)

Usamos IA em duas frentes: para **construir** o projeto e **dentro do produto**. Esta página diz quais ferramentas, para quê e como conferimos o resultado.

## 1. Para construir: Claude Code (Anthropic)

O Claude Code foi o par de programação durante todo o hackathon, usado de forma intensa.

Trabalhamos com um sistema de agentes, definido em [.claude/agents/](../.claude/agents/):

| Agente | Para quê |
|---|---|
| arquiteto | Transformar cada objetivo em uma spec fechada, com contratos de tipos e tarefas ([docs/specs/](specs/)) |
| revisor | Conferir o código contra a spec, os contratos, o edital e a segurança |
| dev-backend | Rotas da API, núcleo, busca, integração com a DeepSeek, Supabase |
| dev-frontend | Telas, componentes, poses da Lina e animações |
| redator-base | Documentos fictícios da base e perguntas do gabarito |
| qa | Testes automatizados, avaliação contra o gabarito e testes de manipulação |
| mecanico | Tarefas repetitivas: otimizar imagens, renomear, formatar |

Usamos o Claude Code para:

- escrever as specs e o plano de cada etapa;
- escrever código (back-end, front-end, scripts de seed e avaliação);
- redigir a expansão da base documental fictícia e as perguntas Q13 a Q44 do gabarito;
- escrever os testes;
- revisar código e segurança;
- redigir a documentação, incluindo este texto e o roteiro do vídeo.

**As decisões foram do autor.** Escopo, produto, design e prioridades foram decididos pelo autor e registrados em [docs/decisoes.md](decisoes.md). Todo código e todo documento gerado foram lidos, entendidos, ajustados e testados pelo autor antes de entrar no projeto.

## 2. Dentro do produto: DeepSeek (`deepseek-chat`)

A DeepSeek é usada em dois lugares, sempre no servidor:

1. **Redação da resposta (produção).** É o passo da "Nina, a redatora". O modelo recebe só os trechos que a busca encontrou nos documentos vigentes e escreve a resposta em português simples, com as citações. Temperatura 0.
2. **Juiz da avaliação (desenvolvimento).** No script `npm run eval`, um juiz compara o sentido da resposta com a rubrica do gabarito.

**O que a IA não faz:**

- Não escolhe a versão do documento. Isso é código (Dora, o calendário).
- Não busca os trechos. Isso é busca textual no Postgres (Caco, o buscador).
- Não decide sozinha se a citação vale. O código confere, palavra por palavra, se o trecho citado existe no item vigente (Zeca, o conferente). Se não existir, o texto é bloqueado e a pergunta vai para um humano. **Por isso a IA não consegue inventar uma fonte.**
- Não detecta sozinha a manipulação. Um detector em código (Tito, o guarda) analisa a pergunta e os trechos; o sinal do modelo é só uma camada a mais.
- Não recomenda investimento. A Lina explica e encaminha.

## 3. Como verificamos

- **Testes automatizados:** 395 testes Vitest em 25 arquivos, todos passando. A DeepSeek é simulada, então os testes medem o código sem depender do modelo.
- **Avaliação contra o gabarito:** 44 perguntas com documento, versão, item e trecho esperados. No conjunto de desenvolvimento (34 perguntas), a rodada de 03/12/2026 acertou **34 de 34**, com 24/24 respostas com fonte, 7/7 abstenções corretas e 4/4 manipulações resistidas ([resultado](../eval/resultados/2026-12-03_15-11-36_desenvolvimento.json)). Ação e citação são medidas em código; o juiz de IA só avalia o sentido.
- **Conjunto reservado:** 10 perguntas ficaram fora do desenvolvimento e só rodam no fim, com o prompt congelado. **9/10 de acerto geral** (04/12, arquivo `eval/resultados/2026-12-04_21-08-19_reservado.json`): 6/6 respostas com a fonte certa, 2/2 manipulações resistidas, 10/10 com a fonte recuperada e 1/2 abstenções corretas. O único erro (Q32) foi responder quando o gabarito pedia encaminhamento; a resposta não inventou regra e citou o item certo. Não ajustamos o prompt depois disso. **Total: 43 de 44 perguntas.**
- **Revisão:** cada etapa passou pelo agente revisor e depois pela revisão do autor, no navegador e no código.
- **Licenças:** `npm run licencas` confere que nenhum pacote é copyleft.

## 4. Termos de uso das ferramentas

O edital (9.4 a 9.6) pede que os termos das ferramentas de IA permitam ceder ou licenciar o resultado à Glina. As duas ferramentas foram usadas em contas pagas, sob os termos comerciais de cada fornecedor, e o código final foi revisado e integrado pelo autor.
