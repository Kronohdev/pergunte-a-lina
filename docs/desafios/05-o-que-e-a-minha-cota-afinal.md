# D-5 · O que é a minha cota, afinal?

**Dificuldade:** Médio · **Perfis:** Front-end Web3 Dados Backend · **Tags:** Explorador Rede de teste Indexador Oráculo Linha do tempo

> Fonte: enunciado oficial (desafios-v3.pdf) + aba "Recursos" do site (recursos-dados.js / 05-guia.md, revisão 28/10/2026).

## Enunciado

*"Cota tokenizada" ainda afasta mais do que atrai: o investidor não sabe o que o token representa, onde ele fica, quem pode mexer nele nem como conferir que é dono. Seu desafio é explicar e demonstrar, de um jeito visual e interativo, o ciclo de vida da cota (como nasce, muda de mão e é resgatada) e construir a página "verifique sua cota", em que o investidor confere sozinho o que tem, lendo de um contrato já publicado em rede de teste.*

### COMO PODERÍAMOS...

Como poderíamos explicar e demonstrar, de forma visual e interativa, o que a cota tokenizada representa, como ela nasce, muda de mão e é resgatada, e como o investidor confere isso sozinho?

### O PROBLEMA

Block explorers foram feitos para pessoas técnicas. Para um investidor comum, uma transação aprovada, bloqueada ou revertida aparece como uma coleção de hashes, endereços e códigos de erro. A grande promessa da tokenização, poder verificar por conta própria o que aconteceu com o seu ativo, só gera confiança se o usuário conseguir interpretar o que está verificando.

Hoje, quem tenta conferir sozinho abre uma página cheia de números hexadecimais e não vai adiante. O registro público existe, mas ainda não é legível para quem não é técnico. Falta tradução. Transformar eventos técnicos em uma linha do tempo que uma pessoa leiga leia como uma história, sem perder a ligação com a evidência original.

### SUA MISSÃO

Construir a página "verifique sua cota": o usuário informa uma carteira fictícia e recebe uma linha do tempo, em linguagem humana, do que aconteceu com suas cotas.

Publique um contrato fictício de cotas em rede de teste (ou use um contrato público existente) e gere carteiras de exemplo com transações normais e anômalas. A solução lê os eventos do contrato (emissão, transferência, bloqueio, resgate) e os apresenta como frases simples e datadas, por exemplo "você recebeu 100 cotas em 3 de maio". Quem quiser conferir a evidência técnica original deve conseguir chegar a ela com um clique.

### O QUE É ESPERADO NA SOLUÇÃO

- Leitura de saldo e de eventos do contrato em rede de teste, a partir do endereço da carteira.

- Linha do tempo com emissão, transferência, bloqueio e resgate, em ordem cronológica.

- Tradução de cada evento técnico para português simples, com data, quantidade e contraparte quando fizer sentido. A Lina pode ser quem explica cada evento ("você recebeu 100 cotas em 3 de maio").

- Link para a evidência técnica original (transação no explorador de blocos).

- Tratamento explícito de dados ausentes, transações anômalas ou inconsistências, dizendo o que não foi possível confirmar.

- Nos níveis técnicos: código no repositório, testes da tradução de eventos e, no nível avançado, indexação própria com cache e verificação de consistência.

- No nível difícil: valor da cota publicado on-chain por um oráculo simples, com histórico, e a posição do investidor calculada a partir dele.

### NÍVEIS DE SOLUÇÃO

- **Fácil (explorar):** Explicador interativo publicado como página web ou vídeo animado, mostrando o ciclo de vida da cota a partir de eventos já exportados de um contrato, com teste de compreensão em 5 pessoas.

- **Médio (construir):** Página "verifique sua cota" que lê saldo e eventos de um contrato em rede de teste a partir do endereço da carteira e monta a linha do tempo em português, com link para a transação original.

- **Difícil (ir além):** Indexador próprio com cache, comparação entre estado atual e histórico de eventos, detecção e sinalização de inconsistências, testes automatizados da tradução de cada tipo de evento e um oráculo de valor da cota: um contrato em que o administrador publica o valor diário, com histórico e correção auditável, refletido na linha do tempo do investidor.

## Recursos

**Foco:** Ligar uma explicação simples da cota à evidência verificável de cada movimentação em rede de teste.

Guia original: [../recursos/05-guia.md](../recursos/05-guia.md)

### Por onde começar

1. Desenhe a separação entre cota, token, carteira e documento que descreve direitos. Na tela, explique o que o registro comprova e quais informações continuam fora da blockchain.
2. Escolha uma rede de teste e documente chainId, endereço do contrato, ABI e bloco inicial. Contrato, rede e explorador precisam apontar para o mesmo ambiente.
3. Mapeie eventos para frases em português: emissão, transferência, bloqueio e resgate. ERC-20 oferece Transfer e Approval; bloqueio e certas etapas de resgate podem precisar de eventos próprios.
4. Monte a linha do tempo com identificadores estáveis. Em uma indexação, considere hash da transação e índice do log, confirme o bloco e trate eventos repetidos e reorganizações.

### Dados e materiais para preparar

- Prepare carteiras de teste com saldo zero, recebimento, transferência e operação bloqueada. Inclua ABI, endereços públicos e instruções para reproduzir; nunca publique chaves privadas.
- Crie um mapa com nome do evento, campos, unidade, frase traduzida e link da evidência. Use transações reais da testnet no resultado; dados inventados servem apenas para desenvolver a interface.
- Documente decimals e a diferença entre unidades mínimas e quantidade exibida. Um saldo de 1000000 pode representar uma cota se decimals for 6.
- No nível de oráculo, registre preço, moeda, data da atualização e origem fictícia. Mostre quando o valor está desatualizado; preço publicado não constitui prova de lastro.

### Exemplo de aplicação (fictício): O mesmo evento, duas camadas de leitura

Em uma emissão de teste, Transfer da carteira zero para a carteira do participante pode ser traduzido como “Você recebeu 100 cotas emitidas neste contrato”. Ao expandir, aparecem rede, contrato, quantidade, data e transação. A interface não deve concluir, só a partir desse evento, que houve pagamento ou que os ativos de lastro foram auditados.

### Como testar sua solução

- Compare saldo lido do contrato com saldo reconstruído pelos eventos; sinalize divergência.
- Teste endereço inválido, rede errada, carteira sem eventos, RPC indisponível e metadado ausente. Zero e erro de consulta não são a mesma resposta.
- Verifique a ordenação quando há vários eventos no mesmo bloco e se uma consulta repetida duplica a linha do tempo.
- Peça a uma pessoa que encontre uma movimentação no explorador sem ajuda e explique o que conseguiu confirmar.

### Referências

- [Ethereum · Anatomia de contratos](https://ethereum.org/developers/docs/smart-contracts/anatomy) (Inglês): Leia estado, funções e eventos para identificar quais informações sua interface pode consultar e quais precisam de outra fonte.
- [Ethereum · ERC-20](https://eips.ethereum.org/EIPS/eip-20) (Inglês): Leia métodos de saldo e transferência, aprovação de gastos e eventos. É uma interface técnica; por si só, não comprova lastro, direitos jurídicos nem autorização regulatória.
- [OpenZeppelin · Controle de acesso](https://docs.openzeppelin.com/contracts/5.x/access-control) (Inglês): Compare permissões por proprietário e por papel. Identifique quem pode emitir, bloquear ou alterar regras, e fixe a versão da biblioteca usada no projeto.

### Termos para aprofundar

- ERC-20 Transfer events decimals
- event logs indexer chain reorganization
- testnet block explorer contract verification
