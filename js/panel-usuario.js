"use strict";
/* Panel de Usuario: consulta de contenidos e historial de evaluaciones propias. */

function fechaCorta(iso) {
  return new Date(iso).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" });
}

function tarjetaKpi(valor, etiqueta, icono) {
  return `<div class="col-6 col-lg-3"><div class="tarjeta-kpi"><i class="fa-solid ${icono}" aria-hidden="true"></i><strong>${valor}</strong><span>${etiqueta}</span></div></div>`;
}

document.addEventListener("DOMContentLoaded", async () => {
  const perfil = await EducAuth.proteger("usuario");
  if (!perfil) return;

  document.getElementById("contenidoPanel").hidden = false;
  document.getElementById("nombrePersona").textContent = perfil.nombre;
  document.getElementById("grupoPersona").textContent = perfil.grupo ? `Grupo ${perfil.grupo}` : "";
  if (perfil.rol === "admin") {
    const ins = document.getElementById("insigniaRol");
    ins.textContent = "ADMIN";
    ins.className = "insignia-rol rol-admin";
  }
  if (new URLSearchParams(location.search).get("aviso") === "sin-permiso") {
    document.getElementById("avisoPermiso").innerHTML = '<div class="alerta-neon mb-3" role="alert"><i class="fa-solid fa-lock" aria-hidden="true"></i> Tu cuenta no tiene permiso para el panel de administración.</div>';
  }
  document.getElementById("btnSalir").addEventListener("click", async () => {
    await EducDB.cerrarSesion();
    window.location.href = "index.html";
  });

  const evaluaciones = await EducDB.misEvaluaciones();
  const porcentajes = evaluaciones.map((e) => Number(e.porcentaje));
  const mejor = porcentajes.length ? Math.max(...porcentajes) : 0;
  const promedio = porcentajes.length ? porcentajes.reduce((a, b) => a + b, 0) / porcentajes.length : 0;
  const ultimo = porcentajes.length ? porcentajes[0] : 0;

  document.getElementById("kpisUsuario").innerHTML =
    tarjetaKpi(evaluaciones.length, "intentos realizados", "fa-list-check") +
    tarjetaKpi(`${ultimo.toFixed(0)}%`, "último resultado", "fa-flag-checkered") +
    tarjetaKpi(`${mejor.toFixed(0)}%`, "mejor resultado", "fa-trophy") +
    tarjetaKpi(`${promedio.toFixed(1)}%`, "promedio", "fa-chart-simple");

  const cuerpo = document.getElementById("tablaHistorial");
  if (!evaluaciones.length) {
    cuerpo.innerHTML = '<tr><td colspan="5">Aún no tienes evaluaciones guardadas. <a href="index.html#examen">Responde el cuestionario</a>.</td></tr>';
  } else {
    cuerpo.innerHTML = evaluaciones.map((e, i) => `
      <tr><td>${evaluaciones.length - i}</td><td>${fechaCorta(e.creado_en)}</td><td>${e.correctas} de ${e.total}</td>
        <td>${Number(e.porcentaje).toFixed(0)}%</td><td>${EducCalculos.nivel(Number(e.porcentaje)).titulo}</td></tr>`).join("");
  }

  if (typeof Chart !== "undefined") {
    Chart.defaults.color = "#dbe4f3";
    Chart.defaults.borderColor = "rgba(255,255,255,.12)";
    const cronologico = [...evaluaciones].reverse();
    new Chart(document.getElementById("graficaAvance"), {
      type: "line",
      data: {
        labels: cronologico.map((_, i) => `Intento ${i + 1}`),
        datasets: [{ label: "% de aciertos", data: cronologico.map((e) => Number(e.porcentaje)), borderColor: "#3dff9a", backgroundColor: "rgba(61,255,154,.15)", fill: true, tension: .3, pointRadius: 5 }]
      },
      options: { responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } } }
    });
  }
});
