"""Gera as poses da Lina otimizadas (WebP) e os ícones do site (PNG).

Uso (a partir da raiz do repositório):
    python -I scripts/otimizar-lina.py
"""

from pathlib import Path

from PIL import Image

ORIGEM = "docs/recursos/lina/Lina"
DESTINO = "public/lina"
ICONES = "src/app"

# (arquivo_origem, caminho_saida, largura, altura, formato)
TABELA = [
    ("lina-ola.png", f"{DESTINO}/lina-ola.webp", 512, 768, "WEBP"),
    ("lina-pensando.png", f"{DESTINO}/lina-pensando.webp", 512, 768, "WEBP"),
    ("lina-explicando.png", f"{DESTINO}/lina-explicando.webp", 512, 768, "WEBP"),
    ("lina-alerta.png", f"{DESTINO}/lina-alerta.webp", 512, 768, "WEBP"),
    ("lina-bracos-cruzados.png", f"{DESTINO}/lina-bracos-cruzados.webp", 555, 768, "WEBP"),
    ("lina-prancheta.png", f"{DESTINO}/lina-prancheta.webp", 512, 768, "WEBP"),
    ("lina-comparando.png", f"{DESTINO}/lina-comparando.webp", 512, 768, "WEBP"),
    ("lina-comemorando.png", f"{DESTINO}/lina-comemorando.webp", 512, 768, "WEBP"),
    ("lina-cofrinho.png", f"{DESTINO}/lina-cofrinho.webp", 512, 768, "WEBP"),
    ("lina-rosto.png", f"{DESTINO}/lina-rosto.webp", 512, 512, "WEBP"),
    ("lina-rosto.png", f"{ICONES}/icon.png", 256, 256, "PNG"),
    ("lina-rosto.png", f"{ICONES}/apple-icon.png", 180, 180, "PNG"),
]

RAIZ = Path(__file__).resolve().parent.parent


def main() -> None:
    for arquivo_origem, caminho_saida, largura, altura, formato in TABELA:
        caminho_origem = RAIZ / ORIGEM / arquivo_origem
        caminho = RAIZ / caminho_saida
        caminho.parent.mkdir(parents=True, exist_ok=True)

        img = Image.open(caminho_origem).convert("RGBA")
        proporcao_original = img.width / img.height
        proporcao_final = largura / altura
        desvio = abs(proporcao_final - proporcao_original) / proporcao_original
        if desvio >= 0.005:
            raise ValueError(
                f"{arquivo_origem}: proporção {largura}x{altura} difere da original "
                f"{img.width}x{img.height} em {desvio:.2%}"
            )

        img = img.resize((largura, altura), Image.Resampling.LANCZOS)
        if formato == "WEBP":
            img.save(caminho, "WEBP", quality=88, method=6)
        else:
            img.save(caminho, "PNG", optimize=True)

        tamanho_kb = caminho.stat().st_size / 1024
        print(f"{arquivo_origem} -> {caminho_saida}  {largura}x{altura}  {tamanho_kb:.0f} KB")


if __name__ == "__main__":
    main()
