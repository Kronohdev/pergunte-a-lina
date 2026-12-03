# Os 10 desafios: visão geral

Cada desafio tem um arquivo próprio em [desafios/](desafios/) com o **enunciado completo** (problema, missão, entregas esperadas e níveis de solução) e os **recursos** do site (roteiro, dados a preparar, exemplo, testes, referências e termos de busca).
Fontes: [fontes/desafios-v3.pdf](fontes/desafios-v3.pdf), aba "Recursos" do site e guias e kits em [recursos/](recursos/).

| # | Desafio | Nível | Perfis | Núcleo da entrega | Blockchain | Lina | Kit |
|---|---|---|---|---|---|---|---|
| 1 | [Meu primeiro investimento internacional](desafios/01-meu-primeiro-investimento-internacional.md) | Fácil | Não técnico, Produto, Design, Educação | Experiência educativa de até 15 min sobre cota tokenizada, com teste antes e depois em 3 pessoas ou mais | Conceitual | ✔ | - |
| 2 | [Quanto vira em dólar?](desafios/02-quanto-vira-em-dolar.md) | Fácil | Não técnico, Dados, Produto, Front-end | Simulador R$ → US$ → cotas com recibo explicado; tabela de custos e KYC fictícios | Não | ✔ | [kit](recursos/kits/02/) |
| 3 | [Extrato que qualquer um entende](desafios/03-extrato-que-qualquer-um-entende.md) | Fácil | Não técnico, Dados, IA, Design | Extrato de 12 meses fictícios entendido em 30 s, separando ativo, câmbio, aportes, resgates e taxas | Não | ✔ | - |
| 4 | [Onboarding em 5 minutos](desafios/04-onboarding-em-5-minutos.md) | Médio | UX, Produto, Full-stack, Backend | Cadastro e KYC em até 8 telas e 5 min; cofre de documentos e painel do analista; agente de parecer | Opcional (credenciais verificáveis) | - | - |
| 5 | [O que é a minha cota, afinal?](desafios/05-o-que-e-a-minha-cota-afinal.md) | Médio | Front-end, Web3, Dados, Backend | Página "verifique sua cota": eventos de contrato em testnet viram linha do tempo em português | Sim (testnet) | ✔ | - |
| 6 | [Cartório digital](desafios/06-cartorio-digital.md) | Médio | Blockchain, Backend, Produto, UX | Registro de beneficiários, sucessão em várias jurisdições, parecer e trilha de auditoria | Opcional | - | - |
| 7 | [Compliance que fala português](desafios/07-compliance-que-fala-portugues.md) | Médio | IA, Backend, Dados, Produto | Assistente RAG com citação, abstenção, versionamento, avaliação automática e defesa contra prompt injection | Não | ✔ | [kit](recursos/kits/07/) |
| 8 | [Do Pix à cota em 60 segundos](desafios/08-do-pix-a-cota-em-60-segundos.md) | Difícil | Full-stack, Web3, Mobile, Security | Login com passkey, carteira invisível, Pix simulado por webhook idempotente e cota emitida em testnet em até 60 s | Sim (testnet) | - | - |
| 9 | [Transferência que só passa se puder](desafios/09-transferencia-que-so-passa-se-puder.md) | Difícil | Solidity, Web3, Security, Backend | Contrato com 4 regras de transferência ou mais, mercado secundário entre carteiras aprovadas, fuzzing e invariantes | Sim (testnet) | - | - |
| 10 | [Não caia no golpe nem deixe invadir](desafios/10-nao-caia-no-golpe-nem-deixe-invadir.md) | Difícil | Security, Web3, Backend, UX | Verificador "isto é oficial?", decodificador de transações e correção do laboratório vulnerável (repositório na plataforma) | Sim | ✔ | (laboratório na plataforma) |

## Recursos compartilhados
- Os kits [02](recursos/kits/02/) e [07](recursos/kits/07/) trazem parâmetros, documentos fictícios e gabarito prontos. **D-7:** mantenha `perguntas-gabarito.json` e o README **fora** do índice do assistente.
- [recursos/recursos.json](recursos/recursos.json): dados estruturados da aba "Recursos" dos 10 desafios.
- Cada desafio também tem um vídeo próprio no site (aba Enunciado → "Vídeo do desafio").

## Pontos de atenção entre desafios
- **Demo sem login (9.2-A d):** D-4, D-5, D-8 e D-9 precisam de entrada de demonstração ou carteira de teste embutida.
- **Testnet:** D-5, D-8 e D-9 exigem contrato publicado em rede de teste, com link para o explorador.
- **D-10:** o repositório do laboratório vulnerável fica na área de Times. Só a nossa cópia isolada pode ser testada.
- **Integração:** D-6 (nível difícil) liga portabilidade e resgate ao mercado secundário do D-9.
