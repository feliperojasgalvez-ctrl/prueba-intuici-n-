# Inicio oscuro

Pantalla de inicio (launcher) minimalista para Android 8 o superior: fondo negro o el del teléfono, reloj, widgets, hasta 6 apps favoritas o carpetas y una lista con buscador. No usa internet.

- Deslizar hacia arriba: todas las apps. Hacia abajo: volver.
- Mantener pulsada una app: añadirla a inicio, moverla a una carpeta, quitarla, subirla, ver su información o desinstalarla.
- Las carpetas pueden estar en inicio, en Todas las apps o en ambos sitios. En la lista, sus apps dejan de salir sueltas, pero el buscador las encuentra.
- Tocar una carpeta: ver sus apps. Mantenerla pulsada: elegir apps, cambiar el nombre, subirla o eliminarla.
- Mantener pulsado un widget: cambiar su altura, ocupar media fila (dos seguidos quedan lado a lado), subirlo, configurarlo o quitarlo.
- Mantener pulsado el fondo: añadir widgets, crear carpetas, estilo e imagen de fondo, color de acento, íconos y pantalla de inicio predeterminada.

## Compilar

Con el SDK de Android 35, JDK 21 y Gradle 8.14:

    gradle testDebugUnitTest assembleDebug

El APK queda en `app/build/outputs/apk/debug/`. Las pruebas dejan capturas en `app/build/capturas/`.
