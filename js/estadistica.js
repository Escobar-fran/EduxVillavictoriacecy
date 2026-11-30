"use strict";
/*
 * Módulo de Estadística e Impacto (Chart.js).
 *  - Datos oficiales de embarazo adolescente (tabla estadisticas_embarazo).
 *  - Resultados agregados y anónimos de los cuestionarios (RPC estadisticas_publicas).
 */
const PALETA = { azul: "#22d3ff", verde: "#3dff9a", rosa: "#ff6b9d", morado: "#b98cff", texto: "#dbe4f3", rejilla: "rgba(255,255,255,.12)" };

function configurarChart() {
  Chart.defaults.color = PALETA.texto;
  Chart.defaults.borderColor = PALETA.rejilla;
  Chart.defaults.font.family = "system-ui, 'Segoe UI', Roboto, sans-serif";
}

function kpi(valor, etiqueta, icono) {
  return `<div class="col-6 col-lg-3"><div class="tarjeta-kpi"><i class="fa-solid ${icono}" aria-hidden="true"></i>
    <strong>${valor}</strong><span>${etiqueta}</span></div></div>`;
}

const num = (v) => (v === null || v === undefined ? "—" : Number(v).toLocaleString("es-MX"));

function pintarIndicadoresOficiales() {
  const vv2020 = ESTADISTICAS_EMBARAZO.find((e) => e.anio === 2020 && e.ambito === "Villa Victoria");
  const edomex2020 = ESTADISTICAS_EMBARAZO.find((e) => e.anio === 2020 && e.ambito === "Estado de México");
  const vvUltimo = ESTADISTICAS_EMBARAZO.filter((e) => e.ambito === "Villa Victoria").sort((a, b) => b.anio - a.anio)[0];
  const caja = document.getElementById("kpisOficiales");
  if (!caja || !vv2020 || !edomex2020 || !vvUltimo) return;
  const dif = EducCalculos.diferenciaPuntos(Number(vv2020.porcentaje), Number(edomex2020.porcentaje));
  caja.innerHTML =
    kpi(`${Number(vvUltimo.porcentaje).toFixed(2)}%`, `de los nacimientos en Villa Victoria fueron de madres adolescentes (${vvUltimo.anio})`, "fa-baby") +
    kpi(vvUltimo.total ?? "—", `nacimientos de madres de 10 a 19 años (${vvUltimo.anio})`, "fa-person-pregnant") +
    kpi(`+${dif} pts`, "por encima del promedio estatal (2020)", "fa-arrow-trend-up") +
    kpi(vvUltimo.menores_15 ?? "—", `nacimientos de madres menores de 15 años (${vvUltimo.anio})`, "fa-triangle-exclamation");

  document.getElementById("tablaEstadisticas").innerHTML = ESTADISTICAS_EMBARAZO.map((e) => `
    <tr><td>${e.anio}</td><td>${escaparHTML(e.ambito)}</td><td>${num(e.total)}</td><td>${num(e.menores_15)}</td>
      <td>${num(e.de_15_19)}</td><td>${Number(e.porcentaje).toFixed(2)}%</td>
      <td><a href="${e.url}" target="_blank" rel="noopener noreferrer">${escaparHTML(e.fuente)}</a></td></tr>`).join("");
}

function graficasOficiales() {
  const vv = ESTADISTICAS_EMBARAZO.filter((e) => e.ambito === "Villa Victoria").sort((a, b) => a.anio - b.anio);
  const anios = vv.map((e) => String(e.anio));
  const estatal = anios.map((a) => {
    const f = ESTADISTICAS_EMBARAZO.find((e) => e.ambito === "Estado de México" && String(e.anio) === a);
    return f ? Number(f.porcentaje) : null;
  });
  new Chart(document.getElementById("graficaPorcentaje"), {
    type: "bar",
    data: {
      labels: anios,
      datasets: [
        { label: "Villa Victoria", data: vv.map((e) => Number(e.porcentaje)), backgroundColor: PALETA.azul, borderRadius: 4 },
        { label: "Estado de México", data: estatal, backgroundColor: PALETA.verde, borderRadius: 4 }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${c.parsed.y}%` } } },
      scales: { y: { beginAtZero: true, title: { display: true, text: "% de nacimientos de madres de 10 a 19 años" } } }
    }
  });

  const ultimo = vv.filter((e) => e.total).pop();
  if (ultimo) {
    new Chart(document.getElementById("graficaEdades"), {
      type: "doughnut",
      data: {
        labels: ["Madres de 15 a 19 años", "Madres menores de 15 años"],
        datasets: [{ data: [ultimo.de_15_19, ultimo.menores_15], backgroundColor: [PALETA.azul, PALETA.rosa], borderColor: "#0b1020" }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { title: { display: true, text: `Villa Victoria ${ultimo.anio}` } } }
    });
  }
}

async function graficasComunidad() {
  const caja = document.getElementById("kpisComunidad");
  if (!caja) return;
  try {
    const r = await EducDB.estadisticasPublicas();
    caja.innerHTML =
      kpi(r.evaluaciones, "cuestionarios resueltos", "fa-clipboard-check") +
      kpi(`${Number(r.promedio).toFixed(1)}%`, "promedio de aciertos", "fa-chart-simple") +
      kpi(r.mensajes, "preguntas anónimas recibidas", "fa-user-secret") +
      kpi(r.respondidos, "preguntas anónimas respondidas", "fa-reply");
    const temas = r.por_tema || [];
    if (!temas.length) {
      document.getElementById("contenedorGraficaTemas").innerHTML = '<p class="texto-suave">Aún no hay cuestionarios guardados.</p>';
      return;
    }
    new Chart(document.getElementById("graficaTemas"), {
      type: "bar",
      data: { labels: temas.map((t) => t.tema), datasets: [{ label: "% de aciertos", data: temas.map((t) => Number(t.porcentaje)), backgroundColor: PALETA.morado, borderRadius: 4 }] },
      options: { indexAxis: "y", responsive: true, maintainAspectRatio: false, scales: { x: { min: 0, max: 100 } }, plugins: { legend: { display: false } } }
    });
  } catch (e) {
    caja.innerHTML = `<p class="texto-suave">No se pudieron cargar los resultados: ${escaparHTML(e.message)}</p>`;
  }
}

function iniciarEstadistica() {
  pintarIndicadoresOficiales();
  if (typeof Chart === "undefined") return;
  configurarChart();
  graficasOficiales();
  graficasComunidad();
}
