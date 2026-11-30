"use strict";
/* Inicio de sesión y registro. Después de entrar, cada rol va a su panel. */

const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function marcar(campo, valido) {
  campo.classList.toggle("is-invalid", !valido);
  campo.setAttribute("aria-invalid", String(!valido));
  return valido;
}

function alerta(id, tipo, texto) {
  const clase = tipo === "error" ? "marca-incorrecta" : "marca-correcta";
  const icono = tipo === "error" ? "fa-circle-exclamation" : "fa-check";
  document.getElementById(id).innerHTML = `<p class="${clase} mb-0"><i class="fa-solid ${icono}" aria-hidden="true"></i> ${escaparHTML(texto)}</p>`;
}

/** Solo se permiten destinos internos (evita redirecciones a otros sitios). */
function destinoSeguro(perfil) {
  const destino = new URLSearchParams(location.search).get("destino");
  if (destino && /^[a-z0-9-]+\.html(#[a-z0-9-]+)?$/i.test(destino)) {
    if (destino.startsWith("panel-admin") && perfil.rol !== "admin") return "panel-usuario.html";
    return destino;
  }
  return EducAuth.panelDe(perfil);
}

document.addEventListener("DOMContentLoaded", async () => {

  // Si ya hay sesión, ir directo al panel.
  const actual = await EducDB.sesion().catch(() => null);
  if (actual) {
    window.location.replace(destinoSeguro(actual));
    return;
  }

  document.getElementById("btnVerClave").addEventListener("click", (e) => {
    const campo = document.getElementById("loginClave");
    const ver = campo.type === "password";
    campo.type = ver ? "text" : "password";
    e.currentTarget.setAttribute("aria-label", ver ? "Ocultar contraseña" : "Mostrar contraseña");
    e.currentTarget.innerHTML = `<i class="fa-solid ${ver ? "fa-eye-slash" : "fa-eye"}" aria-hidden="true"></i>`;
  });

  document.getElementById("formLogin").addEventListener("submit", async (e) => {
    e.preventDefault();
    const correo = document.getElementById("loginCorreo");
    const clave = document.getElementById("loginClave");
    const ok = [marcar(correo, CORREO_VALIDO.test(correo.value.trim())), marcar(clave, clave.value.length >= 8)];
    if (ok.includes(false)) return;
    const boton = e.target.querySelector("button[type=submit]");
    boton.disabled = true;
    try {
      const perfil = await EducDB.iniciarSesion(correo.value.trim(), clave.value);
      alerta("mensajeLogin", "ok", `Bienvenida/o, ${perfil.nombre}. Redirigiendo…`);
      window.location.href = destinoSeguro(perfil);
    } catch (err) {
      alerta("mensajeLogin", "error", err.message);
      clave.value = "";
      clave.focus();
    } finally {
      boton.disabled = false;
    }
  });

  document.getElementById("formRegistro").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nombre = document.getElementById("regNombre");
    const grupo = document.getElementById("regGrupo");
    const correo = document.getElementById("regCorreo");
    const clave = document.getElementById("regClave");
    const claveOk = clave.value.length >= 8 && /[A-Za-z]/.test(clave.value) && /\d/.test(clave.value);
    const ok = [marcar(nombre, nombre.value.trim().length >= 2), marcar(correo, CORREO_VALIDO.test(correo.value.trim())), marcar(clave, claveOk)];
    if (ok.includes(false)) return;
    const boton = e.target.querySelector("button[type=submit]");
    boton.disabled = true;
    try {
      const r = await EducDB.registrar(correo.value.trim(), clave.value, nombre.value.trim(), grupo.value.trim());
      if (r.requiereConfirmacion) {
        alerta("mensajeRegistro", "ok", "Cuenta creada. Revisa tu correo para confirmarla y después inicia sesión.");
      } else {
        alerta("mensajeRegistro", "ok", "Cuenta creada. Entrando a tu panel…");
        window.location.href = EducAuth.panelDe(r.perfil);
      }
    } catch (err) {
      alerta("mensajeRegistro", "error", err.message);
    } finally {
      boton.disabled = false;
    }
  });
});
