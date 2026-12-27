package app.iniciooscuro;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.robolectric.Shadows.shadowOf;

import android.content.ComponentName;
import android.app.AlertDialog;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.LauncherActivityInfo;
import android.content.pm.LauncherApps;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Shader;
import android.graphics.drawable.ColorDrawable;
import android.os.Looper;
import android.os.Process;
import android.os.SystemClock;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.widget.EditText;
import android.widget.ListView;
import android.widget.TextView;

import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;
import org.robolectric.shadows.ShadowAlertDialog;
import org.robolectric.shadows.ShadowLauncherApps;

import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;
import java.util.List;

@RunWith(RobolectricTestRunner.class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = 35, qualifiers = "es-w411dp-h891dp-420dpi")
public class InicioActivityTest {

    private static final String[] NOMBRES = {"Ajustes", "Calendario", "Cámara", "Chrome",
            "Galería", "Mapas", "Mensajes", "Música", "Notas", "Reloj", "Teléfono"};

    private InicioActivity actividad;

    @Before
    public void preparar() throws Exception {
        Context c = RuntimeEnvironment.getApplication();
        LauncherApps la = c.getSystemService(LauncherApps.class);
        ShadowLauncherApps sombra = shadowOf(la);
        StringBuilder favoritas = new StringBuilder();
        for (String n : NOMBRES) {
            String paquete = "ej." + App.normalizar(n);
            LauncherActivityInfo i = mock(LauncherActivityInfo.class);
            when(i.getComponentName())
                    .thenReturn(new ComponentName(paquete, paquete + ".Main"));
            when(i.getUser()).thenReturn(Process.myUserHandle());
            when(i.getLabel()).thenReturn(n);
            sombra.addActivity(Process.myUserHandle(), i);
            if ("Teléfono Mensajes Cámara Chrome".contains(n)) {
                favoritas.append(favoritas.length() > 0 ? "\n" : "").append("0|")
                        .append(new ComponentName(paquete, paquete + ".Main").flattenToString());
            }
        }
        c.getSharedPreferences("ajustes", 0).edit()
                .putString("favoritas", favoritas.toString()).commit();
        actividad = Robolectric.buildActivity(InicioActivity.class).setup().get();
        esperar();
    }

    @Test
    public void muestraRelojYFavoritas() throws Exception {
        assertNotNull(conTexto("Cámara"));
        assertNotNull(conTexto("Teléfono"));
        captura("inicio");
    }

    @Test
    public void deslizarAbreYCierraLaLista() throws Exception {
        ListView lista = uno(ListView.class);
        assertFalse(lista.isShown());
        deslizar(1500, 700);
        assertTrue(lista.isShown());
        assertEquals(NOMBRES.length, lista.getAdapter().getCount());
        captura("lista");
        deslizar(700, 1500);
        assertFalse(lista.isShown());
    }

    @Test
    public void buscarIgnoraTildes() {
        deslizar(1500, 700);
        uno(EditText.class).setText("camara");
        ListView lista = uno(ListView.class);
        assertEquals(1, lista.getAdapter().getCount());
        assertEquals("Cámara", ((App) lista.getAdapter().getItem(0)).nombre);
    }

    @Test
    public void atrasCierraLaListaSinSalir() {
        deslizar(1500, 700);
        actividad.onBackPressed();
        esperar();
        assertFalse(uno(ListView.class).isShown());
        assertFalse(actividad.isFinishing());
    }

    @Test
    public void elFondoCambiaEntreNegroYElDelTelefono() throws Exception {
        assertEquals(Color.BLACK, colorRaiz());
        elegirEnAjustes("Estilo del fondo");
        AlertDialog d = ShadowAlertDialog.getLatestAlertDialog();
        shadowOf(d.getListView()).performItemClick(2);
        esperar();
        assertEquals(Color.TRANSPARENT, colorRaiz());
        captura("fondo-original");
        ajustes().edit().putInt("fondo", 1).commit();
        actividad = Robolectric.buildActivity(InicioActivity.class).setup().get();
        esperar();
        assertEquals(0x80000000, colorRaiz());
        captura("fondo-oscurecido");
        deslizar(1500, 700);
        captura("fondo-lista");
    }

    @Test
    public void cambiarImagenAbreElSelectorYDejaVerElFondo() {
        elegirEnAjustes("Cambiar la imagen de fondo");
        Intent i = shadowOf(actividad).getNextStartedActivity();
        Intent dentro = i.getParcelableExtra(Intent.EXTRA_INTENT, Intent.class);
        assertEquals(Intent.ACTION_SET_WALLPAPER, dentro.getAction());
        assertEquals(0x80000000, colorRaiz());
    }

    @Test
    public void crearCarpetaMueveLasAppsYSeAbre() throws Exception {
        elegirEnAjustes("Nueva carpeta");
        escribirNombre("Fotos");
        ListView l = dialogoActual().getListView();
        shadowOf(l).performItemClick(2); // Cámara, que estaba en inicio.
        shadowOf(l).performItemClick(4); // Galería.
        aceptar();
        assertNull(conTexto("Cámara"));
        assertNotNull(conTexto("Fotos  ›"));
        captura("carpeta-inicio");

        conTexto("Fotos  ›").performClick();
        esperar();
        ListView dentro = dialogoActual().getListView();
        assertEquals(2, dentro.getAdapter().getCount());
        assertEquals("Cámara", ((App) dentro.getAdapter().getItem(0)).nombre);
        assertEquals("Galería", ((App) dentro.getAdapter().getItem(1)).nombre);
    }

    @Test
    public void moverAUnaCarpetaNuevaConservaElPuesto() {
        conTexto("Chrome").performLongClick();
        elegir("Mover a carpeta");
        elegir("Nueva carpeta…");
        escribirNombre("Web");
        String[] claves = ajustes().getString("favoritas", "").split("\n");
        assertEquals(4, claves.length);
        assertTrue(Carpetas.es(claves[1]));
        assertNull(conTexto("Chrome"));

        conTexto("Mensajes").performLongClick();
        elegir("Mover a carpeta");
        elegir("Web");
        assertNull(conTexto("Mensajes"));
        assertEquals(2, new Carpetas(ajustes()).apps(claves[1]).size());
    }

    @Test
    public void renombrarQuitarAppYEliminarCarpeta() {
        conTexto("Chrome").performLongClick();
        elegir("Mover a carpeta");
        elegir("Nueva carpeta…");
        escribirNombre("Web");
        conTexto("Web  ›").performLongClick();
        elegir("Cambiar nombre");
        escribirNombre("  ");
        assertNotNull("Sin nombre se llama Carpeta", conTexto("Carpeta  ›"));

        conTexto("Carpeta  ›").performClick();
        esperar();
        ListView l = dialogoActual().getListView();
        l.getOnItemLongClickListener().onItemLongClick(l, null, 0, 0);
        elegir("Quitar de la carpeta");
        conTexto("Carpeta  ›").performClick();
        esperar();
        assertEquals("La carpeta está vacía", shadowOf(dialogoActual()).getMessage());
        dialogoActual().dismiss();

        conTexto("Carpeta  ›").performLongClick();
        elegir("Eliminar carpeta");
        aceptar();
        assertNull(conTexto("Carpeta  ›"));
        assertEquals(3, ajustes().getString("favoritas", "").split("\n").length);
    }

    @Test
    public void conInicioLlenoNoSeCreaCarpeta() {
        for (String n : new String[] {"Mapas", "Notas"}) {
            deslizar(1500, 700);
            ListView l = uno(ListView.class);
            int pos = java.util.Arrays.asList(NOMBRES).indexOf(n);
            l.getOnItemLongClickListener().onItemLongClick(l, null, pos, pos);
            elegir("Añadir a inicio");
            actividad.onBackPressed();
            esperar();
        }
        AlertDialog antes = dialogoActual();
        elegirEnAjustes("Nueva carpeta");
        assertFalse("No debe pedir el nombre", dialogoActual().isShowing());
        assertTrue(antes != dialogoActual());
        assertEquals(6, ajustes().getString("favoritas", "").split("\n").length);
    }

    // ---------- Ayudas ----------

    private static AlertDialog dialogoActual() {
        return ShadowAlertDialog.getLatestAlertDialog();
    }

    private void aceptar() {
        dialogoActual().getButton(AlertDialog.BUTTON_POSITIVE).performClick();
        esperar();
    }

    private void escribirNombre(String nombre) {
        List<View> r = new ArrayList<>();
        recorrer(dialogoActual().getWindow().getDecorView(), r);
        for (View v : r) if (v instanceof EditText) ((EditText) v).setText(nombre);
        aceptar();
    }

    private SharedPreferences ajustes() {
        return actividad.getSharedPreferences("ajustes", 0);
    }

    private int colorRaiz() {
        View r = ((ViewGroup) actividad.findViewById(android.R.id.content)).getChildAt(0);
        return ((ColorDrawable) r.getBackground()).getColor();
    }

    private void elegirEnAjustes(String opcion) {
        ((View) conTexto("Todas las apps").getParent()).performLongClick();
        elegir(opcion);
    }

    private void elegir(String opcion) {
        esperar();
        ListView l = dialogoActual().getListView();
        for (int i = 0; i < l.getAdapter().getCount(); i++) {
            if (opcion.equals(l.getAdapter().getItem(i))) {
                shadowOf(l).performItemClick(i);
                esperar();
                return;
            }
        }
        throw new AssertionError("Falta la opción " + opcion);
    }

    private void deslizar(int y0, int y1) {
        long t = SystemClock.uptimeMillis();
        for (int i = 0; i <= 10; i++) {
            int accion = i == 0 ? MotionEvent.ACTION_DOWN : MotionEvent.ACTION_MOVE;
            MotionEvent e = MotionEvent.obtain(t, t + i * 10, accion, 500, y0 + (y1 - y0) * i / 10f, 0);
            actividad.dispatchTouchEvent(e);
        }
        actividad.dispatchTouchEvent(
                MotionEvent.obtain(t, t + 101, MotionEvent.ACTION_UP, 500, y1, 0));
        esperar();
    }

    /** La lista se carga en otro hilo y las animaciones duran menos de 1 s. */
    private void esperar() {
        for (int i = 0; i < 20; i++) {
            try {
                Thread.sleep(10);
            } catch (InterruptedException e) {
                throw new AssertionError(e);
            }
            shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(50));
        }
    }

    private View raiz() {
        return actividad.getWindow().getDecorView();
    }

    private static void recorrer(View v, List<View> r) {
        r.add(v);
        if (v instanceof ViewGroup) {
            ViewGroup g = (ViewGroup) v;
            for (int i = 0; i < g.getChildCount(); i++) recorrer(g.getChildAt(i), r);
        }
    }

    private <T extends View> T uno(Class<T> tipo) {
        List<View> r = new ArrayList<>();
        recorrer(raiz(), r);
        for (View v : r) if (tipo.isInstance(v)) return tipo.cast(v);
        throw new AssertionError("No hay " + tipo);
    }

    private TextView conTexto(String s) {
        List<View> r = new ArrayList<>();
        recorrer(raiz(), r);
        for (View v : r) {
            if (v instanceof TextView && v.isShown() && s.equals(((TextView) v).getText().toString())) {
                return (TextView) v;
            }
        }
        return null;
    }

    /** Guarda lo que se ve en app/build/capturas para revisarlo a ojo. */
    private void captura(String nombre) throws Exception {
        View v = raiz();
        Bitmap b = Bitmap.createBitmap(v.getWidth(), v.getHeight(), Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        // Hace de fondo del teléfono: un degradado claro, el caso más difícil para leer.
        Paint p = new Paint();
        p.setShader(new LinearGradient(0, 0, 0, v.getHeight(), 0xFF9CC4E4, 0xFFE8C9A0,
                Shader.TileMode.CLAMP));
        c.drawPaint(p);
        v.draw(c);
        File d = new File("build/capturas");
        d.mkdirs();
        try (FileOutputStream o = new FileOutputStream(new File(d, nombre + ".png"))) {
            b.compress(Bitmap.CompressFormat.PNG, 100, o);
        }
    }
}
