"""Música del Reel de las cuatro puertas, con grabaciones de instrumentos reales (VCSL, CC0).
Uso: musica_puertas.py eventos.json salida.wav carpeta_de_VCSL   (eventos: abre, cada, vuelve, fin, dura; opcional: frases)
Reutiliza los instrumentos, la sala y la mezcla de musica_vikinga.py."""

import json, os, sys

fuente = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "musica_vikinga.py"), encoding="utf8").read()
E = json.load(open(sys.argv[1]))
FINAL = E["fin"]
json.dump({**E, "corto": True, "cambio": 0, "segunda": 0, "fin": 0, "rondas": []}, open(sys.argv[1], "w"))
exec(fuente[: fuente.index("v = VIENTO")])

L = E["cada"] / 2  # un compás de seis corcheas
T0 = E["abre"] - 2 * L
pon(VIENTO * np.minimum(1, np.arange(len(VIENTO)) / sr)[:, None], 0, 0.08, 0.2, 0.2)
golpe(BOMBO, 0.05, 0.6, 0, 0.85, 0.7)
for j, m in enumerate((50, 57, 62, 69)):
    pulsa(LIRA, m, 0.06 + j * 0.03, 0.5, (j - 1.5) / 4, 4)
cuerda(0.1, FINAL - 0.2, 50, 0.24, 0.25)
for k in range(int(round((FINAL - T0) / L))):
    t, puerta = T0 + k * L, k >= 2
    arpa(t, L, (0, 0, 0, 1, 2, 1, 4, 3, 0, 1, 2, 4)[k % 12], 0.5, 0.2)
    golpe(MARCO, t, 0.34 if puerta else 0.2, 0.1, 0.85, 0.5)
    golpe(MARCO_S, t + L / 2, 0.24, 0.2, 0.95)
    if puerta:
        golpe(MARCO, t + 4 * L / 6, 0.2, 0.1, 0.95)
        golpe(SEMILLAS, t + L / 2, 0.1, 0.45)
for k in range(round((E["vuelve"] - E["abre"]) / E["cada"])):  # cada puerta: golpe grave, madera y un acorde que sube
    t = E["abre"] + k * E["cada"]
    golpe(BOMBO, t, 0.75, 0, 0.88, 0.6)
    golpe(MADERA, t + 0.12, 0.2, 0.1, 0.9, 0.4)
    for j, m in enumerate(((50, 57, 62, 65), (48, 55, 60, 67), (46, 58, 62, 65), (45, 57, 64, 69))[k % 4]):
        pulsa(LIRA, m, t + 0.15 + 0.05 * j, 0.5, (j - 1.5) / 4, 4)
q = L / 6
for f, a, n in E.get("frases", (("a", 0, 12), ("e", 4, 12), ("c", 6, 6))):
    notas = [(x * q, m, d * q * 0.97) for x, m, d in FR[f] if x < n]
    if a == 4:
        sopla(FLAUTA, notas, E["abre"] + a * L, 0.34, 0.3, 0, 0.05, 0.07, 0.7)
    else:
        sopla(ARCO, notas, E["abre"] + a * L, 0.5, -0.1, 12, ataque=0.06)
sopla(FLAUTA, [(0, 69, 2 * q), (2 * q, 72, q), (3 * q, 71, 2 * q), (5 * q, 67, q), (6 * q, 69, 5 * q)], E["vuelve"], 0.36, 0.25, 0, 0.05, 0.07, 0.7)
for j in range(4):
    golpe(MARCO, FINAL - (4 - j) * q, 0.18 + 0.06 * j, 0.1, 0.92)
for j, m in enumerate((38, 45, 50, 57, 62, 66, 69, 74)):  # cierre luminoso, en mayor
    pulsa(LIRA, m, FINAL + 0.06 * j, 0.52, (j - 3) / 6, 5)
golpe(BOMBO, FINAL, 0.8, 0, 0.85, 0.7)
sopla(ARCO, [(0, 62, DUR - FINAL)], FINAL, 0.36, -0.1, 12, ataque=0.3)
exec(fuente[fuente.index("# Sala de madera") :])
