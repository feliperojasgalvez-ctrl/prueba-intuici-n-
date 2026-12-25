"""Música de la meditación: el fondo se abre al inhalar y se cierra al exhalar.
Uso: musica_meditacion.py '{"dura":63,"inicio":6,"inhala":4,"exhala":6,"veces":5}' salida.wav
Con "bloque": 4 el acorde cambia cada 4 respiraciones, y "voz": [[archivo, segundo], ...] mezcla una voz encima."""

import json, subprocess, sys, wave
import numpy as np

c = json.loads(sys.argv[1])
sr, DUR = 48000, c["dura"]
N = int(sr * DUR)
t = np.arange(N) / sr
rng = np.random.default_rng(5)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
seco, eco = np.zeros((N, 2)), np.zeros((N, 2))
ciclo = c["inhala"] + c["exhala"]
inicios = [c["inicio"] + i * ciclo for i in range(c["veces"])]

# Curva de la respiración, la misma que mueve la luna.
s = t - c["inicio"]
r = np.mod(s, ciclo)
sube = 0.5 - 0.5 * np.cos(np.pi * np.clip(r / c["inhala"], 0, 1))
baja = 0.5 + 0.5 * np.cos(np.pi * np.clip((r - c["inhala"]) / c["exhala"], 0, 1))
aire = np.where((s >= 0) & (s < ciclo * c["veces"]), np.where(r < c["inhala"], sube, baja), 0)


def suma(x, pan, g, e):
    y = np.stack([x * np.sqrt((1 - pan) / 2), x * np.sqrt((1 + pan) / 2)], 1) * g
    seco[:] += y
    eco[:] += y * e


# Fondo constante (re y la) y voces agudas que se abren con el aire.
for m, g in ((38, 0.1), (45, 0.07), (50, 0.05)):
    for d, p in ((-0.05, -0.6), (0.05, 0.6)):
        h = hz(m + d)
        suma(sum(np.sin(2 * np.pi * h * j * t + j) / j**2 for j in (1, 2, 3)) * (0.6 + 0.4 * aire), p, g, 0.4)
ACORDES = [(57, 62, 66, 69, 74), (59, 62, 66, 71, 74), (59, 62, 67, 71, 76), (57, 61, 64, 69, 73)]
bloque = c.get("bloque", c["veces"])
total = -(-c["veces"] // bloque)
acorde = lambda b: ACORDES[0 if b == total - 1 else b % 4]
for b in range(total):
    # Cada acorde entra y sale cuando los pulmones están vacíos, que es cuando menos suena.
    a, z = c["inicio"] + b * bloque * ciclo, c["inicio"] + (b + 1) * bloque * ciclo
    i = 0 if b == 0 else int((a - 1) * sr)
    j = N if b == total - 1 else int((z + 1) * sr)
    x = t[i:j]
    v = np.ones(len(x))
    if b:
        v *= np.clip((x - a + 1) / 2, 0, 1)
    if b < total - 1:
        v *= np.clip((z + 1 - x) / 2, 0, 1)
    for k, (m, g) in enumerate(zip(acorde(b), (0.05, 0.045, 0.035, 0.03, 0.018))):
        for d, p in ((-0.06, -0.7), (0.06, 0.7)):
            h = hz(m + d)
            y = (np.sin(2 * np.pi * h * x + k) + 0.25 * np.sin(4 * np.pi * h * x)) * (0.08 + 0.92 * aire[i:j] ** (1 + 0.3 * k)) * v
            y = np.stack([y * np.sqrt((1 - p) / 2), y * np.sqrt((1 + p) / 2)], 1) * g
            seco[i:j] += y
            eco[i:j] += y * 0.8
# Soplo suave, como el mar.
K = np.fft.rfft(rng.standard_normal((N, 2)), axis=0)
fr = np.maximum(np.fft.rfftfreq(N, 1 / sr), 1)
mar = np.fft.irfft(K * np.exp(-((np.log2(fr / 600) / 1.1) ** 2))[:, None], N, axis=0)
seco += mar / mar.std() * (0.004 + 0.014 * aire)[:, None]


def cuenco(m, a, g, pan=0):
    i = int(a * sr)
    x = np.arange(min(int(7 * sr), N - i)) / sr
    y = sum(b * np.sin(2 * np.pi * hz(m) * q * x) * np.exp(-z * x) for q, b, z in ((1, 1, 0.6), (2.71, 0.25, 1.5), (5.1, 0.06, 3)))
    y *= np.clip(x / 0.03, 0, 1) * np.clip((7 - x) / 1, 0, 1)
    y = np.stack([y * np.sqrt((1 - pan) / 2), y * np.sqrt((1 + pan) / 2)], 1) * g
    seco[i : i + len(x)] += y
    eco[i : i + len(x)] += y


cuenco(50, 0.2, 0.2)
for n, a in enumerate(inicios):  # nota aguda al inhalar, grave al exhalar
    ac = acorde(n // bloque)
    cuenco(ac[3], a, 0.11, 0.25)
    cuenco(ac[0], a + c["inhala"], 0.15, -0.25)
fin = c["inicio"] + ciclo * c["veces"]
for k, m in enumerate((50, 57, 66)):
    cuenco(m, fin + 0.3 + 0.35 * k, 0.13, (k - 1) * 0.3)

L = int(4 * sr)
ir = rng.standard_normal((L, 2)) * np.exp(-1.6 * np.arange(L) / sr)[:, None]
ir = np.fft.irfft(np.fft.rfft(ir, axis=0) / (1 + (np.fft.rfftfreq(L, 1 / sr) / 2500) ** 2)[:, None], L, axis=0)
ir /= np.sqrt((ir**2).sum(0))
M = N + L
y = seco + 0.6 * np.fft.irfft(np.fft.rfft(eco, M, axis=0) * np.fft.rfft(ir, M, axis=0), M, axis=0)[:N]
y *= (np.clip(t / 1.2, 0, 1) * np.clip((DUR - t) / 3, 0, 1))[:, None]
y *= 0.8 / abs(y).max()
if c.get("voz"):
    y *= 0.5
    voz = np.zeros(N)
    for ruta, a in c["voz"]:
        orden = ["ffmpeg", "-loglevel", "error", "-i", ruta, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"]
        x = np.frombuffer(subprocess.run(orden, check=True, capture_output=True).stdout, "<f4")
        x = x * 0.125 / np.sqrt((x[abs(x) > 0.02] ** 2).mean())
        j = int(a * sr)
        voz[j : j + len(x)] += x[: N - j]
    hay = np.add.reduceat((abs(voz) > 0.004).astype(float), np.arange(0, N, 480)) > 0
    v = np.hanning(120)  # la música baja y vuelve muy despacio
    curva = np.interp(t * 100, np.arange(len(hay)), np.convolve(hay, v / v.sum(), "same"))
    y *= (1 - 0.62 * np.clip(curva * 1.6, 0, 1))[:, None]
    y += voz[:, None]
    M = N + L
    y += 0.12 * np.fft.irfft(np.fft.rfft(voz, M)[:, None] * np.fft.rfft(ir, M, axis=0), M, axis=0)[:N]
    y *= min(1, 0.95 / abs(y).max())
with wave.open(sys.argv[2], "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(sr)
    w.writeframes((y * 32767).astype("<i2").tobytes())
