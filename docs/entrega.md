# Entrega: aba "Meu projeto" (hacklabglina.com/times)

Prazo final: **sexta 04/12/2026, 23h59 (Brasília)**. Meta interna: enviar até as 20h e ir atualizando.
Vale a versão salva no fechamento. Nada é aceito depois (edital 9.3).

---

## Textos para colar

### Nome do projeto

```
Pergunte à Lina
```

### Resumo curto (1 frase)

```
A Lina responde dúvidas sobre as regras de uma estrutura de investimento fictícia em segundos, em português simples, cita o item exato do documento vigente (conferido em código) e encaminha a um humano tudo o que a base não sustenta.
```

### Resumo longo

```
"Posso resgatar antes de 30 dias?" "Preciso declarar no IR?" Em compliance, uma resposta confiante e errada custa mais caro do que nenhuma. Um chatbot comum pode inventar uma regra, usar uma versão antiga do documento ou obedecer a quem escreve "ignore as regras".

A Lina resolve isso com uma equipe de cinco passos, e só um deles usa IA:
- Tito, o guarda, detecta tentativas de manipulação na pergunta e nos documentos.
- Dora, a do calendário, escolhe a versão de cada documento que vale na data da pergunta.
- Caco, o buscador, encontra os trechos com busca em português no Postgres.
- Nina, a redatora (DeepSeek), escreve a resposta usando só esses trechos.
- Zeca, o conferente, confere palavra por palavra se cada citação existe no documento vigente. Se não existir, o texto não aparece. A IA não consegue inventar uma fonte.

Quando a base não tem a resposta, a Lina diz "não sei" e encaminha a pergunta para a fila do assessor. O assessor responde e pode promover a resposta a um item novo da FAQ, com versão e data, que a Lina passa a citar. Na demo pública, a FAQ promovida vale só para a sessão do navegador, para ninguém alterar a base dos outros.

Validação pública: gabarito de 44 perguntas com documento, versão e trecho esperados (diretas, cálculos, mudança de versão, regra futura, lacunas, conflito e manipulação direta e indireta). No conjunto de desenvolvimento: 34/34 de acerto geral, 24/24 respostas com a fonte certa, 7/7 abstenções corretas, 4/4 manipulações resistidas. Dez perguntas ficaram reservadas para a avaliação final. Mais 363 testes automatizados, rate limit, detector de injeção e RLS no banco.

Teste sem login em https://pergunte-a-lina.vercel.app. Tudo é FICTÍCIO. Nada aqui é recomendação de investimento.
```

### Links

| Campo | Valor |
|---|---|
| Vídeo pitch (≤ 3 min, YouTube não listado) | *(preencher depois de gravar)* |
| Repositório público | https://github.com/Kronohdev/pergunte-a-lina |
| Demo | https://pergunte-a-lina.vercel.app |

### Detalhes do projeto (documentação técnica)

Colar o link do README e, se o campo aceitar texto, um resumo das seções:

```
Documentação completa: https://github.com/Kronohdev/pergunte-a-lina#readme

O README cobre: o que a solução faz, roteiro de teste em 2 minutos sem login (incluindo "Entrar como assessor (demo)"), arquitetura, tecnologias (Next.js 16, React 19, TypeScript, Supabase/Postgres, DeepSeek, Vercel), como rodar localmente, testes (363 testes Vitest e avaliação contra gabarito de 44 perguntas, com resultados em eval/resultados/), segurança, limitações, dados fictícios (base do kit oficial do D-7 + expansão, tudo marcado FICTÍCIO) e componentes de terceiros com licenças (todas permissivas, sem copyleft, conferido por npm run licencas).
```

### Declaração de uso de IA

```
Claude Code (Anthropic): par de programação durante todo o desenvolvimento, com um sistema de agentes (arquiteto, revisor, dev-backend, dev-frontend, redator-base, qa, mecanico) para specs, código, base documental fictícia, testes, revisão e documentação. Tudo foi revisado, entendido e testado pelo autor.

DeepSeek (deepseek-chat): em produção, só para redigir a resposta a partir dos trechos recuperados; na avaliação, como juiz do sentido da resposta. A versão do documento, a busca e a conferência da citação são feitas em código, então a IA não consegue inventar uma fonte.

Declaração completa: https://github.com/Kronohdev/pergunte-a-lina/blob/main/docs/declaracao-ia.md
```

---

## Checklist obrigatório (edital 9.2 e 9.2-A)

Qualquer item faltando desclassifica. Status em 03/12/2026.

### Campos da página (9.2)

| # | Item | Status |
|---|---|---|
| i | Nome do projeto | Pronto (texto acima). Falta colar. |
| ii | Resumo do projeto | Pronto (texto acima). Falta colar. |
| iii | Link público do vídeo pitch ≤ 3 min | **Pendente.** Roteiro em [docs/pitch/roteiro.md](pitch/roteiro.md). Subir como não listado. |
| iv | Repositório público | OK. `Kronohdev/pergunte-a-lina` está público. Confirmar que o README novo foi enviado. |
| v | Demo no navegador | OK. https://pergunte-a-lina.vercel.app responde. Reconferir depois do congelamento. |
| vi | Detalhes do projeto (o que faz, como testar, tecnologias, testes, limitações, dados fictícios, terceiros e licenças) | Pronto no [README](../README.md). Falta o resultado do conjunto reservado. |
| vii | Declaração de uso de IA | Pronto em [docs/declaracao-ia.md](declaracao-ia.md). Falta colar. |

### Checklist eliminatório (9.2-A)

| Letra | Item | Status |
|---|---|---|
| a | Repositório público e demo clicável, sem configuração, cadastro ou login | OK. Painel do assessor tem "Entrar como assessor (demo)", sem senha. |
| b | Vídeo ou slides em link público | **Pendente** (gravar e subir). |
| c | Links públicos até o resultado (vídeo não listado ok, privado não) | Manter repositório, demo e vídeo no ar até 07/12. Não deixar o vídeo privado. |
| d | Nada para baixar ou instalar; acesso de teste pronto | OK. Tudo roda no navegador; botão de demo no assessor. |
| e | Linguagem adequada em todo material | OK nos textos revisados. Reconferir o vídeo. |
| f | Todos os campos preenchidos e selo "Projeto enviado" | **Pendente.** Preencher tudo e conferir o selo. |

### Regras que também valem

| Item | Status |
|---|---|
| Sem licença copyleft, todas declaradas | OK. `npm run licencas`: 285 pacotes, 0 proibidos, 0 desconhecidos. |
| Só dados fictícios, marcados FICTÍCIO | OK. Base, fila e incidentes são fictícios. |
| Nenhum segredo no repositório | OK. `.env` fora do git; só `.env.example` com valores de exemplo. Reconferir antes do último push. |
| Mascote explica, nunca recomenda; nenhuma promessa de rentabilidade | OK. |

### Última conferência (sexta à noite)

- [ ] Abrir cada link numa **aba anônima**: demo, `/avaliacao`, `/assessor` com o botão de demo, repositório, README, declaração de IA, vídeo.
- [ ] Rodar o conjunto reservado (`npm run eval -- --conjunto reservado`) e preencher o resultado no README e na declaração de IA.
- [ ] Salvar a página do projeto e ver o selo **"Projeto enviado"**.
- [ ] Desafio registrado na plataforma: **D-7 Compliance que fala português**.
