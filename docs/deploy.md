# Deploy na Vercel

Passo a passo (não executado nesta etapa).

1. Na Vercel, importe o repositório do GitHub (Add New, Project).
2. O framework é detectado como Next.js.
3. Node 24: vem do campo `engines` do `package.json`.
4. Região `gru1` (São Paulo): vem do `vercel.json`.
5. Em Settings, Environment Variables, cadastre:
   - `DEEPSEEK_API_KEY`
   - `DEEPSEEK_MODEL`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` (marcar como Sensitive)

   Nunca use o prefixo `NEXT_PUBLIC_` nessas variáveis.
6. Faça o deploy.
7. Abra `/api/saude` numa aba anônima e confira que `supabase` e `deepseek` aparecem como `configurado`.

Aviso: a rota `/api/saude` é criada na spec 04.

## Rodando os testes no Windows

No Windows, o `npm test` falha com `Cannot read properties of undefined (reading 'config')` se o terminal estiver numa pasta com letra de unidade minúscula (`c:\...`). Entre na pasta com a letra maiúscula (`cd C:/Users/<usuario>/hacklab-glina`) antes de rodar. Em Linux, na Vercel e no CI não ocorre.
