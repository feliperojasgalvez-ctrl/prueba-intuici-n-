package app.iniciooscuro;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

import android.app.Activity;
import android.appwidget.AppWidgetHost;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProviderInfo;
import android.content.ComponentName;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ActivityInfo;
import android.content.pm.ApplicationInfo;
import android.os.Looper;
import android.os.SystemClock;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;

import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.Implementation;
import org.robolectric.annotation.Implements;
import org.robolectric.shadows.ShadowAlertDialog;
import org.robolectric.shadows.ShadowAppWidgetHost;
import org.robolectric.shadows.ShadowAppWidgetManager;
import org.robolectric.util.ReflectionHelpers;

import java.time.Duration;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 35, qualifiers = "es-w411dp-h891dp-420dpi", shadows = WidgetsTest.HostSimulado.class)
public class WidgetsTest {

    /** El simulador de Robolectric no reparte ids ni recuerda los asignados; Android sí. */
    @Implements(AppWidgetHost.class)
    public static class HostSimulado extends ShadowAppWidgetHost {
        static final List<Integer> asignados = new ArrayList<>();
        static int siguiente = 10;

        @Implementation
        protected int allocateAppWidgetId() {
            asignados.add(siguiente);
            return siguiente++;
        }

        @Implementation
        protected int[] getAppWidgetIds() {
            return asignados.stream().mapToInt(Integer::intValue).toArray();
        }

        @Implementation
        protected void deleteAppWidgetId(int id) {
            asignados.remove(Integer.valueOf(id));
        }
    }

    private Activity actividad;
    private SharedPreferences ajustes;
    private LinearLayout zona;
    private ShadowAppWidgetManager sombra;
    private AppWidgetProviderInfo info;
    private Widgets widgets;

    @Before
    public void preparar() {
        HostSimulado.asignados.clear();
        actividad = Robolectric.buildActivity(Activity.class).setup().get();
        ajustes = actividad.getSharedPreferences("ajustes", 0);
        zona = new LinearLayout(actividad);
        zona.setOrientation(LinearLayout.VERTICAL);
        actividad.setContentView(zona);
        sombra = shadowOf(AppWidgetManager.getInstance(actividad));
        info = new AppWidgetProviderInfo();
        info.provider = new ComponentName(actividad, "ej.Widget");
        info.minHeight = 300;
        info.initialLayout = android.R.layout.simple_list_item_1;
        ActivityInfo ai = new ActivityInfo();
        ai.applicationInfo = new ApplicationInfo(actividad.getApplicationInfo());
        ai.packageName = actividad.getPackageName();
        ai.nonLocalizedLabel = "Clima";
        ReflectionHelpers.setField(info, "providerInfo", ai);
        sombra.addInstalledProvider(info);
        widgets = new Widgets(actividad, ajustes, zona);
    }

    @Test
    public void sinPermisoLoPideYAlAceptarMuestraElWidget() {
        widgets.anadir(info);
        Intent i = shadowOf(actividad).getNextStartedActivity();
        assertEquals(AppWidgetManager.ACTION_APPWIDGET_BIND, i.getAction());
        assertTrue(widgets.ids().isEmpty());

        int id = i.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, 0);
        aceptar(id);
        assertEquals(Collections.singletonList(id), widgets.ids());
        assertEquals(1, zona.getChildCount());
    }

    @Test
    public void cancelarElPermisoNoDejaRastro() {
        widgets.anadir(info);
        widgets.resultado(Widgets.PEDIR_PERMISO, Activity.RESULT_CANCELED);
        assertTrue(widgets.ids().isEmpty());
        assertTrue(HostSimulado.asignados.isEmpty());
    }

    @Test
    public void laAlturaSeLimitaYSeGuarda() {
        int id = anadido();
        widgets.ponerAltura(id, 5000);
        float d = actividad.getResources().getDisplayMetrics().density;
        assertEquals(Math.round(Widgets.ALTO_MAX * d), zona.getChildAt(0).getLayoutParams().height);
        assertEquals(Widgets.ALTO_MAX, ajustes.getInt("widgetAlto" + id, 0));
    }

    @Test
    public void alReiniciarSigueAhiYSeLimpianLosAbandonados() {
        int id = anadido();
        HostSimulado.asignados.add(999);
        zona.removeAllViews();
        new Widgets(actividad, ajustes, zona).actualizar();
        assertEquals(1, zona.getChildCount());
        assertEquals(Collections.singletonList(id), HostSimulado.asignados);
    }

    @Test
    public void alDesinstalarSuAppDesaparece() {
        int id = anadido();
        HostSimulado.asignados.remove(Integer.valueOf(id)); // Lo hace el sistema.
        widgets.actualizar();
        assertTrue(widgets.ids().isEmpty());
        assertEquals(0, zona.getChildCount());
    }

    @Test
    public void dosDeMediaFilaQuedanLadoALado() {
        int a = anadido();
        int b = anadido();
        assertEquals(2, zona.getChildCount());
        widgets.ponerMedio(a, true);
        assertEquals("Uno solo no arrastra al otro", 2, zona.getChildCount());
        widgets.ponerMedio(b, true);
        assertEquals(1, zona.getChildCount());

        shadowOf(Looper.getMainLooper()).idle();
        ViewGroup fila = (ViewGroup) zona.getChildAt(0);
        View izquierda = fila.getChildAt(0);
        View derecha = fila.getChildAt(1);
        assertTrue(izquierda.getWidth() > 0);
        assertEquals(izquierda.getWidth(), derecha.getWidth(), 1);
        assertTrue(derecha.getLeft() > izquierda.getRight());

        widgets.ponerAltura(b, 200);
        assertEquals(200, ajustes.getInt("widgetAlto" + a, 0));
        widgets.ponerMedio(a, false);
        assertEquals(2, zona.getChildCount());
    }

    @Test
    public void elNuevoOcupaElHuecoYElTerceroBajaDeFila() {
        widgets.ponerMedio(anadido(), true);
        anadido();
        assertEquals(1, zona.getChildCount());
        int tercero = anadido();
        assertEquals(2, zona.getChildCount());
        assertFalse(ajustes.getBoolean("widgetMedio" + tercero, false));
    }

    @Test
    public void quitarLoBorra() {
        int id = anadido();
        widgets.quitar(id);
        assertTrue(widgets.ids().isEmpty());
        assertEquals(0, zona.getChildCount());
        assertFalse(ajustes.contains("widgetAlto" + id));
        assertTrue(HostSimulado.asignados.isEmpty());
    }

    @Test
    public void mantenerPulsadoAbreElMenuPeroDeslizarNo() {
        anadido();
        shadowOf(Looper.getMainLooper()).idle();
        toque(MotionEvent.ACTION_DOWN, 50);
        toque(MotionEvent.ACTION_MOVE, 200);
        shadowOf(Looper.getMainLooper()).idleFor(Duration.ofSeconds(1));
        assertEquals(null, ShadowAlertDialog.getLatestAlertDialog());
        toque(MotionEvent.ACTION_UP, 200);

        toque(MotionEvent.ACTION_DOWN, 50);
        shadowOf(Looper.getMainLooper()).idleFor(Duration.ofSeconds(1));
        assertNotNull(ShadowAlertDialog.getLatestAlertDialog());
    }

    private void toque(int accion, float y) {
        long t = SystemClock.uptimeMillis();
        MotionEvent e = MotionEvent.obtain(t, t, accion, 50, y, 0);
        ((ViewGroup) zona.getChildAt(0)).getChildAt(0).dispatchTouchEvent(e);
        e.recycle();
    }

    /** Lo que hace Android cuando la persona acepta el permiso. */
    private void aceptar(int id) {
        sombra.addBoundWidget(id, info);
        widgets.resultado(Widgets.PEDIR_PERMISO, Activity.RESULT_OK);
    }

    private int anadido() {
        widgets.anadir(info);
        aceptar(HostSimulado.siguiente - 1);
        return widgets.ids().get(widgets.ids().size() - 1);
    }
}
