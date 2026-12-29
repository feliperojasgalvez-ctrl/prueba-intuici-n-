"""Música original para «La regla de las runas»: lira, arco grave, flauta y tambores. Compases de 3 s en re dórico y, desde «segunda», de 3,25 s en mi menor.
Uso: musica_runas.py eventos.json salida.wav   (los mismos eventos que musica_humo.py)"""

import json, sys, wave
import numpy as np

c = json.load(open(sys.argv[1]))
sr, DUR, CAMBIO, SEG, FIN = 48000, c["dura"], c["cambio"], c["segunda"], c["fin"]
N = int(sr * DUR)
rng = np.random.default_rng(9)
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


def lira(m, t, g, pan=0, d=2.4):
    x, f = eje(d), hz(m)
    s = sum(np.sin(2 * np.pi * f * j * (1 + 0.0002 * j * j) * x) * np.exp(-(1.5 + 0.9 * j) * x) * abs(np.sin(j * 0.55)) / j for j in range(1, 9))
    pon(s * np.clip(x / 0.003, 0, 1) * np.clip((d - x) / 0.1, 0, 1), t, g, pan, 0.5)


def arco(m, t, d, g, pan=0, ataque=0.35):
    x, f = eje(d + 0.5), hz(m)
    fase = 2 * np.pi * f * x + 0.05 * np.sin(2 * np.pi * 4.6 * x) * np.clip(x / 0.5, 0, 1)
    s = sum(np.sin(j * fase + j * j) / j**1.35 * np.exp(-((j * f / 2600) ** 2)) for j in range(1, 14))
    env = np.clip(x / ataque, 0, 1) * np.clip((d + 0.5 - x) / 0.5, 0, 1)
    pon(s * env * (1 + 0.07 * np.sin(2 * np.pi * 2.3 * x)), t, g, pan, 0.45)


def flauta(m, t, d, g, pan=0.1):
    x, f = eje(d + 0.25), hz(m)
    fase = 2 * np.pi * f * x + 0.12 * np.sin(2 * np.pi * 5 * x) * np.clip((x - 0.25) / 0.5, 0, 1) - 0.5 * np.exp(-20 * x)
    n = len(x)
    q = np.fft.rfftfreq(n, 1 / sr)
    aire = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * np.exp(-(((q - 2 * f) / (0.6 * f)) ** 2)), n)
    s = np.sin(fase) + 0.18 * np.sin(2 * fase) + 0.07 * np.sin(3 * fase) + 0.05 * aire / abs(aire).max()
    pon(s * np.clip(x / 0.09, 0, 1) * np.clip((d + 0.25 - x) / 0.25, 0, 1), t, g, pan, 0.7)


def tambor(t, g, f=62, pan=0):
    x = eje(0.9)
    n = len(x)
    q = np.fft.rfftfreq(n, 1 / sr)
    piel = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * ((q > 90) & (q < 1100)), n)
    s = np.sin(2 * np.pi * (f * x + 2.2 * (1 - np.exp(-22 * x)))) * np.exp(-5.5 * x) + 0.35 * np.sin(2 * np.pi * f * 1.59 * x) * np.exp(-9 * x) + 0.5 * piel / abs(piel).max() * np.exp(-38 * x)
    pon(s * np.clip(x / 0.002, 0, 1), t, g, pan, 0.35)


def seca(t, g, pan=0.2):
    x = eje(0.12)
    pon((np.sin(2 * np.pi * 410 * x) + 0.6 * np.sin(2 * np.pi * 655 * x)) * np.exp(-48 * x) * np.clip(x / 0.001, 0, 1), t, g, pan, 0.4)


def barrido(t, d, g, centro):
    n = int(d * sr)
    q = np.maximum(np.fft.rfftfreq(n, 1 / sr), 1)
    z = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * np.exp(-(np.log2(q / centro) ** 2)), n)
    u = np.linspace(0, 1, n)
    pon(z / abs(z).max() * np.sin(np.pi * u**0.7) ** 2, t, g, 0, 0.4)


DM, DO, SOL, LAM, FA = [38, 57, 62, 65, 69], [36, 55, 60, 64, 67], [43, 55, 59, 62, 67], [45, 57, 60, 64, 69], [41, 57, 60, 65, 69]
MIM, RE, DO2, SI = [40, 59, 64, 67, 71], [38, 57, 62, 66, 69], [36, 60, 64, 67, 72], [47, 59, 62, 66, 71]
V1 = [[DM, DM, DO, DM], [DM, FA, DO, LAM], [DM, SOL, DO, DM], [FA, DO, LAM, DM]]
V2 = [[MIM, MIM, RE, MIM], [MIM, DO2, RE, SI], [MIM, RE, DO2, MIM], [DO2, RE, SI, MIM]]
# Melodías: (pulso, nota, pulsos). Seis pulsos por compás en la primera parte y cuatro en la segunda.
M1 = {1: [(0, 74, 3), (3, 77, 2), (5, 76, 1), (6, 72, 3), (9, 74, 1), (10, 76, 2), (12, 76, 2), (14, 74, 1), (15, 72, 3), (18, 69, 5)], 3: [(0, 77, 2), (2, 79, 1), (3, 81, 3), (6, 79, 3), (9, 76, 3), (12, 72, 2), (14, 76, 1), (15, 76, 3), (18, 74, 5)]}
M2 = {1: [(0, 76, 2), (2, 79, 1), (3, 78, 1), (4, 76, 3), (7, 74, 1), (8, 78, 2), (10, 81, 2), (12, 78, 1), (13, 74, 1), (14, 71, 2)], 3: [(0, 79, 1), (1, 76, 1), (2, 79, 2), (4, 81, 2), (6, 78, 2), (8, 83, 2), (10, 81, 1), (11, 78, 1), (12, 76, 4)]}
acordes = []


def compas(t, a, largo, pulsos, v, segunda):
    acordes.append((t, t + largo, a))
    p = largo / pulsos
    arco(a[0], t, largo, 0.019), arco(a[0] + 7 if a[0] < 45 else a[0], t, largo, 0.012, -0.3)
    arco(a[2], t, largo, 0.013, 0.45, 0.6)
    dibujo = [1, 3, 2, 4, 2, 3] if not segunda else [1, 3, 4, 2, 3, 4, 2, 3]
    for j, k in enumerate(dibujo):
        lira(a[k] + (12 if (j + v) % 5 == 4 else 0), t + j * largo / len(dibujo) + rng.uniform(0, 0.01), 0.115 * (1.35 if j == 0 else 0.85), (-0.4, 0.4)[j % 2])
    if t < 5:
        return
    f = 1 if t < FIN else 0.6
    if not segunda:
        for d, g in ((0, 0.26), (3, 0.17), (5, 0.12)) if v % 2 else ((0, 0.26), (4, 0.14)):
            tambor(t + d * p, g)
    else:
        for d, g, h in ((0, 0.3, 58), (1.5, 0.2, 58), (2, 0.24, 78), (3, 0.15, 58), (3.5, 0.2, 78)):
            tambor(t + d * p, g * f, h, 0.15 if h > 60 else -0.1)
        for j in range(8):
            if j % 2 or v % 2:
                seca(t + j * p / 2, 0.022 * f)


t = c["inicio"] - 6
for a in (DM, DM):
    compas(t, a, 3, 6, 0, False)
    t += 3
for v in range(c["vueltas"][0]):
    for k, a in enumerate(V1[v % 4]):
        t = c["inicio"] + 12 * v + 3 * k
        if t < CAMBIO:
            compas(t, a, 3, 6, v, False)
    for d, m, l in M1.get(v % 4, []):
        x = c["inicio"] + 12 * v + d * 0.5
        if x < CAMBIO - 1:
            flauta(m, x, l * 0.5 * 0.92, 0.052)
seco *= np.clip((CAMBIO + 3 - np.arange(N) / sr) / 2.6, 0, 1)[:, None].astype("f4")
C = 3.25
for j in range(8):
    tambor(SEG - C + j * C / 8, 0.06 + 0.022 * j, 58 if j % 2 else 78)
for v in range(c["vueltas"][1]):
    for k, a in enumerate(V2[v % 4]):
        t = SEG + C * (4 * v + k)
        if t < DUR - 3.4:
            compas(t, a, C, 4, v, True)
    for d, m, l in M2.get(v % 4, []):
        x = SEG + 4 * C * v + d * C / 4
        if x < FIN + 6:
            flauta(m, x, l * C / 4 * 0.92, 0.052)
for j, m in enumerate((40, 52, 59, 64, 67, 71, 76)):
    lira(m, DUR - 3.3 + 0.09 * j, 0.12, (j - 3) / 5, 3.2)

# Efectos: maderas en la cuenta atrás; al despertar, cuerno y llamarada; al dormir, un golpe de piedra.
for r in c["rondas"]:
    a = next((q for i, f, q in acordes if i <= r["T"] + 0.1 < f), DM)
    for j, t in enumerate(r["notas"]):
        lira(a[1 + j % 4] + 12, t, 0.07, -0.4 + 0.25 * j, 1)
    n = r.get("cuenta", 5)
    for j in range(n):
        seca(r["T"] - n + j, 0.1, 0)
    if r.get("no"):
        tambor(r["T"], 0.3, 44), seca(r["T"], 0.05)
    else:
        barrido(r["T"] - 0.05, 1.3, 0.11, 700)
        for m in (a[1], a[3]):
            arco(m, r["T"], 1.1, 0.032, 0, 0.12)
        for j, k in enumerate((1, 2, 3, 4)):
            lira(a[k] + 12, r["T"] + 0.07 * j, 0.1, (j - 1.5) / 3)

L, B = int(2.6 * sr), 20 * sr
ir = rng.standard_normal((L, 2)) * np.exp(-2.6 * np.arange(L) / sr)[:, None]
ir = np.fft.irfft(np.fft.rfft(ir, axis=0) / (1 + (np.fft.rfftfreq(L, 1 / sr) / 3000) ** 2)[:, None], L, axis=0)
ir /= np.sqrt((ir**2).sum(0))
H = np.fft.rfft(ir, B + L, axis=0)
rev = np.zeros((N + B + L, 2), "f4")
for i in range(0, N, B):
    rev[i : i + B + L] += np.fft.irfft(np.fft.rfft(eco[i : i + B], B + L, axis=0) * H, B + L, axis=0).astype("f4")
y = seco + 0.45 * rev[:N]
t = np.arange(N) / sr
nivel = [np.sqrt((y[int(a * sr) : int(b * sr)] ** 2).mean()) for a, b in ((8, CAMBIO), (SEG, FIN))]
paso = np.clip((t - CAMBIO) / (SEG - CAMBIO), 0, 1)
y *= (1 / nivel[0] * (1 - paso) + 1 / nivel[1] * paso)[:, None].astype("f4")
y *= (np.clip(t / 0.4, 0, 1) * np.clip((DUR - t) / 1.5, 0, 1))[:, None].astype("f4")
y = np.tanh(y * 0.16)
with wave.open(sys.argv[2], "wb") as w:
    w.setnchannels(2), w.setsampwidth(2), w.setframerate(sr)
    w.writeframes((y * 32767).astype("<i2").tobytes())
