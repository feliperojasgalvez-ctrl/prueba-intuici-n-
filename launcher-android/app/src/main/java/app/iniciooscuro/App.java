package app.iniciooscuro;

import android.content.ComponentName;
import android.content.pm.LauncherActivityInfo;
import android.os.UserHandle;

import java.text.Normalizer;
import java.util.Locale;

/** Una app instalada que se puede abrir. */
final class App {
    final LauncherActivityInfo info;
    final ComponentName componente;
    final UserHandle usuario;
    final String nombre;
    final String nombreBusqueda;
    /** Identificador estable: componente + perfil (personal o de trabajo). */
    final String clave;

    App(LauncherActivityInfo info, long serieUsuario) {
        this.info = info;
        componente = info.getComponentName();
        usuario = info.getUser();
        nombre = String.valueOf(info.getLabel());
        nombreBusqueda = normalizar(nombre);
        clave = serieUsuario + "|" + componente.flattenToString();
    }

    /** Minúsculas y sin tildes, para que "camara" encuentre "Cámara". */
    static String normalizar(String s) {
        return Normalizer.normalize(s, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .toLowerCase(Locale.ROOT)
                .trim();
    }
}
