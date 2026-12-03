# 03 · Assets da Lina otimizados para web
Agente: mecanico
Depende de: nenhum
Arquivos (só estes podem ser criados ou alterados):
- scripts/otimizar-lina.py
- public/lina/lina-ola.webp
- public/lina/lina-pensando.webp
- public/lina/lina-explicando.webp
- public/lina/lina-alerta.webp
- public/lina/lina-bracos-cruzados.webp
- public/lina/lina-prancheta.webp
- public/lina/lina-comparando.webp
- public/lina/lina-comemorando.webp
- public/lina/lina-cofrinho.webp
- public/lina/lina-rosto.webp
- src/app/icon.png
- src/app/apple-icon.png

## Objetivo
As 10 poses da Lina existem em `public/lina/` como WebP com transparência, nas dimensões exatas da tabela abaixo (proporção original mantida), e o rosto da Lina vira o ícone do site.

## Contexto necessário
- Originais (PNG com transparência, alta resolução): `docs/recursos/lina/Lina/lina-*.png`. **Não altere nem apague os originais.**
- As dimensões finais já estão gravadas em `POSES_LINA` em `src/lib/contratos.ts`; o front depende delas. Gere exatamente esses tamanhos.
- Python 3 e Pillow já estão instalados (`python -c "import PIL; print(PIL.__version__)"`). Não instale nada.
- Regra do kit: manter proporções e cores da personagem (sem cortar, distorcer, recolorir ou aplicar filtros).

## Contrato
| Original | Saída | Tamanho final (L × A) |
|---|---|---|
| lina-ola.png (1024×1536) | public/lina/lina-ola.webp | 512 × 768 |
| lina-pensando.png (1024×1536) | public/lina/lina-pensando.webp | 512 × 768 |
| lina-explicando.png (1024×1536) | public/lina/lina-explicando.webp | 512 × 768 |
| lina-alerta.png (1024×1536) | public/lina/lina-alerta.webp | 512 × 768 |
| lina-bracos-cruzados.png (600×830) | public/lina/lina-bracos-cruzados.webp | 555 × 768 |
| lina-prancheta.png (1024×1536) | public/lina/lina-prancheta.webp | 512 × 768 |
| lina-comparando.png (1024×1536) | public/lina/lina-comparando.webp | 512 × 768 |
| lina-comemorando.png (1024×1536) | public/lina/lina-comemorando.webp | 512 × 768 |
| lina-cofrinho.png (1024×1536) | public/lina/lina-cofrinho.webp | 512 × 768 |
| lina-rosto.png (1254×1254) | public/lina/lina-rosto.webp | 512 × 512 |
| lina-rosto.png | src/app/icon.png | 256 × 256 (PNG) |
| lina-rosto.png | src/app/apple-icon.png | 180 × 180 (PNG) |

## Passos
1. Crie `scripts/otimizar-lina.py` com este comportamento (sem argumentos de linha de comando):
   1. Constantes no topo: `ORIGEM = "docs/recursos/lina/Lina"`, `DESTINO = "public/lina"`, e a tabela acima como lista de tuplas `(arquivo_origem, caminho_saida, largura, altura, formato)`, com `formato` = `"WEBP"` ou `"PNG"`.
   2. Os caminhos são relativos à raiz do repositório. O script calcula a raiz como a pasta-mãe da pasta do próprio script (`Path(__file__).resolve().parent.parent`) e monta todos os caminhos a partir dela.
   3. Cria as pastas de destino se não existirem (`mkdir(parents=True, exist_ok=True)`).
   4. Para cada linha: abre com `Image.open`, converte para `"RGBA"`, confere que `largura/altura` difere da proporção original em menos de 0,5% (senão, levanta erro com o nome do arquivo), redimensiona com `img.resize((largura, altura), Image.Resampling.LANCZOS)`.
   5. Salva WebP com `save(caminho, "WEBP", quality=88, method=6)` (o canal alfa é preservado por estar em RGBA). Salva PNG com `save(caminho, "PNG", optimize=True)`.
   6. Imprime uma linha por arquivo: `origem -> saída  LxA  NN KB`.
2. Rode a partir da raiz: `python -I scripts/otimizar-lina.py`.
3. Confira os critérios abaixo. Se algum WebP passar de 200 KB, rode de novo trocando `quality=88` por `quality=80` só para esse caso e anote no relatório.

## Critérios de aceite
- Existem os 10 `.webp` em `public/lina/` e os 2 `.png` em `src/app/`.
- Dimensões exatas da tabela. Comando de prova:
  `python -I -c "from PIL import Image; import glob; [print(f, Image.open(f).size, Image.open(f).mode) for f in sorted(glob.glob('public/lina/*.webp')) + ['src/app/icon.png','src/app/apple-icon.png']]"`
  Todos com modo `RGBA`.
- Cada WebP tem no máximo 200 KB (`ls -l public/lina`).
- Os originais em `docs/recursos/lina/Lina/` continuam lá, sem alteração.

## Fora de escopo
- Componentes React, CSS, uso das imagens nas telas (spec 05).
- Recortar, editar, recolorir ou criar novas poses. Instalar pacotes.
- `favicon.ico` (o Next usa `src/app/icon.png`).
