"""Música lenta para videos de paisajes: acordes largos, notas suaves de piano y un murmullo de olas.
Uso: musica_paisajes.py segundos salida.wav"""

import sys, wave
import numpy as np

DUR, sr = float(sys.argv[1]), 48000
N = int(sr * DUR)
rng = np.random.default_rng(12)
seco, eco = np.zeros((N, 2), np.float32), np.zeros((N, 2), np.float32)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def pon(x, t, g, pan=0, e=0.6):
    i = int(t * sr)
    if i >= N:
        return
    x = x[: N - i]
    s = np.stack([x * np.sqrt((1 - pan) / 2), x * np.sqrt((1 + pan) / 2)], 1) * g
    seco[i : i + len(x)] += s
    eco[i : i + len(x)] += s * e


def colchon(m, t, dura, g, pan):
    """Acorde que entra y sale despacio; dos voces apenas desafinadas le dan movimiento."""
    x = np.arange(int(dura * sr)) / sr
    env = np.sin(np.pi * np.clip(x / dura, 0, 1)) ** 1.2
    f = hz(m)
    s = sum(np.sin(2 * np.pi * f * d * x + k) for k, d in enumerate((0.9985, 1.0015)))
    s += 0.25 * np.sin(2 * np.pi * 2 * f * x) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.09 * x))
    pon(s * env, t, g, pan, 0.7)


def piano(m, t, g, pan):
    x = np.arange(int(6 * sr)) / sr
    s = sum(a * np.sin(2 * np.pi * hz(m) * k * x) * np.exp(-(0.7 + 0.55 * k) * x) for k, a in ((1, 1), (2, 0.35), (3, 0.1)))
    pon(s * np.clip(x / 0.02, 0, 1), t, g, pan, 1.0)


# Re mayor, sin tensiones: Re, Sim, Sol, Re/Fa#, Mim, La, Sol, Re
ACORDES = [[38, 57, 62, 66], [35, 54, 62, 66], [43, 55, 59, 66], [42, 57, 62, 69], [40, 55, 59, 67], [45, 57, 61, 64], [43, 59, 62, 69], [38, 57, 62, 66]]
ESCALA = [62, 64, 66, 69, 71, 74, 76, 78, 81]
PASO, k, pos = 12.0, 0, 4
while k * PASO < DUR:
    t, a = k * PASO, ACORDES[k % 8]
    for j, m in enumerate(a):
        colchon(m, max(0, t - 3), PASO + 6, 0.075 if j else 0.1, (0, -0.4, 0.4, 0.1)[j])
    if k:  # dos o tres notas por acorde, con silencios entre ellas
        for d in sorted(rng.choice([0.0, 2.0, 3.5, 5.5, 7.5, 9.0], rng.integers(2, 4), replace=False)):
            pos = int(np.clip(pos + rng.choice([-2, -1, 1, 2]), 0, 8))
            cand = sorted(range(9), key=lambda q: abs(q - pos) + (0 if any((ESCALA[q] - n) % 12 == 0 for n in a) else 1.5))
            pos = cand[0]
            piano(ESCALA[pos], t + d, 0.13 * rng.uniform(0.75, 1), rng.uniform(-0.35, 0.35))
    k += 1

L = int(4 * sr)
ir = rng.standard_normal((L, 2)) * np.exp(-1.7 * np.arange(L) / sr)[:, None]
ir = np.fft.irfft(np.fft.rfft(ir, axis=0) / (1 + (np.fft.rfftfreq(L, 1 / sr) / 2200) ** 2)[:, None], L, axis=0)
ir /= np.sqrt((ir**2).sum(0))
M = N + L
y = np.stack([seco[:, c] + 0.7 * np.fft.irfft(np.fft.rfft(eco[:, c], M) * np.fft.rfft(ir[:, c], M), M)[:N] for c in (0, 1)], 1)
y /= abs(y).max()
t = np.arange(N) / sr
F = np.fft.rfftfreq(N, 1 / sr)
for c in (0, 1):  # olas: ruido grave que crece y se retira
    r = np.fft.irfft(np.fft.rfft(rng.standard_normal(N)) * (F > 60) / (1 + (F / 420) ** 1.6), N)
    r /= r.std()
    y[:, c] += 0.028 * r * (0.35 + 0.65 * (0.5 + 0.5 * np.sin(2 * np.pi * t / 11 + 0.5 * np.sin(2 * np.pi * t / 47) + 0.5 * c)) ** 2)
y *= (np.clip(t / 4, 0, 1) * np.clip((DUR - t) / 8, 0, 1))[:, None]
y *= 0.8 / abs(y).max()
with wave.open(sys.argv[2], "wb") as w:
    w.setnchannels(2), w.setsampwidth(2), w.setframerate(sr)
    w.writeframes((y * 32767).astype("<i2").tobytes())
