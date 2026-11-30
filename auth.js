"use strict";
/*
 * Control de accesos en el navegador: botón de sesión del menú, protección de
 * paneles por rol y aviso de modo demostración.
 * Importante: esto solo controla la interfaz. La protección real de los datos
 * está en las políticas RLS de Supabase (supabase/schema.sql).
 */
const EducAuth = {
  panelDe(perfil) {
    return perfil && perfil.rol === "admin" ? "panel-admin.html" : "panel-usuario.html";
  },

  /** Dibuja en el menú el botón "Iniciar sesión" o el nombre de la persona con su panel. */
  async pintarSesion(idContenedor) {
    const caja = document.getElementById(idContenedor);
    if (!caja) return null;
    let perfil = null;
    try { perfil = await EducDB.sesion(); } catch (e) { perfil = null; }
    if (!perfil) {
      caja.innerHTML = `<a class="btn btn-sm btn-neon-verde" href="login.html"><i class="fa-solid fa-right-to-bracket" aria-hidden="true"></i> Iniciar sesión</a>`;
      return null;
    }
    const etiqueta = perfil.rol === "admin" ? "Panel de administración" : "Mi panel";
    caja.innerHTML = `
      <div class="d-flex flex-wrap align-items-center gap-2">
        <a class="btn btn-sm btn-neon-azul" href="${EducAuth.panelDe(perfil)}"><i class="fa-solid fa-gauge" aria-hidden="true"></i> ${etiqueta}</a>
        <button type="button" class="btn btn-sm btn-outline-light" id="btnSalir"><i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i> Salir</button>
      </div>`;
    document.getElementById("btnSalir").addEventListener("click", async () => {
      await EducDB.cerrarSesion();
      window.location.href = "index.html";
    });
    return perfil;
  },

  /** Si no hay sesión o el rol no alcanza, redirige. Devuelve el perfil. */
  async proteger(rolRequerido) {
    const perfil = await EducDB.sesion();
    if (!perfil) {
      window.location.replace("login.html?destino=" + encodeURIComponent(location.pathname.split("/").pop()));
      return null;
    }
    if (rolRequerido === "admin" && perfil.rol !== "admin") {
      window.location.replace("panel-usuario.html?aviso=sin-permiso");
      return null;
    }
    return perfil;
  },

  /** Muestra una franja si el sitio corre sin Supabase. */
  avisoModo(idContenedor) {
    const caja = document.getElementById(idContenedor);
    if (!caja || EducDB.modo !== "demo") return;
    caja.innerHTML = `<div class="franja-demo" role="note"><i class="fa-solid fa-flask" aria-hidden="true"></i>
      <strong>Modo demostración:</strong> Supabase no está configurado en <code>js/config.js</code>. Los datos son de ejemplo y se borran al cerrar la pestaña.</div>`;
  }
};
