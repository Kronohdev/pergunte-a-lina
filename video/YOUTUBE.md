# Vídeo pitch: especificações e textos para o YouTube

## Arquivos

| O quê | Caminho |
|---|---|
| Vídeo final | `video/render/pitch.mp4` (2:42, 1920x1080, 30 fps, H.264 + AAC, −16 LUFS) |
| Thumbnail | `video/render/thumbnail.png` (1280x720) |
| Legenda em inglês (opcional no YouTube; já está queimada no vídeo) | `video/legendas/pitch.en.srt` |
| Logo do time | `video/logo/team-cobalt.png` (1920x1080) |

O MP4 não está no git porque é pesado. Para gerar de novo: `node video/scripts/montar-video.mjs`.

## Configurações no YouTube

| Campo | Valor |
|---|---|
| Visibilidade | **Não listado** (privado não serve, porque a banca não conseguiria abrir) |
| Público | Não, não é conteúdo para crianças |
| Categoria | Ciência e tecnologia |
| Idioma do vídeo | Português (Brasil) |
| Legendas | Enviar `pitch.en.srt` como Inglês |
| Licença | Licença padrão do YouTube |
| Comentários | Pode desativar |
| Conteúdo alterado ou sintético | Sim. A voz da Lina é sintetizada (voz "Maria" do Windows), e a narração é do autor. |

Depois de publicar, abra o link numa **aba anônima** para conferir se ele abre sem login.

---

## Título (até 100 caracteres)

```
Pergunte à Lina: compliance que fala português | Hacklab Glina 2026 · D-7 · Team Cobalt
```

## Descrição

```
A Lina responde dúvidas sobre as regras de um investimento tokenizado FICTÍCIO em português simples. Ela sempre mostra o documento, a versão, o item e o trecho exato, e a citação é conferida palavra por palavra em código.

Projeto do Team Cobalt para o Hacklab Glina 2026, desafio D-7 "Compliance que fala português".

▶ Teste sem login: https://pergunte-a-lina.vercel.app
▶ Código aberto: https://github.com/Kronohdev/pergunte-a-lina

O que a Lina faz:
• Cita a fonte exata, conferida em código. Se a citação não bate, o texto não aparece.
• Usa a versão da regra que vale na data da pergunta.
• Diz "não sei" e chama um humano quando a base não cobre o assunto.
• Fila que ensina: a resposta do assessor vira um item novo da FAQ, que a Lina passa a citar.
• Resiste a tentativas de manipulação.
• Equipe de 5 passos ao vivo, e só um deles usa IA.
• Cada pessoa entende do seu jeito: mais simples, voz, glossário, outra data e comprovante.

Avaliação pública: 43 de 44 perguntas certas (34/34 no conjunto de desenvolvimento e 9/10 no reservado). Também passam 395 testes automatizados.

Capítulos
0:00 Pergunte à Lina
0:13 O problema
0:30 Resposta com fonte conferida
0:53 A equipe da Lina
1:06 Do jeito de cada pessoa
1:25 A fila que ensina
1:48 Manipulação recusada
2:00 Os números
2:14 Por que importa
2:30 Teste agora

Tudo é fictício: a estrutura de investimento, os documentos e os dados. Nada aqui é recomendação de investimento. A Lina explica, quem decide é você.

Créditos: narração e projeto do Team Cobalt. Mascote Lina do kit oficial do Hacklab Glina. Voz da Lina sintetizada com a voz "Maria" do Windows. Efeitos sonoros e trilha sintetizados pelo time. Fontes Fraunces e Atkinson Hyperlegible (SIL OFL 1.1). Uso de IA declarado em https://github.com/Kronohdev/pergunte-a-lina/blob/main/docs/declaracao-ia.md

English subtitles available.
```

## Tags

```
Hacklab Glina, Hacklab Glina 2026, Glina, hackathon, compliance, compliance em português, Pergunte à Lina, Lina, investimento tokenizado, tokenização, finanças internacionais, IA, inteligência artificial, RAG, citação verificada, DeepSeek, Next.js, Supabase, Insper, IME-USP, Team Cobalt
```

---

## Ficha técnica do vídeo

| Item | Detalhe |
|---|---|
| Duração | 2:42, dentro do limite de 3:00 do edital |
| Roteiro | `docs/pitch/roteiro.md` e `docs/pitch/roteiro.pdf` |
| Plano de cenas | `video/PLANO.md` |
| Cenas animadas (01, 02, 04, 08, 09 e 10) | HTML em `video/cenas/`, renderizado quadro a quadro com `video/scripts/renderizar-cenas.mjs` |
| Capturas da demo (03, 05, 06 e 07) | Site real em produção, gravado com `video/scripts/capturar-demo.mjs` |
| Etiquetas animadas nas capturas | `video/cenas/sobreposicoes/` e `video/scripts/sobrepor-capturas.mjs` |
| Efeitos sonoros e trilha | Sintetizados por `video/scripts/gerar-sfx.py`, sem amostras de terceiros |
| Voz da Lina | Voz "Maria" do Windows (System.Speech), com o tom deixado mais agudo no ffmpeg |
| Legenda | Inglês, em `video/legendas/en.json`. A montagem gera o `.srt` e o `.ass`, que é queimado no vídeo. |
| Montagem | `video/scripts/montar-video.mjs` (ffmpeg): acelera cada cena até 1,25x para caber na narração, abaixa a trilha quando há voz e normaliza o volume |
| Ferramentas | Playwright (playwright-core, Apache-2.0) com o Edge, ffmpeg, Python com numpy, faster-whisper (transcrição local, só para sincronizar a legenda) |
