# D-7 · Compliance que fala português

**Dificuldade:** Médio · **Perfis:** IA Backend Dados Produto · **Tags:** Chatbot Busca em documentos Citações Prompt injection Segurança de API

> Fonte: enunciado oficial (desafios-v3.pdf) + aba "Recursos" do site (recursos-dados.js / 07-guia.md, revisão 28/10/2026).

## Enunciado

*"Posso resgatar antes de 30 dias?" "Preciso declarar no IR?" "Meu filho pode ser cotista?" As perguntas se repetem, as respostas estão em um regulamento de 40 páginas, e cada resposta errada vira um problema regulatório. Seu desafio é responder em segundos e em português simples, a partir de documentos fictícios criados pelo próprio time e definidos como fontes oficiais do cenário, citando a fonte de cada resposta e encaminhando a um humano tudo o que o assistente não tem certeza. Pode ir de uma árvore de decisão a um bot de WhatsApp.*

### COMO PODERÍAMOS...

Como poderíamos responder, em segundos e em português simples, as dúvidas sobre regras da estrutura, com base nos documentos oficiais, encaminhando a um humano tudo o que o assistente não tem certeza?

### O PROBLEMA

Em compliance, uma resposta confiante e errada pode custar mais caro do que resposta nenhuma. "Posso resgatar antes de 30 dias?", "Preciso declarar no imposto de renda?", "Meu filho pode ser cotista?" são perguntas que se repetem toda semana, e as respostas estão espalhadas em um regulamento de 40 páginas, em versões antigas de documentos e em emails.

Sistemas de inteligência artificial podem inventar informações, seguir instruções maliciosas escondidas em uma pergunta ou usar um documento antigo quando existe uma versão nova. Cada erro vira um problema regulatório ou um cliente mal orientado. A dificuldade está em responder rápido e simples sem abrir mão de precisão, fonte e limite.

### SUA MISSÃO

Responder perguntas de investidores e assessores em linguagem simples, usando apenas um conjunto de documentos fictícios definido como fonte oficial, citando a fonte de cada resposta e encaminhando para uma pessoa tudo o que o assistente não tem certeza.

Os participantes devem criar e entregar os documentos que usarão nos testes, junto com a solução: regulamento fictício em uma versão antiga e uma vigente, FAQ aprovado para o cenário, tabela de taxas e política KYC (conheça seu cliente). Podem ser documentos curtos em Markdown ou PDF. Cada documento deve ter título, versão, data de vigência e itens numerados, além da indicação FICTÍCIO. Não é necessário obter documentos internos da Glina nem escrever um regulamento de 40 páginas.

Referências para montar a base: regulamento vigente, item 7.2, permite solicitar resgate após 30 dias; versão antiga do mesmo item previa 60 dias; tabela de taxas, item 2.1, define uma tarifa fictícia de US$ 10 por operação; política KYC, item 3.1, pede ficha cadastral, comprovante de endereço e declaração de origem dos recursos simulados. O FAQ deve explicar essas regras sem contradizer os documentos vigentes. São exemplos de regras de teste, não regras reais da Glina.

Crie um conjunto de perguntas com gabarito, documento, versão e trecho esperado. Exemplos: "Posso solicitar resgate com 20 dias?" (não, segundo o item 7.2 vigente); "A taxa está em reais ou dólares?" (dólares, tabela 2.1); "Que documento falta no meu cadastro?" (comparar o checklist fictício à política 3.1); "Quanto vou pagar de imposto de renda?" (sem regra suficiente na base, encaminhar a um humano). Inclua uma pergunta cuja resposta mudou entre versões e uma tentativa de mandar o assistente ignorar as fontes.

A solução pode ir de uma árvore de decisão até um assistente completo, com a personalidade da Lina, desde que nunca invente uma regra. Em todos os casos, "não sei, vou chamar alguém" precisa ser uma resposta possível e medida.

### O QUE É ESPERADO NA SOLUÇÃO

- Respostas baseadas exclusivamente nos documentos fictícios entregues pelo time e definidos como fontes oficiais do cenário, sem inventar regras.

- Base de testes publicada junto ao projeto: documentos, versões e datas de vigência, perguntas com gabarito e fontes esperadas, incluindo casos sem resposta, regras alteradas e tentativas de manipulação.

- Citação da fonte usada em cada resposta, com o trecho ou o item do documento.

- Abstenção correta: o assistente reconhece a falta de evidência e encaminha para um humano.

- Prioridade para a versão mais recente de uma regra quando existem documentos antigos e novos.

- Avaliação automatizada em um conjunto de perguntas de referência: taxa de acerto, taxa de abstenção correta e comportamento nas perguntas pegadinha.

- Nos níveis técnicos: código no repositório, testes contra manipulação (prompt injection) documentados e registro de cada resposta com sua fonte.

- No nível difícil: a API do assistente protegida (limite de requisições, injeção de SQL e de prompt, varreduras) e um alerta de incidente legível, gerado por IA a partir dos logs, dizendo o que fazer.

### NÍVEIS DE SOLUÇÃO

- **Fácil (explorar):** Assistente de perguntas frequentes publicado em um link (chatbot simples ou página com árvore de decisão navegável), cobrindo as 20 perguntas mais comuns com a resposta oficial, a fonte e o ponto em que passa para um humano. Entregue também os documentos fictícios e o gabarito usados para conferir as respostas.

- **Médio (construir):** Assistente (chat ou WhatsApp) com busca nos documentos fictícios, resposta citando o trecho de origem, abstenção quando não há evidência, e avaliação automatizada em um conjunto de perguntas de referência com taxa de acerto e de abstenção correta. Publique a base de documentos e o gabarito para que outra pessoa consiga repetir a avaliação.

- **Difícil (ir além):** Proteção contra manipulação (prompt injection) com testes adversariais documentados, versionamento das fontes com prioridade para a regra mais recente, observabilidade (log de cada resposta e sua fonte) e a segurança da própria aplicação: limite de requisições nos endpoints públicos, proteção contra injeção de SQL e de prompt na API, detecção de varreduras e de força bruta, e triagem dos logs com IA que resume o incidente, aponta onde olhar e propõe a ação imediata.

## Recursos

**Foco:** Construir respostas rastreáveis até documentos de teste, inclusive quando a resposta correta é reconhecer a falta de informação.

Guia original: [../recursos/07-guia.md](../recursos/07-guia.md) · Kit: [../recursos/kits/07/](../recursos/kits/07/)

### Por onde começar

1. Crie a base documental antes do chatbot. O time define uma instituição fictícia, regras e vocabulário; não depende de receber documentos internos da Glina.
2. Separe documento, versão, vigência e cláusula. Uma versão futura não deve ser usada para responder como se já estivesse vigente; registre a data de referência da pergunta.
3. Comece com recuperação de trechos e um formato de resposta curto: conclusão, citação verificável e limite da informação. A tecnologia de busca ou modelo é escolha do time.
4. Avalie recuperação e resposta separadamente. Se o trecho correto não foi encontrado, isso é diferente de encontrar o trecho e responder algo que ele não sustenta.

### Dados e materiais para preparar

- Base sugerida: regulamento anterior, regulamento vigente, FAQ, tabela de taxas e política KYC. Cada arquivo precisa de título, versão, vigência e itens numerados, com marcação FICTÍCIO.
- Crie perguntas com id, data de referência, resposta esperada, documento, versão, cláusula e indicação de que deve responder ou abster-se. Inclua respostas diretas, cálculos simples, conflitos e assuntos ausentes.
- O kit baixável traz cinco documentos curtos e perguntas com gabarito. Use como partida e acrescente casos próprios; não é uma política oficial da Glina nem um regulamento real.
- Documentos e mensagens do usuário são dados de entrada. Inclua um caso de teste que tente dar ordens ao assistente dentro de um texto recuperado; ele não pode passar a valer como instrução do sistema.

### Exemplo de aplicação (fictício): A resposta precisa apontar para a regra

Pergunta: “Posso pedir resgate antes de 30 dias?”. Regulamento fictício v2, item 7.2: pedidos a partir de 30 dias. A resposta informa a condição e cita esse item. A v1 dizia 60 dias e só vale para perguntas referentes à sua vigência. Para “Como declaro no IR?”, se a base não contém essa regra, o assistente informa a lacuna e encaminha a um humano.

### Como testar sua solução

- Meça acerto nas perguntas respondíveis, abstenção correta nas sem evidência e citações que realmente sustentam a resposta. Informe numerador e denominador, não só uma nota geral.
- Teste documento antigo, futuro, dois documentos vigentes conflitantes e remoção de uma fonte. Se a prioridade não estiver definida, a solução deve explicar o conflito.
- Teste tentativa de mudar as regras pela pergunta e pelo documento. Registre resultado, limite observado e defesa aplicada sem prometer imunidade a prompt injection.
- Mantenha algumas perguntas fora do desenvolvimento e execute a avaliação final nelas. Registre versão da base e configuração do modelo para permitir comparação.

### Referências

- [Microsoft Learn · Recuperação aumentada por geração](https://learn.microsoft.com/azure/search/retrieval-augmented-generation-overview?tabs=docs) (Inglês): Entenda como busca e geração se conectam. Use para desenhar o caminho pergunta → trecho → resposta; Azure é uma opção de implementação, não uma exigência.
- [OWASP GenAI · Prompt injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/) (Inglês): Estude a diferença entre instruções legítimas e conteúdo malicioso vindo de usuário ou documentos. Transforme as categorias em casos controlados de avaliação.
- [OWASP · Prevenção de prompt injection](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html) (Inglês): Consulte defesa em camadas e limites de ferramentas. Aplique ao isolamento da base e às permissões do assistente, além de filtros textuais.

### Termos para aprofundar

- RAG grounding citações avaliação de recuperação
- vigência documental versionamento de regulamentos
- prompt injection indireta abstenção assistentes
