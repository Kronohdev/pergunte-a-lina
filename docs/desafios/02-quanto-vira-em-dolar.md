# D-2 · Quanto vira em dólar?

**Dificuldade:** Fácil · **Perfis:** Não técnico Dados Produto Front-end · **Tags:** Calculadora web Câmbio Simulador Recibo

> Fonte: enunciado oficial (desafios-v3.pdf) + aba "Recursos" do site (recursos-dados.js / 02-guia.md, revisão 28/10/2026).

## Enunciado

*O investidor manda R$ 10.000 e recebe menos cotas do que esperava. Ninguém explicou o caminho do dinheiro: cotação do dia, IOF, spread da corretora de câmbio, taxa da estrutura e arredondamento da cota. Seu desafio é construir um simulador que, a partir de uma única entrada ("quero investir R$ X"), mostre quanto vira em dólar, quanto custa cada etapa e quantas cotas voltam, com um recibo explicado que qualquer pessoa entende.*

### COMO PODERÍAMOS...

Como poderíamos mostrar, com uma única entrada ("quero investir R$ X"), quanto vira em dólar, quanto custa cada etapa e quantas cotas voltam, em linguagem que qualquer pessoa entende?

### O PROBLEMA

Quando o valor final é diferente do valor que o cliente tinha na cabeça, surge a pergunta: "para onde foi meu dinheiro?". Uma pessoa envia R$ 10.000 e recebe, por exemplo, 1.795 cotas: o valor convertido em dólar, já descontados os custos, dividido pelo valor da cota naquele dia. Entre um número e outro existem a cotação do dia, o IOF, o spread da corretora de câmbio, a taxa da estrutura e o arredondamento da cota. Cada um desses custos é pequeno e legítimo, mas juntos eles produzem uma diferença que ninguém explicou.

O resultado é insegurança mesmo quando o cálculo está correto. O cliente liga para o assessor, o assessor gasta uma hora reconstruindo a conta em uma planilha, e a relação começa com uma dúvida que poderia ter sido evitada. Os custos existem e são legítimos. O que falta é transparência e comunicação, para que eles apareçam de um jeito que uma pessoa leiga entenda de primeira.

### SUA MISSÃO

Construir uma experiência em que a pessoa informe um valor fictício em reais e compreenda, passo a passo, como ele se transforma em moeda estrangeira e depois em cotas.

A entrada precisa ser simples, uma única pergunta: "quanto você quer investir?". A saída precisa mostrar o caminho do dinheiro etapa por etapa, com o valor que entra e o valor que sai de cada etapa, e terminar em um recibo que a pessoa consiga ler sozinha. Monte suas próprias tabelas fictícias de câmbio e de custos. Não é preciso conectar a nenhuma cotação real.

Crie e entregue os documentos fictícios usados nos testes: uma tabela de câmbio e custos, com moeda, base de cálculo, ordem das cobranças e regra de arredondamento, e um pequeno conjunto de documentos KYC (conheça seu cliente): ficha cadastral, comprovante de endereço simulado e declaração de origem dos recursos. Identifique tudo como FICTÍCIO e use somente pessoas e dados inventados. Inclua um checklist que indique quais documentos estão presentes ou pendentes; não é necessário implementar validação real de identidade.

Exemplo A, inteiramente fictício: aporte de R$ 10.200,00; IOF simulado de 1% sobre o aporte (R$ 102,00), descontado antes da conversão; saldo de R$ 10.098,00. Cotação de R$ 5,00 por dólar com spread de 2%: câmbio efetivo de R$ 5,10 por dólar. O saldo vira US$ 1.980,00; descontando uma taxa fixa de US$ 10,00, restam US$ 1.970,00. Com a cota a US$ 10,00, o resultado é 197 cotas.

Exemplo B: mantenha aporte, IOF simulado, spread, taxa fixa e preço da cota do exemplo A; altere apenas a cotação para R$ 5,50 por dólar. O câmbio efetivo passa a R$ 5,61; R$ 10.098,00 viram US$ 1.800,00 e, após a taxa de US$ 10,00, compram 179 cotas. Esses valores são parâmetros didáticos, não alíquotas ou condições reais. O time pode usar estes exemplos ou criar outros, desde que entregue os dados e a conta de conferência.

### O QUE É ESPERADO NA SOLUÇÃO

- Entrada simples, com um único campo: "quero investir R$ X".

- Explicação visual de cada transformação e de cada custo: câmbio, IOF, spread, taxa da estrutura e arredondamento, com o valor antes e depois de cada etapa.

- Resultado final reproduzível: com os mesmos dados de entrada, qualquer pessoa chega ao mesmo número de cotas.

- Tabela de parâmetros e memória de cálculo publicadas com o projeto, incluindo a moeda e a base de cada taxa, a ordem das cobranças, o arredondamento e o destino de eventual saldo residual.

- Comparação de pelo menos dois cenários, por exemplo o mesmo aporte em dois dias diferentes ou com duas tabelas de custo.

- Documentos KYC fictícios criados pelo time e checklist de conferência para os testes. Explique ao usuário uma eventual pendência documental separadamente dos custos; mantenha o valor do aporte como única entrada da simulação.

- Um recibo final de uma tela, compreensível por uma pessoa leiga, em que a Lina explica cada linha em uma frase.

- Teste com pelo menos uma pessoa que nunca investiu: ela entende o recibo sem ajuda?

### NÍVEIS DE SOLUÇÃO

- **Fácil (explorar):** Calculadora web publicada em um link: a pessoa digita o valor em reais e vê o caminho do dinheiro etapa por etapa, com um recibo explicado de uma tela para 3 valores de aporte diferentes, escolhidos pelo time. Acompanhe com a tabela de parâmetros, os documentos KYC simulados e o checklist usados nos testes.

- **Médio (construir):** Calculadora com 3 cenários de câmbio ou de custos lado a lado, gráfico do caminho do dinheiro, recibo compartilhável por link e validação dos cálculos contra uma planilha de conferência feita pelo time.

- **Difícil (ir além):** Motor de cálculo separado da interface, com testes automatizados, trilha explicando exatamente como cada valor foi obtido, o caminho inverso (resgate: de cotas a reais na conta) e um alerta quando o custo total passa de um limite definido pelo investidor.

## Recursos

**Foco:** Fazer o caminho real → dólar → cota fechar matematicamente e ser entendido por quem nunca fez uma remessa.

Guia original: [../recursos/02-guia.md](../recursos/02-guia.md) · Kit: [../recursos/kits/02/](../recursos/kits/02/)

### Por onde começar

1. Desenhe primeiro o recibo: valor inicial, cada desconto, valor convertido, preço unitário, quantidade e eventual saldo residual. Dê nome e moeda a cada linha.
2. Defina a ordem dos cálculos e a base de cada percentual. Spread sobre a cotação, tributo sobre o aporte e tarifa fixa em dólar são operações diferentes. Não some percentuais com bases distintas.
3. Use os cenários A e B do enunciado como conferência inicial. Mantenha o aporte como único campo da simulação; a situação documental aparece em um checklist separado.
4. Pesquise KYC para entender a finalidade dos documentos, mas adote um conjunto didático explicitamente definido pelo time. Uma pendência documental não deve aparecer como desconto financeiro nem como aprovação real de identidade.

### Dados e materiais para preparar

- Tabela de parâmetros: cenário, cotação BRL/USD, spread, tributo simulado, base do tributo, tarifa USD, preço da cota USD, precisão e regra de arredondamento. Publique a versão usada no recibo.
- Três documentos FICTÍCIOS: ficha cadastral com identificador TESTE-001, endereço inventado e declaração de origem dos recursos. Não gere CPF válido, imagem de documento real ou assinatura de terceiro.
- Casos de KYC: todos os documentos presentes; comprovante ausente; dados inconsistentes. O checklist registra recebido, pendente ou precisa de revisão, com uma orientação compreensível.
- Há um kit baixável com parâmetros dos dois cenários, resultados esperados e modelos textuais de KYC. Ele é um ponto de partida que o time pode adaptar e versionar.

### Exemplo de aplicação (fictício): Dois cenários conferíveis, sem taxa real

A: R$ 10.200 − 1% simulado = R$ 10.098. Câmbio efetivo: 5,00 × 1,02 = 5,10 BRL/USD. Conversão: US$ 1.980; menos US$ 10 = US$ 1.970; a US$ 10/cota: 197 cotas. B: com cotação 5,50, câmbio efetivo 5,61 e resultado de 179 cotas. O 1% é uma hipótese didática, não a alíquota vigente de IOF.

### Como testar sua solução

- Confira A e B sem usar o código da solução como gabarito. Planilha ou conta manual devem reproduzir o resultado.
- Inclua aporte zero, negativo, texto inválido, valor insuficiente para a tarifa e valor que gere fração de cota. Explique bloqueio e arredondamento.
- Declare se aceita cotas fracionárias. Se aceitar só inteiras, arredonde a quantidade para baixo e mostre o saldo que não comprou cota; nunca o faça desaparecer.
- Peça a uma pessoa leiga que diga quanto pagou de custo e por que recebeu aquela quantidade. Registre a compreensão, não apenas se o botão funcionou.

### Referências

- [Banco Central · Valor Efetivo Total](https://www.bcb.gov.br/meubc/faqs/p/o-que-e-valor-efetivo-total-vet) (Português): Entenda como câmbio, tarifas e tributos compõem o custo da operação. Use para explicar o custo por moeda estrangeira; diferencie esse custo das taxas posteriores da estrutura.
- [FATF/GAFI · Identidade digital](https://www.fatf-gafi.org/content/dam/fatf/documents/recommendations/Guidance-on-Digital-Identity.pdf) (Inglês · PDF): Leia a introdução e a relação com diligência do cliente. É referência conceitual de identificação e verificação, não uma lista universal de documentos obrigatórios para o protótipo.
- [Python · Aritmética decimal](https://docs.python.org/3/library/decimal.html) (Inglês): Veja precisão e arredondamento em cálculos monetários. A linguagem é opcional: pode-se aplicar a mesma preocupação em outra biblioteca decimal ou planilha.

### Termos para aprofundar

- Banco Central VET custo efetivo câmbio
- aritmética decimal arredondamento financeiro
- KYC identificação verificação diligência
