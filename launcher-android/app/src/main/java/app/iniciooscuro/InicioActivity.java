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
import android.text.TextUtils;
import android.text.TextWatcher;
import android.text.format.DateFormat;
import android.view.GestureDetector;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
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
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Pantalla de inicio: reloj, widgets y favoritas; al deslizar hacia arriba, todas las apps. */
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
    private final List<App> filtradas = new ArrayList<>();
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
    private TextView todas;
    private EditText buscador;
    private TextView vacio;
    private ListView lista;
    private final Adaptador adaptador = new Adaptador();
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
            if (!filtradas.isEmpty() && buscador.length() > 0) abrirApp(filtradas.get(0));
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
        lista.setOnItemClickListener((l, v, pos, id) -> abrirApp(filtradas.get(pos)));
        lista.setOnItemLongClickListener((l, v, pos, id) -> {
            menuApp(filtradas.get(pos));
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
        // Primero las que empiezan por lo escrito; después las que lo contienen.
        for (App a : apps) if (a.nombreBusqueda.startsWith(q)) filtradas.add(a);
        if (!q.isEmpty()) {
            for (App a : apps) {
                if (!a.nombreBusqueda.startsWith(q) && a.nombreBusqueda.contains(q)) filtradas.add(a);
            }
        }
        vacio.setVisibility(filtradas.isEmpty() && !q.isEmpty() ? View.VISIBLE : View.GONE);
        adaptador.notifyDataSetChanged();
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
            App a = buscarApp(clave);
            if (a == null) continue; // Desinstalada o en un perfil pausado.
            TextView t = filaApp(26);
            rellenar(t, a, 28);
            sombrear(t);
            t.setBackground(pulsacion());
            t.setOnClickListener(v -> abrirApp(a));
            t.setOnLongClickListener(v -> {
                menuApp(a);
                return true;
            });
            favoritas.addView(t, ancho());
        }
        if (favoritas.getChildCount() == 0) {
            TextView t = texto("Mantén pulsada una app en la lista para traerla aquí", 16, tenue());
            t.setPadding(dp(12), dp(12), dp(12), dp(12));
            sombrear(t);
            favoritas.addView(t, ancho());
        }
    }

    private void menuApp(App a) {
        List<String> claves = clavesFavoritas();
        int pos = claves.indexOf(a.clave);
        List<String> opciones = new ArrayList<>();
        List<Runnable> acciones = new ArrayList<>();
        if (pos >= 0) {
            if (pos > 0) {
                opciones.add("Subir");
                acciones.add(() -> {
                    claves.remove(pos);
                    claves.add(pos - 1, a.clave);
                    guardarFavoritas(claves);
                    pintarFavoritas();
                });
            }
            opciones.add("Quitar de inicio");
            acciones.add(() -> {
                claves.remove(a.clave);
                guardarFavoritas(claves);
                pintarFavoritas();
            });
        } else {
            opciones.add("Añadir a inicio");
            acciones.add(() -> {
                claves.removeIf(c -> buscarApp(c) == null); // Limpia las ya desinstaladas.
                if (claves.size() >= MAX_FAVORITAS) {
                    avisar("Caben " + MAX_FAVORITAS + " apps en inicio. Quita una primero.");
                    return;
                }
                claves.add(a.clave);
                guardarFavoritas(claves);
                pintarFavoritas();
                avisar(a.nombre + " está en inicio");
            });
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
        @Override public int getCount() { return filtradas.size(); }
        @Override public Object getItem(int n) { return filtradas.get(n); }
        @Override public long getItemId(int n) { return n; }
        @Override public View getView(int n, View v, ViewGroup padre) {
            TextView t = v instanceof TextView ? (TextView) v : filaApp(20);
            rellenar(t, filtradas.get(n), 24);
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
