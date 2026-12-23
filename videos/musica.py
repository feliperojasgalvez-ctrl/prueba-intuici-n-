"""Música original de cada video, sintetizada a partir de sus tiempos.
Uso: musica.py '{"dura":15,"T":10,"fin":12.8,"notas":[1.6]}' salida.wav   (tiempos en segundos)"""

import json, sys, wave
import numpy as np

cfg = json.loads(sys.argv[1])
DUR, T, end, op, textos = cfg["dura"], cfg["T"], cfg["fin"], cfg["notas"], cfg.get("textos")
sr = 48000
N = int(sr * DUR)
rng = np.random.default_rng(7)
dry = np.zeros((N, 2))
wet = np.zeros((N, 2))
f = lambda m: 440 * 2 ** ((m - 69 + cfg.get("tono", 0)) / 12)


def put(x, t, g, pan=0, w=0.4):
    i = int(t * sr)
    if i >= N:
        return
    x = x[: N - i]
    s = np.stack([x * np.sqrt((1 - pan) / 2), x * np.sqrt((1 + pan) / 2)], 1) * g
    dry[i : i + len(x)] += s
    wet[i : i + len(x)] += s * w


def pad(notes, a, b, g):
    n = int((b - a + 1.2) * sr)
    t = np.arange(n) / sr
    e = np.clip(t / 1.0, 0, 1) * np.clip((b - a + 1.2 - t) / 1.2, 0, 1)
    e = e * e * (3 - 2 * e)
    for k, m in enumerate(notes):
        for d, p in ((-0.06, -0.6), (0.06, 0.6)):
            h = f(m + d)
            x = sum(np.sin(2 * np.pi * h * j * t + k * j) / j**2.2 for j in (1, 2, 3, 4))
            put(x * e, a, g * 0.3, p, 0.35)


def bell(m, t, g, p=0, dur=1.6):
    x = np.arange(int(dur * sr)) / sr
    h = f(m)
    put(
        (
            np.sin(2 * np.pi * h * x) * np.exp(-3.2 * x)
            + 0.35 * np.sin(2 * np.pi * 2 * h * x) * np.exp(-5 * x)
            + 0.12 * np.sin(2 * np.pi * 4.02 * h * x) * np.exp(-9 * x)
        )
        * np.clip(x / 0.004, 0, 1),
        t,
        g,
        p,
        0.8,
    )


A = [45, 57, 60, 64, 71]
F = [41, 57, 60, 64, 67]
E = [40, 56, 59, 62, 64]
C = [48, 55, 64, 67, 74]
G = [43, 55, 59, 62, 71]
ch = [(A, 0, 0.32 * T), (F, 0.32 * T, 0.7 * T), (E, 0.7 * T, T)]  # acordes hasta la revelación
for c, a, b in ch:
    pad(c, a, b, 0.05)
if textos:  # tras revelar, sigue sonando mientras se lee
    u = end - 0.2
    q = (u - T) / 4
    late = [
        (C, T + 0.2, T + q),
        (F, T + q, T + 2 * q),
        (A, T + 2 * q, T + 3 * q),
        (G, T + 3 * q, u),
        (C, u, DUR - 1.1),
    ]
    for c, a, b in late:
        pad(c, a, b, 0.05)
    for i in range(int((u - textos[0]) / 0.5)):
        t = textos[0] + i * 0.5
        c = next(c for c, a, b in late if t < b)
        bell(c[[1, 3, 2, 4][i % 4]] + 12, t, 0.06, (-0.4, 0.4)[i % 2])
    for m, t in zip((79, 76, 84), textos):
        bell(m, t, 0.12, 0, 2.5)
else:
    pad(C, T + 0.35, DUR - 1.1, 0.06)
for i in range(int(T * 2)):
    t = i * 0.5
    c = next(c for c, a, b in ch if t < b)
    bell(c[[1, 3, 2, 4][i % 4]] + 12, t + 0.02, 0.085, (-0.4, 0.4)[i % 2])
for i, t in enumerate(op):
    bell([76, 79, 81, 84, 88][i], t, 0.06, -0.6 + 0.3 * i, 0.8)
for i in range(5):
    x = np.arange(int(0.12 * sr)) / sr
    put(
        np.sin(2 * np.pi * (880 if i < 4 else 1175) * x) * np.exp(-45 * x) * np.clip(x / 0.002, 0, 1),
        T - 5 + i,
        0.2,
        0,
        0.25,
    )
n = int(1.3 * sr)
z = rng.standard_normal(n)
K = np.fft.rfft(z)
fr = np.fft.rfftfreq(n, 1 / sr)
K *= np.exp(-((np.log2(np.maximum(fr, 1) / 1800)) ** 2) / 1.2)
z = np.fft.irfft(K, n)
z /= abs(z).max()
put(z * np.linspace(0, 1, n) ** 3, T + 0.35 - 1.3, 0.14, 0, 0.4)
for m, d in ((60, 0), (67, 0.05), (72, 0.1), (76, 0.15), (79, 0.2), (84, 0.28)):
    bell(m, T + 0.35 + d, 0.17, (m - 72) / 20, 3.5)
for m, d in ((76, 0), (79, 0.25), (84, 0.5)):
    bell(m, end + d, 0.1, 0, DUR - end - 0.5)
L = int(2.2 * sr)
ir = rng.standard_normal((L, 2)) * np.exp(-3 * np.arange(L) / sr)[:, None]
K = np.fft.rfftfreq(L, 1 / sr)
ir = np.fft.irfft(np.fft.rfft(ir, axis=0) * (1 / (1 + (K / 3500) ** 2))[:, None], L, axis=0)
ir /= np.sqrt((ir**2).sum(0))
M = N + L
rev = np.fft.irfft(np.fft.rfft(wet, M, axis=0) * np.fft.rfft(ir, M, axis=0), M, axis=0)[:N]
y = dry + 0.6 * rev
t = np.arange(N) / sr
y *= (np.clip(t / 0.05, 0, 1) * np.clip((DUR - t) / 1.0, 0, 1))[:, None]
y *= 0.8 / abs(y).max()
w = wave.open(sys.argv[2], "wb")
w.setnchannels(2)
w.setsampwidth(2)
w.setframerate(sr)
w.writeframes((y * 32767).astype("<i2").tobytes())
