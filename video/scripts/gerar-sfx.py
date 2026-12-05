"""Camada sonora do vídeo pitch, 100% sintetizada pelo time (numpy), sem amostras de terceiros.

Gera:
  video/audio/sfx/*.wav          biblioteca de efeitos (48 kHz, estéreo, 24-bit PCM via int16 -> usamos int16)
  video/audio/efeitos/NN.wav     efeitos posicionados por cena, com a duração exata do MP4 da cena
  video/audio/trilha.wav         trilha de fundo (marimba + pad + baixo, ~92 BPM), 3:10

Uso: python video/scripts/gerar-sfx.py [--sem-trilha]
Tempos dos eventos: no relógio do MP4 de cada cena (antes da aceleração da montagem).
  animações: tirados das chamadas T()/S()/F() em video/cenas/NN-*.html
  capturas: linha-do-tempo.json (compressões e zooms remapeados como em capturar-demo.mjs::montar)
            + diferença entre quadros do MP4 final (cliques, respostas, navegação)
  etiquetas: video/render/NN-sobreposicao-eventos.json, se existir
"""
import json, os, subprocess, sys, wave
import numpy as np

SR = 48000
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
V = os.path.join(RAIZ, "video")
SFX_DIR = os.path.join(V, "audio", "sfx")
EF_DIR = os.path.join(V, "audio", "efeitos")
FFPROBE = "C:/Users/kauap/ffmpeg/bin/ffprobe"
rng = np.random.default_rng(7)


def db(x):
    return 10 ** (x / 20)


def t_(dur):
    return np.arange(int(dur * SR)) / SR


def env_ad(n, ataque, decai, tam=None):
    """envelope com ataque cosseno e decaimento exponencial, sempre termina em zero."""
    t = np.arange(n) / SR
    a = np.clip(t / max(ataque, 1e-4), 0, 1)
    a = 0.5 - 0.5 * np.cos(np.pi * a)
    e = a * np.exp(-t / decai)
    # rabo: 6 ms de fade final para nunca cortar
    f = min(n, int(0.006 * SR))
    e[n - f:] *= np.linspace(1, 0, f)
    return e


def seno_var(freq):
    """oscilador com frequência variável (array)."""
    return np.sin(2 * np.pi * np.cumsum(freq) / SR)


def passa_baixa(x, fc):
    """filtro de 2 polos (biquad lowpass) com fc fixo ou array."""
    return biquad(x, fc, "lp", 0.707)


def biquad(x, fc, tipo="bp", q=1.0):
    fc = np.broadcast_to(np.asarray(fc, float), x.shape)
    y = np.zeros_like(x)
    x1 = x2 = y1 = y2 = 0.0
    passo = 64  # recalcula coeficientes a cada 64 amostras
    for i0 in range(0, len(x), passo):
        w = 2 * np.pi * min(fc[i0], SR * 0.45) / SR
        al = np.sin(w) / (2 * q)
        c = np.cos(w)
        if tipo == "lp":
            b0, b1, b2 = (1 - c) / 2, 1 - c, (1 - c) / 2
        elif tipo == "hp":
            b0, b1, b2 = (1 + c) / 2, -(1 + c), (1 + c) / 2
        else:
            b0, b1, b2 = al, 0.0, -al
        a0, a1, a2 = 1 + al, -2 * c, 1 - al
        b0, b1, b2, a1, a2 = b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0
        for i in range(i0, min(i0 + passo, len(x))):
            xi = x[i]
            yi = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
            x2, x1, y2, y1 = x1, xi, y1, yi
            y[i] = yi
    return y


def norm(x, pico_db):
    m = np.max(np.abs(x))
    return x * (db(pico_db) / m) if m > 0 else x


def estereo(x, largura=0.0, atraso_ms=0.0):
    """mono -> estéreo; largura gera leve diferença L/R por atraso curto."""
    if atraso_ms <= 0:
        return np.stack([x, x], 1)
    d = int(atraso_ms * SR / 1000)
    r = np.concatenate([np.zeros(d), x])[: len(x)]
    return np.stack([x, (1 - largura) * x + largura * r], 1)


# ------------------------------------------------------------------ efeitos
def sfx_pop(f0=520, dur=0.11):
    """bolha macia: seno sobe de f0 a ~1.9 f0 com decaimento rápido + corpo grave."""
    t = t_(dur)
    f = f0 * (1 + 0.9 * (1 - np.exp(-t / 0.025)))
    x = seno_var(f) * env_ad(len(t), 0.003, 0.03)
    x += 0.35 * np.sin(2 * np.pi * f0 * 0.5 * t) * env_ad(len(t), 0.002, 0.02)
    return passa_baixa(x, 3500)


def sfx_boing(f0=210, dur=0.42):
    t = t_(dur)
    f = f0 * (1 + 0.28 * np.exp(-t / 0.12) * np.sin(2 * np.pi * 11 * t) + 0.35 * np.exp(-t / 0.05))
    x = seno_var(f) * env_ad(len(t), 0.004, 0.12)
    x += 0.25 * seno_var(2 * f) * env_ad(len(t), 0.004, 0.05)
    return passa_baixa(x, 2500)


def sfx_whoosh(dur=0.55, f_ini=500, f_fim=2200, q=0.9):
    n = int(dur * SR)
    ruido = rng.standard_normal(n)
    p = np.linspace(0, 1, n)
    fc = f_ini * (f_fim / f_ini) ** np.sin(np.pi * p * 0.5)  # sobe
    x = biquad(ruido, fc, "bp", q)
    x = passa_baixa(x, 4000)
    e = np.sin(np.pi * p) ** 2.2
    return x * e


def sfx_brilho(notas=(1568.0, 2093.0, 2637.0), passo=0.055, dur=0.9):
    t = t_(dur)
    x = np.zeros(len(t))
    for k, f in enumerate(notas):
        d = int(k * passo * SR)
        n = len(t) - d
        tt = np.arange(n) / SR
        s = np.sin(2 * np.pi * f * tt) + 0.18 * np.sin(2 * np.pi * f * 2.76 * tt) * np.exp(-tt / 0.06)
        x[d:] += s * env_ad(n, 0.002, 0.22) * (0.85 ** k)
    return passa_baixa(x, 6000)


def sfx_carimbo(dur=0.32):
    t = t_(dur)
    f = 55 + 70 * np.exp(-t / 0.03)
    x = seno_var(f) * env_ad(len(t), 0.002, 0.09)
    ruido = passa_baixa(rng.standard_normal(len(t)), 700) * env_ad(len(t), 0.001, 0.025)
    x = x + 0.6 * ruido / (np.max(np.abs(ruido)) + 1e-9)
    # pequeno "tac" de madeira em cima
    x += 0.25 * np.sin(2 * np.pi * 420 * t) * env_ad(len(t), 0.001, 0.015)
    return passa_baixa(x, 1800)


def _tic(f=1900, dec=0.006, corpo=380, dur=0.05):
    t = t_(dur)
    x = np.sin(2 * np.pi * f * t) * env_ad(len(t), 0.0008, dec)
    x += 0.5 * np.sin(2 * np.pi * corpo * t) * env_ad(len(t), 0.001, dec * 2.2)
    return x


def sfx_clique(dur=0.16):
    """clique de mouse suave: aperta + solta (70 ms depois, mais fraco)."""
    x = np.zeros(int(dur * SR))
    a = _tic(1700, 0.005, 320)
    b = _tic(2100, 0.004, 360) * 0.55
    x[: len(a)] += a
    d = int(0.07 * SR)
    x[d : d + len(b)] += b
    return passa_baixa(x, 5000)


def sfx_tecla(var=0):
    r = np.random.default_rng(100 + var)
    dur = 0.06
    n = int(dur * SR)
    ruido = r.standard_normal(n)
    x = biquad(ruido, 1800 + 500 * r.random(), "bp", 1.4) * env_ad(n, 0.0006, 0.007)
    x = x / (np.max(np.abs(x)) + 1e-9)
    t = np.arange(n) / SR
    x += 0.6 * np.sin(2 * np.pi * (230 + 40 * r.random()) * t) * env_ad(n, 0.001, 0.012)
    return passa_baixa(x, 6000)


def sfx_ding(f=1046.5, dur=1.1):
    t = t_(dur)
    x = np.sin(2 * np.pi * f * t) * env_ad(len(t), 0.004, 0.32)
    x += 0.3 * np.sin(2 * np.pi * 2 * f * t) * env_ad(len(t), 0.003, 0.12)
    x += 0.12 * np.sin(2 * np.pi * 3.01 * f * t) * env_ad(len(t), 0.002, 0.05)
    # segunda nota (quinta acima), 70 ms depois: "di-ding" de confirmação
    d = int(0.075 * SR)
    t2 = t[: len(t) - d]
    y = np.sin(2 * np.pi * f * 1.5 * t2) * env_ad(len(t2), 0.004, 0.35)
    y += 0.25 * np.sin(2 * np.pi * 3 * f * t2) * env_ad(len(t2), 0.003, 0.1)
    x[d:] += 0.8 * y
    return passa_baixa(x, 5000)


def sfx_tchum(dur=0.6):
    """entrada de cena: sopro que desce + thump grave macio."""
    n = int(dur * SR)
    p = np.linspace(0, 1, n)
    fc = 2400 * (300 / 2400) ** p
    w = biquad(rng.standard_normal(n), fc, "bp", 0.8) * (np.sin(np.pi * np.clip(p * 1.4, 0, 1)) ** 2)
    w = w / (np.max(np.abs(w)) + 1e-9)
    t = np.arange(n) / SR
    d = int(0.16 * SR)
    f = 75 + 90 * np.exp(-t / 0.04)
    th = seno_var(f) * env_ad(n, 0.003, 0.11)
    thump = np.concatenate([np.zeros(d), th])[:n]
    return passa_baixa(0.55 * w + thump, 3000)


def sfx_tique():
    return passa_baixa(_tic(2300, 0.004, 900, 0.04), 7000)


LIB = {}


def gerar_biblioteca():
    os.makedirs(SFX_DIR, exist_ok=True)
    defs = {
        "pop": lambda: estereo(sfx_pop(520), 0.3, 0.4),
        "pop-agudo": lambda: estereo(sfx_pop(700, 0.09), 0.3, 0.4),
        "pop-grave": lambda: estereo(sfx_pop(380, 0.13), 0.3, 0.4),
        "boing": lambda: estereo(sfx_boing(210), 0.3, 0.5),
        "boing-curto": lambda: estereo(sfx_boing(260, 0.28), 0.3, 0.5),
        "whoosh": lambda: estereo(sfx_whoosh(0.55), 0.6, 9),
        "whoosh-volta": lambda: estereo(sfx_whoosh(0.5, 1800, 450), 0.6, 9),
        "brilho": lambda: estereo(sfx_brilho(), 0.5, 7),
        "brilho-curto": lambda: estereo(sfx_brilho((2093.0, 2637.0), 0.05, 0.6), 0.5, 7),
        "carimbo": lambda: estereo(sfx_carimbo(), 0, 0),
        "clique": lambda: estereo(sfx_clique(), 0.2, 0.3),
        "tecla": lambda: estereo(sfx_tecla(0), 0.2, 0.3),
        "ding": lambda: estereo(sfx_ding(), 0.5, 6),
        "tchum": lambda: estereo(sfx_tchum(), 0.5, 8),
        "tique": lambda: estereo(sfx_tique(), 0, 0),
    }
    # picos da biblioteca: -6 dBFS (o nível final é ajustado na mixagem de cada cena)
    for nome, fn in defs.items():
        x = norm(fn(), -6)
        LIB[nome] = x
        salvar(os.path.join(SFX_DIR, nome + ".wav"), x)
    for k in range(6):
        LIB[f"tecla{k}"] = norm(estereo(sfx_tecla(k), 0.2, 0.3), -6)


def salvar(caminho, x):
    x = np.clip(x, -1, 1)
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    with wave.open(caminho, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())


def duracao(mp4):
    r = subprocess.run([FFPROBE, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp4], capture_output=True, text=True)
    return float(r.stdout.strip())


# ------------------------------------------------------------------ eventos por cena
# cada evento: (tempo_s, som, ganho_dB relativo ao nível base da cena, pan -1..1)
# nível base: o som da biblioteca (pico -6) é tocado a -12 dB => pico ~-18 dBFS.
BASE = -12.0


def quica(a, d):
    """instantes dos quiques da ease 'quica' (bounce out)."""
    return [a + d * p for p in (1 / 2.75, 2 / 2.75, 2.5 / 2.75)]


def contador(a, d, n, ease="out", maximo=12):
    """tiques nas mudanças de valor de um contador F(a, d, ease) de 0 a n."""
    xs = np.linspace(0, 1, 2000)
    if ease == "out":
        p = 1 - (1 - xs) ** 3
    else:
        p = np.where(xs < 0.5, 4 * xs ** 3, 1 - (-2 * xs + 2) ** 3 / 2)
    v = np.round(p * n)
    ts = [a + d * xs[i] for i in range(1, len(xs)) if v[i] != v[i - 1]]
    out, ult = [], -1
    for t in ts:
        if t - ult >= 0.07:
            out.append(t)
            ult = t
    return out[:maximo] if len(out) <= maximo else [out[int(i * len(out) / maximo)] for i in range(maximo)]


def digitacao(ini, fim, n, ganho=-14, semente=0):
    r = np.random.default_rng(semente)
    ts = np.sort(ini + (fim - ini) * (np.arange(n) + 0.5 + r.uniform(-0.35, 0.35, n)) / n)
    return [(float(t), f"tecla{int(r.integers(6))}", ganho + r.uniform(-2.5, 1.0), r.uniform(-0.15, 0.15)) for t in ts]


def ev01():
    e = [(0.10, "tchum", 0, 0)]
    q = quica(0.55, 1.15)
    e += [(q[0], "boing", -1, -0.3), (q[1], "pop-grave", -9, -0.3), (q[2], "pop-grave", -14, -0.3)]
    e += [(1.10, "pop", -5, 0.2), (1.30, "pop-agudo", -6, 0.4), (1.55, "pop", -6, -0.4)]
    q = quica(1.35, 1.0)
    e += [(q[0], "boing-curto", -5, 0.35), (q[1], "pop-grave", -12, 0.35)]
    e += [(1.45, "boing", -4, 0)]  # Lina entra
    e += [(2.50, "pop", -3, 0.2)]  # balão de saudação
    q = quica(3.57, 1.1)  # ponto do título
    e += [(q[0], "pop-agudo", -4, 0), (q[1], "pop-agudo", -12, 0)]
    e += [(3.50, "whoosh", -10, 0)]  # fio
    e += [(5.30, "brilho-curto", -6, 0.2)]  # marca-texto
    e += [(6.72, "carimbo", 0, 0)]  # selo
    return e


def ev02():
    e = [(0.30, "tchum", 0, 0)]
    for k, tj in enumerate([2.6, 3.5, 4.4, 5.3]):
        e.append((tj + 0.38, ["pop", "pop-agudo", "pop", "pop-agudo"][k], -4, -0.3 + 0.2 * k))
    e += [(3.30, "whoosh", -10, 0.4)]  # Lina pensando entra
    for a in (5.8, 7.2, 8.6):
        e.append((a + 0.14, "boing-curto", -4, 0.2))  # dúvidas
    e += [(10.10, "whoosh", -6, -0.3), (10.40, "whoosh", -11, 0.3)]
    e += [(11.62, "pop", -6, 0), (13.32, "pop", -6, 0), (15.15, "boing", -4, 0)]
    e += [(15.90, "brilho-curto", -6, 0)]
    e += [(16.65, "carimbo", 0, 0)]
    return e


def ev04():
    e = [(0.30, "tchum", 0, 0), (0.45, "whoosh", -12, -0.4), (1.02, "pop", -4, -0.2)]
    for i in range(5):
        e.append((2.05 + i * 0.13, "pop-agudo" if i % 2 else "pop", -9, -0.5 + 0.25 * i))
    e += [(3.02, "boing-curto", -6, 0.3)]  # selo "IA"
    # bastão: voos e chegadas; "ok" no fim de cada ajudante
    e += [(3.00, "whoosh", -13, -0.3), (5.15, "whoosh", -13, 0), (7.15, "whoosh", -13, 0.2), (10.00, "whoosh", -13, 0.4)]
    for a, pan in ((3.95, -0.5), (4.05, -0.25), (5.98, 0), (7.98, 0.25), (10.8, 0.5)):
        e.append((a, "pop-grave", -8, pan))
    for t, pan in ((5.00, -0.5), (5.10, -0.25), (7.03, 0), (9.98, 0.25)):
        e.append((t + 0.1, "brilho-curto", -12, pan))
    e += digitacao(8.15, 9.85, 14, -17, 4)  # Nina escrevendo
    e += [(8.20, "pop", -10, 0.25)]  # balão de pensamento
    e += [(11.66, "carimbo", 0, 0.5)]  # Zeca: conferido
    e += [(12.85, "brilho", -8, 0), (13.02, "boing-curto", -7, 0.3)]
    e += [(13.18, "tique", -8, 0.3), (13.43, "tique", -6, 0.3)]
    return e


def ev08():
    e = [(0.35, "tchum", 0, 0), (1.12, "pop", -6, -0.5), (1.15, "boing-curto", -8, 0), (1.82, "pop-grave", -8, 0)]
    e += [(t, "tique", -12, -0.2) for t in contador(1.9, 2.0, 34, maximo=14)]
    e += [(3.95, "brilho-curto", -12, 0)]
    for a, n, dur, pan in ((4.5, 24, 1.3, -0.4), (7.2, 7, 1.3, -0.1), (9.9, 4, 1.3, 0.2), (12.6, 2, 1.0, 0.5)):
        e.append((a + 0.15, "pop", -5, pan))
        e += [(t, "tique", -11, pan) for t in contador(a + 0.3, dur, n, maximo=10)]
        e.append((a + 0.3 + dur, "brilho-curto", -11, pan))
    for i in range(4):  # escudos carimbados (k3)
        e.append((9.9 + 0.6 + i * 0.28 + 0.12, "carimbo", -9, 0.2))
    e += [(13.12, "boing-curto", -6, 0.5)]  # relógio
    e += [(13.4 + 0.25 * k, "tique", -14, 0.5) for k in range(1, 8)]
    e += [(15.42, "ding", -6, 0.4)]
    return e


def ev09():
    e = [(0.20, "tchum", 0, 0), (0.98, "pop", -6, 0), (1.22, "pop-agudo", -7, -0.5)]
    itens = {1: 3, 2: 3, 3: 2}
    for n, a in ((1, 2.0), (2, 5.0), (3, 8.0)):
        pan = (n - 2) * 0.45
        e.append((a + 0.18, "boing-curto", -4, pan))
        e.append((a + 0.42, "pop-agudo", -9, pan))
        e.append((a + 0.12, "brilho-curto", -13, pan))
        for k in range(itens[n]):
            e.append((a + 1.2 + k * 0.42 + 0.1, "pop", -12, pan))
    return e


def ev10():
    e = [(0.10, "tchum", 0, 0), (0.92, "boing", -4, 0.3)]
    q = quica(2.9, 1.1)
    e += [(q[0], "pop-agudo", -4, 0), (q[1], "pop-agudo", -12, 0)]
    e += [(3.62, "pop", -6, -0.3), (4.42, "pop", -6, -0.3)]
    e += [(3.90, "brilho", -4, 0)]  # confete
    r = np.random.default_rng(3)
    e += [(3.95 + 0.07 * k + r.uniform(0, 0.04), "pop-agudo", -15 + r.uniform(-3, 0), r.uniform(-0.6, 0.6)) for k in range(7)]
    e += [(5.70, "pop", -4, 0.3), (6.30, "pop-grave", -9, 0)]
    return e


# capturas (tempos no MP4 final da cena; ver docstring)
def ev03():
    e = [(1.93, "clique", -2, 0)]
    e += digitacao(2.20, 4.45, 37, -14, 3)
    e += [(5.17, "clique", -2, 0), (6.50, "tchum", -8, 0)]  # envia; equipe começa
    e += [(8.38, "ding", -2, 0), (8.95, "brilho-curto", -8, 0)]  # resposta com fonte + marca-texto
    e += [(9.30, "whoosh", -14, 0)]  # rolagem até o topo da resposta
    e += [(10.47, "whoosh", -6, 0), (14.17, "whoosh", -12, 0)]  # zoom entra / sai
    e += [(16.02, "clique", -2, 0), (16.83, "tchum", -6, 0)]  # abrir documento -> página da fonte
    # item 7.2 destacado: a etiqueta "Na fonte" (17.5, carimbo) já marca
    e += [(19.66, "whoosh", -6, 0), (23.36, "whoosh", -12, 0)]
    return e


def ev05():
    e = [(1.37, "whoosh", -15, 0)]  # rola até as opções
    e += [(3.43, "clique", -2, 0), (3.90, "brilho", -5, 0)]  # "Mais simples" -> texto trocado
    e += [(4.80, "whoosh", -15, 0)]
    e += [(8.42, "clique", -2, 0), (8.50, "pop", -6, 0)]  # termo do glossário abre
    e += [(10.72, "pop-grave", -12, 0)]  # fecha (Esc)
    e += [(11.20, "whoosh", -16, 0)]
    e += [(12.62, "clique", -2, 0), (12.98, "pop", -6, 0), (13.30, "ding", -4, 0)]  # Outra data -> versões
    e += [(14.50, "whoosh", -15, 0)]
    e += [(16.68, "whoosh", -6, 0), (20.18, "whoosh", -12, 0)]  # zoom
    return e


def ev06():
    e = digitacao(0.35, 3.55, 60, -15, 6)
    e += [(4.12, "clique", -2, 0), (4.47, "tchum", -10, 0)]  # envia
    e += [(5.80, "pop", -6, 0)]  # bilhete com protocolo (etiqueta carimba em 6.2)
    e += [(6.15, "whoosh", -16, 0)]
    e += [(8.22, "clique", -2, 0), (8.65, "tchum", -6, 0)]  # painel do assessor
    e += [(9.30, "whoosh", -16, 0)]
    e += [(10.82, "clique", -3, 0)]
    e += digitacao(10.90, 13.05, 40, -17, 8)  # resposta do assessor (trecho acelerado)
    e += [(13.95, "clique", -2, 0), (14.05, "pop-agudo", -8, 0)]  # liga "Virar item da FAQ"
    e += [(14.70, "whoosh", -16, 0)]
    e += [(16.05, "clique", -2, 0), (16.40, "ding", -3, 0)]  # enviar e criar FAQ -> "Virou FAQ"
    e += [(18.15, "clique", -2, 0), (18.55, "tchum", -6, 0)]  # perguntar de novo
    e += [(19.30, "clique", -4, 0)]
    e += digitacao(19.40, 20.50, 22, -18, 9)
    e += [(20.60, "clique", -4, 0), (21.25, "ding", -2, 0), (21.45, "brilho-curto", -8, 0)]  # Lina cita a FAQ nova
    e += [(21.70, "whoosh", -16, 0)]
    e += [(22.39, "whoosh", -6, 0), (24.99, "whoosh", -12, 0)]
    return e


def ev07():
    e = digitacao(0.50, 3.95, 50, -14, 11)
    e += [(4.55, "clique", -2, 0), (4.80, "tchum", -10, 0)]
    e += [(6.80, "ding", -3, 0)]  # resposta: Lina mantém as fontes (etiqueta "recusada" carimba em 7.3)
    e += [(7.50, "whoosh", -16, 0)]
    e += [(8.89, "whoosh", -6, 0), (11.79, "whoosh", -12, 0)]
    return e


CENAS = {
    "01": ("01-abertura", ev01), "02": ("02-problema", ev02), "03": ("03-demo-resposta", ev03),
    "04": ("04-equipe", ev04), "05": ("05-demo-opcoes", ev05), "06": ("06-demo-fila", ev06),
    "07": ("07-demo-manipulacao", ev07), "08": ("08-numeros", ev08), "09": ("09-impacto", ev09),
    "10": ("10-encerramento", ev10),
}

# som sugerido pelo JSON das etiquetas -> nosso efeito
MAPA_ETIQ = {"pop": "pop", "boing": "boing-curto", "whoosh": "whoosh", "brilho": "brilho-curto", "carimbo": "carimbo",
             "clique": "clique", "tecla": "tecla0", "ding": "ding", "tchum": "tchum", "tique": "tique"}


ACENTOS = {"ding", "brilho", "brilho-curto", "carimbo"}


def eventos_etiquetas(nn, meus):
    """etiquetas/realces do outro agente; evita empilhar acentos (brilho em cima de ding etc.)."""
    caminho = os.path.join(V, "render", f"{nn}-sobreposicao-eventos.json")
    if not os.path.exists(caminho):
        return []
    try:
        d = json.load(open(caminho, encoding="utf-8"))
    except Exception as ex:
        print(f"  aviso {nn}: JSON de etiquetas ilegível ({ex})")
        return []
    lista = d.get("eventos", d) if isinstance(d, dict) else d
    lista = [ev for ev in lista if isinstance(ev, dict) and ev.get("t") is not None]
    etiq = [float(ev["t"]) for ev in lista if ev.get("item") == "etiqueta"]
    out = []
    for ev in lista:
        t = float(ev["t"])
        som = str(ev.get("tipo", "pop")).lower()
        nome = next((v for k, v in MAPA_ETIQ.items() if k in som), "pop")
        realce = ev.get("item") == "realce"
        if realce and any(abs(t - u) < 0.35 for u in etiq):
            continue  # a etiqueta ao lado já soa
        if nome in ACENTOS and any(abs(t - u) < 0.45 and s2 in ACENTOS for u, s2, _, _ in meus + out):
            continue
        if realce:
            out.append((t, "brilho-curto", -15, 0))
        elif nome == "whoosh":
            out.append((t, "whoosh", -9, 0))
        elif nome == "carimbo":
            out.append((t, "carimbo", -3, 0))
        elif nome.startswith("brilho"):
            out.append((t, "brilho-curto", -8, 0))
        else:
            out.append((t, nome, -5, 0))
    return out


def mixar(nn):
    nome, fn = CENAS[nn]
    try:
        dur = duracao(os.path.join(V, "render", nome + ".mp4"))
    except ValueError:  # MP4 sendo regravado (etiquetas): a versão -base tem a mesma duração
        dur = duracao(os.path.join(V, "render", nome + "-base.mp4"))
    n = int(round(dur * SR))
    buf = np.zeros((n, 2))
    evs = fn()
    etiq = eventos_etiquetas(nn, evs)
    evs += etiq
    for t, som, g, pan in evs:
        x = LIB[som] * db(BASE + g)
        x = x * np.array([np.sqrt((1 - pan) / 2) * 1.414, np.sqrt((1 + pan) / 2) * 1.414]) if pan else x
        i = int(round(t * SR))
        if i >= n:
            continue
        m = min(len(x), n - i)
        x = x[:m].copy()
        if m < len(LIB[som]):  # cortado pelo fim da cena: fade de 20 ms
            f = min(m, int(0.02 * SR))
            x[m - f :] *= np.linspace(1, 0, f)[:, None]
        buf[i : i + m] += x
    # nível: pico da cena em -18 dBFS (ajuste limitado a +-3 dB, para manter o equilíbrio entre cenas)
    pk = np.max(np.abs(buf))
    if pk > 0:
        buf *= float(np.clip(db(-18) / pk, db(-3), db(3)))
    salvar(os.path.join(EF_DIR, nn + ".wav"), buf)
    pk = np.max(np.abs(buf))
    print(f"  {nn}: {dur:.2f} s, {len(evs)} eventos ({len(etiq)} de etiquetas), pico {20*np.log10(pk+1e-12):.1f} dBFS")
    return sorted(evs)


# ------------------------------------------------------------------ trilha
def marimba(f, dur, vel=1.0):
    t = t_(dur)
    x = np.sin(2 * np.pi * f * t) * env_ad(len(t), 0.003, 0.45)
    x += 0.35 * np.sin(2 * np.pi * 4 * f * t) * env_ad(len(t), 0.001, 0.05)
    x += 0.08 * np.sin(2 * np.pi * 10 * f * t) * env_ad(len(t), 0.0008, 0.015)
    return x * vel


def nota(m):
    return 440 * 2 ** ((m - 69) / 12)


def gerar_trilha(caminho, dur_total=190.0, bpm=92):
    n = int(dur_total * SR)
    L = np.zeros(n)
    R = np.zeros(n)
    beat = 60 / bpm
    # Fmaj7 - Em7 - Dm7 - Cmaj9 (I IV-ish, descendente e calmo), em Dó maior
    acordes = [
        (53, [65, 69, 72, 76]),  # F: F A C E
        (52, [64, 67, 71, 74]),  # Em7: E G B D
        (50, [62, 65, 69, 72]),  # Dm7: D F A C
        (48, [60, 64, 67, 71, 74]),  # Cmaj9
    ]
    padrao = [0, 2, 1, 3, 2, 1, 3, 2]  # índices do arpejo em colcheias
    compasso = 4 * beat
    r = np.random.default_rng(11)
    t = 0.0
    k = 0
    def soma(buf, x, i, g):
        i = max(0, i)
        if i >= n:
            return
        m = min(len(x), n - i)
        buf[i : i + m] += x[:m] * g
    while t < dur_total:
        raiz, notas = acordes[k % 4]
        # marimba: colcheias com leve swing
        for j, idx in enumerate(padrao):
            tj = t + j * beat / 2 + (0.035 if j % 2 else 0) + r.uniform(-0.006, 0.006)
            m = notas[idx % len(notas)] + (12 if (k % 8 >= 4 and j == 7) else 0)
            vel = (0.9 if j % 2 == 0 else 0.62) * r.uniform(0.85, 1.0)
            x = marimba(nota(m), 1.0, vel)
            pan = 0.25 * np.sin(j * 1.3 + k)
            i = int(tj * SR)
            soma(L, x, i, np.sqrt((1 - pan) / 2) * 1.414)
            soma(R, x, i, np.sqrt((1 + pan) / 2) * 1.414)
        # pad: acorde em senos com ataque lento (bem baixo)
        tt = t_(compasso + 0.6)
        envp = np.clip(tt / 0.8, 0, 1) * np.clip((compasso + 0.6 - tt) / 0.8, 0, 1)
        envp = 0.5 - 0.5 * np.cos(np.pi * envp)
        pad = sum(np.sin(2 * np.pi * nota(m - 12) * tt * (1 + 0.0015 * s)) for m, s in zip(notas[:4], (-1, 1, -1, 1)))
        i = int(t * SR)
        soma(L, pad * envp, i, 0.05)
        soma(R, pad * envp, i, 0.05)
        # baixo: tempos 1 e 3 (o 3 na quinta)
        for b, mb in ((0, raiz - 12), (2, raiz - 5)):
            tb = t_(beat * 1.8)
            xb = np.sin(2 * np.pi * nota(mb) * tb) * env_ad(len(tb), 0.012, 0.5)
            xb += 0.15 * np.sin(2 * np.pi * 2 * nota(mb) * tb) * env_ad(len(tb), 0.01, 0.2)
            ib = int((t + b * beat) * SR)
            soma(L, xb, ib, 0.55)
            soma(R, xb, ib, 0.55)
        # shaker suave nos contratempos (a partir do 3º compasso)
        if k >= 2:
            for j in range(4):
                ts = t + j * beat + beat / 2 + 0.03
                ns = int(0.07 * SR)
                sh = biquad(r.standard_normal(ns), 6500, "bp", 1.2) * env_ad(ns, 0.008, 0.02)
                ish = int(ts * SR)
                soma(L, sh, ish, 0.05)
                soma(R, sh, ish, 0.04)
        t += compasso
        k += 1
    mix = np.stack([L, R], 1)
    # "lo-fi": tira o brilho excessivo
    mix[:, 0] = passa_baixa(mix[:, 0], 3800)
    mix[:, 1] = passa_baixa(mix[:, 1], 3800)
    mix -= mix.mean(0)
    # fades: 1 s in, 3 s out (cosseno)
    fi = int(1.0 * SR)
    fo = int(3.0 * SR)
    mix[:fi] *= (0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fi)))[:, None]
    mix[-fo:] *= (0.5 + 0.5 * np.cos(np.linspace(0, np.pi, fo)))[:, None]
    mix = norm(mix, -10)
    salvar(caminho, mix)
    # alvo -24 LUFS integrado (medido com o ebur128 do ffmpeg)
    for _ in range(2):
        i_lufs = medir_lufs(caminho)
        mix = mix * db(-24.0 - i_lufs)
        salvar(caminho, mix)
    print(f"  trilha: {medir_lufs(caminho):.1f} LUFS, pico {20*np.log10(np.max(np.abs(mix))):.1f} dBFS")


def medir_lufs(caminho):
    import re
    r = subprocess.run([FFPROBE.replace("ffprobe", "ffmpeg"), "-hide_banner", "-nostats", "-i", caminho, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True)
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)[-1])


if __name__ == "__main__":
    os.makedirs(EF_DIR, exist_ok=True)
    print("biblioteca de efeitos")
    gerar_biblioteca()
    print("efeitos por cena")
    todos = {}
    so = [a for a in sys.argv[1:] if a.isdigit()]
    for nn in CENAS:
        if so and nn not in so:
            continue
        todos[nn] = mixar(nn)
    with open(os.path.join(EF_DIR, "eventos.json"), "w", encoding="utf-8") as f:
        json.dump({nn: [{"t": round(t, 3), "som": s, "ganho_db": round(BASE + g, 1)} for t, s, g, _ in evs] for nn, evs in todos.items()}, f, ensure_ascii=False, indent=1)
    if "--so-trilha" in sys.argv:
        gerar_trilha(os.path.join(V, "audio", "trilha.wav"))
    elif "--sem-trilha" not in sys.argv and not so:
        print("trilha")
        gerar_trilha(os.path.join(V, "audio", "trilha.wav"))
