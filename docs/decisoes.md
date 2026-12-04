# Decisões do projeto (D-7)

Registro das escolhas feitas em conjunto. Atualizar a cada nova decisão.

## Contexto (29/11)
- Time solo, dev experiente (IA, back-end, front-end/UX), 6h+ por dia. Check-in na live feito (+10). Objetivo: 1º lugar.
- Desafio: **D-7 Compliance que fala português**.

## Produto
- **Público:** investidor **e** assessor/compliance. O investidor pergunta; o que a Lina não sabe vai para uma fila humana.
- **Canal:** chat web (link público, sem login nem instalação).
- **Base documental:** kit oficial do D-7 + expansão com mais regras fictícias e gabarito maior.
- **Acesso da banca ao painel do assessor:** botão "entrar como assessor (demo)", sem senha; dados de demonstração voltam ao estado inicial periodicamente.

## Diferenciais, na ordem de construção (prioridade: Validação primeiro)
0. **Núcleo:** chat com citação verificada em código, abstenção e encaminhamento, versão vigente pela data de referência.
1. **Painel de avaliação público:** acerto, abstenção correta e ataques resistidos, pergunta a pergunta.
2. **Linha do tempo das regras:** o que mudou entre versões e resposta conforme a data.
3. **Fila humana que ensina:** a pergunta encaminhada vai para o painel do assessor; a resposta aprovada vira item novo da FAQ, com fonte.
4. **Segurança + alerta com IA:** rate limit, detecção de injeção e varredura, alerta de incidente legível gerado a partir dos logs.

## Técnica
- **Stack:** Next.js + TypeScript, deploy na Vercel.
- **Banco:** Supabase (Postgres): fila, logs, base de documentos.
- **LLM:** DeepSeek (chave paga), só no servidor.

## Identidade e design
- **Nome:** Pergunte à Lina
- **Mascote:** Lina do kit oficial ([docs/recursos/lina/Lina/](recursos/lina/Lina/)), 10 poses em PNG transparente. Regras: explica e ensina, nunca recomenda, nunca inventa regra; manter proporções e cores.
- **Poses por estado:** ola = boas-vindas · pensando = buscando · explicando = resposta com fonte · alerta = abstenção/encaminhamento · bracos-cruzados = manipulação recusada · prancheta = painel do assessor · comparando = linha do tempo · comemorando = avaliação aprovada · cofrinho = aportes/câmbio · rosto = avatar
- **Visual:** "massinha clara": fundo bege quente, formas orgânicas, paleta da Lina (azul-petróleo, laranja queimado, marrom, bege). O produto precisa ser muito bonito.
- **Animação:** rica, mas com propósito (troca de pose por estado, flutuação, entradas com mola, efeito de massinha nas bolhas); respeitar `prefers-reduced-motion`. **Framer Motion**; GSAP só se o Framer não der conta.
- **Entrada:** landing curta (Lina acenando, proposta em uma frase, botões Perguntar / Ver avaliação / Entrar como assessor) e depois o chat.

## Direção visual v2 (29/11, substitui a "massinha clara" do brief v1)
- O brief v1 (docs/design/direcao-visual.md) foi **reprovado**: "cara de IA, quero mais bonito, cores mais legais, visualizações mais interessantes".
- Foram exploradas 4 direções em docs/design/explorar/. **Escolha: mistura de B (Clay 3D vívido) + D (Bento vivo), com a tipografia de revista da A (Editorial).**
  - B: massinha volumétrica com luz e sombra coloridas, paleta saturada (petróleo, coral, manteiga, lilás, menta), "corte da fonte" em camadas, bolinhas de avaliação.
  - D: blocos (bento) com mini-visualizações vivas, documento com item destacado, fio ligando resposta e página, anéis de avaliação.
  - A: títulos display gigantes e expressivos, estilo revista.
- "Wow" pedido: landing cinematográfica; a Lina reage enquanto a pessoa digita; contadores animados no painel de avaliação.
- **Telas separadas:** `/` landing cinematográfica · `/perguntar` chat · `/fonte/[doc]` documento com o item destacado · `/regras` linha do tempo das versões · `/avaliacao` painel público · `/assessor` fila + promover a FAQ · `/assessor/seguranca` incidentes.
- Limpar a névoa do fundo transparente da pose `comparando` (aprovado).

- **Brief v2 APROVADO (29/11):** [docs/design/direcao-visual-v2.md](design/direcao-visual-v2.md) ("revista feita de massinha"), com os protótipos em docs/design/v2/. É a referência obrigatória da etapa de design; o v1 está obsoleto.
- **Conversa no navegador:** o histórico do chat fica em `sessionStorage` (some ao fechar a aba, não vai para o servidor), para navegar até /fonte e voltar sem perder a conversa.
- **Ordem:** a etapa de design começa depois que a etapa do núcleo terminar (as duas tocam `src/lib/contratos.ts`).

## Ajustes de design após ver no navegador (29/11, noite)
- **Fonte de título:** Bodoni Moda reprovada ("feia"). Trocada por **Fraunces** em versão macia (eixos SOFT 100 e WONK 0), licença OFL.
- **Cena do topo da landing:** a Lina e 2 balões (a pergunta e a resposta com "fonte conferida"), sem sobreposição. Saem o cartão do trecho e as bolinhas soltas.
- **Densidade:** menos texto e frases mais diretas, sem cartão dentro de cartão e sem informação repetida na mesma tela.

## Equipe de agentes da Lina (29/11, noite)
- **Equipe honesta:** cada personagem é um passo real da resposta, e os passos independentes rodam em paralelo.
  - Busca: Postgres.
  - Calendário: versão vigente pela data.
  - Guarda: detector de injeção.
  - Redatora: DeepSeek.
  - Conferente: verificação da citação em código.
  - Tradutor: o único agente LLM novo, barato. Reescreve a pergunta em termos de busca.
- A API devolve o tempo de cada passo, e a animação do "pensando" mostra a Lina passando a pergunta para a equipe.
- **Aparência:** personagens originais de massinha em SVG/CSS, cada um com um acessório (lupa, calendário, escudo, lápis, carimbo, dicionário).
- **Regra:** a avaliação é rodada de novo depois da mudança. Se o acerto cair, o Tradutor sai, e a equipe continua só com os passos que já existiam.
- **Atualização (03/12):** o Tradutor saiu. Ele acrescentaria uma chamada à DeepSeek, de 2 a 6 s, antes da busca, e a busca já acha a fonte em 33 de 34 perguntas. A equipe tem 5 passos reais, que chegam à tela ao vivo por NDJSON. Uma resposta leva agora de 1,7 a 3,1 s; antes levava de 11 a 15 s.

## Reta final (03/12)
- **Repositório público:** Kronohdev/pergunte-a-lina.
- **Região da Vercel:** iad1, ao lado do Supabase (us-east-1).
- **Ordem combinada:** primeiro a velocidade da resposta e a equipe de agentes, depois o deploy e o envio antecipado. Na sexta: fila do assessor básica; às 14h, congelar; depois README, declaração de IA, avaliação reservada e vídeo. O alerta com IA fica de fora.
- **Fila que ensina na demo, por sessão:** o painel abre sem login, então a FAQ promovida vale só para o navegador que a promoveu (cookie anônimo httpOnly, por 24 h); a base oficial não muda. O painel mostra só os exemplos fictícios e as perguntas enviadas daquele navegador. "Restaurar demo" volta tudo ao início. A resposta passa pelo detector de injeção antes de virar item.

## Opções da resposta (03/12, noite)
Aprovadas pelo usuário, para entrar antes do congelamento de sex 14h. Tipos em `src/lib/contratos.ts`, seção "Opções da resposta".
- **Explicar mais simples / mais detalhado:** a DeepSeek reescreve só o texto e mantém as mesmas citações, que o servidor reconfere na base.
- **Falar e ouvir:** perguntar por voz e ouvir a resposta, com a Web Speech API do navegador em pt-BR. Sem servidor; o botão some se o navegador não tiver suporte.
- **E se fosse em outra data?:** o mesmo item em todas as versões, lado a lado, montado sem LLM.
- **Glossário embutido:** termos destacados na resposta, com a explicação vinda da base fictícia.
- **Comprovante da resposta:** pergunta, resposta, fontes, versão, data e protocolo, para baixar ou copiar.
- **Ajudou? 👍 👎:** a avaliação fica nos sinais do log, porque não podemos rodar migração. O 👎 encaminha a pergunta à fila (motivo `pedido_usuario`), e o painel do assessor mostra a contagem.
- **Perguntas relacionadas:** 2 ou 3 perguntas que a base sabe responder, escolhidas pelo documento citado, sem LLM.

## Licenças (29/11)
- **sharp** (opcional do Next, binários LGPL): remover do lockfile via `overrides`; as imagens já vão otimizadas (`images.unoptimized`).
- **Fontes Google (OFL):** permitidas e declaradas na documentação (nome, licença, uso sem modificação).

## Base e busca
- **Expansão da base (fictícia):** resgate e liquidação; quem pode ser cotista; aportes e câmbio; sucessão e beneficiários. Manter o IR propositalmente fora (caso de abstenção).
- **Recuperação:** busca textual em português no Postgres (Supabase) para selecionar os itens e enviá-los no contexto. Sem embeddings (a DeepSeek não tem essa API).

## Comportamento
- **Resposta:** "verifica e depois revela". A Lina mostra as etapas (buscando → conferindo a fonte) com a pose `pensando` e só exibe o texto depois de a citação ser verificada. Sem streaming.
- **Painel de avaliação:** último resultado salvo (modelo + data) + botão "rodar agora" com limite de uso.
- **Fila humana:** o assessor responde ao investidor e pode "promover a FAQ"; isso cria um item novo, com versão e data de vigência, que a Lina passa a citar.
- **Segurança:** rate limit global (Postgres), detector de injeção (heurísticas + sinal do modelo), alerta de incidente legível gerado por IA a partir dos logs, bateria de testes adversariais (diretos e indiretos) com resultado antes e depois das defesas.

## Plano de execução (prazo: sex 04/12 às 23h59; meta de envio: sex 20h)
| Dia | Entrega | Mentoria |
|---|---|---|
| Dom 29 | Setup: Next.js + TS, Supabase, repositório GitHub, deploy na Vercel. Base documental expandida + gabarito ampliado. | 14–16h |
| Seg 30 | **Núcleo:** busca textual, prompt, verificação de citação, versão por data, API. Chat funcional (feio). Script de avaliação v1. | 10–12h |
| Ter 01 | **Design:** sistema visual massinha, landing, chat bonito com poses e animações. **Painel de avaliação.** | sem mentoria |
| Qua 02 | **Linha do tempo das regras.** **Fila humana** + painel do assessor + promover a FAQ + reset da demo. | 18–19h |
| Qui 03 | **Segurança** (rate limit global, detector, testes adversariais, alerta com IA). Polimento. Feedback na mentoria. | 19–21h |
| Sex 04 | Congelar funcionalidades às 14h. Avaliação final, README, vídeo pitch (≤ 3 min), checklist em aba anônima, envio até 20h. | 18–21h |

**Mínimo garantido até qua 02 à noite:** núcleo + design + painel de avaliação + demo publicada.
**Ordem de corte se atrasar:** alerta com IA → linha do tempo (vira só um aviso de mudança de versão) → promover a FAQ (a fila fica só com resposta manual).
**Envio antecipado:** preencher a página do projeto cedo, com demo e vídeo provisório não listado, para garantir o selo "Projeto enviado" (critério de desempate) e ir atualizando.
