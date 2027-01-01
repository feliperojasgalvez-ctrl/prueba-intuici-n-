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

### Espejo de obsidiana

`node videos/espejo.js` crea un Reel vertical de 48 segundos con tres figuras escondidas en el humo. `--dificil` usa opciones parecidas y figuras inclinadas que se desvanecen. `--nivel` añade «Nivel 1» o «Nivel 2» al inicio. `--resultados 2,3,1` fija las respuestas y `--prueba carpeta` solo guarda imágenes de muestra. La música sale de `musica_espejo.py`.

### Meditación

`node videos/meditacion.js` crea «Respira con la Luna», un Reel vertical de 63 segundos con cinco respiraciones (4 s de inhalación y 6 s de exhalación). Con `--exhala 4` son seis respiraciones de 4 y 4 segundos. `--claro` usa la paleta crema, rosa y ocre. La música sale de `musica_meditacion.py`.

### Green flags, con voz

`node videos/greenflags.js` crea el Reel de las 5 green flags con la paleta clara. Con `--voz carpeta` añade una voz creada antes con `voz.py`, que explica qué instalar y descargar; las tarjetas se ajustan solas a lo que dura cada frase. `--tema mitos` hace el de los 5 mitos del tarot; añádelo también al pedir el `--guion`.

### Recopilación para YouTube

`node videos/recopilacion.js` une 27 rondas (12 de cartas ocultas, 3 del espejo y 12 de péndulo) en un video horizontal de 1920 × 1080 con marcador, y escribe los capítulos en `videos/salida/recopilacion-capitulos.txt`. Con `--prueba carpeta` solo guarda imágenes de muestra.

Para añadir la voz, créala antes con `node videos/recopilacion.js --guion | python3 videos/voz.py modelos voz` y luego usa `--voz voz`. La música sale de `musica_recopilacion.py` y baja sola cuando se habla.

### Cartas originales de 1909

`python3 videos/descargar_cartas.py` baja a `videos/cartas/` los 22 arcanos Rider-Waite de Wikimedia Commons (edición original, dominio público). Después:

```sh
node videos/generar.js arcano:0 --cartas videos/cartas --marca "Refugio Arcano"
```

No uses la edición recoloreada de 1971: sobre ella U.S. Games Systems reclama derechos.

| Juego | Resultado |
|---|---|
| `simbolo` | 1 Luna, 2 Sol, 3 Estrella, 4 Llama, 5 Ojo |
| `formas` | 1 Círculo, 2 Cruz, 3 Ondas, 4 Cuadrado, 5 Estrella |
| `colores` | 1 Rojo, 2 Azul, 3 Verde, 4 Amarillo |
| `numeros` | 1 a 3 |
| `elementos` | 1 Fuego, 2 Agua, 3 Tierra, 4 Aire |
| `cielo` | 1 Rayo, 2 Arcoíris, 3 Luna |
| `planetas` | 1 Venus, 2 Tierra, 3 Marte, 4 Júpiter, 5 Saturno |
| `animales` | 1 Gato, 2 Búho, 3 Mariposa, 4 Serpiente |
| `jardin` | 1 Girasol, 2 Tulipán, 3 Trébol |
| `objetos` | 1 Llave, 2 Vela, 3 Corona, 4 Campana |
| `clasico` | Igual que `simbolo` |
| `pendulo-sol-luna`, `pendulo-gato-buho`, `pendulo-fuego-agua` | 1 o 2, de izquierda a derecha |
| `pendulo-colores`, `pendulo-numeros`, `pendulo-jardin`, `pendulo-copas` | 1 a 3, de izquierda a derecha |
| `pendulo-formas`, `pendulo-planetas`, `pendulo-objetos`, `pendulo-simbolos` | 1 a 4, de izquierda a derecha |
| `luna` | Carta 1 a 4 |
| `pendulo` | 1 izquierda, 2 derecha |
| `arcano` | 0 a 21, el número del arcano (17 es La Estrella) |

Los videos quedan en `videos/salida/`, que no se sube al repositorio.

## Cambiar algo

- `escenas.js`: textos, tiempos, colores y animaciones. La música sigue los tiempos de cada escena.
- `mazos.js`: cartas, colores y tono de cada temática.
- `pendulos.js`: temáticas del péndulo.
- `musica.py`: acordes y sonidos.
- `generar.js`: captura cada fotograma y monta el video.

### Corto de promoción

`node videos/promo.js --voz voz` crea un corto vertical que invita a ver la recopilación. La voz se prepara igual, con `node videos/promo.js --guion`.

Con `--corto` y un nombre (`luna`, `color`, `jardin`, `espejo`, `numero`, `copas`, `animal`, `planeta`, `cielo`, `elemento`, `objeto` o `simbolo`) crea un Short de una sola ronda. Cada uno necesita su propia carpeta de voz, hecha con `--corto nombre --guion`.

### ¿Cambias de carta?

`node videos/cambio.js --voz voz` crea el Short con el acertijo de las tres cartas y su explicación. La voz se prepara con `node videos/cambio.js --guion`. Con `--tiktok` o `--instagram` en los dos pasos sale la versión para cada red.

### Meditación para YouTube

`node videos/meditacion_youtube.js --guion | python3 videos/voz.py modelos voz ef_dora 0.85` crea la voz, más pausada, y `node videos/meditacion_youtube.js --voz voz` el video horizontal nocturno de 5 minutos, con sus capítulos en `videos/salida/meditacion-capitulos.txt`.

### Voz tétrica o misteriosa

`python3 videos/voz_misteriosa.py voz voz_grave -5 0.45` toma una voz hecha con `voz.py`, le baja el tono y le añade eco. Luego, `node videos/cambio.js --instagram --voz voz_grave --misterio tetrica` usa además una música oscura.

### Si las cartas del tarot hablaran

`videos/si_hablaran.js` hace un Reel en el que diez arcanos dicen una frase, cada uno con su voz. Los pasos están al principio del archivo. Usa las imágenes de `videos/cartas` y guarda dos videos: con voz y sin ella.

### ¿Cambias de carta? con diez cartas

`videos/cambio10.js` hace un Short con diez cartas: se abren ocho vacías y quedan dos. Termina con «Visita el canal Refugio Arcano». Se usa igual que `cambio.js`.

### Paisajes para descansar

Video horizontal con fotografías reales, movimiento lento y música.

1. `python3 videos/fotos_a_tomas.py fotos.json tomas` da movimiento a las fotos (necesita `opencv-python-headless`).
2. `node videos/paisajes.js lista.json salida.mp4` une las tomas con fundidos, frases y la música de `musica_paisajes.py`. También acepta grabaciones de video.

Las fotos usadas son CC0 y salen de los paquetes `budgie-wallpapers-*` y `ubuntu-mate-wallpapers-*` de Ubuntu; no se guardan aquí.

### Calma del océano

El mismo `paisajes.js`, con `"logo": true` (logo y letra de la marca) y `"musica": { "programa": "musica_oceano.py", "vcsl": carpeta, "olas": wav }`. La música usa piano, vibráfono con arco, copas y arpa de VCSL sobre olas grabadas de verdad; en las tomas con `"hondo": true` el mar suena sumergido. `--fotos carpeta` guarda tres cuadros de cada toma para revisarlas antes de generar.

Las tomas son de dominio público, del Servicio de Parques Nacionales de EE. UU. (NPGallery, con la marca «Public domain») y de NOAA Ocean Exploration. No se guardan aquí y hay que citarlas en la descripción. No uses los videos de nps.gov con autores externos.

### Corto de «Calma del océano»

`node videos/corto_oceano.js lista.json salida.mp4` hace el vertical de 28 s sin voz, con la misma música. El formato de la lista está al inicio del archivo; `"x": [inicio, fin]` mueve el recorte para seguir a cada animal. `--fotos carpeta` guarda un cuadro por segundo para revisarlo antes.

### Corto de paisajes

`node videos/corto_paisajes.js lista.json salida.mp4 portada.png` monta un corto vertical con tomas reales recortadas, frases, voz (hecha antes con `voz.py`) y la música de `musica_paisajes.py`. El formato de `lista.json` está al comienzo del archivo.

### La bola de humo

`node videos/humo.js --prueba-de simbolo|color|bolas --guion` escribe el guion y muestra la respuesta sorteada; pásalo a `voz.py` y, si se quiere, a `voz_misteriosa.py voz voz2 -2 0.3`. Luego, `node videos/humo.js --prueba-de simbolo --resultado N --voz voz2` crea el corto vertical con esa misma respuesta.

`node videos/humo_dificil.js` crea el nivel difícil, con tres rondas y solo música: la figura apenas se insinúa entre el humo. El escenario común está en `humo_escena.js`.

Con `--tiktok`, los dos dejan todo más arriba y a la izquierda, fuera de lo que tapa TikTok, y terminan invitando a seguir la cuenta.

### Humo de colores para YouTube

`node videos/humo_colores.js` crea el video horizontal de 3 minutos con 12 rondas en dos partes y sin voz. Las dos canciones salen de `musica_humo.py`. Las respuestas se sortean; para repetir unas concretas, usa `--resultados` con los 12 números que muestra al terminar.

`node videos/humo_colores_promo.js` crea el corto vertical que lo promociona: una ronda sorteada, un adelanto de la parte 2 y la invitación al video completo.

### Banner del canal

`node videos/banner.js banner.png` crea el banner de YouTube (2560 × 1440) y comprueba que el texto quede dentro de la zona segura.

`node videos/banner_luna.js banner.png` crea otra versión, con la Luna y seis arcanos sobre un cielo morado y azul oscuro.

### Reel que promociona el canal

`node videos/promo_canal.js --clips clips.json --canal "@RefugioArcano6"` crea un Reel con un reto rápido, fragmentos de los videos y el nombre del canal. En `clips.json` va la lista de videos, el segundo en que empieza cada fragmento y su texto. Conviene elegir momentos que no muestren respuestas. Cada fragmento admite `recorte` (ancho:alto:x:y, en proporción 10:9) y `velocidad`. Usa la paleta grafito y cobre; con `--paleta original` vuelve al violeta y oro. Los colores están en `paletas.js`.

### Reel de las cuatro puertas

`node videos/puertas.js --clips puertas.json --vcsl carpeta` crea «¿Qué necesitas hoy? Elige una puerta», un Reel de 25 segundos que promociona el canal. En `puertas.json` van cuatro fragmentos con su recorte 4:5, título y detalle (el formato está al inicio del archivo). `--fotos carpeta` guarda doce cuadros para revisarlo. La música sale de `musica_puertas.py`, con grabaciones de VCSL.

`node videos/no_busques.js --clips no-busques.json --vcsl carpeta` crea otra versión, «No busques esto en YouTube…», con cinco fragmentos a pantalla completa y un buscador donde se escribe el nombre del canal. Usa la misma música con otro tempo y otra melodía. Con `--tiktok` dura 21 segundos y cambia el inicio y el cierre. Con `--historia` dura 17 segundos y deja un espacio para el sticker de enlace.

### Logo, foto de perfil y banner

`node videos/marca.js carpeta [grafito|petroleo]` crea la foto de perfil (solo el emblema) y el banner de YouTube con el logo. El emblema está en `logo.js`, el rótulo en `logo-nombre.png` y las cartas con la marca en `naipes.js`.

Los videos nuevos llevan el logo: `logo.js` exporta `cssLogo`, `emblemaSvg`, `logoCompleto` y `logoHorizontal`.

Los retos de humo de colores (`humo_colores.js` y `humo_colores_promo.js`) también usan grafito y cobre, y admiten `--paleta original`.

### La regla secreta

`node videos/regla.js` crea un video horizontal de unos 4 minutos: el espectador clasifica sellos sin conocer la regla (la luna mira a la estrella) y al final se revela. Con otra `--semilla` salen sellos nuevos. Al empezar muestra cuánto acertaría quien siguiera otro rasgo, para comprobar que no hay pistas falsas. La página está en `regla_escena.js`. Con `--vcsl carpeta` suena `musica_vikinga.py`, con instrumentos reales.

Con `--tema runas` el juego usa piedras rúnicas y otra regla (el fuego va antes que el hielo), con paisaje y música propios (`regla_runas.js` y `musica_runas.py`). Para otra entrega, basta con un módulo de tema nuevo.

### ¿Dónde está la runa?

`node videos/donde_runa.js` crea un video horizontal de 12 rondas: una runa se esconde en una de tres piedras. Las respuestas se sortean, o se fijan con `--resultados 2,3,1,...`. Con `--vertical` sale la versión para TikTok. Usa el paisaje de `regla_runas.js` y la música de `musica_runas.py`; con `--musica epica` o `--musica misterio` suena la de `musica_estilos.py`. Con `--musica vikinga --vcsl carpeta` suena `musica_vikinga.py`, hecha con grabaciones de instrumentos reales de [VCSL](https://github.com/sgossner/VCSL) (CC0, hay que descargarlas aparte).

`node videos/runas_promo.js --vcsl carpeta` crea el corto vertical que promociona los dos videos de runas. Con `--redes` sale la versión para Instagram y TikTok.

`node videos/destacados.js carpeta` crea las portadas de las historias destacadas de Instagram.

La letra de la marca es Cinzel (títulos) con Marcellus (textos). Está en `letras/`, con su licencia libre OFL.

## Anuncio de la página del arcano

`node videos/arcano_promo.js --web . --cartas carpeta --vcsl carpeta` crea un Reel de 18 segundos con capturas reales de `arcano.html`. Con `--historia` deja sitio para el sticker de enlace. `--cartas` necesita `00.jpg` a `21.jpg`, y `--web`, la carpeta que contiene `arcano.html`. La música sale de `musica_arcano.py`, con grabaciones de VCSL.
