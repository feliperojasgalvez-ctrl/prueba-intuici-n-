"""Música nórdica con grabaciones de instrumentos reales (biblioteca VCSL, CC0: https://github.com/sgossner/VCSL).
Uso: musica_vikinga.py eventos.json salida.wav carpeta_de_VCSL   (los mismos eventos que musica_runas.py)

Para que no suene a teclado: el arco se desliza de nota en nota sobre una cuerda al aire, cada golpe usa otra toma,
y el pulso y la fuerza varían como en una interpretación."""

import glob, json, os, re, subprocess, sys, wave
import numpy as np

c, VCSL = json.load(open(sys.argv[1])), sys.argv[3]
sr, DUR, CAMBIO, SEG, FIN = 48000, c["dura"], c["cambio"], c["segunda"], c["fin"]
N = int(sr * DUR)
rng = np.random.default_rng(9)
seco, eco = np.zeros((N, 2), "f4"), np.zeros((N, 2), "f4")
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
NOTA = {n: i for i, n in enumerate("C C# D D# E F F# G G# A A# B".split())}


def carga(ruta):
    b = subprocess.run(["ffmpeg", "-v", "error", "-i", ruta, "-f", "f32le", "-ac", "2", "-ar", str(sr), "-"], capture_output=True, check=True)
    x = np.frombuffer(b.stdout, "f4").reshape(-1, 2).copy()
    e = np.abs(x).max(1)
    x = x[max(0, int(np.argmax(e > e.max() * 0.03)) - 200) :]
    return x


def afina(x, clase):  # altura real de la toma, buscada cerca de la nota que indica su nombre
    y = x[int(0.35 * sr) : int(1.35 * sr)].mean(1)
    if len(y) < 9600:
        y = x[: int(0.4 * sr)].mean(1)
    q = np.abs(np.fft.rfft(y * np.hanning(len(y)), 2**18))
    f = lambda h: q[np.clip((h * 2**18 / sr).astype(int), 0, len(q) - 1)]
    mejor = (-1, 0)
    for o in range(2, 8):
        m = clase + 12 * o + np.arange(-0.7, 0.7, 0.02)
        s = sum(f(hz(m) * k) / k**0.35 for k in (1, 2, 3, 4)) - 0.6 * sum(f(hz(m) * k) for k in (0.5, 1.5))
        mejor = max(mejor, (s.max(), m[s.argmax()]))
    return mejor[1]


def familia(patron):
    r = []
    for p in sorted(glob.glob(os.path.join(glob.escape(VCSL), patron))):
        k = re.search(r"_([A-G]#?)(\d)_", os.path.basename(p))
        x = carga(p)
        r.append((afina(x, NOTA[k[1]]), NOTA[k[1]] + 12 * int(k[2]), x / np.sqrt((x[: 2 * sr] ** 2).mean()) * 0.1))
    assert r, patron
    # Todas las tomas de un instrumento guardan la misma distancia con su nombre: corrige octavas mal oídas.
    o = np.median([round((m - n) / 12) for m, n, _ in r])
    return [(m + 12 * (o - round((m - n) / 12)), x) for m, n, x in r]


def golpes(*patrones):
    r = [carga(p) for q in patrones for p in sorted(glob.glob(os.path.join(glob.escape(VCSL), q)))]
    assert r, patrones
    return [x / np.abs(x).max() * 0.5 for x in r]


CZ, EB, MB = "Chordophones/", "Aerophones/Edge-blown Aerophones/", "Membranophones/Struck Membranophones/"
ARCO = familia(CZ + "Zithers/Psaltery*/LongBow/*.wav")
LIRA = familia(CZ + "Composite Chordophones/Folk Harp/*_v3_*.wav")
LIRAS = familia(CZ + "Composite Chordophones/Folk Harp/*_v2_*.wav")
BORDON = familia(CZ + "Composite Chordophones/Strumstick/Finger/*_vl2_*.wav")
FLAUTA = familia(EB + "Baroque Tenor Recorder/SusVib/*.wav")
MARCO = golpes(MB + "Frame Drum/HDrumL_Hit_v3*", MB + "Frame Drum/HDrumL_Hit_v2*")
MARCO_S = golpes(MB + "Frame Drum/HDrumL_HitMuted*")
MARCO_A = golpes(MB + "Frame Drum/HDrumS_Hit_*", MB + "Frame Drum/HDrumS_HitMuted*")
BOMBO = golpes(MB + "Bass Drum 2/bassdrum_hit_f*.wav", MB + "Bass Drum 2/bassdrum_hit_mf*.wav")
REDOBLE = golpes(MB + "Bass Drum 2/bassdrum_roll_fast_mf.wav")[0]
MADERA = golpes(MB + "Tom 2/TomL_rimS_v4*")
YUNQUE = golpes("Idiophones/Struck Idiophones/Anvil/Anvil_Hit1_v2*", "Idiophones/Struck Idiophones/Anvil/Anvil_Hit2_v2*")
SEMILLAS = golpes("Idiophones/Struck Idiophones/Shaker, Large/LShaker_Shake*")
VIENTO = golpes("Membranophones/Other Membranophones/Ocean Drum/OceanDrum_Sus_1*")[0]


def pon(x, t, g, pan=0.0, e=0.35):
    i = int(t * sr)
    if i < 0:
        x, i = x[-i:], 0
    x = x[: max(0, N - i)]
    s = (x * [min(1, 1 - pan), min(1, 1 + pan)] * g).astype("f4")
    seco[i : i + len(x)] += s
    eco[i : i + len(x)] += s * e


def lee(x, paso):  # recorre la toma a velocidad variable
    p = np.cumsum(paso)
    p = p[p < len(x) - 2]
    return np.stack([np.interp(p, np.arange(len(x)), x[:, k]) for k in (0, 1)], 1)


ultimo = {}


def golpe(b, t, g, pan=0, vel=1.0, e=0.35):
    k = rng.integers(len(b))
    if len(b) > 1 and ultimo.get(id(b)) == k:
        k = (k + 1) % len(b)
    ultimo[id(b)] = k
    n = int(len(b[k]) / vel * 1.1)
    pon(lee(b[k], np.full(n, vel * rng.uniform(0.97, 1.03))), t + rng.normal(0, 0.009), g * rng.uniform(0.8, 1.12), pan, e)


def pulsa(b, m, t, g, pan=0, d=3.5, baja=0):
    m0, x = min(b, key=lambda s: abs(s[0] - m - baja))
    y = lee(x, np.full(int(d * sr), 2 ** ((m - m0 + rng.normal(0, 0.04)) / 12)))
    y = y * np.clip((len(y) - np.arange(len(y))) / (0.5 * sr), 0, 1)[:, None]
    pon(y, t + rng.normal(0, 0.012), g * rng.uniform(0.78, 1.15), pan, 0.45)


def sopla(b, frase, t0, g, pan=0, baja=0, liga=0.09, ataque=0.09, e=0.5):
    """Frase ligada: [(inicio, nota, duración)]. Cada nota llega deslizándose desde la anterior."""
    antes = None
    for a, m, d in frase:
        m0, x = min(b, key=lambda s: abs(s[0] - m - baja))
        n = int((d + 0.12) * sr)
        u = np.arange(n) / sr
        desde = np.clip((antes if antes is not None else m - 0.8) - m, -2.5, 2.5)
        curva = desde * np.exp(-u / liga * 1.6)
        curva += 0.13 * np.clip((u - 0.45) / 0.7, 0, 1) * np.sin(2 * np.pi * (4.9 * u + 0.25 * np.sin(1.3 * u) + rng.random()))
        curva += np.interp(u, np.arange(0, d + 1, 0.3), rng.normal(0, 0.045, len(np.arange(0, d + 1, 0.3))))
        y = lee(x[int((0.05 if antes is None else 0.22) * sr) :], 2 ** ((m + curva - m0) / 12))
        u = u[: len(y)]
        fin = u[-1] if len(u) else 0
        forma = np.clip(u / (ataque if antes is None else 0.05), 0, 1) * np.clip((fin - u) / 0.13, 0, 1)
        forma = forma * (0.72 + 0.28 * np.sin(np.pi * np.clip(u / max(d, 0.1), 0, 1)) ** 0.7)
        pon(y * forma[:, None], t0 + a + rng.normal(0, 0.012), g * rng.uniform(0.9, 1.08), pan, e)
        antes = m


# Re menor antiguo. Frases en pulsos de corchea (seis por compás), con silencios y notas largas.
FR = {
    "a": [(0, 62, 2), (2, 65, 1), (3, 67, 2), (5, 65, 1), (6, 69, 4.5), (12, 67, 1), (13, 65, 1), (14, 64, 1), (15, 60, 2), (17, 64, 1), (18, 62, 5)],
    "b": [(0, 69, 3), (3, 72, 2), (5, 71, 1), (6, 69, 2), (8, 67, 1), (9, 65, 2.6), (12, 67, 2), (14, 69, 1), (15, 67, 1), (16, 65, 1), (17, 64, 1), (18, 62, 5)],
    "c": [(0, 74, 4), (4, 72, 1), (5, 71, 1), (6, 72, 2), (8, 69, 3.6), (13, 67, 1), (14, 69, 1), (15, 65, 2), (17, 60, 1), (18, 62, 5)],
    "e": [(0, 62, 1), (1, 64, 1), (2, 65, 1), (3, 69, 3), (6, 67, 1), (7, 65, 1), (8, 64, 1), (9, 62, 2.6), (12, 65, 1), (13, 67, 1), (14, 69, 1), (15, 72, 2), (17, 71, 1), (18, 69, 5)],
    "f": [(0, 74, 2), (2, 76, 1), (3, 77, 2), (5, 76, 1), (6, 74, 4), (11, 72, 1), (12, 71, 1), (13, 72, 1), (14, 71, 1), (15, 69, 2), (17, 67, 1), (18, 69, 5)],
    "d": [(1, 57, 1), (2, 60, 1), (3, 62, 5), (9, 64, 1), (10, 65, 1), (11, 64, 1), (12, 62, 2), (14, 60, 1), (15, 57, 2.6), (18, 62, 5)],
}
PULSADA = [[50, 57, 62, 65, 62, 57], [48, 55, 60, 64, 60, 55], [46, 53, 58, 62, 65, 62], [50, 57, 64, 65, 64, 57], [45, 52, 57, 60, 64, 60]]


def frase(n, t, L, oct=0):
    q = L / 6
    return [(a * q, m + oct, d * q * 0.97) for a, m, d in FR[n]], t


def cuerda(t, d, m, g, pan):  # cuerda al aire: arcadas largas que se relevan
    a = t
    while a < t + d:
        l = min(rng.uniform(3.4, 4.6), t + d - a + 0.3)
        sopla(ARCO, [(0, m, l)], a, g * rng.uniform(0.85, 1.1), pan, 14, ataque=0.5)
        a += l - 0.3


def arpa(t, L, acorde, g, huecos):
    for j, m in enumerate(PULSADA[acorde]):
        if rng.random() > huecos or j == 0:
            pulsa(LIRA if j in (0, 3) else LIRAS, m, t + j * L / 6, g * (1.25 if j == 0 else 0.8), -0.35)
    if rng.random() < 0.35:  # adorno rápido antes del compás siguiente
        pulsa(LIRAS, PULSADA[acorde][3], t + L - 0.11, g * 0.55, -0.35)


v = VIENTO * np.minimum(1, np.minimum(np.arange(len(VIENTO)) / (3 * sr), (len(VIENTO) - np.arange(len(VIENTO))) / (4 * sr)))[:, None]
for a in np.arange(-3, DUR, 31):
    pon(v, a, 0.1, 0.2, 0.2)

# Introducción: viento, cuerda al aire, un tambor lejano y una llamada de arco.
if not c.get("corto"):  # los videos cortos empiezan en la danza
    cuerda(0.1, 12, 50, 0.32, 0.15)
    for a in (0.3, 3.0, 6.0, 9.0, 10.5):
        golpe(BOMBO, a, 0.6, 0, 0.9, 0.6)
        golpe(MARCO, a + 0.02, 0.35, 0.1, 0.82, 0.6)
    sopla(ARCO, [(0, 57, 0.5), (0.5, 62, 2.6), (3.2, 65, 0.6), (3.8, 64, 0.5), (4.3, 60, 1.0), (5.3, 62, 3)], 2.2, 0.62, -0.1, 12)
# Primera parte: marcha lenta. Lira, luego arco, luego flauta, y al final juntos.
L = 3.0
n1 = max(0, int(round((c["cambio"] - 0.5 - 12) / L)))
CANTO = [None, ("arco", "a"), ("flauta", "b"), ("arco", "d"), ("juntos", "c")]
for k in range(n1):
    t, p = 12 + k * L, k // 4
    arpa(t, L, (0, 0, 1, 0, 2, 1, 4, 3)[k % 8], 0.5 if p else 0.62, 0.3)
    fuerza = 0.75 + 0.06 * min(p, 4)
    golpe(BOMBO, t, 0.62 * fuerza, 0, 0.92, 0.45)
    golpe(MARCO, t, 0.5 * fuerza, 0.1, 0.85)
    golpe(MARCO, t + L / 2, 0.42 * fuerza, 0.1, 0.9)
    if k % 2:
        golpe(MARCO_S, t + 2 * L / 6, 0.26, 0.2, 0.95)
    if p > 1:
        golpe(MARCO_S, t + 5 * L / 6, 0.3, 0.2, 0.95)
        golpe(SEMILLAS, t + L / 2, 0.12, 0.45)
    if k % 4 == 3:
        for j in (4, 4.5, 5, 5.5):
            golpe(MARCO, t + j * L / 6, 0.2 + 0.05 * j, 0.1, 0.92)
    if k % 4 == 0:
        largo = min(4 * L, 12 + n1 * L - t)
        cuerda(t, largo, 50, 0.27, 0.25)
        q = CANTO[p % 5]
        if q and largo > 3 * L:
            f, t0 = frase(q[1], t, L)
            if q[0] != "flauta":
                sopla(ARCO, f, t0, 0.62, -0.05, 12)
            if q[0] != "arco":
                sopla(FLAUTA, [(a, m, d) for a, m, d in f], t0, 0.42, 0.35, 0, 0.05, 0.05, 0.7)
# Pausa: un solo golpe y un redoble que crece.
if not c.get("corto"):  # los videos cortos empiezan en la danza
    T = 12 + n1 * L
    golpe(BOMBO, T, 0.8, 0, 0.88, 0.7)
    cuerda(T, SEG - T - 0.2, 50, 0.3, 0.2)
    sopla(ARCO, [(0, 69, 1.4), (1.4, 67, 0.4), (1.8, 65, 0.4), (2.2, 62, 2.2)], T + 0.5, 0.55, -0.1, 12)
    r = REDOBLE[: int(3 * sr)]
    pon(r * (np.linspace(0, 1, len(r)) ** 2)[:, None], SEG - len(r) / sr, 0.8, 0, 0.4)
# Segunda parte: danza de tambores, bordón rasgueado y arco con fuerza.
C = 3.25
CANTO2 = ["a", "b", "c", "d", "c", "b", "a", "e", "f", "e", "c", "b"]
n2 = int((DUR - 5 - SEG) / C)
for k in range(n2):
    t, p, x = SEG + k * C, k // 4, C / 12
    g = 0.95 if t < FIN else 0.7
    calma = any(a <= t + 0.5 < b for a, b in c.get("calma", []))  # tramo tenso: casi sin tambores
    for j, a, b in ((0, BOMBO, 0.62), (0, MARCO, 0.55), (2, MARCO_S, 0.26), (3, MARCO, 0.4), (4, MARCO_S, 0.24), (6, BOMBO, 0.5), (6, MARCO, 0.5), (8, MARCO_S, 0.28), (9, MARCO, 0.42), (10, MARCO, 0.3), (11, MARCO_S, 0.26)):
        if (j in (0, 6) or rng.random() > 0.12) and not (calma and j not in (0, 6)):
            golpe(a, t + j * x, b * g, 0.05, 0.9)
    for j in () if calma else (3, 9):
        golpe(MARCO_A, t + j * x, 0.2 * g, -0.45)
        golpe(SEMILLAS, t + j * x, 0.14 * g, 0.5)
    if k % 4 == 3 and not calma:
        for j in np.arange(8, 12, 0.5):
            golpe(MARCO_A if j % 1 else MARCO, t + j * x, (0.1 + 0.03 * j) * g, -0.2)
    for j in () if calma else (0, 3, 5, 6, 9, 11):  # rasgueo irregular
        if j in (0, 6) or rng.random() > 0.25:
            for z, m in enumerate((50, 57, 62) if j % 2 == 0 or j == 3 else (62, 57)):
                pulsa(BORDON, m, t + j * x + z * 0.014, 0.16 * (1.3 if j in (0, 6) else 0.8) * g, 0.35, 1.6)
    if k % 4 == 0:
        largo = min(4 * C, DUR - 4 - t)
        cuerda(t, largo, 50, 0.27, 0.25)
        f, t0 = frase(CANTO2[p % 12], t, C)
        f = [q for q in f if q[0] < largo - 0.5]
        sopla(ARCO, f, t0, 0.8 * g, -0.08, 12)
        if p % 2:
            sopla(FLAUTA, f, t0 + 0.02, 0.36, 0.35, 0, 0.05, 0.05, 0.7)
    if p % 2 == 0 or calma:
        arpa(t, C, (0, 1, 2, 3)[k % 4], 0.3, 0.45)
# Final.
T = SEG + n2 * C
golpe(BOMBO, T, 0.95, 0, 0.85, 0.7)
golpe(MARCO, T, 0.7, 0.1, 0.8, 0.7)
for j, m in enumerate((38, 45, 50, 57, 62, 65, 69)):
    pulsa(LIRA, m, T + 0.05 * j, 0.45, (j - 3) / 6, 5)
sopla(ARCO, [(0, 62, min(4.5, DUR - T))], T, 0.5, -0.1, 12)

# Momentos del juego: piedra que cae, cuenta con madera y revelación con tambor, yunque y lira.
for r in c["rondas"]:
    for j, t in enumerate(r["notas"]):
        golpe(MARCO_S, t + 0.1, 0.42, -0.4 + 0.4 * j, 0.78, 0.5)
    n = r.get("cuenta", 5)
    for j in range(n):
        golpe(MADERA, r["T"] - n + j, 0.34 if j < n - 1 else 0.48, 0, 1.0, 0.3)
    t = r["T"] + 0.7
    if r.get("no"):  # la piedra duerme: golpe sordo y nada más
        golpe(MARCO_S, t, 0.6, 0, 0.62, 0.6)
        continue
    golpe(BOMBO, t, 0.95, 0, 0.85, 0.6)
    golpe(YUNQUE, t, 0.13, 0.2, 0.8, 0.8)
    for j, m in enumerate((50, 57, 62, 69, 74)):
        pulsa(LIRA, m, t + 0.04 * j, 0.5, (j - 2) / 4)

# Sala de madera: primeras reflexiones y cola que pierde agudos al apagarse.
M = int(1.9 * sr)
B = 20 * sr
u = np.arange(M) / sr
q = np.fft.rfftfreq(M, 1 / sr)
ir = np.zeros((M, 2))
for a, b, k in ((80, 700, 3.0), (700, 2500, 4.2), (2500, 8000, 7.5)):
    z = np.fft.rfft(rng.standard_normal((M, 2)), axis=0) * ((q > a) & (q < b))[:, None]
    ir += np.fft.irfft(z, M, axis=0) * np.exp(-k * u)[:, None]
ir *= np.clip(u / 0.02, 0, 1)[:, None]
for _ in range(14):
    ir[int(rng.uniform(0.008, 0.07) * sr), rng.integers(2)] += rng.uniform(0.5, 1.6) * rng.choice([-1, 1])
ir /= np.sqrt((ir**2).sum(0))
H = np.fft.rfft(ir, B + M, axis=0)
rev = np.zeros((N + B + M, 2), "f4")
for i in range(0, N, B):
    rev[i : i + B + M] += np.fft.irfft(np.fft.rfft(eco[i : i + B], B + M, axis=0) * H, B + M, axis=0).astype("f4")
y = seco + 0.75 * rev[:N]
y = np.fft.irfft(np.fft.rfft(y, axis=0) * np.clip(np.fft.rfftfreq(N, 1 / sr) / 38, 0, 1)[:, None] ** 2, N, axis=0)
t = np.arange(N) / sr
y *= (np.clip(t / 0.3, 0, 1) * np.clip((DUR - t) / 1.8, 0, 1))[:, None]
y = np.tanh(y / np.sqrt((y[(0 if c.get("corto") else 12) * sr :] ** 2).mean()) * 0.15)
with wave.open(sys.argv[2], "wb") as w:
    w.setnchannels(2), w.setsampwidth(2), w.setframerate(sr)
    w.writeframes((y * 32767).astype("<i2").tobytes())
