"""Dos músicas originales para los juegos por rondas: «epica» (cuerdas, coro y tambores) y «misterio» (campanas, fondo cálido y latido).
Uso: musica_estilos.py eventos.json salida.wav epica|misterio   (los mismos eventos que musica_runas.py)"""

import json, sys, wave
import numpy as np

c, EPICA = json.load(open(sys.argv[1])), sys.argv[3] == "epica"
sr, DUR, CAMBIO, SEG, FIN = 48000, c["dura"], c["cambio"], c["segunda"], c["fin"]
N = int(sr * DUR)
rng = np.random.default_rng(21)
seco, eco = np.zeros((N, 2), "f4"), np.zeros((N, 2), "f4")
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
eje = lambda d: np.arange(int(d * sr)) / sr


def pon(x, t, g, pan=0.0, e=0.4):
    i = int(t * sr)
    if i < 0 or i >= N:
        return
    x = x[: N - i]
    s = np.stack([x * np.sqrt((1 - pan) / 2), x * np.sqrt((1 + pan) / 2)], 1) * g
    seco[i : i + len(x)] += s
    eco[i : i + len(x)] += s * e


def env(x, d, a, r):
    return np.clip(x / a, 0, 1) * np.clip((d - x) / r, 0, 1)


def ruido(d, grave, agudo):
    n = int(d * sr)
    q = np.fft.rfftfreq(n, 1 / sr)
    z = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * ((q > grave) & (q < agudo)), n)
    return z / abs(z).max()


def picada(m, t, g, pan=0, d=0.24):  # cuerda corta con arco
    x, f = eje(d), hz(m)
    s = sum(np.sin(2 * np.pi * f * k * (j * x) + j) / j**1.1 * np.exp(-((j * f / 3200) ** 2)) for k in (0.997, 1.003) for j in range(1, 13))
    pon(s * env(x, d, 0.012, 0.09) * np.exp(-5 * x), t, g, pan, 0.45)


def coro(m, t, d, g, pan=0):  # voces sintéticas cantando «aa»
    x, f = eje(d + 0.8), hz(m)
    s = 0
    for k, v in ((0.996, 4.7), (1.0, 5.3), (1.005, 5.0)):
        fase = 2 * np.pi * f * k * x + 0.09 * np.sin(2 * np.pi * v * x)
        s = s + sum(np.sin(j * fase + j * k * 9) * (np.exp(-(((j * f - 720) / 210) ** 2)) + 0.6 * np.exp(-(((j * f - 1150) / 230) ** 2)) + 0.35 / j) for j in range(1, 11))
    pon(s * env(x, d + 0.8, 0.6, 0.8), t, g, pan, 0.8)


def fondo(m, t, d, g, pan=0):  # colchón suave que abre y cierra
    x, f = eje(d + 1.4), hz(m)
    s = sum(np.sin(2 * np.pi * f * j * k * x + j * 2) / j**2 for k in (0.997, 1.002) for j in range(1, 6))
    pon(s * env(x, d + 1.4, 1.2, 1.4), t, g, pan, 0.6)


def campana(m, t, g, pan=0, d=3.2):
    x, f = eje(d), hz(m)
    s = np.sin(2 * np.pi * f * x + 1.6 * np.exp(-4 * x) * np.sin(2 * np.pi * 3.5 * f * x)) * np.exp(-1.5 * x) + 0.25 * np.sin(2 * np.pi * 2.76 * f * x) * np.exp(-4 * x)
    pon(s * env(x, d, 0.003, 0.2), t, g, pan, 0.9)


def grave(m, t, d, g):
    x, f = eje(d), hz(m)
    pon(np.tanh(1.8 * (np.sin(2 * np.pi * f * x) + 0.45 * np.sin(4 * np.pi * f * x) + 0.2 * np.sin(6 * np.pi * f * x))) * env(x, d, 0.02, 0.15), t, g, 0, 0.1)


def taiko(t, g, f=52, pan=0):
    x = eje(1.1)
    s = np.sin(2 * np.pi * (f * x + 3.4 * (1 - np.exp(-20 * x)))) * np.exp(-4.4 * x) + 0.45 * ruido(1.1, 120, 1800) * np.exp(-26 * x)
    pon(s * np.clip(x / 0.002, 0, 1), t, g, pan, 0.45)


def tic(t, g, f):
    x = eje(0.14)
    pon((np.sin(2 * np.pi * f * x) + 0.4 * np.sin(2 * np.pi * 2.4 * f * x)) * np.exp(-36 * x) * np.clip(x / 0.001, 0, 1), t, g, 0, 0.4)


# Cada acorde: bajo y cuatro notas. Do menor para la épica y si menor para la misteriosa.
if EPICA:
    A = {"i": [36, 60, 63, 67, 72], "VI": [32, 60, 63, 68, 72], "III": [39, 58, 63, 67, 70], "VII": [34, 58, 62, 65, 70], "iv": [41, 60, 65, 68, 72], "V": [43, 59, 62, 67, 71]}
    VUELTAS = [["i", "VI", "III", "VII"], ["i", "iv", "VI", "V"], ["VI", "VII", "i", "i"], ["iv", "VI", "VII", "V"]]
    MELODIA = {1: [(0, 72, 1), (1, 75, 1), (2, 74, 0.5), (2.5, 72, 1.5)], 2: [(0, 75, 1), (1, 77, 1), (2, 79, 2)]}
else:
    A = {"i": [35, 59, 62, 66, 73], "VI": [31, 59, 62, 67, 74], "iv": [40, 59, 64, 67, 71], "V": [42, 58, 61, 66, 73], "III": [38, 57, 62, 66, 69]}
    VUELTAS = [["i", "VI", "iv", "i"], ["i", "III", "VI", "V"], ["iv", "i", "VI", "V"]]
    MELODIA = {}
acordes = []


def compas(t, L, a, v, k, segunda):
    acordes.append((t, t + L, a))
    p, fuerza = L / 4, 1 if t < FIN else 0.6
    if EPICA:
        for j in range(16 if segunda else 8):
            n, paso = (16, L / 16) if segunda else (8, L / 8)
            m = a[[1, 1, 3, 1, 2, 1, 3, 2][j % 8]]
            picada(m, t + j * paso, 0.105 * (1.5 if j % (n // 4) == 0 else 0.85) * fuerza, (-0.45, -0.15)[j % 2], min(0.24, paso * 1.1))
            if v % 2 or segunda:
                picada(m - 12, t + j * paso, 0.075 * fuerza, 0.4, min(0.24, paso * 1.1))
        for d in (0, 2) if not segunda else (0, 1.5, 2, 3.5):
            grave(a[0], t + d * p, p * 1.2, 0.06 * fuerza)
        for j, m in enumerate(a[1:4]):
            coro(m, t, L, (0.013 if v % 2 or segunda else 0.009) * fuerza, (-0.5, 0, 0.5)[j])
        golpes = ((0, 0.3, 50), (2.5, 0.16, 64)) if not segunda else ((0, 0.34, 50), (0.75, 0.13, 74), (1.5, 0.22, 60), (2, 0.28, 50), (2.75, 0.13, 74), (3, 0.2, 60), (3.5, 0.2, 66))
        for d, g, f in golpes if t > 5 else ():
            taiko(t + d * p, 0.75 * g * fuerza, f, (f - 60) / 60)
        for d, m, l in MELODIA.get(v % 4, []) if k % 2 == 0 else []:
            coro(m, t + d * p, l * p * 0.8, 0.02 * fuerza, 0.1)
    else:
        for j, m in enumerate(a[1:4]):
            fondo(m, t, L, 0.05, (-0.6, 0, 0.6)[j])
        fondo(a[0] + 12, t, L, 0.05)
        orden = [1, 3, 4, 2, 3, 4, 2, 3] if v % 2 else [4, 2, 3, 1, 3, 4, 3, 2]
        for j, n in enumerate(orden):
            if segunda or j in (0, 2, 3, 5, 6):
                campana(a[n] + 12, t + j * L / 8 + rng.uniform(0, 0.012), 0.062 * (1.3 if j == 0 else 0.8), (-0.6, 0.5, -0.2, 0.7)[j % 4], 2.8)
        for d, g in ((0, 0.2), (0.32, 0.13), (2, 0.18), (2.32, 0.11)):  # latido
            x = eje(0.4)
            pon(np.sin(2 * np.pi * (54 * x + 0.9 * (1 - np.exp(-30 * x)))) * np.exp(-11 * x) * np.clip(x / 0.004, 0, 1), t + d * p, g * fuerza, 0, 0.1)
        if segunda:
            for d in (1, 3):
                x = eje(0.2)
                pon(ruido(0.2, 2500, 9000) * np.exp(-24 * x) * np.clip(x / 0.01, 0, 1), t + d * p, 0.03 * fuerza, 0.3)


for k in range(int((CAMBIO + 0.5) // 3)):
    v = (k - 2) // 4 if k > 1 else 0
    compas(3 * k, 3, A[VUELTAS[v % len(VUELTAS)][(k - 2) % 4]], v, k, False)
seco *= np.clip((CAMBIO + 2.6 - np.arange(N) / sr) / 2.4, 0, 1)[:, None].astype("f4")
C = 3.25
if EPICA:
    for j in range(16):
        taiko(SEG - C + j * C / 16, 0.04 + 0.014 * j, 56 + 8 * (j % 2))
else:
    for j, n in enumerate((1, 2, 3, 4)):
        campana(A["V"][n] + 12, SEG - C + j * C / 4, 0.08, (-0.5, 0.5)[j % 2])
for k in range(int((DUR - 3.4 - SEG) / C) + 1):
    compas(SEG + k * C, C, A[VUELTAS[(k // 4) % len(VUELTAS)][k % 4]], k // 4, k, True)
fin = A["i"]
for j, m in enumerate([fin[0], fin[0] + 12, *fin[1:], fin[1] + 12]):
    campana(m + (0 if j < 2 else 12), DUR - 3.3 + 0.1 * j, 0.1, (j - 3) / 5)
if EPICA:
    taiko(DUR - 3.3, 0.4, 46)
    for m in fin[1:4]:
        coro(m, DUR - 3.4, 2, 0.014)

# Efectos: entrada de las piedras, cuenta atrás y revelación.
for r in c["rondas"]:
    a = next((q for i, f, q in acordes if i <= r["T"] + 0.8 < f), fin)
    for j, t in enumerate(r["notas"]):
        campana(a[1 + j % 4] + 12, t, 0.05, -0.5 + 0.5 * j, 1.2)
    n = r.get("cuenta", 5)
    for j in range(n):
        tic(r["T"] - n + j, 0.13, 660 if j < n - 1 else 990)
    x = eje(1)
    pon(ruido(1, 400, 5000) * x**3 * np.clip((1 - x) / 0.06, 0, 1), r["T"] - 0.3, 0.1, 0, 0.5)
    t = r["T"] + 0.7
    for j, m in enumerate([a[1], a[2], a[3], a[1] + 12, a[3] + 12]):
        campana(m + 12, t + 0.05 * j, 0.1, (j - 2) / 3)
    if EPICA:
        taiko(t, 0.42, 44)
        for m in a[1:4]:
            coro(m, t - 0.1, 1.2, 0.022)

L = int((2.4 if EPICA else 3.4) * sr)
B = 20 * sr
ir = rng.standard_normal((L, 2)) * np.exp(-(2.8 if EPICA else 1.9) * np.arange(L) / sr)[:, None]
ir = np.fft.irfft(np.fft.rfft(ir, axis=0) / (1 + (np.fft.rfftfreq(L, 1 / sr) / 3600) ** 2)[:, None], L, axis=0)
ir /= np.sqrt((ir**2).sum(0))
H = np.fft.rfft(ir, B + L, axis=0)
rev = np.zeros((N + B + L, 2), "f4")
for i in range(0, N, B):
    rev[i : i + B + L] += np.fft.irfft(np.fft.rfft(eco[i : i + B], B + L, axis=0) * H, B + L, axis=0).astype("f4")
y = seco + 0.5 * rev[:N]
# Quita lo que vibra por debajo de 32 Hz.
y = np.fft.irfft(np.fft.rfft(y, axis=0) * np.clip(np.fft.rfftfreq(N, 1 / sr) / 32, 0, 1)[:, None] ** 2, N, axis=0)
t = np.arange(N) / sr
nivel = [np.sqrt((y[int(a * sr) : int(b * sr)] ** 2).mean()) for a, b in ((8, CAMBIO), (SEG, FIN))]
paso = np.clip((t - CAMBIO) / (SEG - CAMBIO), 0, 1)
y *= (1 / nivel[0] * (1 - paso) + 1.08 / nivel[1] * paso)[:, None]
y *= (np.clip(t / 0.4, 0, 1) * np.clip((DUR - t) / 1.5, 0, 1))[:, None]
y = np.tanh(y * 0.16)
with wave.open(sys.argv[2], "wb") as w:
    w.setnchannels(2), w.setsampwidth(2), w.setframerate(sr)
    w.writeframes((y * 32767).astype("<i2").tobytes())
