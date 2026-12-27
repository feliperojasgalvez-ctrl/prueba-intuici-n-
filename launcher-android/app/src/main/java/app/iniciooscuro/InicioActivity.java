package app.iniciooscuro;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ContentUris;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.LauncherActivityInfo;
import android.content.pm.LauncherApps;
import android.content.pm.ResolveInfo;
import android.graphics.Color;
import android.graphics.ColorMatrix;
import android.graphics.ColorMatrixColorFilter;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.content.res.ColorStateList;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.Process;
import android.os.UserHandle;
import android.os.UserManager;
import android.provider.AlarmClock;
import android.provider.CalendarContract;
import android.provider.MediaStore;
import android.provider.Settings;
import android.text.Editable;
import android.text.InputType;
import android.text.SpannableString;
import android.text.TextUtils;
import android.text.TextWatcher;
import android.text.format.DateFormat;
import android.text.style.ForegroundColorSpan;
import android.view.GestureDetector;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.AbsListView;
import android.widget.BaseAdapter;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ListView;
import android.widget.ScrollView;
import android.widget.TextClock;
import android.widget.TextView;
import android.widget.Toast;

import java.text.Collator;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.Consumer;

/** Pantalla de inicio: reloj, widgets, favoritas y carpetas; al deslizar hacia arriba, todas las apps. */
public class InicioActivity extends Activity {

    private static final int MAX_FAVORITAS = 6;
    private static final int TEXTO = 0xFFE8E6E1;
    private static final int TENUE = 0xFF8A8883;
    /** Gris más claro, legible sobre una foto. */
    private static final int TENUE_SOBRE_FOTO = 0xFFD6D4CF;
    private static final String[] NOMBRES_FONDO = {
            "Negro puro", "Fondo del teléfono, oscurecido", "Fondo del teléfono, original"};
    private static final int[] VELOS = {Color.BLACK, 0x80000000, Color.TRANSPARENT};
    private static final String[] NOMBRES_ACENTO = {"Ámbar", "Menta", "Cielo", "Coral", "Blanco"};
    private static final int[] ACENTOS = {0xFFF2A65A, 0xFF7FD1AE, 0xFF8AB8F0, 0xFFF08A80, TEXTO};

    private final Handler principal = new Handler(Looper.getMainLooper());
    private final ExecutorService fondo = Executors.newSingleThreadExecutor();
    private final List<App> apps = new ArrayList<>();
    private final List<Object> filtradas = new ArrayList<>();
    private final ColorMatrixColorFilter gris;

    private SharedPreferences ajustes;
    private LauncherApps launcherApps;
    private GestureDetector gestos;

    private FrameLayout raiz;
    private LinearLayout inicio;
    private LinearLayout cajon;
    private LinearLayout favoritas;
    private TextClock hora;
    private TextClock fecha;
    private Widgets widgets;
    private Carpetas carpetas;
    private AlertDialog carpetaAbierta;
    private TextView todas;
    private EditText buscador;
    private TextView vacio;
    private ListView lista;
    private final Adaptador adaptador = new Adaptador(filtradas);
    private boolean cajonAbierto;
    private boolean listaArribaAlTocar;
    private boolean widgetDesplazable;

    public InicioActivity() {
        ColorMatrix m = new ColorMatrix();
        m.setSaturation(0f);
        gris = new ColorMatrixColorFilter(m);
    }

    private final LauncherApps.Callback cambios = new LauncherApps.Callback() {
        @Override public void onPackageRemoved(String p, UserHandle u) { cargarApps(); }
        @Override public void onPackageAdded(String p, UserHandle u) { cargarApps(); }
        @Override public void onPackageChanged(String p, UserHandle u) { cargarApps(); }
        @Override public void onPackagesAvailable(String[] p, UserHandle u, boolean r) { cargarApps(); }
        @Override public void onPackagesUnavailable(String[] p, UserHandle u, boolean r) { cargarApps(); }
    };

    // ---------- Ciclo de vida ----------

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        ajustes = getSharedPreferences("ajustes", MODE_PRIVATE);
        carpetas = new Carpetas(ajustes);
        launcherApps = getSystemService(LauncherApps.class);

        raiz = new FrameLayout(this);
        inicio = crearInicio();
        cajon = crearCajon();
        raiz.addView(inicio, llenar());
        raiz.addView(cajon, llenar());
        cajon.setVisibility(View.GONE);
        setContentView(raiz);

        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
        } else {
            raiz.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
        raiz.setOnApplyWindowInsetsListener((v, in) -> {
            aplicarMargenes(v, in);
            return in;
        });

        gestos = new GestureDetector(this, new Deslizar());
        aplicarAcento();
        aplicarFondo();
        launcherApps.registerCallback(cambios, principal);
        cargarApps();
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        cerrarCarpeta();
        cerrarCajon(); // El botón o gesto de inicio vuelve siempre al reloj.
    }

    @Override
    protected void onStart() {
        super.onStart();
        widgets.escuchar();
        widgets.actualizar();
    }

    @Override
    protected void onActivityResult(int peticion, int resultado, Intent datos) {
        super.onActivityResult(peticion, resultado, datos);
        widgets.resultado(peticion, resultado);
    }

    @Override
    protected void onStop() {
        super.onStop();
        widgets.dejarDeEscuchar();
        cerrarCarpeta();
        cerrarCajon();
    }

    @Override
    protected void onDestroy() {
        launcherApps.unregisterCallback(cambios);
        fondo.shutdownNow();
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        cerrarCajon(); // En la pantalla de inicio, "atrás" no sale a ningún sitio.
    }

    @SuppressWarnings("deprecation")
    private void aplicarMargenes(View v, WindowInsets in) {
        if (Build.VERSION.SDK_INT >= 30) {
            android.graphics.Insets m = in.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(m.left, m.top, m.right, m.bottom);
        } else {
            v.setPadding(in.getSystemWindowInsetLeft(), in.getSystemWindowInsetTop(),
                    in.getSystemWindowInsetRight(), in.getSystemWindowInsetBottom());
        }
    }

    // ---------- Construcción de las pantallas ----------

    private LinearLayout crearInicio() {
        LinearLayout c = columna();
        c.setPadding(dp(20), dp(56), dp(20), dp(12));
        c.setOnLongClickListener(v -> {
            mostrarAjustes();
            return true;
        });

        hora = new TextClock(this);
        hora.setFormat24Hour("HH:mm");
        hora.setFormat12Hour("h:mm");
        hora.setTextSize(84);
        hora.setTypeface(Typeface.create("sans-serif-thin", Typeface.NORMAL));
        hora.setIncludeFontPadding(false);
        hora.setPadding(dp(12), 0, dp(12), 0);
        hora.setOnClickListener(v -> abrir(new Intent(AlarmClock.ACTION_SHOW_ALARMS)));
        c.addView(hora, ajustado());

        fecha = new TextClock(this);
        String patron = DateFormat.getBestDateTimePattern(Locale.getDefault(), "EEEEdMMMM");
        fecha.setFormat24Hour(patron);
        fecha.setFormat12Hour(patron);
        fecha.setTextSize(18);
        fecha.setTextColor(TENUE);
        fecha.setPadding(dp(12), dp(10), dp(12), dp(10));
        fecha.setOnClickListener(v -> abrir(new Intent(Intent.ACTION_VIEW, ContentUris.withAppendedId(
                CalendarContract.CONTENT_URI.buildUpon().appendPath("time").build(),
                System.currentTimeMillis()))));
        c.addView(fecha, ajustado());

        LinearLayout zona = columna();
        zona.setOnLongClickListener(v -> {
            mostrarAjustes();
            return true;
        });
        ScrollView desplazable = new ScrollView(this);
        desplazable.setFillViewport(true);
        desplazable.setVerticalScrollBarEnabled(false);
        desplazable.addView(zona, ancho());
        LinearLayout.LayoutParams pz = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f);
        pz.topMargin = dp(12);
        pz.bottomMargin = dp(12);
        c.addView(desplazable, pz);
        widgets = new Widgets(this, ajustes, zona);

        favoritas = columna();
        c.addView(favoritas, ancho());

        todas = texto("Todas las apps", 14, TENUE);
        todas.setPadding(dp(12), dp(16), dp(12), dp(16));
        todas.setBackground(pulsacion());
        todas.setOnClickListener(v -> abrirCajon());
        LinearLayout.LayoutParams p = ajustado();
        p.topMargin = dp(24);
        c.addView(todas, p);
        return c;
    }

    private LinearLayout crearCajon() {
        LinearLayout c = columna();
        c.setClickable(true);
        c.setPadding(dp(20), dp(16), dp(20), 0);

        buscador = new EditText(this);
        buscador.setHint("Buscar app");
        buscador.setHintTextColor(TENUE);
        buscador.setTextColor(TEXTO);
        buscador.setTextSize(20);
        buscador.setSingleLine(true);
        buscador.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        buscador.setImeOptions(EditorInfo.IME_ACTION_GO | EditorInfo.IME_FLAG_NO_EXTRACT_UI);
        buscador.setBackground(null);
        buscador.setPadding(dp(12), dp(14), dp(12), dp(14));
        buscador.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int a, int b, int n) { }
            @Override public void onTextChanged(CharSequence s, int a, int b, int n) { }
            @Override public void afterTextChanged(Editable s) {
                filtrar();
                lista.setSelection(0);
            }
        });
        buscador.setOnEditorActionListener((v, accion, ev) -> {
            if (!filtradas.isEmpty() && buscador.length() > 0) abrirElemento(filtradas.get(0));
            return true;
        });
        c.addView(buscador, ancho());

        vacio = texto("Ninguna app coincide", 16, TENUE);
        vacio.setPadding(dp(12), dp(24), dp(12), dp(24));
        vacio.setVisibility(View.GONE);
        c.addView(vacio, ancho());

        lista = new ListView(this);
        lista.setDivider(null);
        lista.setVerticalScrollBarEnabled(false);
        lista.setSelector(pulsacion());
        lista.setAdapter(adaptador);
        lista.setOnItemClickListener((l, v, pos, id) -> abrirElemento(filtradas.get(pos)));
        lista.setOnItemLongClickListener((l, v, pos, id) -> {
            Object e = filtradas.get(pos);
            if (e instanceof App) menuApp((App) e, null, true);
            else menuCarpeta((String) e, true);
            return true;
        });
        c.addView(lista, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        return c;
    }

    // ---------- Apps ----------

    private void cargarApps() {
        if (fondo.isShutdown()) return;
        fondo.execute(() -> {
            UserManager um = getSystemService(UserManager.class);
            List<App> nuevas = new ArrayList<>();
            for (UserHandle u : launcherApps.getProfiles()) {
                try {
                    long serie = um.getSerialNumberForUser(u);
                    for (LauncherActivityInfo i : launcherApps.getActivityList(null, u)) {
                        if (!i.getComponentName().getPackageName().equals(getPackageName())) {
                            nuevas.add(new App(i, serie));
                        }
                    }
                } catch (SecurityException | IllegalStateException e) {
                    // Perfil bloqueado o no accesible: se muestran los demás.
                }
            }
            Collator orden = Collator.getInstance();
            nuevas.sort((a, b) -> orden.compare(a.nombre, b.nombre));
            principal.post(() -> {
                if (isDestroyed()) return;
                apps.clear();
                apps.addAll(nuevas);
                if (!ajustes.contains("favoritas") && !apps.isEmpty()) guardarFavoritas(sugeridas());
                filtrar();
                pintarFavoritas();
                widgets.actualizar();
            });
        });
    }

    private void filtrar() {
        String q = App.normalizar(buscador.getText().toString());
        filtradas.clear();
        List<String> enLista = new ArrayList<>(carpetas.enLista());
        Collator orden = Collator.getInstance();
        enLista.sort((x, y) -> orden.compare(carpetas.nombre(x), carpetas.nombre(y)));
        if (q.isEmpty()) {
            // Carpetas arriba; debajo, las apps que no están en ninguna de ellas.
            Set<String> guardadas = new HashSet<>();
            for (String c : enLista) guardadas.addAll(carpetas.apps(c));
            filtradas.addAll(enLista);
            for (App a : apps) if (!guardadas.contains(a.clave)) filtradas.add(a);
        } else {
            // Al buscar salen todas, también las guardadas en carpetas: primero las que empiezan así.
            for (App a : apps) if (a.nombreBusqueda.startsWith(q)) filtradas.add(a);
            for (App a : apps) {
                if (!a.nombreBusqueda.startsWith(q) && a.nombreBusqueda.contains(q)) filtradas.add(a);
            }
            for (String c : enLista) {
                if (App.normalizar(carpetas.nombre(c)).contains(q)) filtradas.add(c);
            }
        }
        vacio.setVisibility(filtradas.isEmpty() && !q.isEmpty() ? View.VISIBLE : View.GONE);
        adaptador.notifyDataSetChanged();
    }

    /** Un elemento de la lista es una App o la clave de una carpeta. */
    private void abrirElemento(Object e) {
        if (e instanceof App) abrirApp((App) e);
        else abrirCarpeta((String) e);
    }

    private void abrirApp(App a) {
        try {
            launcherApps.startMainActivity(a.componente, a.usuario, null, null);
        } catch (RuntimeException e) {
            avisar("No se pudo abrir " + a.nombre);
        }
    }

    private void abrir(Intent i) {
        try {
            startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (RuntimeException e) {
            avisar("No hay ninguna app para esto");
        }
    }

    // ---------- Favoritas ----------

    private List<String> clavesFavoritas() {
        String s = ajustes.getString("favoritas", "");
        return s.isEmpty() ? new ArrayList<>() : new ArrayList<>(Arrays.asList(s.split("\n")));
    }

    private void guardarFavoritas(List<String> claves) {
        ajustes.edit().putString("favoritas", TextUtils.join("\n", claves)).apply();
    }

    private App buscarApp(String clave) {
        for (App a : apps) if (a.clave.equals(clave)) return a;
        return null;
    }

    /** Primera vez: teléfono, mensajes, cámara y navegador predeterminados. */
    private List<String> sugeridas() {
        Intent[] intenciones = {
                new Intent(Intent.ACTION_DIAL),
                new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:")),
                new Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA),
                new Intent(Intent.ACTION_VIEW, Uri.parse("https://example.com"))
                        .addCategory(Intent.CATEGORY_BROWSABLE),
        };
        List<String> r = new ArrayList<>();
        for (Intent i : intenciones) {
            ResolveInfo ri = getPackageManager().resolveActivity(i, 0);
            if (ri == null) continue;
            for (App a : apps) {
                if (a.usuario.equals(Process.myUserHandle())
                        && a.componente.getPackageName().equals(ri.activityInfo.packageName)) {
                    if (!r.contains(a.clave)) r.add(a.clave);
                    break;
                }
            }
        }
        return r;
    }

    private void pintarFavoritas() {
        favoritas.removeAllViews();
        for (String clave : clavesFavoritas()) {
            if (!existe(clave)) continue; // Desinstalada o en un perfil pausado.
            TextView t = filaApp(26);
            if (Carpetas.es(clave)) {
                rellenarCarpeta(t, clave, 28);
                t.setOnClickListener(v -> abrirCarpeta(clave));
                t.setOnLongClickListener(v -> {
                    menuCarpeta(clave, false);
                    return true;
                });
            } else {
                App a = buscarApp(clave);
                rellenar(t, a, 28);
                t.setOnClickListener(v -> abrirApp(a));
                t.setOnLongClickListener(v -> {
                    menuApp(a, null, false);
                    return true;
                });
            }
            sombrear(t);
            t.setBackground(pulsacion());
            favoritas.addView(t, ancho());
        }
        if (favoritas.getChildCount() == 0) {
            TextView t = texto("Mantén pulsada una app en la lista para traerla aquí", 16, tenue());
            t.setPadding(dp(12), dp(12), dp(12), dp(12));
            sombrear(t);
            favoritas.addView(t, ancho());
        }
    }

    /** Una carpeta siempre cuenta; una app, solo si sigue instalada. */
    private boolean existe(String clave) {
        return Carpetas.es(clave) || buscarApp(clave) != null;
    }

    private void actualizarFavoritas(List<String> claves) {
        guardarFavoritas(claves);
        refrescar();
    }

    private void refrescar() {
        pintarFavoritas();
        filtrar();
    }

    /** Si no queda sitio, avisa y devuelve false. */
    private boolean cabeEnInicio(List<String> claves) {
        claves.removeIf(c -> !existe(c)); // Limpia las ya desinstaladas.
        if (claves.size() < MAX_FAVORITAS) return true;
        avisar("Caben " + MAX_FAVORITAS + " apps o carpetas en inicio. Quita una primero.");
        return false;
    }

    private void subir(String clave) {
        List<String> claves = clavesFavoritas();
        int pos = claves.indexOf(clave);
        if (pos <= 0) return;
        claves.remove(pos);
        claves.add(pos - 1, clave);
        actualizarFavoritas(claves);
    }

    // ---------- Carpetas ----------

    /** Apps instaladas de la carpeta, en orden alfabético. */
    private List<App> appsDe(String carpeta) {
        Set<String> claves = carpetas.apps(carpeta);
        List<App> r = new ArrayList<>();
        for (App a : apps) if (claves.contains(a.clave)) r.add(a);
        return r;
    }

    private void abrirCarpeta(String carpeta) {
        List<App> contenido = appsDe(carpeta);
        AlertDialog.Builder b = new AlertDialog.Builder(this)
                .setTitle(carpetas.nombre(carpeta))
                .setNeutralButton("Elegir apps", (d, n) -> editarCarpeta(carpeta));
        if (contenido.isEmpty()) {
            b.setMessage("La carpeta está vacía");
        } else {
            b.setAdapter(new Adaptador(contenido), (d, n) -> abrirApp(contenido.get(n)));
        }
        cerrarCarpeta();
        carpetaAbierta = b.create();
        carpetaAbierta.show();
        if (!contenido.isEmpty()) {
            carpetaAbierta.getListView().setOnItemLongClickListener((l, v, pos, id) -> {
                cerrarCarpeta();
                menuApp(contenido.get(pos), carpeta, false);
                return true;
            });
        }
    }

    private void cerrarCarpeta() {
        if (carpetaAbierta != null) carpetaAbierta.dismiss();
        carpetaAbierta = null;
    }

    private void menuCarpeta(String carpeta, boolean desdeLista) {
        List<String> claves = clavesFavoritas();
        boolean enInicio = claves.contains(carpeta);
        boolean enLista = carpetas.enLista().contains(carpeta);
        List<String> opciones = new ArrayList<>();
        List<Runnable> acciones = new ArrayList<>();
        opciones.add("Elegir apps");
        acciones.add(() -> editarCarpeta(carpeta));
        opciones.add("Cambiar nombre");
        acciones.add(() -> pedirNombre("Cambiar nombre", carpetas.nombre(carpeta), nombre -> {
            carpetas.renombrar(carpeta, nombre);
            refrescar();
        }));
        if (!desdeLista && claves.indexOf(carpeta) > 0) {
            opciones.add("Subir");
            acciones.add(() -> subir(carpeta));
        }
        // Siempre queda en algún sitio: para quitarla de los dos está "Eliminar carpeta".
        if (!enInicio) {
            opciones.add("Mostrar también en inicio");
            acciones.add(() -> {
                if (!cabeEnInicio(claves)) return;
                claves.add(carpeta);
                actualizarFavoritas(claves);
                avisar(carpetas.nombre(carpeta) + " está en inicio");
            });
        } else if (enLista) {
            opciones.add("Quitar de inicio");
            acciones.add(() -> {
                claves.remove(carpeta);
                actualizarFavoritas(claves);
            });
        }
        if (!enLista) {
            opciones.add("Mostrar también en Todas las apps");
            acciones.add(() -> {
                carpetas.ponerEnLista(carpeta, true);
                refrescar();
                avisar(carpetas.nombre(carpeta) + " está en Todas las apps");
            });
        } else if (enInicio) {
            opciones.add("Quitar de Todas las apps");
            acciones.add(() -> {
                carpetas.ponerEnLista(carpeta, false);
                refrescar();
            });
        }
        opciones.add("Eliminar carpeta");
        acciones.add(() -> new AlertDialog.Builder(this)
                .setTitle("¿Eliminar «" + carpetas.nombre(carpeta) + "»?")
                .setMessage((enInicio && enLista ? "Se quita de inicio y de Todas las apps. " : "")
                        + "Sus apps no se desinstalan: siguen en Todas las apps.")
                .setNegativeButton("Cancelar", null)
                .setPositiveButton("Eliminar", (d, n) -> {
                    List<String> actuales = clavesFavoritas();
                    actuales.remove(carpeta);
                    carpetas.borrar(carpeta);
                    actualizarFavoritas(actuales);
                })
                .show());
        dialogo(carpetas.nombre(carpeta), opciones, acciones);
    }

    private void nuevaCarpeta() {
        dialogo("Nueva carpeta", Arrays.asList("En inicio", "En Todas las apps"), Arrays.asList(
                () -> {
                    if (cabeEnInicio(clavesFavoritas())) nuevaCarpeta(false);
                },
                () -> nuevaCarpeta(true)));
    }

    private void nuevaCarpeta(boolean enLista) {
        pedirNombre("Nueva carpeta", "", nombre -> elegirApps(nombre, new LinkedHashSet<>(), elegidas -> {
            if (elegidas.isEmpty()) {
                avisar("Elige al menos una app para crear la carpeta");
                return;
            }
            if (enLista) {
                carpetas.ponerEnLista(carpetas.crear(nombre, elegidas), true);
                refrescar();
                avisar("La carpeta está en Todas las apps");
                return;
            }
            List<String> claves = clavesFavoritas();
            claves.removeAll(elegidas); // Pasan de inicio a la carpeta.
            if (!cabeEnInicio(claves)) return;
            claves.add(carpetas.crear(nombre, elegidas));
            actualizarFavoritas(claves);
        }));
    }

    private void editarCarpeta(String carpeta) {
        Set<String> antes = carpetas.apps(carpeta);
        elegirApps(carpetas.nombre(carpeta), antes, elegidas -> {
            Set<String> nuevas = new LinkedHashSet<>(elegidas);
            nuevas.removeAll(antes);
            guardarEnCarpeta(carpeta, elegidas, nuevas);
        });
    }

    /** Las nuevas dejan de estar sueltas en inicio solo si la carpeta también está allí. */
    private void guardarEnCarpeta(String carpeta, Set<String> todasSusApps, Set<String> nuevas) {
        carpetas.guardarApps(carpeta, todasSusApps);
        List<String> claves = clavesFavoritas();
        if (claves.contains(carpeta)) claves.removeAll(nuevas);
        actualizarFavoritas(claves);
    }

    /** Lleva la app a una carpeta existente o a una nueva, creada donde se abrió el menú. */
    private void moverACarpeta(App a, boolean desdeLista) {
        List<String> opciones = new ArrayList<>();
        List<Runnable> acciones = new ArrayList<>();
        Set<String> enLista = carpetas.enLista();
        Set<String> destinos = new LinkedHashSet<>();
        if (desdeLista) destinos.addAll(enLista);
        for (String c : clavesFavoritas()) if (Carpetas.es(c)) destinos.add(c);
        for (String clave : destinos) {
            if (carpetas.apps(clave).contains(a.clave)) continue;
            String nombre = carpetas.nombre(clave);
            opciones.add(desdeLista && !enLista.contains(clave) ? nombre + " (en inicio)" : nombre);
            acciones.add(() -> {
                Set<String> dentro = carpetas.apps(clave);
                dentro.add(a.clave);
                guardarEnCarpeta(clave, dentro, Collections.singleton(a.clave));
                avisar(a.nombre + " está en " + nombre);
            });
        }
        opciones.add("Nueva carpeta…");
        acciones.add(() -> pedirNombre("Nueva carpeta", "", nombre -> {
            Set<String> dentro = Collections.singleton(a.clave);
            if (desdeLista) {
                carpetas.ponerEnLista(carpetas.crear(nombre, dentro), true);
                refrescar();
                return;
            }
            List<String> claves = clavesFavoritas();
            int pos = claves.indexOf(a.clave);
            if (pos < 0) return;
            claves.set(pos, carpetas.crear(nombre, dentro)); // Ocupa su puesto.
            actualizarFavoritas(claves);
        }));
        dialogo("Mover a carpeta", opciones, acciones);
    }

    private void pedirNombre(String titulo, String actual, Consumer<String> alAceptar) {
        EditText campo = new EditText(this);
        campo.setSingleLine(true);
        campo.setHint("Nombre de la carpeta");
        campo.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
        campo.setText(actual);
        campo.selectAll();
        FrameLayout marco = new FrameLayout(this);
        marco.setPadding(dp(20), dp(12), dp(20), 0);
        marco.addView(campo);
        AlertDialog d = new AlertDialog.Builder(this)
                .setTitle(titulo)
                .setView(marco)
                .setNegativeButton("Cancelar", null)
                .setPositiveButton("Aceptar", (x, n) -> alAceptar.accept(campo.getText().toString()))
                .create();
        d.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_VISIBLE);
        d.show();
        campo.requestFocus();
    }

    private void elegirApps(String titulo, Set<String> marcadas, Consumer<Set<String>> alAceptar) {
        List<App> todasApps = new ArrayList<>(apps); // La lista puede cambiar con el diálogo abierto.
        String[] nombres = new String[todasApps.size()];
        boolean[] estado = new boolean[nombres.length];
        for (int i = 0; i < nombres.length; i++) {
            nombres[i] = todasApps.get(i).nombre;
            estado[i] = marcadas.contains(todasApps.get(i).clave);
        }
        new AlertDialog.Builder(this)
                .setTitle(titulo.trim().isEmpty() ? "Carpeta" : titulo.trim())
                .setMultiChoiceItems(nombres, estado, (d, n, si) -> estado[n] = si)
                .setNegativeButton("Cancelar", null)
                .setPositiveButton("Listo", (d, n) -> {
                    // Parte de las anteriores para no perder las de un perfil pausado.
                    Set<String> r = new LinkedHashSet<>(marcadas);
                    for (int i = 0; i < estado.length; i++) {
                        if (estado[i]) r.add(todasApps.get(i).clave);
                        else r.remove(todasApps.get(i).clave);
                    }
                    alAceptar.accept(r);
                })
                .show();
    }

    // ---------- Menú de una app ----------

    /**
     * @param carpeta la carpeta desde la que se abrió el menú, o null
     * @param desdeLista si se abrió desde Todas las apps
     */
    private void menuApp(App a, String carpeta, boolean desdeLista) {
        List<String> claves = clavesFavoritas();
        int pos = claves.indexOf(a.clave);
        List<String> opciones = new ArrayList<>();
        List<Runnable> acciones = new ArrayList<>();
        if (carpeta != null) {
            opciones.add("Quitar de la carpeta");
            acciones.add(() -> {
                Set<String> dentro = carpetas.apps(carpeta);
                dentro.remove(a.clave);
                carpetas.guardarApps(carpeta, dentro);
                refrescar();
            });
        }
        if (pos >= 0) {
            if (pos > 0 && carpeta == null && !desdeLista) {
                opciones.add("Subir");
                acciones.add(() -> subir(a.clave));
            }
            opciones.add("Quitar de inicio");
            acciones.add(() -> {
                claves.remove(a.clave);
                actualizarFavoritas(claves);
            });
        } else {
            opciones.add("Añadir a inicio");
            acciones.add(() -> {
                if (!cabeEnInicio(claves)) return;
                claves.add(a.clave);
                actualizarFavoritas(claves);
                avisar(a.nombre + " está en inicio");
            });
        }
        if (carpeta == null) {
            opciones.add("Mover a carpeta");
            acciones.add(() -> moverACarpeta(a, desdeLista));
        }
        opciones.add("Información de la app");
        acciones.add(() -> {
            try {
                launcherApps.startAppDetailsActivity(a.componente, a.usuario, null, null);
            } catch (RuntimeException e) {
                avisar("No se pudo abrir la información");
            }
        });
        opciones.add("Desinstalar");
        acciones.add(() -> abrir(new Intent(Intent.ACTION_DELETE,
                Uri.fromParts("package", a.componente.getPackageName(), null))
                .putExtra(Intent.EXTRA_USER, a.usuario)));
        dialogo(a.nombre, opciones, acciones);
    }

    // ---------- Ajustes ----------

    private void mostrarAjustes() {
        boolean iconos = ajustes.getBoolean("iconos", false);
        List<String> opciones = new ArrayList<>();
        List<Runnable> acciones = new ArrayList<>();
        opciones.add("Añadir widget");
        acciones.add(() -> widgets.elegir(fondo));
        opciones.add("Nueva carpeta");
        acciones.add(this::nuevaCarpeta);
        opciones.add("Estilo del fondo");
        acciones.add(this::elegirFondo);
        opciones.add("Cambiar la imagen de fondo");
        acciones.add(this::cambiarImagen);
        opciones.add("Color de acento");
        acciones.add(this::elegirAcento);
        opciones.add(iconos ? "Ocultar íconos" : "Mostrar íconos en gris");
        acciones.add(() -> {
            ajustes.edit().putBoolean("iconos", !iconos).apply();
            pintarFavoritas();
            adaptador.notifyDataSetChanged();
        });
        opciones.add("Elegir pantalla de inicio predeterminada");
        acciones.add(() -> {
            Intent i = new Intent(Settings.ACTION_HOME_SETTINGS);
            try {
                startActivity(i);
            } catch (RuntimeException e) {
                abrir(new Intent(Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS));
            }
        });
        opciones.add("Ajustes del teléfono");
        acciones.add(() -> abrir(new Intent(Settings.ACTION_SETTINGS)));
        dialogo("Inicio oscuro", opciones, acciones);
    }

    private void elegirFondo() {
        new AlertDialog.Builder(this)
                .setTitle("Estilo del fondo")
                .setSingleChoiceItems(NOMBRES_FONDO, indiceFondo(), (d, n) -> {
                    guardarFondo(n);
                    d.dismiss();
                })
                .show();
    }

    private void cambiarImagen() {
        if (indiceFondo() == 0) guardarFondo(1); // En negro puro no se vería la imagen elegida.
        abrir(Intent.createChooser(new Intent(Intent.ACTION_SET_WALLPAPER), "Elegir fondo con"));
    }

    private void guardarFondo(int n) {
        ajustes.edit().putInt("fondo", n).apply();
        aplicarFondo();
        pintarFavoritas();
    }

    private int indiceFondo() {
        return Math.max(0, Math.min(VELOS.length - 1, ajustes.getInt("fondo", 0)));
    }

    /** La ventana siempre deja ver el fondo del teléfono; aquí se decide cuánto se tapa. */
    private void aplicarFondo() {
        raiz.setBackgroundColor(VELOS[indiceFondo()]);
        cajon.setBackgroundColor(indiceFondo() == 0 ? Color.BLACK : 0xB3000000);
        fecha.setTextColor(tenue());
        todas.setTextColor(tenue());
        sombrear(hora);
        sombrear(fecha);
        sombrear(todas);
    }

    private int tenue() {
        return indiceFondo() == 0 ? TENUE : TENUE_SOBRE_FOTO;
    }

    private void sombrear(TextView t) {
        if (indiceFondo() == 0) t.setShadowLayer(0, 0, 0, 0);
        else t.setShadowLayer(dp(6), 0, dp(1), 0xB3000000);
    }

    private void elegirAcento() {
        new AlertDialog.Builder(this)
                .setTitle("Color de acento")
                .setSingleChoiceItems(NOMBRES_ACENTO, indiceAcento(), (d, n) -> {
                    ajustes.edit().putInt("acento", n).apply();
                    aplicarAcento();
                    d.dismiss();
                })
                .show();
    }

    private int indiceAcento() {
        return Math.max(0, Math.min(ACENTOS.length - 1, ajustes.getInt("acento", 0)));
    }

    private void aplicarAcento() {
        hora.setTextColor(ACENTOS[indiceAcento()]);
    }

    private void dialogo(String titulo, List<String> opciones, List<Runnable> acciones) {
        new AlertDialog.Builder(this)
                .setTitle(titulo)
                .setItems(opciones.toArray(new String[0]), (d, n) -> acciones.get(n).run())
                .show();
    }

    // ---------- Cajón y gestos ----------

    private void abrirCajon() {
        if (cajonAbierto) return;
        cajonAbierto = true;
        lista.setSelection(0);
        cajon.animate().cancel();
        cajon.setVisibility(View.VISIBLE);
        cajon.setAlpha(0f);
        cajon.setTranslationY(dp(48));
        cajon.animate().alpha(1f).translationY(0f).setDuration(180).withEndAction(null);
        inicio.animate().alpha(0f).setDuration(120); // El cajón puede ser translúcido.
        inicio.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
    }

    private void cerrarCajon() {
        if (!cajonAbierto) return;
        cajonAbierto = false;
        getSystemService(InputMethodManager.class).hideSoftInputFromWindow(cajon.getWindowToken(), 0);
        buscador.setText("");
        buscador.clearFocus();
        inicio.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_AUTO);
        cajon.animate().cancel();
        inicio.animate().alpha(1f).setDuration(140);
        cajon.animate().alpha(0f).translationY(dp(48)).setDuration(140)
                .withEndAction(() -> {
                    if (!cajonAbierto) cajon.setVisibility(View.GONE);
                });
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent e) {
        if (e.getActionMasked() == MotionEvent.ACTION_DOWN) {
            listaArribaAlTocar = !lista.canScrollVertically(-1);
            widgetDesplazable = !cajonAbierto && puedeBajar(inicio, e.getRawX(), e.getRawY());
        }
        if (gestos.onTouchEvent(e)) {
            // Era un deslizamiento: que no cuente además como toque sobre una app.
            e.setAction(MotionEvent.ACTION_CANCEL);
        }
        return super.dispatchTouchEvent(e);
    }

    /** Si lo que hay bajo el dedo aún puede desplazarse, el gesto es suyo y no abre la lista. */
    private static boolean puedeBajar(View v, float x, float y) {
        if (v.getVisibility() != View.VISIBLE) return false;
        int[] p = new int[2];
        v.getLocationOnScreen(p);
        if (x < p[0] || y < p[1] || x >= p[0] + v.getWidth() || y >= p[1] + v.getHeight()) return false;
        if (v.canScrollVertically(1) && (v instanceof ScrollView || v instanceof AbsListView)) return true;
        if (v instanceof ViewGroup) {
            ViewGroup g = (ViewGroup) v;
            for (int i = 0; i < g.getChildCount(); i++) {
                if (puedeBajar(g.getChildAt(i), x, y)) return true;
            }
        }
        return false;
    }

    private final class Deslizar extends GestureDetector.SimpleOnGestureListener {
        @Override
        public boolean onFling(MotionEvent a, MotionEvent b, float vx, float vy) {
            if (a == null || b == null) return false;
            float dy = b.getY() - a.getY();
            if (Math.abs(dy) < dp(60) || Math.abs(dy) < Math.abs(b.getX() - a.getX())) return false;
            if (!cajonAbierto && dy < 0 && !widgetDesplazable) {
                abrirCajon();
                return true;
            }
            if (cajonAbierto && dy > 0 && listaArribaAlTocar) {
                cerrarCajon();
                return true;
            }
            return false;
        }
    }

    // ---------- Piezas visuales ----------

    private final class Adaptador extends BaseAdapter {
        private final List<?> contenido;
        Adaptador(List<?> contenido) { this.contenido = contenido; }
        @Override public int getCount() { return contenido.size(); }
        @Override public Object getItem(int n) { return contenido.get(n); }
        @Override public long getItemId(int n) { return n; }
        @Override public View getView(int n, View v, ViewGroup padre) {
            TextView t = v instanceof TextView ? (TextView) v : filaApp(20);
            Object e = contenido.get(n);
            if (e instanceof App) rellenar(t, (App) e, 24);
            else rellenarCarpeta(t, (String) e, 24);
            return t;
        }
    }

    private TextView filaApp(int sp) {
        TextView t = texto("", sp, TEXTO);
        t.setTypeface(Typeface.create("sans-serif-light", Typeface.NORMAL));
        t.setSingleLine(true);
        t.setEllipsize(TextUtils.TruncateAt.END);
        t.setGravity(Gravity.CENTER_VERTICAL);
        t.setMinHeight(dp(52));
        t.setPadding(dp(12), dp(8), dp(12), dp(8));
        t.setCompoundDrawablePadding(dp(16));
        return t;
    }

    private void rellenar(TextView t, App a, int tamIcono) {
        t.setText(a.nombre);
        t.setContentDescription(null); // La fila pudo ser antes una carpeta.
        Drawable d = null;
        if (ajustes.getBoolean("iconos", false)) {
            d = a.info.getBadgedIcon(0);
            if (d != null) {
                d = d.mutate();
                d.setColorFilter(gris);
                d.setBounds(0, 0, dp(tamIcono), dp(tamIcono));
            }
        }
        t.setCompoundDrawablesRelative(d, null, null, null);
    }

    /** La flecha la distingue de una app aunque los íconos estén ocultos. */
    private void rellenarCarpeta(TextView t, String carpeta, int tamIcono) {
        SpannableString s = new SpannableString(carpetas.nombre(carpeta) + "  ›");
        s.setSpan(new ForegroundColorSpan(tenue()), s.length() - 1, s.length(), 0);
        t.setText(s);
        t.setContentDescription("Carpeta " + carpetas.nombre(carpeta));
        Drawable d = null;
        if (ajustes.getBoolean("iconos", false)) {
            d = getDrawable(R.drawable.ic_carpeta);
            d.setBounds(0, 0, dp(tamIcono), dp(tamIcono));
        }
        t.setCompoundDrawablesRelative(d, null, null, null);
    }

    private Drawable pulsacion() {
        GradientDrawable mascara = new GradientDrawable();
        mascara.setColor(Color.WHITE);
        mascara.setCornerRadius(dp(12));
        return new RippleDrawable(ColorStateList.valueOf(0x22FFFFFF), null, mascara);
    }

    private TextView texto(String s, int sp, int color) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(color);
        return t;
    }

    private LinearLayout columna() {
        LinearLayout l = new LinearLayout(this);
        l.setOrientation(LinearLayout.VERTICAL);
        return l;
    }

    private void avisar(String s) {
        Toast.makeText(this, s, Toast.LENGTH_SHORT).show();
    }

    private int dp(int n) {
        return Math.round(n * getResources().getDisplayMetrics().density);
    }

    private static FrameLayout.LayoutParams llenar() {
        return new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT);
    }

    private static LinearLayout.LayoutParams ancho() {
        return new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT);
    }

    private static LinearLayout.LayoutParams ajustado() {
        return new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT,
                ViewGroup.LayoutParams.WRAP_CONTENT);
    }
}
