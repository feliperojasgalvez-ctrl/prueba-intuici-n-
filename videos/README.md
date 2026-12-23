# Generador de videos

Crea videos verticales (1080 × 1920, MP4) a partir de los juegos, con los dibujos de `juego.js`, las fuentes de `fuentes/` y música original sintetizada.

## Requisitos

- Node.js con Playwright: `npm install --no-save playwright && npx playwright install chromium`
- Python 3 con NumPy: `pip install numpy`
- FFmpeg

En una sesión de Claude Code en la web, Playwright, Chromium y FFmpeg ya vienen instalados.

## Uso

Desde la raíz del repositorio:

```sh
node videos/generar.js                    # los cuatro juegos, con resultado al azar
node videos/generar.js luna pendulo       # solo esos
node videos/generar.js arcano:17 luna:2   # con un resultado concreto
```

Para añadir una marca de agua: `node videos/generar.js arcano:17 --marca "@tu_canal"`. El video se guarda con `-marca` en el nombre y no reemplaza al original.

### Cartas originales de 1909

`python3 videos/descargar_cartas.py` baja a `videos/cartas/` los 22 arcanos Rider-Waite de Wikimedia Commons (edición original, dominio público). Después:

```sh
node videos/generar.js arcano:0 --cartas videos/cartas --marca "Refugio Arcano"
```

No uses la edición recoloreada de 1971: sobre ella U.S. Games Systems reclama derechos.

| Juego | Resultado |
|---|---|
| `simbolo` | 1 Luna, 2 Sol, 3 Estrella, 4 Llama, 5 Ojo |
| `luna` | Carta 1 a 4 |
| `pendulo` | 1 izquierda, 2 derecha |
| `arcano` | 0 a 21, el número del arcano (17 es La Estrella) |

Los videos quedan en `videos/salida/`, que no se sube al repositorio.

## Cambiar algo

- `escenas.js`: textos, tiempos, colores y animaciones. La música sigue los tiempos de cada escena.
- `musica.py`: acordes y sonidos.
- `generar.js`: captura cada fotograma y monta el video.
