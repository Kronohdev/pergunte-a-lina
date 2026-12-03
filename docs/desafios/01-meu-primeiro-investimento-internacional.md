# D-1 · Meu primeiro investimento internacional

**Dificuldade:** Fácil · **Perfis:** Não técnico Produto Design Educação · **Tags:** Jogo no navegador Vídeo Mini-aulas App Quiz

> Fonte: enunciado oficial (desafios-v3.pdf) + aba "Recursos" do site (recursos-dados.js / 01-guia.md, revisão 28/10/2026).

## Enunciado

*Milhões de brasileiros com renda para investir nunca puseram um real fora do país. O que falta não é dinheiro. Falta vocabulário, e sobra receio. Termos como offshore, cota, token e custodiante soam a golpe ou a coisa de milionário. Seu desafio é criar uma experiência digital curta e envolvente (jogo no navegador, vídeo, série de mini-aulas interativas ou app) que leve alguém que nunca investiu de "não sei nada" a "sei o que é uma cota tokenizada e seus riscos" em 15 minutos, publicada em um link, e provar que a pessoa aprendeu.*

### COMO PODERÍAMOS...

Como poderíamos ensinar, de forma curta e divertida, o que é investir fora do país com cotas tokenizadas, para alguém que nunca investiu?

### O PROBLEMA

Tecnologia financeira só cumpre seu papel quando o usuário entende o que está comprando. Palavras como tokenização, carteira, custódia, rede e contrato inteligente aparecem em materiais de venda, termos de uso e conversas com assessores, e a maioria das pessoas responde de um de dois jeitos: desconfia e não investe, ou confia demais em algo que não compreende. Nenhum dos dois caminhos é bom para o investidor nem para quem oferece o produto.

O problema não é só de vocabulário. Muita gente sabe repetir "token é um registro em blockchain" sem conseguir responder o que esse registro garante, o que ele não garante e o que acontece se a empresa que emitiu a cota deixar de existir. Simplificar até ficar impreciso não resolve. O que resolve é explicar corretamente, com analogias que aguentam uma pergunta difícil, sem exigir formação em finanças ou computação.

### SUA MISSÃO

Criar uma experiência de aprendizagem de até 15 minutos que leve alguém de "não sei o que é uma cota tokenizada" a "consigo explicar o que ela representa, o que ela não garante e quais são seus principais riscos".

A Lina, personagem de educação financeira da Glina, pode ser a guia da experiência: quem apresenta cada conceito, faz as perguntas e comemora os acertos. Escolha o formato digital que o seu time domina: jogo no navegador, vídeo, série de mini-aulas interativas, chatbot educativo ou app. Defina com clareza para quem é a experiência: um adolescente, um adulto que nunca investiu, um pai que quer entender antes de decidir. Publique em um link que qualquer pessoa abre no celular. Teste com pessoas reais desse perfil. O ponto de chegada é a pessoa explicar, com as próprias palavras, o que é uma cota tokenizada e quais perguntas ela deve fazer antes de investir.

### O QUE É ESPERADO NA SOLUÇÃO

- Uma experiência digital publicada em um link (jogo no navegador, vídeo, mini-aulas interativas, chatbot ou app), com começo, meio e fim, que caiba em 15 minutos.

- Explicação correta e em linguagem simples de cinco conceitos: cota, tokenização, carteira, registro e risco. Cada conceito com pelo menos uma analogia e um exemplo.

- Uma etapa sobre risco e perfil: a pessoa descobre seu perfil de investidor e entende, com um exemplo, por que diversificar entre moedas e ativos reduz o risco.

- Uma forma de medir se a pessoa realmente aprendeu, como teste antes e depois, ou uma tarefa em que ela explica o conceito com as próprias palavras.

- Evidência de teste com pelo menos 3 pessoas do público escolhido, com o que funcionou e o que precisou mudar.

- Nenhuma promessa de rentabilidade e nenhuma frase que pareça recomendação de investimento.

### NÍVEIS DE SOLUÇÃO

- **Fácil (explorar):** Uma experiência digital publicada: um jogo de escolhas no navegador, um vídeo animado de até 5 minutos ou uma trilha de mini-aulas interativas, cobrindo 5 conceitos, com a Lina como narradora ou guia, com um teste de compreensão antes e depois aplicado a 3 pessoas fora do time.

- **Médio (construir):** A experiência como jogo ou app completo, jogável no celular, com pontuação, feedback por resposta e trilha que se adapta aos erros da pessoa, mais um questionário de perfil de investidor (tolerância a risco, horizonte, objetivo) e um simulador de diversificação: guardar tudo em real, tudo em dólar ou dividir, e ver o resultado em 10 anos.

- **Difícil (ir além):** Versão com métricas de aprendizado por lição, identificação automática dos conceitos que a pessoa não entendeu, adaptação da explicação e uma versão da Lina para adolescentes de escolas públicas, com linguagem e exemplos da idade deles.

## Recursos

**Foco:** Transformar cinco conceitos financeiros em decisões que uma pessoa iniciante consiga explicar com suas próprias palavras.

Guia original: [../recursos/01-guia.md](../recursos/01-guia.md)

### Por onde começar

1. Escolha um público específico e converse sobre suas dúvidas antes de desenhar a experiência. Escreva uma frase que a pessoa deve conseguir dizer ao final para cada conceito: cota, tokenização, carteira, registro e risco.
2. Organize uma trilha curta: uma situação cotidiana, uma escolha, a consequência e uma explicação. Reserve tempo dentro dos 15 minutos para verificar compreensão. Vídeo, jogo e protótipo navegável podem seguir o mesmo roteiro.
3. Separe representação digital, direitos descritos nos documentos e desempenho do investimento. Mostre que possuir um token não impede perdas, não garante liquidez e não prova sozinho que um ativo existe.
4. Prepare perguntas equivalentes antes e depois, sem ensinar o gabarito no enunciado. Peça à pessoa que explique uma decisão, além de marcar uma alternativa; registre onde a explicação ou a interface precisou mudar.

### Dados e materiais para preparar

- Monte um glossário com termo, explicação de uma frase, analogia, limite da analogia e fonte. Exemplo de limite: um registro público pode mostrar uma movimentação, mas não a qualidade do investimento.
- Crie três cartões de cenário: ativo sobe e dólar cai; ativo cai e dólar sobe; necessidade de resgate antes do prazo. Todos os números são inventados e devem ser apresentados como simulação.
- Use uma ficha anônima por participante: código P01, tempo gasto, respostas antes/depois, dificuldade observada e ajuste feito. Não publique nome ou informação financeira dos voluntários.

### Exemplo de aplicação (fictício): Uma pergunta que revela compreensão

Cenário fictício: o preço da cota em dólar permanece igual, mas o dólar vale menos em reais. Pergunte se o saldo em reais pode cair e por quê. Depois: “O registro em blockchain impediria essa perda?”. A resposta esperada distingue câmbio, preço do ativo e registro; a tecnologia não elimina esses riscos.

### Como testar sua solução

- A pessoa consegue explicar o conceito sem repetir uma frase decorada? Compare erros por conceito, além da pontuação total.
- Cronometre o percurso com pelo menos as três pessoas previstas no enunciado; observe leitura, escolhas e tempo de espera.
- Teste no celular, com texto ampliado e sem áudio. Inclua legenda/transcrição quando houver vídeo e não comunique acerto ou erro somente por cor.
- Na apresentação, mostre uma tela antes/depois do teste e a razão da mudança. Um resultado pequeno e observado vale mais que uma porcentagem de aprendizado inventada.

### Referências

- [CVM · Risco e retorno](https://www.gov.br/investidor/pt-br/investir/antes-de-investir/entenda-as-caracteristicas-dos-investimentos/risco-e-a-relacao-risco-x-retorno) (Português): Leia a explicação sobre risco de mercado e oscilações. Use-a para revisar a precisão das analogias e evitar que uma experiência educativa prometa segurança ou retorno.
- [CVM · Cuidados ao investir](https://www.gov.br/investidor/pt-br/investir/cuidados-ao-investir/evitando-problemas) (Português): Pesquise riscos e cuidados do investidor. Use como base para uma etapa sobre perguntas a fazer antes de investir, lembrando que diversificação não elimina todos os riscos.
- [W3C WAI · Estrutura de páginas](https://www.w3.org/WAI/tutorials/page-structure/) (Inglês): Consulte a organização por títulos e regiões. Aplique à sequência de aprendizagem para facilitar orientação e leitura com tecnologias assistivas.

### Termos para aprofundar

- educação financeira risco cambial diversificação
- teach-back avaliação de aprendizagem
- linguagem simples acessibilidade cognitiva
