"""Fondo cálido para las green flags; baja de volumen mientras habla la voz.
Uso: musica_greenflags.py '{"dura":30,"inicios":[0,4],"voz":"carpeta o vacío","antes":0.45}' salida.wav"""

import json, os, subprocess, sys, wave
import numpy as np

c = json.loads(sys.argv[1])
sr, DUR = 48000, c["dura"]
N = int(sr * DUR)
rng = np.random.default_rng(3)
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


def cuerda(m, t, g, pan=0):
    """Nota pulsada, parecida a una kalimba."""
    x = np.arange(int(2.2 * sr)) / sr
    s = np.sin(2 * np.pi * hz(m) * x) * np.exp(-2.6 * x) + 0.22 * np.sin(2 * np.pi * 3 * hz(m) * x) * np.exp(-9 * x)
    pon(s * np.clip(x / 0.004, 0, 1), t, g, pan)


acordes = [[41, 57, 60, 64, 67], [43, 55, 59, 62, 67], [36, 55, 60, 64, 67], [45, 57, 60, 64, 69]]  # Fa, Sol, Do, Lam
PASO, k = 0.375, 0
while k * PASO < DUR - 1.5:
    t, a = k * PASO, acordes[(k // 8) % 4]
    if k % 8 == 0:
        n = int(3.6 * sr)
        x = np.arange(n) / sr
        env = np.clip(x / 0.6, 0, 1) * np.clip((3.6 - x) / 0.9, 0, 1)
        for m in a[:4]:
            pon(np.sin(2 * np.pi * hz(m) * x) * env, t, 0.05 if m > 50 else 0.12, 0, 0.4)
    j = [1, 3, 2, 4, 3, 2, 4, 3][k % 8]
    if k % 8 != 6:
        cuerda(a[j] + 12, t + rng.uniform(0, 0.008), 0.09 if k % 4 else 0.12, (-0.4, 0.4)[k % 2])
    k += 1
for t in c["inicios"][1:]:  # acento al llegar cada tarjeta
    cuerda(84, t, 0.09, 0.2)
    cuerda(91, t + 0.09, 0.06, -0.2)

L = int(1.8 * sr)
ir = rng.standard_normal((L, 2)) * np.exp(-3.5 * np.arange(L) / sr)[:, None]
ir = np.fft.irfft(np.fft.rfft(ir, axis=0) / (1 + (np.fft.rfftfreq(L, 1 / sr) / 3500) ** 2)[:, None], L, axis=0)
ir /= np.sqrt((ir**2).sum(0))
M = N + L
y = seco + 0.5 * np.fft.irfft(np.fft.rfft(eco, M, axis=0) * np.fft.rfft(ir, M, axis=0), M, axis=0)[:N]
t = np.arange(N) / sr
y *= (np.clip(t / 0.05, 0, 1) * np.clip((DUR - t) / 1.6, 0, 1))[:, None]
y *= 0.5 / abs(y).max()
if c["voz"]:
    voz = np.zeros(N)
    for i, a in enumerate(c["inicios"]):
        r = ["ffmpeg", "-loglevel", "error", "-i", os.path.join(c["voz"], f"{i}.wav"), "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"]
        x = np.frombuffer(subprocess.run(r, check=True, capture_output=True).stdout, "<f4")
        x = x * 0.11 / np.sqrt((x[abs(x) > 0.02] ** 2).mean())  # mismo volumen en todas las frases
        j = int((a + c["antes"]) * sr)
        voz[j : j + len(x)] += x[: N - j]
    marcas = np.add.reduceat((abs(voz) > 0.005).astype(float), np.arange(0, N, 480)) > 0
    suave = np.convolve(marcas, np.hanning(60) / np.hanning(60).sum(), "same")
    habla = np.interp(np.arange(N), np.arange(len(suave)) * 480, suave)
    y *= (1 - 0.62 * np.clip(habla * 1.6, 0, 1))[:, None]
    y += voz[:, None]
y *= min(1, 0.95 / abs(y).max())
with wave.open(sys.argv[2], "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(sr)
    w.writeframes((y * 32767).astype("<i2").tobytes())
