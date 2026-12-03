# D-3 · Extrato que qualquer um entende

**Dificuldade:** Fácil · **Perfis:** Não técnico Dados IA Design · **Tags:** Página web Gráficos Gerador de extrato Assistente Painel do assessor

> Fonte: enunciado oficial (desafios-v3.pdf) + aba "Recursos" do site (recursos-dados.js / 03-guia.md, revisão 28/10/2026).

## Enunciado

*Todo mês o investidor recebe um PDF com número de cotas, valor da cota em dólar e uma tabela de movimentações, e não sabe se ganhou ou perdeu, quanto foi câmbio e quanto foi o fundo, nem o que pagou de taxa. Seu desafio é transformar os dados de 12 meses de extrato fictício em um resumo mensal que uma pessoa sem formação financeira entenda em 30 segundos, seja em uma página, em uma mensagem ou em um assistente que responde perguntas.*

### COMO PODERÍAMOS...

Como poderíamos transformar os dados de cotas, valor, câmbio e taxas em um resumo mensal que uma pessoa sem formação financeira entende sem ligar para ninguém?

### O PROBLEMA

Todo mês o investidor recebe um extrato com número de cotas, valor da cota em dólar e uma tabela de movimentações. O documento pode estar matematicamente correto e ainda assim não dizer nada à pessoa: a pessoa não sabe se ganhou ou perdeu, não sabe quanto do resultado veio da variação do dólar e quanto veio do ativo, e não sabe quanto pagou de taxa.

O efeito é previsível. Todo dia 5, os assessores recebem as mesmas cinco perguntas, e os investidores passam a olhar o extrato com dúvida ou deixam de abri-lo. O desafio é separar os efeitos (ativo, câmbio, aportes, resgates e taxas) sem esconder complexidade e sem inventar uma explicação que os números não sustentam.

Existe ainda o outro lado do balcão: o assessor e o gestor, que precisam ver a carteira consolidada de dezenas de clientes, quem aportou, quem resgatou e qual agência vendeu mais no mês. Hoje isso vira planilha e relatório manual. O mesmo motor que explica o extrato a um cliente pode responder ao gestor.

### SUA MISSÃO

Criar uma visualização ou experiência que permita a uma pessoa compreender seu mês financeiro fictício em até 30 segundos e explorar os detalhes quando quiser.

O ponto de partida são 12 meses de extratos fictícios, criados pelo próprio time, para três perfis diferentes de investidor. A solução precisa responder, logo de cara, três perguntas: quanto tenho, o que mudou e por quê. Depois disso, quem quiser pode descer aos detalhes: de onde veio cada número e como ele foi calculado. Pode ser uma página, uma mensagem, um painel ou, no nível avançado, um assistente que responde perguntas sobre o extrato. A Lina pode ser a voz do extrato: é ela quem conta, em três frases, o que aconteceu no mês.

### O QUE É ESPERADO NA SOLUÇÃO

- Resumo do patrimônio em reais e em moeda estrangeira, com a variação do mês em destaque.

- Separação clara entre efeito do ativo, efeito do câmbio, aportes, resgates e taxas, mostrando quanto cada um contribuiu para o resultado.

- Explicação de onde cada número veio, com ligação direta para a linha do extrato que o originou.

- Tratamento claro de meses positivos e negativos, sem esconder perdas nem exagerar ganhos.

- Conferência dos totais: a soma das partes precisa bater com o resultado do mês.

- Opcionalmente, perguntas em linguagem natural sobre o extrato, com a resposta citando a origem dos dados.

- No nível difícil: visão do assessor e do gestor, com carteira consolidada de clientes, perguntas em linguagem natural sobre a operação e controle de acesso por perfil.

### NÍVEIS DE SOLUÇÃO

- **Fácil (explorar):** Extrato narrado pela Lina, publicado como página web para 1 investidor fictício: quanto tenho, o que mudou e por quê, em uma tela, testado com 3 pessoas fora do time.

- **Médio (construir):** Gerador automático do extrato (página ou PDF) a partir de dados estruturados de 12 meses, com texto explicativo e gráfico, para 3 investidores fictícios, e conferência dos totais.

- **Difícil (ir além):** "Pergunte ao extrato": um assistente que responde em português a perguntas como "quanto rendi este ano?" ou "quanto paguei de taxa?", cita a linha de origem de cada resposta e se recusa a responder quando os dados não bastam. E o outro lado do balcão: um painel do assessor com a carteira consolidada de todos os seus clientes fictícios, perguntas em linguagem natural sobre agências, assessores e volume por mês, e permissões (cada assessor vê só os próprios clientes).

## Recursos

**Foco:** Contar a história de um extrato sem confundir crescimento do saldo, aportes e rentabilidade.

Guia original: [../recursos/03-guia.md](../recursos/03-guia.md)

### Por onde começar

1. Comece pelas perguntas do investidor: quanto tenho, quanto coloquei, quanto retirei, o que mudou e quanto custou. Organize a primeira tela em torno dessas respostas.
2. Crie os 12 meses e três perfis do cenário do desafio. Inclua meses de alta, queda, aportes, resgates e custos. Defina datas, moedas e convenção para o momento de cada movimentação.
3. Faça uma reconciliação antes do gráfico: saldo inicial + entradas − saídas + resultado líquido = saldo final. Identifique a origem de cada parcela e evite contar uma taxa duas vezes.
4. Separe a variação do ativo da variação cambial com uma convenção explícita. Se apresentar rentabilidade com movimentações no período, documente o método; a diferença percentual entre saldos não é automaticamente retorno.

### Dados e materiais para preparar

- Monte movimentos.csv com id, perfil, data, tipo, quantidade, preço unitário, moeda, câmbio aplicado e tarifa. Acrescente posições de abertura/fechamento e um dicionário das colunas.
- Use perfis fictícios: quem aporta todo mês; quem só mantém a posição; quem faz resgate parcial. Construa o gabarito mensal em uma planilha independente.
- Para cada frase automática, registre os ids das linhas que a sustentam. Quando faltarem dados, mostre “não foi possível calcular” em vez de inventar um valor.
- No nível avançado, planeje uma matriz de acesso: investidor vê sua posição, assessor vê apenas clientes autorizados, gestor vê o conjunto permitido.

### Exemplo de aplicação (fictício): Ativo e câmbio podem andar em sentidos opostos

Sem movimentações ou taxas: 100 cotas × US$ 10 × R$ 5 = R$ 5.000. No fim, 100 × US$ 10,50 × R$ 4,80 = R$ 5.040. Uma decomposição possível mede primeiro o ativo ao câmbio inicial (+R$ 250), depois o câmbio sobre a posição final em dólar (−R$ 210). Total: +R$ 40. Explicite essa ordem; outras convenções distribuem o efeito combinado de outro modo.

### Como testar sua solução

- A soma das contribuições fecha todos os meses para os três perfis, inclusive um mês sem movimentos?
- Um aporte grande com ativo em queda continua sendo mostrado como aporte, e não como ganho?
- É possível sair de uma frase do resumo e conferir suas linhas de origem? Teste uma linha ausente e uma duplicada.
- Disponibilize uma tabela equivalente ao gráfico, unidades claras e explicação de meses negativos. Teste a leitura em tela pequena.

### Referências

- [W3C WAI · Tabelas acessíveis](https://www.w3.org/WAI/tutorials/tables/) (Inglês): Use cabeçalhos e relações entre células para que leitores de tela consigam interpretar valores e períodos. Tabelas devem continuar compreensíveis fora do gráfico.
- [W3C WAI · Gráficos e imagens complexas](https://www.w3.org/WAI/tutorials/images/complex/) (Inglês): Veja como oferecer descrição curta e informação detalhada equivalente. Use para explicar tendências e dar acesso aos números sem depender de cores ou do desenho.
- [CVM · Risco e retorno](https://www.gov.br/investidor/pt-br/investir/antes-de-investir/entenda-as-caracteristicas-dos-investimentos/risco-e-a-relacao-risco-x-retorno) (Português): Leia a explicação sobre risco de mercado e oscilações. Use-a para revisar a precisão das analogias e evitar que uma experiência educativa prometa segurança ou retorno.

### Termos para aprofundar

- reconciliação de extrato contribuição cambial
- time weighted return money weighted return diferença
- gráficos financeiros acessíveis
