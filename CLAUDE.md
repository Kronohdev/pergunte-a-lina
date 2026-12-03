# Hacklab Glina 2026: contexto do projeto

Estamos participando do **Hacklab Glina 2026**, hackathon da Glina (GLINA BRASIL LTDA., glina.tech), com apoio do Insper e do IME-USP.
Tema: *"Finanças internacionais mais claras, acessíveis e seguras"*, com investimento internacional via **cotas tokenizadas** de uma estrutura de investimento **fictícia**.

- Site: https://www.hacklabglina.com/ · Área de times e entrega: https://www.hacklabglina.com/times
- Fontes oficiais (cópias locais): [docs/fontes/](docs/fontes/). Em caso de conflito, **o Edital prevalece** sobre o site (item 19.7).
- Resumo das regras: [docs/edital.md](docs/edital.md)
- Visão geral dos 10 desafios: [docs/desafios.md](docs/desafios.md). Cada um tem enunciado completo e recursos em [docs/desafios/](docs/desafios/)
- Guias e kits oficiais (parâmetros, documentos fictícios, gabaritos): [docs/recursos/](docs/recursos/)

## Datas críticas (horário de Brasília)

| Quando | O quê |
|---|---|
| 27/11 19h | Live de abertura (check-in valia **+10 pontos**; só durante a live ao vivo) |
| 28/11 9h → **04/12 23h59** | Desenvolvimento remoto. **Prazo final e improrrogável de submissão** |
| 04/12 23h59 | Composição do time, desafio escolhido e página do projeto ficam congelados |
| 05–07/12 | Avaliação pela banca |
| 07/12 17h | Resultado e premiação presencial no IME-USP (presença opcional) |

Mentorias coletivas online (link no WhatsApp): sáb 28/11 9–12h e 14–16h · dom 29/11 10–12h e 14–16h · seg 30/11 10–12h · **ter 01/12 sem mentoria** · qua 02/12 18–19h · qui 03/12 19–21h · sex 04/12 18–21h.

## Como somos avaliados

5 critérios, 0–20 cada (total 100), média dos avaliadores, mais +10 se alguém do time fez check-in na live de abertura.
Ordem de desempate: **Impacto → Criatividade → Validação → Relevância → Apresentação**.

1. **Impacto**: tamanho do problema e quantas pessoas ajuda.
2. **Criatividade**: novidade versus melhoria incremental.
3. **Validação**: é viável, entrega o que promete, funciona no mundo real.
4. **Relevância**: responde ao desafio escolhido, está completa, é usável.
5. **Apresentação**: página do projeto e vídeo pitch (≤ 3 min) contam bem a história (desafio → solução → por que importa).

**Nota de corte:** média **< 12 em Relevância OU em Validação = não classificado** (o bônus não ajuda aqui).

## Checklist obrigatório (o descumprimento de qualquer item desclassifica, item 9.2-A)

Entregar na aba "Meu projeto" de /times até 04/12 23h59:
- [ ] Nome e resumo do projeto
- [ ] **Link público do vídeo pitch ≤ 3 min** (YouTube não listado serve; privado não), ou slides. Sem esse link, a plataforma não mostra o selo "Projeto enviado".
- [ ] **Repositório público** (GitHub) com o código e os arquivos de criação
- [ ] **Demo pública que roda no navegador**: sem instalar nada, sem baixar nada, **sem criar conta e sem login**. Quando o desafio envolve login ou carteira (D-4, D-5, D-8, D-9), a demo precisa de botão "entrar como demo", perfil fictício pronto ou carteira de teste embutida.
- [ ] Detalhes do projeto (documentação técnica): o que faz, como testar, tecnologias, testes, limitações, dados fictícios, componentes de terceiros e licenças
- [ ] Declaração de uso de IA: quais ferramentas e para quê
- [ ] Todos os links abrem numa aba anônima
- [ ] Nada de linguagem ofensiva em nenhum material
- [ ] Selo "Projeto enviado" visível

## Regras que afetam o código

- **Proibido usar licença copyleft** (GPL, AGPL, LGPL etc.). Só permissivas (MIT, Apache-2.0, BSD, ISC…), e todas declaradas.
- **Nada de dinheiro real, dados reais ou dados pessoais**: só cenários e dados fictícios, marcados como FICTÍCIO, e redes de teste (testnet).
- Nenhum segredo, credencial ou chave no repositório (use `.env`, fora do git).
- Mascote **Lina** (opcional; kit em `/assets/img/lina/Lina_kit_Hacklab_Glina.zip`): **explica e ensina, nunca recomenda** investimento e nunca inventa regra. Nenhuma promessa de rentabilidade.
- Uso de IA é permitido, desde que documentado, entendido e verificado pelo time.
- D-10: só atacar a **nossa cópia** do laboratório vulnerável. Testar qualquer outro sistema desclassifica.
- A Glina não fornece código, arquitetura nem dados proprietários. Dados ausentes viram dados fictícios, declarados na documentação.
- Solução original: não vale reaproveitar projeto de outro concurso sem evolução substancial declarada.

## Propriedade intelectual (saber antes de começar)

- **Top 3:** cessão **total e exclusiva** dos direitos à Glina (para o 1º lugar, o prêmio é a contrapartida). Depois, a Glina pode pedir que o repositório vire privado ou seja transferido a ela.
- **Não premiados:** mantêm a autoria, mas concedem à Glina licença não exclusiva, gratuita e irrevogável.

## Prêmios

1º lugar: **R$ 15.000** divididos igualmente entre os integrantes · 2º e 3º: visita institucional · certificados para todos.

## Time

- 1 a 4 pessoas, com um Líder ("Dono") que cria o time em /times e compartilha o código.
- **Um único desafio por time**, escolhido na plataforma (pode mudar até o prazo).
- Cada pessoa só pode estar em um time.
- Desafio escolhido: **D-7 Compliance que fala português** ([docs/desafios/07-compliance-que-fala-portugues.md](docs/desafios/07-compliance-que-fala-portugues.md))
- Integrantes: **1 (solo)**: dev experiente (IA/LLMs, back-end, front-end/UX), 6h+ por dia, usa o Claude Code intensamente
- Check-in na live de abertura: **feito (+10 garantidos)**
- Objetivo: **1º lugar**. A cessão de direitos do top 3 foi aceita.
- LLM em produção: chave paga da DeepSeek (`DEEPSEEK_API_KEY` no `.env`; na Vercel, em Environment Variables)
- Hospedagem: Vercel (conta criada); GitHub CLI logado como Kronohdev
- Forma de trabalho: as decisões são tomadas junto com o usuário. O escopo aprovado está em [docs/decisoes.md](docs/decisoes.md); nada fora dele sem perguntar.

## Sistema de agentes
- Protocolo, papéis e formato de spec: [docs/specs/README.md](docs/specs/README.md)
- Agentes em [.claude/agents/](.claude/agents/): `arquiteto` e `revisor` (opus); `dev-backend`, `dev-frontend`, `redator-base` e `qa` (sonnet); `mecanico` (haiku)
- Orquestração de uma etapa: workflow [.claude/workflows/construir-etapa.js](.claude/workflows/construir-etapa.js) (`/construir-etapa`), com `args: { etapa, objetivo }`
- Regra de ouro: só o arquiteto edita `src/lib/contratos.ts`; cada tarefa toca só os arquivos listados na sua spec.

## Contatos

- WhatsApp oficial (link enviado após a inscrição): dúvidas e link das mentorias
- Canal formal: hackathonhacklabglina@gmail.com (reconsideração, Anexo V de menores, LGPD)
