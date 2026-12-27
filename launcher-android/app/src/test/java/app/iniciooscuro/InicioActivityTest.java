package app.iniciooscuro;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.robolectric.Shadows.shadowOf;

import android.content.ComponentName;
import android.content.Context;
import android.content.pm.LauncherActivityInfo;
import android.content.pm.LauncherApps;
import android.graphics.Bitmap;
import android.graphics.Canvas;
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

    // ---------- Ayudas ----------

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
            if (v instanceof TextView && v.isShown() && s.contentEquals(((TextView) v).getText())) {
                return (TextView) v;
            }
        }
        return null;
    }

    /** Guarda lo que se ve en app/build/capturas para revisarlo a ojo. */
    private void captura(String nombre) throws Exception {
        View v = raiz();
        Bitmap b = Bitmap.createBitmap(v.getWidth(), v.getHeight(), Bitmap.Config.ARGB_8888);
        v.draw(new Canvas(b));
        File d = new File("build/capturas");
        d.mkdirs();
        try (FileOutputStream o = new FileOutputStream(new File(d, nombre + ".png"))) {
            b.compress(Bitmap.CompressFormat.PNG, 100, o);
        }
    }
}
