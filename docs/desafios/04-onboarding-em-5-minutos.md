# D-4 · Onboarding em 5 minutos

**Dificuldade:** Médio · **Perfis:** UX Produto Full-stack Backend · **Tags:** Formulário OCR Cofre de documentos Painel do analista Agente de IA

> Fonte: enunciado oficial (desafios-v3.pdf) + aba "Recursos" do site (recursos-dados.js / 04-guia.md, revisão 28/10/2026).

## Enunciado

*Investir fora exige mais documentos do que abrir conta em banco digital, e metade dos cadastros para no meio. Seu desafio é redesenhar o cadastro e a verificação de identidade para que uma pessoa sem conhecimento financeiro conclua em 5 minutos, entendendo o que está assinando, sem baixar a qualidade da verificação. Serve um protótipo clicável de até 8 telas, um formulário funcional ou um assistente que ajuda a preencher e conferir.*

### COMO PODERÍAMOS...

Como poderíamos redesenhar o onboarding para que uma pessoa sem conhecimento financeiro conclua em 5 minutos, entendendo o que está assinando, sem baixar a qualidade da verificação?

### O PROBLEMA

Investir fora do país exige mais documentos do que abrir conta em um banco digital: identidade, comprovante de residência, declaração de residência fiscal, origem dos recursos, termos em outro idioma. Formulários longos, pedidos repetidos e termos incompreensíveis fazem metade dos usuários parar no meio do cadastro.

Ao mesmo tempo, simplesmente remover etapas cria riscos de fraude e de descumprimento de regras. A equipe de compliance precisa das informações e precisa saber o que foi verificado automaticamente e o que precisa de revisão humana. Cada dado pedido precisa ter um motivo, e o usuário precisa entender esse motivo. É assim que se consegue reduzir atrito sem reduzir controle.

### SUA MISSÃO

Criar um onboarding que uma pessoa iniciante consiga concluir e entender, deixando claro o que está sendo verificado, por que cada informação é necessária e quais etapas exigem revisão humana.

Defina uma lista fictícia, mas realista, dos dados e documentos exigidos, três perfis de investidor e os principais motivos de abandono. O time decide o formato: protótipo clicável, formulário funcional ou, no nível avançado, uma prova de atributos sem expor dados além do necessário. Sucesso é uma pessoa sem conhecimento financeiro terminar o cadastro em até 5 minutos. E saber o que assinou. O cadastro não termina no envio: os documentos precisam ser lidos, classificados e conferidos, e o analista precisa de um parecer para decidir.

### O QUE É ESPERADO NA SOLUÇÃO

- Fluxo de ponta a ponta com progresso visível e tempo estimado para terminar.

- Explicação contextual, em uma frase, do motivo de cada dado ou documento solicitado.

- Validações reais dos campos e tratamento de erro e de documento rejeitado: o que aconteceu, o que fazer e como reenviar.

- Separação clara entre o que é verificado automaticamente e o que vai para decisão humana, visível para o usuário e para o analista.

- Demonstração dos caminhos de exceção, como documento incompleto ou rejeitado, com perfis fictícios de investidor.

- No nível médio: cofre de documentos com classificação, extração de campos, busca em linguagem natural e checklist do que falta ou venceu, com código no repositório e instruções para rodar.

- No nível difícil: parecer gerado por agente a partir de fontes públicas fictícias, com evidências, nível de risco sugerido e o que não foi possível verificar, sempre com decisão final humana.

### NÍVEIS DE SOLUÇÃO

- **Fácil (explorar):** Protótipo navegável publicado em um link (Figma, Lovable ou similar), com no máximo 8 telas e uma tabela dizendo qual dado cada tela cobre e por que ele é pedido.

- **Médio (construir):** Fluxo funcional com validações (CPF, CEP, datas), leitura automática de documento com confirmação do usuário (OCR ou simulação), API de verificação simulada e um cofre de documentos: classificação automática do tipo (identidade, comprovante, contrato), extração dos campos importantes com validação, busca em linguagem natural ("qual o endereço do cliente?") e checklist do que falta ou está vencido, mais o painel do analista mostrando o que foi aprovado automaticamente e o que precisa de revisão humana.

- **Difícil (ir além):** Agente de parecer: a partir de uma persona fictícia, consulta fontes públicas fictícias (listas de sanções, dados abertos, notícias), cruza com os documentos enviados, raciocina sobre o risco e gera um parecer com evidências e links para o analista aprovar ou recusar. Mais prova de atributos sem expor dados além do necessário (credenciais verificáveis ou divulgação seletiva), testes automatizados do fluxo e dos casos de exceção, e registro de auditoria de cada decisão.

## Recursos

**Foco:** Tornar o cadastro rápido, recuperável e transparente sobre o que foi conferido e o que depende de análise humana.

Guia original: [../recursos/04-guia.md](../recursos/04-guia.md)

### Por onde começar

1. Mapeie as decisões antes de desenhar as telas: quem solicita, por que o dado é necessário, qual validação existe e qual próximo estado. Ajuste o fluxo ao limite de telas e tempo do enunciado.
2. Separe validação de campo, qualidade do arquivo e verificação de identidade. Formato de e-mail válido não prova titularidade; documento recebido não significa cadastro aprovado.
3. Prototipe a jornada normal e as exceções desde o início. Dê uma instrução concreta para corrigir erro, preserve o que já foi preenchido e permita revisar antes de enviar.
4. Se usar extração automática ou agente, apresente campo extraído, evidência e incerteza. Uma sugestão de risco deve encaminhar a revisão humana, sem fingir uma análise regulatória real.

### Dados e materiais para preparar

- Crie três perfis TESTE: completo, documento ilegível e divergência entre ficha e comprovante. Use arquivos sintéticos, marcados FICTÍCIO, e respostas simuladas do verificador.
- Prepare uma matriz de documentos com finalidade, obrigatoriedade no cenário, prazo fictício de validade, motivo de recusa e mensagem de reenvio.
- Defina estados como rascunho, enviado, em análise, pendência e concluído. No nível de cofre, registre versão do arquivo, classificação, campos extraídos e acesso por papel.
- Escreva quais dados ficam na demonstração, quem pode acessá-los e como são apagados. Para testes públicos, use somente os perfis inventados; voluntários testam a experiência sem fornecer documentos próprios.

### Exemplo de aplicação (fictício): Uma pendência que a pessoa consegue resolver

Perfil TESTE-002 envia uma imagem cortada. A interface mostra “Não conseguimos ler o endereço. Envie novamente o comprovante completo”, mantém os outros campos e indica a etapa pendente. O analista vê o motivo e a nova versão, sem perder o histórico da primeira tentativa.

### Como testar sua solução

- Cronometre início, preenchimento, envio e conclusão percebida. Separe tempo ativo do usuário de espera simulada por análise.
- Teste voltar, recarregar, reenviar arquivo e interromper a conexão. Verifique se o estado exibido corresponde ao estado salvo.
- Teste tamanho/tipo de arquivo, campos obrigatórios e instruções por teclado. Uma mensagem precisa indicar o campo e a correção.
- Tente consultar documentos de outro perfil pela API no ambiente de teste. A proteção deve existir no servidor, além da interface.

### Referências

- [W3C WAI · Formulários acessíveis](https://www.w3.org/WAI/tutorials/forms/) (Inglês): Consulte rótulos, instruções e mensagens de validação. Aplique ao fluxo no celular e verifique se ele pode ser concluído usando apenas o teclado.
- [GOV.UK · Revisar respostas](https://design-system.service.gov.uk/patterns/check-answers/) (Inglês): Use o padrão de revisão final para dar confiança no envio e permitir correções sem preencher tudo novamente.
- [ANPD · Guia de segurança da informação](https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/processo-guia-orientativo-sobre-seguranca-da-informacao-para-agentes-de-tratamento-de-pequeno-porte.pdf) (Português · PDF): Leia as medidas de controle de acesso e proteção de dados. Use para planejar o cofre e a demonstração; o guia não certifica conformidade do protótipo.
- [OWASP · Autorização](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) (Inglês): Estude a verificação de permissões a cada operação. Transforme sua matriz de papéis em testes de acesso permitido e negado no servidor.

### Termos para aprofundar

- onboarding progressivo KYC experiência do usuário
- recuperação de erros formulários acessíveis
- minimização de dados cofre de documentos
