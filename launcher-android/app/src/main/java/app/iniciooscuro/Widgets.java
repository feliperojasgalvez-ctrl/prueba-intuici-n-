package app.iniciooscuro;

import android.app.Activity;
import android.app.AlertDialog;
import android.appwidget.AppWidgetHost;
import android.appwidget.AppWidgetHostView;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProviderInfo;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.UserHandle;
import android.os.UserManager;
import android.text.TextUtils;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;
import android.widget.SeekBar;
import android.widget.Space;
import android.widget.Toast;

import java.text.Collator;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.Executor;

/** Añade, muestra, ordena y quita los widgets de la pantalla de inicio. */
final class Widgets {
    static final int PEDIR_PERMISO = 1;
    static final int CONFIGURAR_NUEVO = 2;
    static final int RECONFIGURAR = 3;

    static final int ALTO_MIN = 56;
    static final int ALTO_MAX = 480;
    private static final int SEPARACION = 8;
    private static final int ID_HOST = 1;
    private static final int NINGUNO = AppWidgetManager.INVALID_APPWIDGET_ID;

    private final Activity actividad;
    private final SharedPreferences ajustes;
    private final LinearLayout zona;
    private final AppWidgetManager gestor;
    private final AppWidgetHost host;
    private final float densidad;
    /** Widgets en pantalla, en orden. */
    private final Map<Integer, AppWidgetHostView> vistas = new LinkedHashMap<>();

    Widgets(Activity actividad, SharedPreferences ajustes, LinearLayout zona) {
        this.actividad = actividad;
        this.ajustes = ajustes;
        this.zona = zona;
        gestor = AppWidgetManager.getInstance(actividad);
        host = new AppWidgetHost(actividad, ID_HOST) {
            @Override
            protected AppWidgetHostView onCreateView(Context c, int id, AppWidgetProviderInfo i) {
                return new VistaWidget(c);
            }
        };
        densidad = actividad.getResources().getDisplayMetrics().density;
    }

    void escuchar() {
        try {
            host.startListening();
        } catch (RuntimeException e) {
            // Un widget con demasiados datos puede hacer fallar la llamada; el resto de inicio sigue.
        }
    }

    void dejarDeEscuchar() {
        try {
            host.stopListening();
        } catch (RuntimeException e) {
            // Nada que limpiar.
        }
    }

    // ---------- Lista guardada ----------

    /** Ids en orden de aparición. */
    List<Integer> ids() {
        List<Integer> r = new ArrayList<>();
        for (String s : ajustes.getString("widgets", "").split(",")) {
            if (!s.isEmpty()) r.add(Integer.parseInt(s));
        }
        return r;
    }

    private void guardar(List<Integer> ids) {
        ajustes.edit().putString("widgets", TextUtils.join(",", ids)).apply();
    }

    private int pendiente() {
        return ajustes.getInt("widgetPendiente", NINGUNO);
    }

    private void marcarPendiente(int id) {
        ajustes.edit().putInt("widgetPendiente", id).apply();
    }

    /** Olvida los que el sistema ya eliminó (app desinstalada o copia de otro teléfono). */
    private void depurar() {
        List<Integer> vivos = new ArrayList<>();
        for (int id : host.getAppWidgetIds()) vivos.add(id);
        List<Integer> guardados = ids();
        if (guardados.retainAll(vivos)) guardar(guardados);
        for (int id : vivos) {
            // Quedó a medias al añadirlo y nadie lo muestra.
            if (!guardados.contains(id) && id != pendiente()) host.deleteAppWidgetId(id);
        }
    }

    // ---------- Mostrar ----------

    /** Repinta solo si ha cambiado qué widgets se pueden mostrar. */
    void actualizar() {
        depurar();
        if (!visibles().equals(new ArrayList<>(vistas.keySet()))) pintar();
    }

    /** Sin los de apps en actualización o perfiles pausados, que volverán. */
    private List<Integer> visibles() {
        List<Integer> r = new ArrayList<>();
        for (int id : ids()) if (gestor.getAppWidgetInfo(id) != null) r.add(id);
        return r;
    }

    /** Dos widgets de media fila seguidos comparten fila; el resto va en la suya. */
    private List<List<Integer>> filas() {
        List<List<Integer>> r = new ArrayList<>();
        List<Integer> incompleta = null;
        for (int id : visibles()) {
            if (medio(id) && incompleta != null) {
                incompleta.add(id);
                incompleta = null;
                continue;
            }
            List<Integer> fila = new ArrayList<>();
            fila.add(id);
            r.add(fila);
            incompleta = medio(id) ? fila : null;
        }
        return r;
    }

    private List<Integer> filaDe(int id) {
        for (List<Integer> f : filas()) if (f.contains(id)) return f;
        return new ArrayList<>();
    }

    private boolean medio(int id) {
        return ajustes.getBoolean("widgetMedio" + id, false);
    }

    void ponerMedio(int id, boolean medio) {
        ajustes.edit().putBoolean("widgetMedio" + id, medio).apply();
        pintar();
    }

    private void pintar() {
        zona.removeAllViews();
        vistas.clear();
        for (List<Integer> ids : filas()) {
            LinearLayout fila = new LinearLayout(actividad);
            fila.setBaselineAligned(false);
            LinearLayout.LayoutParams pf = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, px(altoFila(ids)));
            pf.bottomMargin = px(SEPARACION);
            zona.addView(fila, pf);
            for (int id : ids) {
                AppWidgetHostView v = crearVista(id, gestor.getAppWidgetInfo(id));
                LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
                        0, ViewGroup.LayoutParams.MATCH_PARENT, 1f);
                if (fila.getChildCount() > 0) p.setMarginStart(px(SEPARACION));
                fila.addView(v, p);
                vistas.put(id, v);
            }
            if (ids.size() == 1 && medio(ids.get(0))) { // Hueco para una futura pareja.
                LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, 1, 1f);
                p.setMarginStart(px(SEPARACION));
                fila.addView(new Space(actividad), p);
            }
        }
    }

    private AppWidgetHostView crearVista(int id, AppWidgetProviderInfo info) {
        AppWidgetHostView v = host.createView(actividad, id, info);
        v.setOnLongClickListener(x -> {
            menu(id, info);
            return true;
        });
        v.addOnLayoutChangeListener((x, l, t, r, b, l0, t0, r0, b0) -> {
            if (r - l != r0 - l0 || b - t != b0 - t0) informarTamano(v, r - l, b - t);
        });
        return v;
    }

    private int altoFila(List<Integer> ids) {
        int alto = ALTO_MIN;
        for (int id : ids) alto = Math.max(alto, alto(id, gestor.getAppWidgetInfo(id)));
        return alto;
    }

    /** El widget elige su diseño según el espacio que le decimos que tiene. */
    @SuppressWarnings("deprecation")
    private void informarTamano(AppWidgetHostView v, int ancho, int alto) {
        int w = Math.round(ancho / densidad);
        int h = Math.round(alto / densidad);
        v.updateAppWidgetSize(null, w, h, w, h);
    }

    private int alto(int id, AppWidgetProviderInfo info) {
        int propio = Math.round(info.minHeight / densidad);
        return limitar(ajustes.getInt("widgetAlto" + id, Math.max(96, propio)));
    }

    private static int limitar(int dp) {
        return Math.max(ALTO_MIN, Math.min(ALTO_MAX, dp));
    }

    private int px(int dp) {
        return Math.round(dp * densidad);
    }

    // ---------- Menú de un widget ----------

    private void menu(int id, AppWidgetProviderInfo info) {
        List<String> opciones = new ArrayList<>();
        List<Runnable> acciones = new ArrayList<>();
        opciones.add("Cambiar altura");
        acciones.add(() -> cambiarAltura(id));
        boolean medio = medio(id);
        opciones.add(medio ? "Ocupar toda la fila" : "Ocupar media fila");
        acciones.add(() -> ponerMedio(id, !medio));
        if (ids().indexOf(id) > 0) {
            opciones.add("Subir");
            acciones.add(() -> {
                List<Integer> l = ids();
                int pos = l.indexOf(id);
                if (pos <= 0) return;
                l.remove(pos);
                l.add(pos - 1, id);
                guardar(l);
                pintar();
            });
        }
        if (info.configure != null && Build.VERSION.SDK_INT >= 28
                && (info.widgetFeatures & AppWidgetProviderInfo.WIDGET_FEATURE_RECONFIGURABLE) != 0) {
            opciones.add("Configurar");
            acciones.add(() -> {
                try {
                    host.startAppWidgetConfigureActivityForResult(actividad, id, 0, RECONFIGURAR, null);
                } catch (RuntimeException e) {
                    avisar("No se pudo abrir la configuración");
                }
            });
        }
        opciones.add("Quitar");
        acciones.add(() -> quitar(id));
        new AlertDialog.Builder(actividad)
                .setTitle(info.loadLabel(actividad.getPackageManager()))
                .setItems(opciones.toArray(new String[0]), (d, n) -> acciones.get(n).run())
                .show();
    }

    private void cambiarAltura(int id) {
        SeekBar barra = new SeekBar(actividad);
        barra.setContentDescription("Altura del widget");
        barra.setMax(ALTO_MAX - ALTO_MIN);
        barra.setProgress(altoFila(filaDe(id)) - ALTO_MIN);
        barra.setPadding(px(24), px(24), px(24), px(24));
        barra.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override public void onProgressChanged(SeekBar b, int n, boolean usuario) {
                ponerAltura(id, ALTO_MIN + n);
            }
            @Override public void onStartTrackingTouch(SeekBar b) { }
            @Override public void onStopTrackingTouch(SeekBar b) { }
        });
        AlertDialog d = new AlertDialog.Builder(actividad)
                .setTitle("Altura")
                .setView(barra)
                .setPositiveButton("Listo", null)
                .create();
        d.getWindow().setGravity(android.view.Gravity.BOTTOM); // Deja ver el widget mientras cambia.
        d.getWindow().setDimAmount(0.2f);
        d.show();
    }

    /** Los dos widgets de una fila comparten altura para que queden alineados. */
    void ponerAltura(int id, int dp) {
        List<Integer> fila = filaDe(id);
        SharedPreferences.Editor e = ajustes.edit();
        for (int otro : fila) e.putInt("widgetAlto" + otro, limitar(dp));
        e.apply();
        AppWidgetHostView v = vistas.get(id);
        if (v == null) return;
        View f = (View) v.getParent();
        f.getLayoutParams().height = px(limitar(dp));
        f.requestLayout();
    }

    void quitar(int id) {
        List<Integer> l = ids();
        l.remove(Integer.valueOf(id));
        guardar(l);
        ajustes.edit().remove("widgetAlto" + id).remove("widgetMedio" + id).apply();
        host.deleteAppWidgetId(id);
        pintar();
    }

    // ---------- Añadir ----------

    /** Primero se elige la app; si ofrece varios widgets, después cuál. */
    void elegir(Executor fondo) {
        fondo.execute(() -> {
            PackageManager pm = actividad.getPackageManager();
            Map<String, List<AppWidgetProviderInfo>> porApp = new TreeMap<>(Collator.getInstance());
            UserManager um = actividad.getSystemService(UserManager.class);
            for (UserHandle u : um.getUserProfiles()) {
                try {
                    for (AppWidgetProviderInfo i : gestor.getInstalledProvidersForProfile(u)) {
                        if ((i.widgetCategory & AppWidgetProviderInfo.WIDGET_CATEGORY_HOME_SCREEN) == 0) {
                            continue;
                        }
                        String app = nombreApp(pm, i.provider.getPackageName(), u);
                        porApp.computeIfAbsent(app, k -> new ArrayList<>()).add(i);
                    }
                } catch (RuntimeException e) {
                    // Perfil bloqueado: se ofrecen los demás.
                }
            }
            actividad.runOnUiThread(() -> {
                if (actividad.isFinishing() || actividad.isDestroyed()) return;
                if (porApp.isEmpty()) {
                    avisar("Ninguna app instalada ofrece widgets");
                    return;
                }
                String[] nombres = porApp.keySet().toArray(new String[0]);
                new AlertDialog.Builder(actividad)
                        .setTitle("Añadir widget")
                        .setItems(nombres, (d, n) -> elegirDeApp(nombres[n], porApp.get(nombres[n])))
                        .show();
            });
        });
    }

    private String nombreApp(PackageManager pm, String paquete, UserHandle u) {
        try {
            CharSequence n = pm.getApplicationLabel(pm.getApplicationInfo(paquete, 0));
            return pm.getUserBadgedLabel(n, u).toString();
        } catch (PackageManager.NameNotFoundException e) {
            return paquete;
        }
    }

    private void elegirDeApp(String app, List<AppWidgetProviderInfo> infos) {
        if (infos.size() == 1) {
            anadir(infos.get(0));
            return;
        }
        String[] nombres = new String[infos.size()];
        for (int i = 0; i < nombres.length; i++) {
            nombres[i] = infos.get(i).loadLabel(actividad.getPackageManager());
        }
        new AlertDialog.Builder(actividad)
                .setTitle(app)
                .setItems(nombres, (d, n) -> anadir(infos.get(n)))
                .show();
    }

    void anadir(AppWidgetProviderInfo info) {
        int id = host.allocateAppWidgetId();
        marcarPendiente(id);
        boolean permitido;
        try {
            permitido = gestor.bindAppWidgetIdIfAllowed(id, info.getProfile(), info.provider, null);
        } catch (RuntimeException e) {
            permitido = false;
        }
        if (permitido) {
            configurarNuevo(id);
            return;
        }
        // Android pregunta una vez si esta app puede mostrar widgets.
        try {
            actividad.startActivityForResult(new Intent(AppWidgetManager.ACTION_APPWIDGET_BIND)
                    .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
                    .putExtra(AppWidgetManager.EXTRA_APPWIDGET_PROVIDER, info.provider)
                    .putExtra(AppWidgetManager.EXTRA_APPWIDGET_PROVIDER_PROFILE, info.getProfile()),
                    PEDIR_PERMISO);
        } catch (RuntimeException e) {
            descartar(id);
        }
    }

    private void configurarNuevo(int id) {
        AppWidgetProviderInfo info = gestor.getAppWidgetInfo(id);
        if (info == null) {
            descartar(id);
            return;
        }
        boolean opcional = Build.VERSION.SDK_INT >= 31 && (info.widgetFeatures
                & AppWidgetProviderInfo.WIDGET_FEATURE_CONFIGURATION_OPTIONAL) != 0;
        if (info.configure == null || opcional) {
            terminar(id);
            return;
        }
        try {
            host.startAppWidgetConfigureActivityForResult(actividad, id, 0, CONFIGURAR_NUEVO, null);
        } catch (RuntimeException e) {
            descartar(id);
        }
    }

    private void terminar(int id) {
        // Si la última fila tiene un hueco, el nuevo lo ocupa.
        List<List<Integer>> filas = filas();
        List<Integer> ultima = filas.isEmpty() ? new ArrayList<>() : filas.get(filas.size() - 1);
        if (ultima.size() == 1 && medio(ultima.get(0))) {
            ajustes.edit().putBoolean("widgetMedio" + id, true).apply();
        }
        List<Integer> l = ids();
        if (!l.contains(id)) l.add(id);
        guardar(l);
        marcarPendiente(NINGUNO);
        pintar();
    }

    private void descartar(int id) {
        host.deleteAppWidgetId(id);
        marcarPendiente(NINGUNO);
        avisar("No se pudo añadir el widget");
    }

    /** El id se guarda en ajustes porque Android puede cerrar inicio mientras se configura. */
    void resultado(int peticion, int resultado) {
        int id = pendiente();
        if (id == NINGUNO || (peticion != PEDIR_PERMISO && peticion != CONFIGURAR_NUEVO)) return;
        if (resultado != Activity.RESULT_OK) {
            host.deleteAppWidgetId(id); // La persona canceló: no hace falta aviso.
            marcarPendiente(NINGUNO);
        } else if (peticion == PEDIR_PERMISO) {
            configurarNuevo(id);
        } else {
            terminar(id);
        }
    }

    private void avisar(String s) {
        Toast.makeText(actividad, s, Toast.LENGTH_SHORT).show();
    }
}
