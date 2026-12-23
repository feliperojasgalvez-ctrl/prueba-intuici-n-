"""Música del espejo de obsidiana: fondo grave, aire y campanas lentas.
Uso: musica_espejo.py '{"dura":48,"rondas":[4,14,24],"aclara":6.5,"libre":34,"cierre":43.6}' salida.wav"""

import json, sys, wave
import numpy as np

c = json.loads(sys.argv[1])
sr, DUR = 48000, c["dura"]
N = int(sr * DUR)
rng = np.random.default_rng(11)
seco, eco = np.zeros((N, 2)), np.zeros((N, 2))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def pon(x, t, g, pan=0, e=0.5):
    i = int(t * sr)
    if i >= N:
        return
    x = x[: N - i]
    s = np.stack([x * np.sqrt((1 - pan) / 2), x * np.sqrt((1 + pan) / 2)], 1) * g
    seco[i : i + len(x)] += s
    eco[i : i + len(x)] += s * e


def fondo(notas, a, b, g):
    n = int((b - a + 3) * sr)
    t = np.arange(n) / sr
    env = np.clip(t / 2.5, 0, 1) * np.clip((b - a + 3 - t) / 3, 0, 1)
    env = env * env * (3 - 2 * env)
    for k, m in enumerate(notas):
        for d, p in ((-0.07, -0.6), (0.07, 0.6)):
            h = hz(m + d)
            x = sum(np.sin(2 * np.pi * h * j * t + k * j) / j**1.9 for j in range(1, 6))
            pon(x * env * (1 + 0.15 * np.sin(2 * np.pi * (0.09 + 0.03 * k) * t)), a, g, p, 0.4)


def cuenco(m, t, g, p=0, dur=5):
    """Campana larga, parecida a un cuenco."""
    x = np.arange(int(dur * sr)) / sr
    s = sum(a * np.sin(2 * np.pi * hz(m) * r * x) * np.exp(-q * x) for r, a, q in ((1, 1, 0.9), (2.71, 0.35, 1.8), (5.1, 0.12, 3.5)))
    pon(s * np.clip(x / 0.012, 0, 1) * np.clip((dur - x) / 0.5, 0, 1), t, g, p, 0.9)


def aire(t, dur, g, centro, sube=False):
    n = int(dur * sr)
    K = np.fft.rfft(rng.standard_normal(n))
    fr = np.maximum(np.fft.rfftfreq(n, 1 / sr), 1)
    z = np.fft.irfft(K * np.exp(-(np.log2(fr / centro) ** 2)), n)
    u = np.linspace(0, 1, n)
    pon(z / abs(z).max() * (u**3 if sube else np.sin(np.pi * u) ** 2), t, g, 0, 0.6)


acordes = [[38, 45, 50, 53, 57], [34, 46, 50, 53, 58], [31, 43, 50, 55, 58], [38, 45, 50, 53, 60]]
marcas = [0, *c["rondas"], c["libre"], DUR - 2.5]
for i, (a, b) in enumerate(zip(marcas, marcas[1:])):
    fondo(acordes[i % 4], a, b, 0.05)
cuenco(50, 0.1, 0.2)
cuenco(62, 0.5, 0.1, 0.3)
for i in range(int(DUR / 6)):
    aire(i * 6, 7, 0.05, 420)
for i, r in enumerate(c["rondas"]):
    for k in range(3):
        cuenco([62, 65, 69][k], r + 1.1 + k * 0.15, 0.07, (k - 1) * 0.5, 2)
    for k in range(5):  # latido suave en la cuenta atrás
        x = np.arange(int(0.35 * sr)) / sr
        pon(np.sin(2 * np.pi * (52 * x + 6 * (1 - np.exp(-18 * x)))) * np.exp(-11 * x) + 0.12 * np.sin(2 * np.pi * 587 * x) * np.exp(-40 * x), r + 1.5 + k, 0.24, 0, 0.3)
    t = r + c["aclara"]
    aire(t - 1.4, 1.5, 0.1, 1500, True)
    for k, m in enumerate((50, 57, 62, 65, 69, 74)):
        cuenco(m, t + 0.07 * k, 0.12, (k - 2.5) / 5)
for k, m in enumerate((69, 74, 65, 72, 62, 69)):
    cuenco(m, c["libre"] + 0.8 + k * 1.45, 0.075, (-0.5, 0.5)[k % 2])
for k, m in enumerate((62, 69, 74)):
    cuenco(m, c["cierre"] + 0.4 * k, 0.11, (k - 1) * 0.4)

L = int(3.5 * sr)
ir = rng.standard_normal((L, 2)) * np.exp(-1.9 * np.arange(L) / sr)[:, None]
ir = np.fft.irfft(np.fft.rfft(ir, axis=0) / (1 + (np.fft.rfftfreq(L, 1 / sr) / 2800) ** 2)[:, None], L, axis=0)
ir /= np.sqrt((ir**2).sum(0))
M = N + L
y = seco + 0.6 * np.fft.irfft(np.fft.rfft(eco, M, axis=0) * np.fft.rfft(ir, M, axis=0), M, axis=0)[:N]
t = np.arange(N) / sr
y *= (np.clip(t / 0.05, 0, 1) * np.clip((DUR - t) / 2, 0, 1))[:, None]
y *= 0.8 / abs(y).max()
with wave.open(sys.argv[2], "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(sr)
    w.writeframes((y * 32767).astype("<i2").tobytes())
