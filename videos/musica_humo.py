"""Dos canciones originales para humo_colores.js: un vals misterioso en re menor y, desde el cambio, un tema con ritmo en mi menor.
Uso: musica_humo.py eventos.json salida.wav   (eventos.json: dura, cambio, segunda, fin y rondas con T y notas)
Con «cambio» negativo suena solo la segunda canción, para los cortos.
Opcionales: «inicio» de la primera vuelta y «vueltas» [canción 1, canción 2] para videos más largos; «no» en una ronda da un acorde grave."""

import json, sys, wave
import numpy as np

c = json.load(open(sys.argv[1]))
sr, DUR, CAMBIO, SEGUNDA, FIN = 48000, c["dura"], c["cambio"], c["segunda"], c["fin"]
N = int(sr * DUR)
rng = np.random.default_rng(33)
seco, eco, efectos = (np.zeros((N, 2), "f4") for _ in range(3))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def pon(x, t, g, pan=0.0, e=0.4, pista=None):
    i = int(t * sr)
    if i < 0 or i >= N:
        return
    x = x[: N - i]
    s = np.stack([x * np.sqrt((1 - pan) / 2), x * np.sqrt((1 + pan) / 2)], 1) * g
    (seco if pista is None else pista)[i : i + len(x)] += s
    eco[i : i + len(x)] += s * e


def eje(d):
    return np.arange(int(d * sr)) / sr


def caja_musica(m, t, g, pan=0, d=2.2, pista=None):
    x, f = eje(d), hz(m)
    s = np.sin(2 * np.pi * f * x) * np.exp(-2.6 * x) + 0.35 * np.sin(2 * np.pi * 2 * f * x) * np.exp(-5 * x) + 0.12 * np.sin(2 * np.pi * 5.4 * f * x) * np.exp(-14 * x)
    pon(s * np.clip(x / 0.004, 0, 1) * np.clip((d - x) / 0.1, 0, 1), t, g, pan, 0.6, pista)


def marimba(m, t, g, pan=0):
    x, f = eje(0.7), hz(m)
    pon((np.sin(2 * np.pi * f * x) * np.exp(-8 * x) + 0.3 * np.sin(2 * np.pi * 4 * f * x) * np.exp(-26 * x)) * np.clip(x / 0.003, 0, 1), t, g, pan, 0.35)


def cuerda(m, t, d, g, pan=0, vibra=0.0, ataque=0.7):
    x, f = eje(d + 0.9), hz(m)
    fase = 2 * np.pi * f * x + vibra * np.sin(2 * np.pi * 5.1 * x) * np.clip(x / 0.6, 0, 1)
    s = sum(np.sin(j * fase + j) / j**1.9 for j in range(1, 6))
    env = np.clip(x / ataque, 0, 1) * np.clip((d + 0.9 - x) / 0.9, 0, 1)
    pon(s * env * env * (3 - 2 * env), t, g, pan, 0.5)


def bajo(m, t, d, g):
    x, f = eje(d), hz(m)
    s = np.tanh(1.6 * (np.sin(2 * np.pi * f * x) + 0.4 * np.sin(4 * np.pi * f * x) * np.exp(-6 * x)))
    pon(s * np.clip(x / 0.008, 0, 1) * np.exp(-1.6 * x) * np.clip((d - x) / 0.06, 0, 1), t, g, 0, 0.05)


def bombo(t, g):
    x = eje(0.32)
    pon(np.sin(2 * np.pi * (48 * x + 5.5 * (1 - np.exp(-28 * x)))) * np.exp(-11 * x) * np.clip(x / 0.002, 0, 1), t, g, 0, 0.05)


def ruido(t, d, g, grave, agudo, cae, pan=0):
    n = int(d * sr)
    f = np.fft.rfftfreq(n, 1 / sr)
    z = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * ((f > grave) & (f < agudo)), n)
    pon(z / abs(z).max() * np.exp(-cae * eje(d)[:n]) * np.clip(np.arange(n) / 60, 0, 1), t, g, pan, 0.25)


# Canción 1: vals en re menor. Compases de 3 s (seis notas); cada ronda son cuatro compases.
DM, SIB, SOLM, LA, FA, DO = [38, 57, 62, 65, 69], [34, 58, 62, 65, 70], [43, 58, 62, 67, 70], [45, 57, 61, 64, 69], [41, 57, 60, 65, 69], [36, 55, 60, 64, 67]
VUELTAS1 = [[DM, SIB, SOLM, LA], [DM, FA, SOLM, LA], [SIB, DO, DM, LA], [DM, SOLM, SIB, LA], [SOLM, DM, SIB, LA], [DM, FA, SIB, LA]]
MELODIA1 = {1: [(0, 81, 2), (2, 79, 1), (3, 77, 3), (6, 79, 2), (8, 77, 1), (9, 76, 3)], 3: [(0, 77, 2), (2, 79, 1), (3, 82, 3), (6, 81, 2), (8, 77, 1), (9, 73, 3)], 5: [(0, 81, 1.5), (1.5, 84, 1.5), (3, 81, 3), (6, 82, 1.5), (7.5, 81, 1.5), (9, 76, 3)]}
SOLO2 = CAMBIO < 0
v1, v2 = c.get("vueltas", [6, 7])
if v1 > 6:
    VUELTAS1 = [VUELTAS1[v % 6] for v in range(v1)]
    MELODIA1 = {v: MELODIA1[v % 6] for v in range(v1) if v % 6 in MELODIA1}
acordes = []  # (inicio, fin, acorde), para afinar los efectos con lo que suena
t0 = c.get("inicio", c["rondas"][0]["T"] - 7.8)
compases = [(t0 - 6, SIB), (t0 - 3, LA)] + [(t0 + 12 * v + 3 * k, a) for v, V in enumerate(VUELTAS1) for k, a in enumerate(V)]
if SOLO2:
    compases, MELODIA1 = [], {}
else:
    cuerda(38, 0, 2.2, 0.05), cuerda(57, 0, 2.2, 0.03, -0.4), cuerda(62, 0, 2.2, 0.03, 0.4)
for n, (t, a) in enumerate(compases):
    acordes.append((t, t + 3, a))
    cuerda(a[0], t, 3, 0.06)
    for j, m in enumerate(a[1:4]):
        cuerda(m, t, 3, 0.022, (-0.6, 0, 0.6)[j])
    vuelta = (n - 2) // 4
    for j, k in enumerate(([1, 3, 4, 3, 2, 3], [1, 2, 3, 4, 3, 2])[max(vuelta, 0) % 2]):
        caja_musica(a[k] + 12, t + j * 0.5 + rng.uniform(0, 0.012), 0.062 * (1.3 if j == 0 else 0.9), (-0.45, 0.45)[j % 2])
    if n > 5:
        bajo(a[0], t, 0.9, 0.1), marimba(a[2], t + 1, 0.05, -0.2), marimba(a[3], t + 2, 0.05, 0.2)
for v, notas in MELODIA1.items():
    for d, m, l in notas:
        cuerda(m, t0 + 12 * v + d, l - 0.4, 0.024, 0.15, 0.35, 0.25)
for j, m in enumerate((50, 57, 62, 65, 69, 74)):
    caja_musica(m, CAMBIO + 0.12 * j, 0.09, (j - 2.5) / 4, 3.5)
seco *= np.clip((CAMBIO + 2.6 - np.arange(N) / sr) / 2.4, 0, 1)[:, None].astype("f4")

# Canción 2: mi menor, cuatro pulsos por compás de 3,25 s; cada ronda son cuatro compases.
C = 3.25
MIM, DO2, SOL, RE, LAM, SI = [40, 59, 64, 67, 71], [36, 60, 64, 67, 72], [43, 59, 62, 67, 71], [38, 57, 62, 66, 69], [45, 57, 60, 64, 69], [47, 59, 63, 66, 71]
VUELTAS2 = [[MIM, DO2, SOL, RE], [MIM, LAM, DO2, SI], [MIM, DO2, SOL, RE], [LAM, DO2, MIM, SI], [MIM, DO2, SOL, RE], [DO2, RE, MIM, SI], [MIM, DO2, SOL, RE]]
MELODIA2 = {1: [(0, 76, 1.5), (1.5, 79, 0.5), (2, 78, 1), (3, 76, 1), (4, 72, 2), (6, 76, 2), (8, 79, 1.5), (9.5, 76, 0.5), (10, 72, 2), (12, 75, 3)], 3: [(0, 81, 1), (1, 79, 1), (2, 76, 2), (4, 79, 1.5), (5.5, 76, 0.5), (6, 72, 2), (8, 71, 1), (9, 76, 1), (10, 79, 2), (12, 78, 3)], 5: [(0, 79, 1), (1, 76, 1), (2, 79, 2), (4, 81, 1.5), (5.5, 78, 0.5), (6, 74, 2), (8, 83, 2), (10, 79, 2), (12, 78, 3)]}
P = C / 4
if v2 > 7:
    VUELTAS2 = [VUELTAS2[v % 7] for v in range(v2)]
    MELODIA2 = {v: MELODIA2[v % 7] for v in range(v2) if v % 7 in MELODIA2}
compases = [(SEGUNDA - C, SI)] + [(SEGUNDA + C * (4 * v + k), a) for v, V in enumerate(VUELTAS2) for k, a in enumerate(V)]
for n, (t, a) in enumerate(compases):
    if t > DUR - 4.2:
        break
    acordes.append((t, t + C, a))
    vuelta, fuerza = (n - 1) // 4, 1 if t < FIN else 0.7
    for j, m in enumerate(a[1:4]):
        cuerda(m, t, C, 0.02, (-0.6, 0, 0.6)[j], 0, 0.35)
    dibujo = ([1, 3, 4, 2, 3, 4, 3, 2], [4, 2, 3, 1, 4, 3, 2, 3])[max(vuelta, 0) % 2]
    for j in range(16):
        k = dibujo[j % 8]
        if n == 0 or vuelta > 0 or j % 2 == 0:
            marimba(a[k] + 12, t + j * P / 4 + rng.uniform(0, 0.006), 0.075 * (1.35 if j % 4 == 0 else 0.8) * fuerza, (-0.4, 0.4)[j % 2])
    if n == 0:
        continue
    for d, m in ((0, 0), (1.5, 0), (2, 7), (3.5, 0)):
        bajo(a[0] + (m if d == 2 else 0), t + d * P, P * 0.9, 0.17 * fuerza)
    if t < FIN:
        for d in (0, 1.75, 2.5) if vuelta % 2 else (0, 2.5):
            bombo(t + d * P, 0.34)
        for d in (1, 3):
            ruido(t + d * P, 0.16, 0.075, 900, 5200, 26, 0.1)
        for j in range(8):
            ruido(t + j * P / 2, 0.06, 0.028 if j % 2 else 0.016, 6500, 13000, 60, -0.3)
for v, notas in MELODIA2.items():
    for d, m, l in notas:
        cuerda(m, SEGUNDA + 4 * C * v + d * P, l * P * 0.8, 0.026, -0.1, 0.3, 0.12)
for j, m in enumerate((40, 52, 59, 64, 67, 71, 76)):
    caja_musica(m, DUR - 4 + 0.1 * j, 0.1, (j - 3) / 5, 3.8)

# Efectos: entrada de opciones, cuenta atrás y revelación, afinados con el acorde que suena.
for r in c["rondas"]:
    ac = lambda t: next((a for i, f, a in acordes if i <= t < f), DM)
    for j, t in enumerate(r["notas"]):
        caja_musica(sorted(m + 12 for m in ac(t)[1:])[j % 4] + 12 * (j // 4), t, 0.045, -0.4 + 0.2 * j, 0.8, efectos)
    for j in range(5 - r.get("cuenta", 5), 5):
        x = eje(0.12)
        pon(np.sin(2 * np.pi * hz(81 if j < 4 else 86) * x) * np.exp(-42 * x) * np.clip(x / 0.002, 0, 1), r["T"] - (5 - j) * r.get("paso", 1), 0.09, 0, 0.3, efectos)
    n = int(1.1 * sr)
    f = np.maximum(np.fft.rfftfreq(n, 1 / sr), 1)
    z = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * np.exp(-(np.log2(f / 1500) ** 2)), n)
    u = np.linspace(0, 1, n)
    pon(z / abs(z).max() * u**3 * np.clip((1 - u) / 0.12, 0, 1), r["T"] - 0.8, 0.08, 0, 0.5, efectos)
    a = ac(r["T"] + 0.3)
    if r.get("no"):
        for j, m in enumerate((a[2] + 12, a[1] + 12)):
            caja_musica(m, r["T"] + 0.05 + 0.16 * j, 0.1, 0, 1.6, efectos)
        continue
    for j, m in enumerate([a[1], a[2], a[3], a[1] + 12, a[2] + 12, a[3] + 12]):
        caja_musica(m + 12, r["T"] + 0.3 + 0.055 * j, 0.085, (j - 2.5) / 4, 2.6, efectos)

L, B = int(2.2 * sr), 20 * sr
ir = rng.standard_normal((L, 2)) * np.exp(-3 * np.arange(L) / sr)[:, None]
ir = np.fft.irfft(np.fft.rfft(ir, axis=0) / (1 + (np.fft.rfftfreq(L, 1 / sr) / 3500) ** 2)[:, None], L, axis=0)
ir /= np.sqrt((ir**2).sum(0))
H = np.fft.rfft(ir, B + L, axis=0)
rev = np.zeros((N + B + L, 2), "f4")
for i in range(0, N, B):
    rev[i : i + B + L] += np.fft.irfft(np.fft.rfft(eco[i : i + B], B + L, axis=0) * H, B + L, axis=0).astype("f4")
y = seco + efectos + 0.42 * rev[:N]
t = np.arange(N) / sr
# Las dos canciones, al mismo volumen.
if SOLO2:
    CAMBIO, SEGUNDA = -2, -1
nivel = [np.sqrt((y[a:b] ** 2).mean()) for a, b in ((0 if SOLO2 else int(8 * sr), int((FIN if SOLO2 else CAMBIO) * sr)), (max(0, int(SEGUNDA * sr)), int(FIN * sr)))]
paso = np.clip((t - CAMBIO) / (SEGUNDA - CAMBIO), 0, 1)
y *= (1 / nivel[0] * (1 - paso) + 1 / nivel[1] * paso)[:, None].astype("f4")
y *= (np.clip(t / 0.4, 0, 1) * np.clip((DUR - t) / 1.5, 0, 1))[:, None].astype("f4")
y = np.tanh(y * 0.16)
with wave.open(sys.argv[2], "wb") as w:
    w.setnchannels(2), w.setsampwidth(2), w.setframerate(sr)
    w.writeframes((y * 32767).astype("<i2").tobytes())
