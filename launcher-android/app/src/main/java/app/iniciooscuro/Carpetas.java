package app.iniciooscuro;

import android.content.SharedPreferences;
import android.text.TextUtils;

import java.util.Arrays;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.Set;

/** Guarda las carpetas. En la lista de favoritas, cada una ocupa un puesto con su clave. */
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

    void borrar(String clave) {
        ajustes.edit().remove(clave + ":nombre").remove(clave + ":apps").apply();
    }
}
