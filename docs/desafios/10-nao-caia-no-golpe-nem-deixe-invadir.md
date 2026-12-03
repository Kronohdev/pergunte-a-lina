# D-10 · Não caia no golpe nem deixe invadir

**Dificuldade:** Difícil · **Perfis:** Security Web3 Backend UX · **Tags:** Verificador Decodificador Laboratório de segurança Correções com testes Antiphishing

> Fonte: enunciado oficial (desafios-v3.pdf) + aba "Recursos" do site (recursos-dados.js / 10-guia.md, revisão 28/10/2026).

## Enunciado

*Golpistas se passam por assessores e por fintechs com perfis falsos, PDFs com logo e áudios gerados por IA, e o investidor não tem como conferir se aquilo é oficial. Do outro lado, a blockchain pode ser segura e o sistema que a atualiza, com seu banco de dados e seu painel, não. Seu desafio tem duas frentes: dar ao investidor um jeito de verificar em 10 segundos se uma mensagem, link ou carteira veio da empresa, e encontrar e corrigir as falhas de um sistema propositalmente vulnerável que a organização fornece, mostrando o problema e a defesa na sua própria cópia.*

### COMO PODERÍAMOS...

Como poderíamos permitir que o investidor verifique em 10 segundos se uma comunicação é legítima, e como o sistema que atualiza a blockchain se protege de quem tenta invadir?

### O PROBLEMA

Golpistas se passam por assessores e por fintechs com perfis falsos, PDFs com logo e áudios gerados por inteligência artificial. O investidor não tem como conferir se aquela mensagem, aquele link ou aquela carteira são oficiais, e quando cai, a empresa descobre tarde e sem um processo de resposta.

O golpe moderno também não depende só de links falsos. A pessoa pode entrar em um site que parece legítimo e assinar uma mensagem ou uma permissão que dá acesso excessivo aos seus ativos. A carteira mostra dados técnicos demais e contexto de menos: não diz, em português, o que vai acontecer se ela clicar em confirmar. O problema tem dois lados: verificar se algo é oficial antes de agir, e entender o que se está autorizando antes de assinar.

Há ainda um terceiro lado. Os registros na blockchain são difíceis de adulterar, mas quem escreve neles é um sistema comum: um servidor com login, um painel de administração, um banco de dados sem criptografia, um formulário que recebe documentos. Se alguém entra nesse sistema, não precisa quebrar a blockchain: basta fazer o sistema escrever a mentira. Comandos injetados pelo banco de dados, scripts escondidos em páginas e arquivos, senhas fracas, segredos deixados no código, falta de limite de requisições e sobrecarga até derrubar o serviço (negação de serviço, o DDoS) são as portas clássicas. Um sistema que atualiza um registro financeiro precisa ter essas portas fechadas e provar isso.

### SUA MISSÃO

Dar ao investidor um jeito de verificar em 10 segundos se uma mensagem, link ou carteira veio mesmo da empresa, e traduzir, em português, o que ele está prestes a autorizar antes de qualquer assinatura.

Comece pelo protocolo: como o investidor confere se algo é oficial e como a empresa responde nos primeiros 30 minutos de um golpe. Depois, entre no laboratório de segurança: a organização publica um repositório com um sistema fictício propositalmente vulnerável (login, painel, envio de documentos, banco de dados e a rotina que grava na rede de teste). O time baixa, hospeda a própria cópia, encontra as falhas, demonstra o impacto na sua cópia e corrige, com testes que provam que a porta fechou. Só a cópia do próprio time pode ser testada. Se o time tiver desenvolvedores Web3, avance também para a camada da carteira: decodificar uma transação fictícia, classificar o risco e mostrar um resumo humano do que vai sair da carteira, para quem e por quê.

### O QUE É ESPERADO NA SOLUÇÃO

- Protocolo de verificação para o investidor (selo, código de sessão ou página "isto é oficial?") e roteiro de resposta da empresa nos primeiros 30 minutos de um golpe.

- Serviço em que a pessoa cola um link, um código de mensagem ou um endereço de carteira e recebe "oficial" ou "não reconhecido", verificado contra um registro assinado.

- Relatório do laboratório: as falhas encontradas no sistema fornecido, ordenadas por gravidade, com a demonstração feita na cópia do próprio time e o que um invasor conseguiria fazer com cada uma.

- Correções no código com testes automatizados que provam que cada falha foi fechada, mais as defesas de base: limite de requisições contra sobrecarga (negação de serviço), validação de entrada, segredos fora do código, senhas e sessões bem tratadas.

- Decodificação de transações fictícias: qual função, quais parâmetros, qual contrato, com alerta para autorização excessiva ou endereço desconhecido.

- Resumo do efeito da transação em uma ou duas frases em português e classificação de risco (baixo, atenção, perigo) com justificativa. A Lina pode ser quem dá o alerta, com um tom que chame atenção sem assustar.

- Demonstração com casos legítimos e maliciosos, mostrando acertos, erros e a taxa de falsos positivos.

- No nível avançado: simulação da transação (saldo e permissões antes e depois), assinatura verificável dos comunicados oficiais, testes automatizados das heurísticas e monitoramento do sistema com alerta de incidente.

### NÍVEIS DE SOLUÇÃO

- **Fácil (explorar):** Protocolo de verificação para o investidor (selo, código de sessão ou página "isto é oficial?"), roteiro de resposta da empresa nos primeiros 30 minutos de um golpe, 5 exemplos de mensagens falsas classificados e uma revisão do sistema fornecido apontando, sem código, onde ele parece frágil e por quê.

- **Médio (construir):** Serviço que verifica um link, um código de mensagem ou um endereço de carteira contra um registro assinado, mais o laboratório: hospedar a própria cópia do sistema vulnerável, encontrar e demonstrar pelo menos três falhas, corrigi-las e provar a correção com testes.

- **Difícil (ir além):** Todas as falhas do sistema fornecido corrigidas e cobertas por testes, teste de sobrecarga na própria cópia (negação de serviço) com o serviço se mantendo de pé, limite de requisições e registro de tentativas suspeitas com alerta de incidente, decodificação e simulação da transação antes da assinatura com classificação de risco, heurísticas contra phishing, comunicados oficiais com assinatura verificável em rede de teste e testes contra falsos positivos.

## Recursos

**Foco:** Conectar a orientação ao investidor a evidências técnicas de defesa, cobrindo golpes e vulnerabilidades da aplicação.

Guia original: [../recursos/10-guia.md](../recursos/10-guia.md)

### Por onde começar

1. Desenhe dois percursos: a pessoa que recebeu uma mensagem suspeita e o time que precisa conter o incidente. Defina o que o verificador consegue concluir e onde precisa admitir incerteza.
2. Crie um registro de canais oficiais do cenário com assinatura, versão, validade e revogação. Estar nessa lista prova correspondência com o registro, não que qualquer mensagem ou investimento seja seguro.
3. Use somente uma cópia local isolada do laboratório autorizado. Se não houver pacote fornecido pela organização, documente uma aplicação de treino escolhida como substituta; não investigue sistemas da Glina ou terceiros.
4. Para cada falha, descreva reprodução local, impacto, causa, correção e teste de regressão. Priorize evidências de que o comportamento foi corrigido, além do resultado de um scanner.

### Dados e materiais para preparar

- Prepare URLs com domínio .example, mensagens sintéticas e carteiras de teste. Misture canal reconhecido, canal desconhecido, domínio parecido, registro vencido e tentativa de urgência artificial.
- Monte casos de transação fictícia com contrato, função, parâmetros, permissões antes/depois e explicação esperada. Destaque autorização de gasto excessiva e contrato não reconhecido.
- Crie uma matriz de ameaças do laboratório: acesso indevido a outro perfil, entrada não validada, sessão expirada e segredo exposto no código de treino. Use contas e segredos descartáveis exclusivos da cópia local.
- Escreva um roteiro de 30 minutos com responsável, canal de aviso, preservação de evidência, revogação do registro afetado e orientação ao investidor. Não envie mensagens reais durante a simulação.

### Exemplo de aplicação (fictício): “Não reconhecido” não significa “golpe comprovado”

Um link parecido com o oficial, mas ausente do registro assinado, recebe “Não reconhecido neste registro; confirme pelo canal oficial”. Um link registrado pode ser mostrado como reconhecido, junto da versão e validade da lista. Se a assinatura falhar ou a lista estiver vencida, a solução informa que não consegue confirmar, em vez de emitir um selo de segurança.

### Como testar sua solução

- Meça acertos e falsos positivos separadamente em mensagens legítimas e suspeitas. Mostre exemplos de erro e a consequência para o usuário.
- Teste assinatura inválida, registro antigo e revogação. Confirme que cache não mantém indefinidamente uma informação desatualizada.
- Execute o teste local de cada vulnerabilidade antes e depois da correção. Registre os resultados e a versão do código examinada.
- Teste sessão, permissões e limites de requisição com carga controlada no laboratório. Proteção por limite de requisições é uma camada, não uma promessa de impedir qualquer ataque de indisponibilidade.

### Referências

- [CERT.br · Cartilha e fascículos](https://cartilha.cert.br/fasciculos/) (Português): Consulte os fascículos de golpes e autenticação para redigir alertas e orientações compreensíveis ao investidor.
- [OWASP · Juice Shop](https://owasp.org/projects/juice-shop) (Inglês): Aplicação deliberadamente vulnerável para treinamento. Pode apoiar uma cópia local do laboratório; use apenas ambiente próprio e delimitado, com dados de teste.
- [OWASP · ASVS](https://asvs.owasp.org/) (Inglês): Escolha controles verificáveis relacionados às falhas do laboratório e transforme-os em evidências antes/depois. Não declare certificação a partir de uma demonstração parcial.
- [OWASP · Logs de aplicação](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) (Inglês): Consulte quais eventos registrar e quais dados excluir. Planeje evidências de auditoria sem gravar senhas, tokens de sessão ou documentos pessoais nos logs.

### Termos para aprofundar

- CERT.br phishing golpes canais oficiais
- OWASP ASVS autenticação controle de acesso
- registro assinado revogação decodificação de transações
