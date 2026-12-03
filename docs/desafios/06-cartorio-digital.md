# D-6 · Cartório digital

**Dificuldade:** Médio · **Perfis:** Blockchain Backend Produto UX · **Tags:** Registro Beneficiários Múltiplas jurisdições Auditoria Rede de teste

> Fonte: enunciado oficial (desafios-v3.pdf) + aba "Recursos" do site (recursos-dados.js / 06-guia.md, revisão 28/10/2026).

## Enunciado

*Registrar quem herda, provar quem é o beneficiário e aplicar a regra certa em cada país: hoje isso passa por cartório, papel e meses de espera. Seu desafio é criar um cartório digital de registros para a estrutura fictícia: o investidor cadastra e altera beneficiários e instruções, a estrutura sabe qual regra vale em cada jurisdição, e o beneficiário tem um caminho claro e seguro para provar quem é e assumir a posição, sem que o software finja substituir a lei.*

### COMO PODERÍAMOS...

Como poderíamos criar um cartório digital em que o investidor registra beneficiários, o beneficiário prova quem é e recebe a posição, e a regra aplicada respeita a jurisdição de cada um?

### O PROBLEMA

O maior motivo para uma família investir fora do país é a sucessão: evitar anos de inventário e impostos elevados. Ativos digitais podem ser transferidos em segundos, mas sucessão envolve identidade, documentos, direitos e contestação. Muitas vezes o beneficiário nem sabe que o ativo existe, porque o titular preferiu não contar. Quando descobre, não sabe a quem procurar, o que provar nem o que assinar. E a estrutura precisa ter certeza de que quem está pedindo é a pessoa certa, com atestado de óbito, documentos e alguma prova de identidade, como reconhecimento facial.

A complicação cresce quando as pessoas estão em países diferentes. A regra de sucessão do país da estrutura pode não ser a mesma do país do beneficiário, e pode existir uma regra local que impeça o recebimento direto. Alguém precisa consolidar as regras de cada jurisdição e decidir qual vale em cada caso, com um parecer que aprova, nega ou pede mais documentos. Depois disso, o beneficiário ainda escolhe: assumir a posição do titular (portabilidade) ou resgatar tudo, mesmo pagando a penalidade de saída antecipada. Uma automação irreversível, que transfere tudo ao detectar inatividade, causa mais problemas do que resolve: o titular pode estar vivo e internado, um beneficiário pode ser menor de idade, duas partes podem discordar.

### SUA MISSÃO

Criar um cartório digital de registros para a estrutura fictícia: cadastro e alteração de beneficiários e instruções pelo titular, comunicação do evento sucessório, verificação de quem é o beneficiário, uma máquina de múltiplas jurisdições que aplica a regra certa a cada caso, e registro de tudo em uma trilha de auditoria. A solução precisa deixar explícito o que a tecnologia resolve e o que continua dependendo de processo jurídico ou humano.

Invente duas famílias fictícias em países diferentes, com casos de exceção (beneficiário menor de idade, conflito entre partes, regra local que impede o recebimento direto) e defina as regras fictícias de cada jurisdição. Decida como o beneficiário entra em contato quando não sabia de nada (telefone, e-mail, aplicativo, assessor), como prova quem é e o que acontece depois: portabilidade da posição ou resgate com penalidade. O registro pode ser um sistema convencional ou um contrato em rede de teste. O que importa é que nenhuma mudança aconteça fora das regras e sem registro.

### O QUE É ESPERADO NA SOLUÇÃO

- Cadastro de beneficiários com percentuais e instruções, que o titular revisa e pode alterar a qualquer momento, com histórico de cada alteração.

- Fluxo de comunicação do evento sucessório: como a estrutura fica sabendo, como o beneficiário é localizado e por onde ele entra em contato, inclusive quando não sabia do investimento.

- Verificação do beneficiário: documentos, atestado de óbito e alguma prova de identidade (reconhecimento facial simulado, por exemplo), com confirmação de mais de uma pessoa de confiança e prazo de contestação.

- Máquina de múltiplas jurisdições: a solução identifica o país da estrutura e o do beneficiário, aplica a regra que vale e gera um parecer de compliance (aprova, nega ou pede documentos) com a justificativa.

- Duas saídas para o beneficiário: assumir a posição do titular (portabilidade) ou resgatar, com a penalidade fictícia de saída antecipada calculada e explicada.

- Trilha de auditoria: quem registrou, quem confirmou, quando, qual regra foi aplicada e o que foi executado.

- Nos níveis técnicos: estados e transições explícitos, testes das transições (inclusive confirmações concorrentes e revogação) e um documento curto dizendo o que o sistema resolve e o que continua dependendo da lei.

### NÍVEIS DE SOLUÇÃO

- **Fácil (explorar):** Jornada mapeada (titular, beneficiário, assessor, estrutura) em dois países fictícios, o protótipo das telas e comunicações do beneficiário, e uma tabela de regras por jurisdição dizendo o que vale em cada caso.

- **Médio (construir):** Cartório digital funcional: registro de beneficiários com percentuais e histórico, comunicação e verificação do beneficiário com confirmação por 2 de 3 pessoas de confiança, regra da jurisdição aplicada automaticamente com parecer gerado, e trilha de auditoria, em sistema ou em rede de teste, com testes das transições de estado.

- **Difícil (ir além):** Prazo de contestação antes de executar, revogação pelo titular, guardiões substituíveis, beneficiário menor de idade, máquina de múltiplas jurisdições que aceita um país novo sem reprogramar, portabilidade da posição e resgate com penalidade ligados ao mercado secundário do desafio 9, e testes que provam que nenhuma transferência acontece fora das regras.

## Recursos

**Foco:** Organizar beneficiários, evidências e decisões de sucessão em um fluxo auditável, com regras didáticas e revisão humana.

Guia original: [../recursos/06-guia.md](../recursos/06-guia.md)

### Por onde começar

1. Comece pela jornada de quem recebe a notícia, identifica o investimento, comprova vínculo e escolhe o próximo passo. Inclua a pessoa que não sabia que era beneficiária.
2. Crie duas jurisdições fictícias, A e B, e explicite suas diferenças. Essas regras são hipóteses do laboratório; não atribua a um país real uma regra sucessória inventada.
3. Modele estados e permissões: indicação, alteração, comunicação de evento, conferência, contestação, decisão e execução. Separe quem solicita de quem confirma e quem executa.
4. Diferencie autenticidade de um documento, validade da regra e autorização da operação. Um registro ou assinatura digital não resolve, por si, disputa de herança ou conflito de leis.

### Dados e materiais para preparar

- Monte duas famílias fictícias, beneficiários e percentuais que somem 100%. Registre versões das instruções e inclua um caso em que o titular revoga a indicação anterior.
- Escreva uma tabela de regras A/B com documentos exigidos no cenário, número de confirmações independentes, prazo fictício de contestação, destino e fórmula de penalidade simulada.
- Prepare documentos textuais FICTÍCIOS de comunicação do evento, comprovação de vínculo e conferência. Não use certidões ou biometria reais.
- Estruture a trilha com caso, ator/papel, ação, instante, estado anterior/novo e versão da regra. Dados pessoais ficam fora de um registro público; a auditoria deve ter acesso controlado.

### Exemplo de aplicação (fictício): Duas regras, uma decisão explicável

No cenário A, a execução exige duas confirmações de pessoas distintas e ausência de contestação no prazo de teste. No B, exige também revisão de um analista. Se faltar essa revisão, o caso B permanece pendente mesmo com duas confirmações. A justificativa mostra o item da regra fictícia que impede avançar, sem declarar uma conclusão jurídica sobre um país real.

### Como testar sua solução

- Teste soma de percentuais diferente de 100%, beneficiário duplicado e mudança após início da análise.
- Envie duas confirmações da mesma pessoa e confirme que não contam como duas testemunhas distintas.
- Simule confirmações simultâneas, contestação e revogação concorrentes. Deve haver uma decisão consistente e no máximo uma execução.
- Demonstre portabilidade e resgate com conta da penalidade fictícia. Documente o que segue para avaliação humana e o que não foi implementado.

### Referências

- [OWASP · Autorização](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) (Inglês): Estude a verificação de permissões a cada operação. Transforme sua matriz de papéis em testes de acesso permitido e negado no servidor.
- [OWASP · Logs de aplicação](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) (Inglês): Consulte quais eventos registrar e quais dados excluir. Planeje evidências de auditoria sem gravar senhas, tokens de sessão ou documentos pessoais nos logs.
- [W3C · Credenciais verificáveis](https://www.w3.org/TR/vc-data-model/) (Inglês): Explore os papéis de emissor, titular e verificador. É uma referência opcional para pensar comprovação digital; uma credencial verificável não determina a validade jurídica da sucessão.

### Termos para aprofundar

- máquina de estados trilha de auditoria segregação de funções
- credenciais verificáveis emissor titular verificador
- regras versionadas concorrência idempotência
