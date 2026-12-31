"""Música íntima para los anuncios: arpa, cuerda frotada y flauta de grabaciones reales (VCSL, CC0).
Uso: musica_arcano.py eventos.json salida.wav carpeta_de_VCSL   (eventos: dura, toque, gira, final)
Reutiliza los instrumentos, la sala y la mezcla de musica_vikinga.py."""

import json, os, sys

fuente = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "musica_vikinga.py"), encoding="utf8").read()
E = json.load(open(sys.argv[1]))
json.dump({"corto": True, "cambio": 0, "segunda": 0, "fin": 0, "rondas": [], **E}, open(sys.argv[1], "w"))
exec(fuente[: fuente.index("v = VIENTO")])

L, FINAL = 2.4, E["final"]
v = VIENTO * np.minimum(1, np.arange(len(VIENTO)) / (2 * sr))[:, None]
pon(v, 0, 0.07, 0.2, 0.2)
for m, g in ((50, 0.5), (57, 0.42), (62, 0.45), (69, 0.4)):  # acorde de apertura
    pulsa(LIRA, m, 0.05 + (m - 50) * 0.012, g, (m - 60) / 20, 5)
cuerda(0.1, FINAL - 0.2, 50, 0.22, 0.25)
for k in range(int(FINAL / L) + 1):
    t = 0.4 + k * L
    if t > FINAL - 0.6:
        break
    arpa(t, L, (0, 2, 1, 4, 0, 2)[k % 6], 0.55, 0.18)
    if k > 1:
        golpe(MARCO, t, 0.26, 0.1, 0.8, 0.6)
        golpe(SEMILLAS, t + L / 2, 0.08, 0.45)
sopla(FLAUTA, [(0, 69, 1.1), (1.1, 72, 0.5), (1.6, 71, 0.4), (2.0, 69, 1.4)], 2.7, 0.36, 0.3, 0, 0.05, 0.08, 0.8)
golpe(MADERA, E["toque"], 0.3, 0.1, 1.0, 0.3)
g = E["gira"]  # la carta se revela
for j, m in enumerate((50, 57, 62, 65, 69, 74, 77)):
    pulsa(LIRA, m, g + 0.055 * j, 0.52, (j - 3) / 5, 5)
golpe(BOMBO, g, 0.6, 0, 0.85, 0.7)
f = [(0, 74, 1.2), (1.2, 72, 0.4), (1.6, 71, 0.4), (2.0, 72, 0.8), (2.8, 69, 1.7)]
sopla(ARCO, f, g + 0.3, 0.52, -0.08, 12)
sopla(FLAUTA, f, g + 0.32, 0.26, 0.35, 0, 0.05, 0.06, 0.8)
for j, m in enumerate((38, 45, 50, 57, 62, 66, 69, 74)):  # cierre luminoso, en mayor
    pulsa(LIRA, m, FINAL + 0.07 * j, 0.5, (j - 3) / 6, 6)
golpe(BOMBO, FINAL, 0.5, 0, 0.85, 0.7)
sopla(ARCO, [(0, 62, DUR - FINAL)], FINAL, 0.34, -0.1, 12, ataque=0.4)
exec(fuente[fuente.index("# Sala de madera") :])
