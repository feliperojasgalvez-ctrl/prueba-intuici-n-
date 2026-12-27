package app.iniciooscuro;

import android.appwidget.AppWidgetHostView;
import android.content.Context;
import android.view.MotionEvent;
import android.view.ViewConfiguration;

/** Widget que responde a la pulsación larga aunque su contenido también use los toques. */
final class VistaWidget extends AppWidgetHostView {
    private final int margen;
    private float x0;
    private float y0;
    private boolean pulsacionLarga;
    private final Runnable espera = () -> {
        pulsacionLarga = true;
        performLongClick();
    };

    VistaWidget(Context c) {
        super(c);
        margen = ViewConfiguration.get(c).getScaledTouchSlop();
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent e) {
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                pulsacionLarga = false;
                x0 = e.getX();
                y0 = e.getY();
                removeCallbacks(espera);
                postDelayed(espera, ViewConfiguration.getLongPressTimeout());
                break;
            case MotionEvent.ACTION_MOVE:
                if (Math.hypot(e.getX() - x0, e.getY() - y0) > margen) removeCallbacks(espera);
                break;
            default:
                removeCallbacks(espera);
        }
        if (pulsacionLarga) {
            // El menú ya está abierto: el widget no debe recibir además un toque.
            MotionEvent cancelar = MotionEvent.obtain(e);
            cancelar.setAction(MotionEvent.ACTION_CANCEL);
            super.dispatchTouchEvent(cancelar);
            cancelar.recycle();
        } else {
            super.dispatchTouchEvent(e);
        }
        return true; // Seguir recibiendo el gesto aunque el widget lo ignore.
    }

    /** Evita la detección propia de View, que abriría el menú también al arrastrar. */
    @SuppressWarnings("ClickableViewAccessibility")
    @Override
    public boolean onTouchEvent(MotionEvent e) {
        return true;
    }

    @Override
    protected void onDetachedFromWindow() {
        removeCallbacks(espera);
        super.onDetachedFromWindow();
    }
}
