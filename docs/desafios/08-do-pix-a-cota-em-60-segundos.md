# D-8 · Do Pix à cota em 60 segundos

**Dificuldade:** Difícil · **Perfis:** Full-stack Web3 Mobile Security · **Tags:** Passkey Carteira invisível Pix simulado Webhook Liquidação atômica

> Fonte: enunciado oficial (desafios-v3.pdf) + aba "Recursos" do site (recursos-dados.js / 08-guia.md, revisão 28/10/2026).

## Enunciado

*Para a cota ser mesmo do investidor, é ele quem precisa ter a carteira e assinar, mas o cliente típico tem 55 anos, usa iPhone e nunca vai instalar MetaMask nem guardar 12 palavras num papel. Seu desafio é simular a jornada completa: a pessoa entra com e-mail ou biometria, paga com Pix (simulado) e recebe a cota tokenizada na carteira em menos de 60 segundos, sem ver seed phrase, gás ou a palavra blockchain. Depois, o caminho de volta: um resgate assinado em português.*

### COMO PODERÍAMOS...

Como poderíamos fazer alguém pagar com Pix e receber a cota tokenizada em menos de 60 segundos, com login por e-mail ou biometria, sem nunca ver termos técnicos?

### O PROBLEMA

A infraestrutura Web3 costuma expor detalhes importantes para engenheiros e confusos para usuários comuns. Para ter uma cota tokenizada de verdade, a pessoa precisa de uma carteira. Criar a carteira, guardar uma frase de 12 palavras, pagar gás e assinar mensagens técnicas cria uma barreira alta, e o cliente típico, que tem 55 anos, usa iPhone e nunca instalou nada de cripto, para no primeiro passo.

São duas exigências que puxam em direções opostas. A cota precisa ser da pessoa, controlada por ela, e a experiência precisa parecer um app financeiro comum. Cada termo técnico que aparece na tela é um ponto de abandono.

### SUA MISSÃO

Construir uma jornada de até 60 segundos: login simples, pagamento simulado via Pix, criação ou uso de carteira em segundo plano, recebimento da cota na rede de teste e recibo final, mantendo o controle nas mãos do usuário.

Publique um contrato de cotas em rede de teste e simule o Pix com um serviço próprio que confirma o pagamento por webhook, com usuários fictícios e casos de falha. Meça o tempo da jornada e mostre onde a tecnologia fica invisível e onde o usuário precisa tomar uma decisão consciente, como assinar um resgate.

### O QUE É ESPERADO NA SOLUÇÃO

- Login por e-mail, passkey ou mecanismo equivalente, sem frase de recuperação visível.

- Carteira criada ou conectada em segundo plano, sem que o usuário precise entender o que é uma carteira.

- Pix simulado confirmado por webhook idempotente (o mesmo pagamento nunca emite cotas duas vezes) e cota emitida ou transferida na rede de teste em seguida.

- Mensagem legível, em português, antes de qualquer assinatura, dizendo exatamente o que está sendo autorizado.

- Recibo final com o que foi pago, quantas cotas foram recebidas e onde conferir, com a jornada cronometrada em vídeo.

- Testes dos casos de falha (pagamento não confirmado, rede indisponível, webhook repetido) e, no nível difícil, recuperação de acesso, limites, a ponte com a conta de custódia (pagamento só sai após validação on-chain) e liquidação atômica com testes de concorrência.

### NÍVEIS DE SOLUÇÃO

- **Fácil (explorar):** Protótipo da jornada inteira mostrando onde a tecnologia fica invisível e onde o usuário toma uma decisão consciente, com o tempo estimado de cada passo.

- **Médio (construir):** Fluxo funcional em rede de teste: login com e-mail ou passkey, carteira criada em segundo plano, Pix simulado confirmado por webhook idempotente, cota emitida e recibo, com vídeo cronometrado e testes dos casos de falha.

- **Difícil (ir além):** Conta inteligente com passkey, gás patrocinado, recuperação de acesso por guardiões e limite diário de movimentação. E a ponte com o dinheiro fora da blockchain: um serviço verificador que só libera o pagamento de um resgate em uma conta de custódia simulada depois de validar, de forma determinística, os eventos do contrato (resgate assinado pelo cotista certo, cotista elegível, valor da cota vigente), com ordem idempotente e trilha de auditoria. Para ir mais além ainda, liquidação atômica: cotas e pagamento trocam de mãos na mesma transação ou nada acontece, com testes de concorrência e invariantes.

## Recursos

**Foco:** Unir uma jornada simples a um processamento consistente: cada pagamento simulado pode gerar a posição uma única vez.

Guia original: [../recursos/08-guia.md](../recursos/08-guia.md)

### Por onde começar

1. Desenhe a experiência em linguagem comum: entrar, informar valor, confirmar pagamento simulado e ver recibo. Reserve a explicação técnica para uma camada de detalhes.
2. Modele estados separados para cobrança, confirmação, emissão e recibo. Uma tela de sucesso só aparece depois da confirmação da operação correspondente.
3. A API Pix oficial serve de referência para mensagens e identificadores; crie um provedor simulado local. Documentação pública não dá acesso ao arranjo Pix nem dispensa contratação de um provedor em produção.
4. Planeje idempotência e recuperação: identificador único do pagamento, gravação durável do processamento e reconciliação com a transação. Não dependa só de uma variável em memória.

### Dados e materiais para preparar

- Crie uma cobrança DEMO com txid, valor, estado e vencimento fictícios. Use QR de demonstração sem chave ou instrução de pagamento real.
- Prepare eventos de webhook: confirmado, repetido, fora de ordem, valor divergente e assinatura inválida. O simulador deve deixar explícito como autentica esses eventos.
- Use contrato e carteiras de testnet, com ambiente, dependências e instruções de execução documentados. Nenhuma chave privada pode ficar no repositório.
- Prepare recibo com id do pagamento simulado, valor, quantidade, estado, rede e transação. Defina início e fim da medição dos 60 segundos para que o vídeo seja verificável.

### Exemplo de aplicação (fictício): Um webhook repetido não pode repetir a compra

O evento DEMO-PAG-001 informa R$ 100 confirmados. O processamento emite 10 cotas fictícias e salva a transação. O mesmo evento chega novamente: a API devolve o estado já registrado, sem emitir mais 10 cotas. Se a emissão foi enviada e a rede caiu antes da resposta, a solução reconcilia a transação antes de tentar outra emissão.

### Como testar sua solução

- Dispare duas confirmações simultâneas e repita após reiniciar o servidor. Verifique uma única emissão e um único recibo lógico.
- Teste webhook falso, pagamento vencido, valor incorreto, rede indisponível e transação rejeitada. Nenhum deve virar sucesso silencioso.
- Explique a autorização antes de qualquer assinatura e mostre o que acontece na perda de acesso. Passkey autentica a pessoa; a estratégia de custódia ainda precisa ser definida.
- No nível avançado, explicite que Pix e blockchain não compartilham uma única transação de banco de dados. Delimite o que é atômico no ambiente simulado e como falhas entre sistemas são reconciliadas.

### Referências

- [Banco Central · API Pix](https://github.com/bacen/pix-api) (Português): Explore a especificação e os exemplos para modelar cobranças e notificações no simulador. Registre a versão consultada; não conecte pagamentos reais na demonstração.
- [Stripe · Requisições idempotentes](https://docs.stripe.com/api/idempotent_requests) (Inglês): Use o conceito de repetir uma requisição sem duplicar seu efeito. É referência de desenho de API, não uma indicação para usar Stripe como integração Pix.
- [W3C · Web Authentication](https://www.w3.org/TR/webauthn-2/) (Inglês): Consulte o modelo de credenciais de chave pública para login. Avalie origem, desafio e verificação no servidor ao escolher uma implementação de passkeys.

### Termos para aprofundar

- API Pix webhook txid simulador
- idempotência pagamentos reconciliação outbox
- WebAuthn passkeys recuperação de conta
