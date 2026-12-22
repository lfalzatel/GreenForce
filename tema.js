// ============================================================
//  tema.js — Un solo ajuste de tema para toda la app
//  original = fondo de fotos con tarjetas de vidrio (el de siempre)
//  claro    = fondo claro y tarjetas blancas
//  oscuro   = fondo verde muy oscuro, sin fotos
//  Se carga en el <head> (sin módulo) para que no haya parpadeo.
// ============================================================
(function () {
    const CLAVE = 'gf_tema';
    const TEMAS = ['claro', 'oscuro', 'original'];

    function leerTema() {
        try {
            const guardado = localStorage.getItem(CLAVE);
            if (TEMAS.includes(guardado)) return guardado;
            // Pasar las preferencias de antes (dos ajustes separados) al nuevo
            const modo = localStorage.getItem('green-force-theme');
            const color = localStorage.getItem('gf_theme');
            if (modo === 'dark' || color === 'noche' || color === 'cyber') return 'oscuro';
            if (modo === 'light') return 'claro';
        } catch (e) { /* sin almacenamiento: tema original */ }
        return 'original';
    }

    function pintar(tema) {
        const raiz = document.documentElement;
        raiz.setAttribute('data-tema', tema);
        raiz.setAttribute('data-theme', tema === 'oscuro' ? 'noche' : 'eco');
        if (!document.body) return;
        document.body.setAttribute('data-theme', raiz.getAttribute('data-theme'));
        document.body.classList.toggle('dark-mode', tema !== 'claro');
        document.querySelectorAll('[data-tema-btn]').forEach(btn => {
            const activo = btn.getAttribute('data-tema-btn') === tema;
            btn.classList.toggle('active', activo);
            btn.setAttribute('aria-pressed', String(activo));
        });
    }

    window.getTema = () => document.documentElement.getAttribute('data-tema') || 'original';
    window.setTema = (tema) => {
        if (!TEMAS.includes(tema)) tema = 'original';
        try { localStorage.setItem(CLAVE, tema); } catch (e) { /* se aplica igual */ }
        pintar(tema);
    };
    // Vuelve a marcar el botón activo cuando se dibujan menús nuevos
    window.refrescarTema = () => pintar(window.getTema());

    // Un solo manejador para todos los botones de tema, estén donde estén
    document.addEventListener('click', (e) => {
        const btn = e.target.closest && e.target.closest('[data-tema-btn]');
        if (btn) window.setTema(btn.getAttribute('data-tema-btn'));
    });

    pintar(leerTema());
    document.addEventListener('DOMContentLoaded', window.refrescarTema);
})();
