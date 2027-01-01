"""Música para dormir o descansar junto al mar: piano, vibráfono con arco, copas y arpa de grabaciones reales (VCSL, CC0)
sobre olas grabadas. Uso: musica_oceano.py segundos salida.wav datos.json
datos.json: { "vcsl": carpeta, "olas": wav con olas limpias, "hondo": [desde, hasta] } (en «hondo» todo suena sumergido)."""

import json, os, sys

D, salida = json.load(open(sys.argv[3])), sys.argv[2]
fuente = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "musica_vikinga.py"), encoding="utf8").read()
tmp = salida + ".json"
json.dump({"dura": float(sys.argv[1]), "cambio": 0, "segunda": 0, "fin": 0}, open(tmp, "w"))
sys.argv[1:] = [tmp, salida, D["vcsl"]]
exec(fuente[: fuente.index("CZ, EB")])
os.remove(tmp)
i = fuente.index("def pon(")
exec(fuente[i : fuente.index("\n\n\n", fuente.index("def pulsa("))])
Z, I = "Chordophones/Zithers/", "Idiophones/"
PIANO = familia(Z + "Grand Piano, Kawai/Sustains/GPiano_sus_*[A-G#][1-6]_v1_*")
COPAS = familia(I + "Friction Idiophones/Wine Glasses/Sustains/Slow/*")
ARCOS = familia(I + "Struck Idiophones/Vibraphone/Bowed/*")
VIBRA = familia(I + "Struck Idiophones/Vibraphone/Soft Mallets/*_v1_*")
ARPA = familia("Chordophones/Composite Chordophones/Folk Harp/*_v2_*.wav")
A, B = D["hondo"]


def largo(b, m, t, d, g, pan, e=0.9):
    """Nota sostenida: la toma se recorre dos veces, fundida consigo misma, y entra y sale despacio."""
    m0, x = min(b, key=lambda s: abs(s[0] - m))
    v = 2 ** ((m - m0) / 12)
    x = x[int(0.3 * sr) :]
    f = int(min(1.5 * sr, len(x) / 3))
    while len(x) / v < (d + 0.2) * sr:
        u = np.linspace(0, np.pi / 2, f)[:, None]
        x = np.concatenate([x[:-f], x[-f:] * np.cos(u) + x[:f] * np.sin(u), x[f:]])
    y = lee(x, np.full(int(d * sr), v))
    k = np.arange(len(y)) / len(y)
    pon(y * (np.sin(np.pi * k) ** 0.8)[:, None], t, g, pan, e)


# Acordes: bajo, relleno. Orilla en re mayor; profundidad en mi menor y do, más abierta; regreso a re.
ORILLA = [(38, (57, 61, 64, 66)), (35, (54, 57, 61, 62)), (43, (54, 57, 59, 62)), (45, (52, 57, 59, 62)), (38, (54, 57, 64, 66)), (42, (54, 57, 61, 64)), (43, (55, 59, 62, 69)), (45, (55, 57, 62, 64))]
HONDO = [(40, (55, 59, 62, 66)), (36, (55, 59, 62, 64)), (43, (54, 59, 62, 69)), (38, (54, 57, 64, 66)), (45, (55, 59, 60, 64)), (36, (52, 59, 62, 67))]
# Frases de piano (segundo dentro del acorde, nota). Cada una responde a la anterior y deja silencio.
FRASES = [[(2.4, 78), (4.0, 76), (5.6, 73)], [(2.4, 74), (5.0, 73)], [(1.6, 71), (3.2, 74), (4.8, 78), (7.2, 76)], [(3.2, 76), (6.4, 74)], [(2.4, 81), (4.0, 78), (5.6, 76)], [(2.4, 73), (4.8, 76)], [(1.6, 78), (3.2, 76), (4.8, 74), (7.2, 71)], [(3.2, 69)]]
PASO, k = 10.0, 0
while k * PASO < DUR - 12:
    t = 0.6 + k * PASO
    hondo = A - 4 < t < B - 6
    bajo, notas = HONDO[int((t - A + 4) / PASO) % 6] if hondo else ORILLA[k % 8]
    for j, m in enumerate(notas):
        pan = (-0.45, 0.4, -0.15, 0.25)[j]
        largo(ARCOS, m, max(0, t - 2), PASO + 5, 0.10 if hondo else 0.08, pan)
        if hondo and j > 1:
            largo(COPAS, m + 12, t + 1.5 * (j - 2), PASO + 3, 0.05, -pan)
    pulsa(PIANO, bajo, t, 0.42, -0.1, 10)
    if hondo:
        pulsa(PIANO, notas[1], t + 2.5, 0.2, 0.1, 8)
        for d, n in ((1.0, 2), (4.2, 3), (6.8, 1)) if k % 2 else ((2.0, 3), (5.6, 0)):
            pulsa(VIBRA, notas[n] + 12, t + d, 0.15, 0.5 - 0.3 * n, 6)
    else:
        for j, d in enumerate((0.8, 1.6, 2.4, 4.0, 5.6, 7.2)):
            pulsa(PIANO, (notas[0], notas[1], notas[2], notas[3], notas[2], notas[1])[j], t + d, 0.2, 0.05 * j - 0.1, 8)
        if k:
            for d, m in FRASES[k % 8]:
                pulsa(PIANO, m, t + d, 0.3, 0.2, 8)
        if k % 2 and t > B:
            for j, m in enumerate(notas):
                pulsa(ARPA, m + 12, t + 8 + 0.16 * j, 0.11, 0.5, 5)
    k += 1
for j, m in enumerate((38, 50, 57, 62, 66, 69, 74)):  # reposo final
    pulsa(PIANO, m, k * PASO + 0.6 + 0.14 * j, 0.3, (j - 3) / 8, 10)

# Sala amplia y suave
M, BL = int(5 * sr), 20 * sr
u, q = np.arange(M) / sr, np.fft.rfftfreq(M, 1 / sr)
ir = np.zeros((M, 2))
for a, b, c_ in ((90, 700, 1.3), (700, 2500, 1.7), (2500, 7000, 3.2)):
    z = np.fft.rfft(rng.standard_normal((M, 2)), axis=0) * ((q > a) & (q < b))[:, None]
    ir += np.fft.irfft(z, M, axis=0) * np.exp(-c_ * u)[:, None]
ir *= np.clip(u / 0.04, 0, 1)[:, None]
ir /= np.sqrt((ir**2).sum(0))
H, rev = np.fft.rfft(ir, BL + M, axis=0), np.zeros((N + BL + M, 2), "f4")
for i in range(0, N, BL):
    rev[i : i + BL + M] += np.fft.irfft(np.fft.rfft(eco[i : i + BL], BL + M, axis=0) * H, BL + M, axis=0).astype("f4")
y = seco + 0.8 * rev[:N]
y *= 0.1 / np.sqrt((y**2).mean())

# Olas: la grabación se repite con fundidos largos, empezando cada vez en otro punto
o = carga(D["olas"])
o *= 0.1 / o.std()
F, mar, i = 6 * sr, np.zeros((N, 2), "f4"), 0
while i < N:
    a = int(rng.uniform(0, 0.25) * len(o))
    x = o[a : a + int(0.72 * len(o))].copy()
    r = np.sin(np.linspace(0, np.pi / 2, F))[:, None]
    x[:F] *= r
    x[-F:] *= r[::-1]
    mar[i : i + len(x)] += x[: N - i]
    i += len(x) - F
W = 2**16  # versión sumergida: solo graves
sub = np.zeros((N + 2 * W, 2), "f4")
f = np.fft.rfftfreq(2 * W, 1 / sr)
for i in range(0, N, W):
    z = np.zeros((2 * W, 2))
    s = mar[i : i + W]
    z[: len(s)] = s
    G = 1 / (1 + (f / 240) ** 4)
    sub[i : i + 2 * W] += np.fft.irfft(np.fft.rfft(z, axis=0) * G[:, None], 2 * W, axis=0).astype("f4")
t = np.arange(N) / sr
h = (np.clip((t - A) / 6, 0, 1) * np.clip((B + 2 - t) / 6, 0, 1))[:, None]
vaiven = 0.72 + 0.28 * np.sin(2 * np.pi * t / 11 + 0.6 * np.sin(2 * np.pi * t / 47))[:, None]
y += (mar * 0.42 * (1 - h) + sub[:N] * 0.5 * h) * vaiven
y *= (np.clip(t / 3, 0, 1) * np.clip((DUR - t) / 7, 0, 1))[:, None]
y *= 0.8 / np.abs(y).max()
with wave.open(salida, "wb") as w:
    w.setnchannels(2), w.setsampwidth(2), w.setframerate(sr)
    w.writeframes((y * 32767).astype("<i2").tobytes())
if D.get("revisa"):
    for n, b in dict(PIANO=PIANO, COPAS=COPAS, ARCOS=ARCOS, VIBRA=VIBRA, ARPA=ARPA).items():
        print(n, len(b), [round(float(m), 1) for m, _ in b], "largo s", round(np.median([len(x) for _, x in b]) / sr, 1))
