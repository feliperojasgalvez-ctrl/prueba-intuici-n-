"""Música continua para la recopilación: cambia de armonía, tono y compás por secciones, y se aparta cuando hay voz.
Uso: musica_recopilacion.py eventos.json salida.wav   (eventos.json lo escribe recopilacion.js)"""

import json, subprocess, sys, wave
import numpy as np

c = json.load(open(sys.argv[1]))
sr, DUR = 48000, c["dura"]
N = int(round(sr * DUR))
rng = np.random.default_rng(21)
seco, eco, efectos = (np.zeros((N, 2), "f4") for _ in range(3))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def pon(x, t, g, pan=0, e=0.5, pista=None):
    i = int(t * sr)
    if i >= N or i < 0:
        return
    x = x[: N - i]
    s = np.stack([x * np.sqrt((1 - pan) / 2), x * np.sqrt((1 + pan) / 2)], 1) * g
    (seco if pista is None else pista)[i : i + len(x)] += s
    eco[i : i + len(x)] += s * e


def campana(m, t, g, pan=0, dur=1.8, brillo=0.3, cae=3.0, pista=None):
    x = np.arange(int(dur * sr)) / sr
    s = np.sin(2 * np.pi * hz(m) * x) * np.exp(-cae * x) + brillo * np.sin(4 * np.pi * hz(m) * x) * np.exp(-1.7 * cae * x)
    pon(s * np.clip(x / 0.005, 0, 1) * np.clip((dur - x) / 0.1, 0, 1), t, g, pan, 0.6, pista)


def fondo(notas, a, b, g):
    n = int((b - a + 1.2) * sr)
    x = np.arange(n) / sr
    env = np.clip(x / 1.1, 0, 1) * np.clip((b - a + 1.2 - x) / 1.2, 0, 1)
    env = env * env * (3 - 2 * env)
    for k, m in enumerate(notas):
        for d, p in ((-0.06, -0.6), (0.06, 0.6)):
            s = sum(np.sin(2 * np.pi * hz(m + d) * j * x + k * j) / j**2.1 for j in (1, 2, 3))
            pon(s * env, a, g, p, 0.35)


def aire(t, dur, g, centro, sube):
    n = int(dur * sr)
    K = np.fft.rfft(rng.standard_normal(n))
    f = np.maximum(np.fft.rfftfreq(n, 1 / sr), 1)
    z = np.fft.irfft(K * np.exp(-(np.log2(f / centro) ** 2)), n)
    u = np.linspace(0, 1, n)
    pon(z / abs(z).max() * (u**3 if sube else np.sin(np.pi * u) ** 2), t, g, 0, 0.5, efectos if sube else None)


# Acordes en do mayor / la menor: [bajo, tres voces, nota alta].
AM, F, CM, G, DM, EM, E = [45, 57, 60, 64, 71], [41, 57, 60, 65, 69], [48, 55, 60, 64, 67], [43, 55, 59, 62, 67], [50, 57, 62, 65, 69], [40, 55, 59, 64, 67], [40, 56, 59, 64, 71]
# Cada sección: (armonía, tono, dibujo del arpegio, pulso en segundos, brillo). Dibujos de 6 notas = compás de vals.
CARTAS = [
    ([AM, F, CM, G], 0, [1, 3, 2, 4, 3, 2, 4, 2], 0.5, 0.35),
    ([DM, AM, E, AM], 2, [1, 2, 3, None, 4, 3, 2, None], 0.5, 0.15),
    ([F, G, EM, AM], -2, [1, None, 3, 4, None, 3, 2, None], 0.42, 0.45),
    ([AM, EM, F, G], 3, [4, 3, 2, 1, 2, 3, 4, None], 0.46, 0.25),
]
PENDULO = [
    ([AM, DM, G, CM], 0, [1, 3, 4, 2, 3, 4], 0.4, 0.2),
    ([F, CM, DM, AM], 2, [1, 4, 3, 1, 4, 2], 0.4, 0.4),
    ([AM, G, F, E], -3, [4, 2, 3, 4, 2, 3], 0.38, 0.15),
    ([CM, EM, F, G], 0, [1, 3, 4, 3, 4, 2], 0.36, 0.45),
]
R, final = c["rondas"], c["partes"][-1]
CIERRE = (final, [F, G, CM, AM], 0, [1, 3, 2, 4, 3, 4, 3, 2], 0.45, 0.4)
if c.get("secciones"):  # lista de [segundo, tipo, variante], para videos sin rondas
    TIPOS = {"cartas": CARTAS, "pendulo": PENDULO, "oscuro": [(None, 0, [], 0, 0)], "cierre": [CIERRE[1:]]}
    secciones = [(t, *TIPOS[tipo][k]) for t, tipo, k in c["secciones"]]
elif c.get("corto"):  # un Short: una sola ronda y el cierre
    tipo, k = c["corto"]
    una = {"cartas": CARTAS[k % 4], "pendulo": PENDULO[k % 4], "espejo": (None, 0, [], 0, 0)}.get(tipo, (None, 0, [], 0, 0))
    secciones = [(0, *una), CIERRE] if tipo != "oscuro" else [(0, None, 0, [], 0, 0)]
else:
    _, espejo, pendulo, _ = c["partes"]
    cartas_, pend_ = [r for r in R if r["a"] < espejo], [r for r in R if r["a"] > pendulo]
    secciones = [(0, *CARTAS[0])]
    secciones += [(cartas_[i]["a"], *CARTAS[i // 3]) for i in range(3, len(cartas_), 3)]
    secciones += [(espejo, None, 0, [], 0, 0), (pendulo, *PENDULO[0])]
    secciones += [(pend_[i]["a"], *PENDULO[i // 3]) for i in range(3, len(pend_), 3)]
    secciones += [CIERRE]

def tono_en(t):
    s = [s for s in secciones if s[0] <= t + 0.01][-1]
    return s[2]


for k, (a, armonia, tono, dibujo, pulso, brillo) in enumerate(secciones):
    b = secciones[k + 1][0] if k + 1 < len(secciones) else DUR
    if armonia is None:  # el espejo: grave, lento y sin arpegio
        t, i = a, 0
        while t < b - 1:
            fondo([[38, 45, 50, 53, 57], [34, 46, 50, 53, 58], [31, 43, 50, 55, 58]][i % 3], t, min(b, t + 9), 0.03)
            aire(t, 8, 0.05, 420, False)
            for j, m in enumerate((69, 74, 65)):
                if t + 1.5 + j * 2.6 < b - 1:
                    campana(m, t + 1.5 + j * 2.6, 0.045, (-0.5, 0.5)[j % 2], 4, 0.1, 1.0)
            t, i = t + 9, i + 1
        continue
    compas, i = len(dibujo) * pulso, 0
    while a + i * compas < b - 0.3:
        t, ac = a + i * compas, armonia[i % 4]
        hasta = min(b, t + compas)
        fondo([m + tono for m in ac], t, hasta, 0.022)
        for j, n in enumerate(dibujo):
            if n is not None and t + j * pulso < hasta - 0.05:
                fuerte = 1.25 if j == 0 else 1
                campana(ac[n] + 12 + tono, t + j * pulso + rng.uniform(0, 0.008), 0.06 * fuerte, (-0.4, 0.4)[j % 2], 1.6, brillo)
        i += 1

for r in R:
    k = tono_en(r["a"])
    for j, t in enumerate(r["notas"]):
        campana((62, 65, 69)[j] if r["espejo"] else (76, 79, 81, 84, 88)[j] + k, t, 0.05, -0.5 + 0.25 * j, 0.8, pista=efectos)
    for j in range(5):  # cuenta atrás; el último tic es más agudo
        x = np.arange(int(0.12 * sr)) / sr
        f = 880 if j < 4 else 1175
        if r["espejo"]:
            f /= 2
        pon(np.sin(2 * np.pi * f * x) * np.exp(-45 * x) * np.clip(x / 0.002, 0, 1), r["T"] - 5 + j, 0.17, 0, 0.25, efectos)
    aire(r["T"] - 0.95, 1.3, 0.1, 1800, True)
    acorde = (50, 57, 62, 65, 69, 74) if r["espejo"] else [m + k for m in (57, 64, 69, 72, 76, 81)]
    for j, m in enumerate(acorde):
        campana(m, r["T"] + 0.35 + 0.05 * j, 0.1, (j - 2.5) / 5, 3, 0.3, 1.8, efectos)

for t, oscuro in c.get("golpes", []):  # campanas cuando se gira una carta
    for j, m in enumerate((50, 57, 62) if oscuro else (76, 83, 88)):
        campana(m + tono_en(t), t + 0.07 * j, 0.09, (j - 1) * 0.4, 1.6, 0.25, 2.2, efectos)

# Eco por bloques, para no gastar demasiada memoria.
L = int(2.4 * sr)
ir = rng.standard_normal((L, 2)) * np.exp(-2.8 * np.arange(L) / sr)[:, None]
ir = np.fft.irfft(np.fft.rfft(ir, axis=0) / (1 + (np.fft.rfftfreq(L, 1 / sr) / 3300) ** 2)[:, None], L, axis=0)
ir /= np.sqrt((ir**2).sum(0))
B = 20 * sr
H = np.fft.rfft(ir, B + L, axis=0)
rev = np.zeros((N + B + L, 2), "f4")
for i in range(0, N, B):
    rev[i : i + B + L] += np.fft.irfft(np.fft.rfft(eco[i : i + B], B + L, axis=0) * H, B + L, axis=0).astype("f4")
y = seco + efectos + 0.5 * rev[:N]
t = np.arange(N) / sr
y *= (np.clip(t / 0.05, 0, 1) * np.clip((DUR - t) / 2.5, 0, 1))[:, None].astype("f4")
y *= 0.55 / np.percentile(abs(y[::7]), 99.95)

if c["voz"]:
    voz = np.zeros(N, "f4")
    for ruta, a in c["voz"]:
        r = ["ffmpeg", "-loglevel", "error", "-i", ruta, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"]
        x = np.frombuffer(subprocess.run(r, check=True, capture_output=True).stdout, "<f4")
        x = x * 0.125 / np.sqrt((x[abs(x) > 0.02] ** 2).mean())
        j = int(a * sr)
        voz[j : j + len(x)] += x[: max(0, N - j)]
    hay = np.add.reduceat((abs(voz) > 0.005).astype("f4"), np.arange(0, N, 480)) > 0
    v = np.hanning(60)
    curva = np.interp(np.arange(N), np.arange(len(hay)) * 480, np.convolve(hay, v / v.sum(), "same"))
    y *= (1 - 0.65 * np.clip(curva * 1.6, 0, 1))[:, None].astype("f4")
    y += voz[:, None]
y = np.tanh(y * 1.02) if abs(y).max() > 0.97 else y
with wave.open(sys.argv[2], "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(sr)
    w.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
