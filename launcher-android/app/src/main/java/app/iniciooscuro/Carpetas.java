package app.iniciooscuro;

import android.content.SharedPreferences;
import android.text.TextUtils;

import java.util.Arrays;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.Set;

/**
 * Guarda las carpetas. Una carpeta puede estar en inicio (ocupa un puesto de las favoritas
 * con su clave), en Todas las apps, o en los dos sitios.
 */
final class Carpetas {
    /** Las claves de apps empiezan por un número, así que no se confunden. */
    private static final String PREFIJO = "carpeta:";

    private final SharedPreferences ajustes;

    Carpetas(SharedPreferences ajustes) {
        this.ajustes = ajustes;
    }

    static boolean es(String clave) {
        return clave.startsWith(PREFIJO);
    }

    String crear(String nombre, Collection<String> apps) {
        int n = ajustes.getInt("carpetaSiguiente", 1);
        ajustes.edit().putInt("carpetaSiguiente", n + 1).apply();
        String clave = PREFIJO + n;
        renombrar(clave, nombre);
        guardarApps(clave, apps);
        return clave;
    }

    String nombre(String clave) {
        return ajustes.getString(clave + ":nombre", "Carpeta");
    }

    void renombrar(String clave, String nombre) {
        String n = nombre.trim();
        ajustes.edit().putString(clave + ":nombre", n.isEmpty() ? "Carpeta" : n).apply();
    }

    Set<String> apps(String clave) {
        String s = ajustes.getString(clave + ":apps", "");
        return s.isEmpty() ? new LinkedHashSet<>() : new LinkedHashSet<>(Arrays.asList(s.split("\n")));
    }

    void guardarApps(String clave, Collection<String> apps) {
        ajustes.edit().putString(clave + ":apps", TextUtils.join("\n", apps)).apply();
    }

    /** Carpetas que se muestran en Todas las apps. */
    Set<String> enLista() {
        String s = ajustes.getString("carpetasLista", "");
        return s.isEmpty() ? new LinkedHashSet<>() : new LinkedHashSet<>(Arrays.asList(s.split("\n")));
    }

    void ponerEnLista(String clave, boolean si) {
        Set<String> r = enLista();
        if (si) r.add(clave);
        else r.remove(clave);
        ajustes.edit().putString("carpetasLista", TextUtils.join("\n", r)).apply();
    }

    void borrar(String clave) {
        ponerEnLista(clave, false);
        ajustes.edit().remove(clave + ":nombre").remove(clave + ":apps").apply();
    }
}
