"use strict";
/*
 * Panel de Administrador: gestión (alta, edición, baja) de contenidos, respuesta
 * al chat anónimo, consulta de evaluaciones y asignación de roles.
 * Las tablas editables se describen en ESQUEMAS y se dibujan con un solo
 * componente genérico (tabla + ventana de edición).
 */

const CATEGORIAS_CENTRO = CATEGORIAS.filter((c) => c.id !== "todos").map((c) => [c.id, c.nombre]);

const ESQUEMAS = {
  centros_salud: {
    titulo: "Centros de atención médica",
    columnas: [["nombre", "Nombre"], ["categoria", "Categoría"], ["localidad", "Localidad"], ["latitud", "Lat."], ["longitud", "Lng."], ["activo", "Visible"]],
    campos: [
      { c: "nombre", e: "Nombre", t: "text", req: true, ancho: 8 },
      { c: "clues", e: "Clave CLUES", t: "text", ancho: 4 },
      { c: "categoria", e: "Categoría", t: "select", op: CATEGORIAS_CENTRO, req: true, ancho: 4 },
      { c: "tipo", e: "Tipo", t: "select", op: [["lugar", "Lugar físico"], ["telefono", "Servicio telefónico"]], req: true, ancho: 4 },
      { c: "institucion", e: "Institución", t: "text", ancho: 4 },
      { c: "localidad", e: "Localidad", t: "text", req: true, ancho: 4 },
      { c: "latitud", e: "Latitud", t: "number", paso: "any", ancho: 4 },
      { c: "longitud", e: "Longitud", t: "number", paso: "any", ancho: 4 },
      { c: "direccion", e: "Dirección", t: "text", ancho: 12 },
      { c: "servicios", e: "Servicios", t: "textarea", ancho: 12 },
      { c: "horario", e: "Horario", t: "text", ancho: 6 },
      { c: "telefono", e: "Teléfono", t: "text", ancho: 6 },
      { c: "fuente", e: "Fuente del dato", t: "text", ancho: 12 },
      { c: "activo", e: "Visible en el sitio", t: "bool", ancho: 12 }
    ]
  },
  mitos: {
    titulo: "Mitos y realidades",
    columnas: [["mito", "Mito"], ["realidad", "Realidad"], ["activo", "Visible"]],
    campos: [
      { c: "mito", e: "Mito", t: "textarea", req: true, ancho: 12 },
      { c: "realidad", e: "Realidad (explicación)", t: "textarea", req: true, ancho: 12 },
      { c: "fuente_nombre", e: "Nombre de la fuente", t: "text", ancho: 6 },
      { c: "fuente_url", e: "Enlace de la fuente", t: "url", ancho: 6 },
      { c: "activo", e: "Visible en el sitio", t: "bool", ancho: 12 }
    ]
  },
  preguntas: {
    titulo: "Preguntas del cuestionario",
    columnas: [["tema", "Tema"], ["enunciado", "Pregunta"], ["correcta", "Correcta"], ["activa", "Activa"]],
    campos: [
      { c: "tema", e: "Tema", t: "text", req: true, ancho: 4 },
      { c: "enunciado", e: "Pregunta", t: "text", req: true, ancho: 8 },
      { c: "op0", e: "Opción A", t: "text", req: true, ancho: 6 },
      { c: "op1", e: "Opción B", t: "text", req: true, ancho: 6 },
      { c: "op2", e: "Opción C", t: "text", req: true, ancho: 6 },
      { c: "op3", e: "Opción D", t: "text", req: true, ancho: 6 },
      { c: "correcta", e: "Respuesta correcta", t: "select", op: [["0", "A"], ["1", "B"], ["2", "C"], ["3", "D"]], req: true, ancho: 4 },
      { c: "explicacion", e: "Explicación (retroalimentación)", t: "textarea", req: true, ancho: 12 },
      { c: "activa", e: "Incluir en el cuestionario", t: "bool", ancho: 12 }
    ],
    // Las 4 opciones se guardan como un arreglo JSON en la columna "opciones".
    aFormulario: (f) => ({ ...f, op0: f.opciones[0], op1: f.opciones[1], op2: f.opciones[2], op3: f.opciones[3], correcta: String(f.correcta) }),
    aFila: (v) => {
      const { op0, op1, op2, op3, ...resto } = v;
      return { ...resto, opciones: [op0, op1, op2, op3], correcta: Number(v.correcta) };
    }
  },
  estadisticas_embarazo: {
    titulo: "Estadísticas oficiales de embarazo adolescente",
    columnas: [["anio", "Año"], ["ambito", "Ámbito"], ["total", "Total"], ["porcentaje", "%"], ["fuente", "Fuente"]],
    campos: [
      { c: "anio", e: "Año", t: "number", req: true, ancho: 3 },
      { c: "ambito", e: "Ámbito", t: "text", req: true, ancho: 9 },
      { c: "total", e: "Nacimientos de madres de 10 a 19", t: "number", ancho: 4 },
      { c: "menores_15", e: "Menores de 15", t: "number", ancho: 4 },
      { c: "de_15_19", e: "De 15 a 19", t: "number", ancho: 4 },
      { c: "porcentaje", e: "% del total de nacimientos", t: "number", paso: "0.01", req: true, ancho: 4 },
      { c: "fuente", e: "Fuente", t: "text", req: true, ancho: 8 },
      { c: "url", e: "Enlace de la fuente", t: "url", ancho: 12 }
    ]
  }
};

const estadoAdmin = { perfil: null, datos: {}, editando: null, filtroMensajes: "pendiente" };
let modalEditor = null;

function avisoAdmin(tipo, texto) {
  const caja = document.getElementById("avisoAdmin");
  caja.innerHTML = `<div class="alerta-neon mb-3 ${tipo === "error" ? "marca-incorrecta" : ""}"><i class="fa-solid ${tipo === "error" ? "fa-circle-exclamation" : "fa-check"}" aria-hidden="true"></i> ${escaparHTML(texto)}</div>`;
  setTimeout(() => { caja.innerHTML = ""; }, 5000);
}

function valorCelda(tabla, campo, fila) {
  const v = fila[campo];
  if (typeof v === "boolean") return v ? '<span class="marca-correcta">Sí</span>' : '<span class="marca-incorrecta">No</span>';
  if (v === null || v === undefined || v === "") return "—";
  if (tabla === "preguntas" && campo === "correcta") return "ABCD"[v];
  if (tabla === "centros_salud" && campo === "categoria") return escaparHTML(nombreCategoria(v));
  const texto = String(v);
  return escaparHTML(texto.length > 90 ? texto.slice(0, 90) + "…" : texto);
}

/* ---------- Tablas genéricas ---------- */
async function cargarTabla(tabla) {
  const esquema = ESQUEMAS[tabla];
  const zona = document.getElementById("tab-" + tabla);
  try {
    estadoAdmin.datos[tabla] = await EducDB.listar(tabla);
  } catch (e) {
    zona.innerHTML = `<p class="marca-incorrecta">No se pudo cargar: ${escaparHTML(e.message)}</p>`;
    return;
  }
  const filas = estadoAdmin.datos[tabla];
  zona.innerHTML = `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
      <h2 class="h5 mb-0">${esquema.titulo} <span class="badge text-bg-secondary">${filas.length}</span></h2>
      <div class="d-flex gap-2">
        <input type="search" class="form-control form-control-sm buscador-admin" placeholder="Buscar…" aria-label="Buscar en ${esquema.titulo}">
        <button type="button" class="btn btn-sm btn-neon-verde btn-nuevo text-nowrap"><i class="fa-solid fa-plus" aria-hidden="true"></i> Agregar</button>
      </div>
    </div>
    <div class="table-responsive tabla-contenedor">
      <table class="table table-dark table-striped table-hover align-middle tabla-admin">
        <thead><tr>${esquema.columnas.map(([, e]) => `<th scope="col">${e}</th>`).join("")}<th scope="col">Acciones</th></tr></thead>
        <tbody>${filas.map((f) => `
          <tr data-texto="${escaparHTML(normalizar(esquema.columnas.map(([c]) => f[c]).join(" ")))}">
            ${esquema.columnas.map(([c]) => `<td>${valorCelda(tabla, c, f)}</td>`).join("")}
            <td class="acciones">
              <button type="button" class="btn btn-sm btn-outline-light btn-editar" data-id="${f.id}" aria-label="Editar"><i class="fa-solid fa-pen" aria-hidden="true"></i></button>
              <button type="button" class="btn btn-sm btn-outline-danger btn-eliminar" data-id="${f.id}" aria-label="Eliminar"><i class="fa-solid fa-trash" aria-hidden="true"></i></button>
            </td>
          </tr>`).join("")}</tbody>
      </table>
    </div>`;

  zona.querySelector(".btn-nuevo").addEventListener("click", () => abrirEditor(tabla, null));
  zona.querySelector(".buscador-admin").addEventListener("input", (e) => {
    const q = normalizar(e.target.value);
    zona.querySelectorAll("tbody tr").forEach((tr) => { tr.hidden = q && !tr.dataset.texto.includes(q); });
  });
  zona.querySelectorAll(".btn-editar").forEach((b) => b.addEventListener("click", () => {
    abrirEditor(tabla, filas.find((f) => String(f.id) === b.dataset.id));
  }));
  zona.querySelectorAll(".btn-eliminar").forEach((b) => b.addEventListener("click", async () => {
    if (!confirm("¿Eliminar este registro? Esta acción no se puede deshacer.")) return;
    try {
      await EducDB.eliminar(tabla, b.dataset.id);
      avisoAdmin("ok", "Registro eliminado.");
      cargarTabla(tabla);
    } catch (e) { avisoAdmin("error", e.message); }
  }));
}

function campoHTML(campo, valor) {
  const id = "ed-" + campo.c;
  const req = campo.req ? "required" : "";
  const v = valor === null || valor === undefined ? "" : valor;
  let control;
  if (campo.t === "textarea") control = `<textarea id="${id}" class="form-control" rows="3" ${req}>${escaparHTML(v)}</textarea>`;
  else if (campo.t === "select") control = `<select id="${id}" class="form-select" ${req}><option value="">Elige…</option>${campo.op.map(([val, txt]) => `<option value="${val}" ${String(v) === val ? "selected" : ""}>${txt}</option>`).join("")}</select>`;
  else if (campo.t === "bool") return `<div class="col-12"><div class="form-check form-switch"><input class="form-check-input" type="checkbox" id="${id}" ${v === false ? "" : "checked"}><label class="form-check-label" for="${id}">${campo.e}</label></div></div>`;
  else control = `<input type="${campo.t}" id="${id}" class="form-control" value="${escaparHTML(v)}" ${campo.paso ? `step="${campo.paso}"` : ""} ${req}>`;
  return `<div class="col-md-${campo.ancho || 12}"><label for="${id}" class="form-label">${campo.e}${campo.req ? " *" : ""}</label>${control}<div class="invalid-feedback">Campo obligatorio o con formato incorrecto.</div></div>`;
}

function abrirEditor(tabla, fila) {
  const esquema = ESQUEMAS[tabla];
  estadoAdmin.editando = { tabla, id: fila ? fila.id : null };
  const valores = fila ? (esquema.aFormulario ? esquema.aFormulario(fila) : fila) : {};
  document.getElementById("modalEditorTitulo").textContent = (fila ? "Editar: " : "Agregar: ") + esquema.titulo.toLowerCase();
  document.getElementById("camposEditor").innerHTML = esquema.campos.map((c) => campoHTML(c, valores[c.c])).join("");
  document.getElementById("errorEditor").innerHTML = "";
  modalEditor.show();
}

async function guardarEditor(e) {
  e.preventDefault();
  const { tabla, id } = estadoAdmin.editando;
  const esquema = ESQUEMAS[tabla];
  const valores = {};
  let valido = true;
  esquema.campos.forEach((campo) => {
    const el = document.getElementById("ed-" + campo.c);
    let v;
    if (campo.t === "bool") v = el.checked;
    else if (campo.t === "number") v = el.value === "" ? null : Number(el.value);
    else v = el.value.trim() === "" ? null : el.value.trim();
    const ok = el.checkValidity() && !(campo.req && (v === null || v === ""));
    el.classList.toggle("is-invalid", !ok);
    if (!ok) valido = false;
    valores[campo.c] = v;
  });
  if (!valido) return;
  const fila = esquema.aFila ? esquema.aFila(valores) : valores;
  try {
    if (id === null) await EducDB.insertar(tabla, fila);
    else await EducDB.actualizar(tabla, id, fila);
    modalEditor.hide();
    avisoAdmin("ok", id === null ? "Registro agregado." : "Cambios guardados.");
    cargarTabla(tabla);
  } catch (err) {
    document.getElementById("errorEditor").innerHTML = `<p class="marca-incorrecta mb-0">${escaparHTML(err.message)}</p>`;
  }
}

/* ---------- Chat anónimo ---------- */
async function cargarMensajes() {
  const lista = document.getElementById("listaMensajes");
  let mensajes;
  try { mensajes = await EducDB.listar("mensajes_anonimos"); } catch (e) { lista.innerHTML = `<p class="marca-incorrecta">${escaparHTML(e.message)}</p>`; return; }
  const pendientes = mensajes.filter((m) => m.estado === "pendiente").length;
  document.getElementById("contadorPendientes").textContent = pendientes || "";
  const visibles = estadoAdmin.filtroMensajes === "todos" ? mensajes : mensajes.filter((m) => m.estado === estadoAdmin.filtroMensajes);
  if (!visibles.length) { lista.innerHTML = '<p class="texto-suave">No hay mensajes en esta vista.</p>'; return; }
  lista.innerHTML = visibles.map((m) => `
    <article class="tarjeta-neon ${m.estado === "pendiente" ? "mensaje-pendiente" : "mensaje-respondido"}">
      <div class="d-flex flex-wrap justify-content-between gap-2 mb-2">
        <span><strong>Folio ${escaparHTML(m.folio)}</strong> · <span class="badge text-bg-secondary">${escaparHTML(m.categoria)}</span></span>
        <span class="small texto-suave">${new Date(m.creado_en).toLocaleString("es-MX")}</span>
      </div>
      <p class="mb-2">${escaparHTML(m.mensaje)}</p>
      <label class="form-label small" for="resp-${m.id}">Respuesta del equipo de orientación</label>
      <textarea class="form-control mb-2" id="resp-${m.id}" rows="3" maxlength="1500">${escaparHTML(m.respuesta || "")}</textarea>
      <button type="button" class="btn btn-sm btn-neon-verde btn-responder" data-id="${m.id}"><i class="fa-solid fa-reply" aria-hidden="true"></i> ${m.respuesta ? "Actualizar respuesta" : "Responder"}</button>
      <button type="button" class="btn btn-sm btn-outline-danger btn-borrar-msj" data-id="${m.id}"><i class="fa-solid fa-trash" aria-hidden="true"></i> Eliminar</button>
    </article>`).join("");

  lista.querySelectorAll(".btn-responder").forEach((b) => b.addEventListener("click", async () => {
    const texto = document.getElementById("resp-" + b.dataset.id).value.trim();
    if (texto.length < 5) { avisoAdmin("error", "Escribe una respuesta de al menos 5 caracteres."); return; }
    try { await EducDB.responderMensaje(b.dataset.id, texto); avisoAdmin("ok", "Respuesta guardada. La persona la verá con su folio."); cargarMensajes(); cargarResumen(); }
    catch (e) { avisoAdmin("error", e.message); }
  }));
  lista.querySelectorAll(".btn-borrar-msj").forEach((b) => b.addEventListener("click", async () => {
    if (!confirm("¿Eliminar este mensaje?")) return;
    try { await EducDB.eliminar("mensajes_anonimos", b.dataset.id); cargarMensajes(); } catch (e) { avisoAdmin("error", e.message); }
  }));
}

/* ---------- Evaluaciones y usuarios ---------- */
async function cargarEvaluaciones() {
  const zona = document.getElementById("tab-evaluaciones");
  const filas = await EducDB.listar("evaluaciones");
  zona.innerHTML = `
    <h2 class="h5">Evaluaciones registradas <span class="badge text-bg-secondary">${filas.length}</span></h2>
    <div class="table-responsive tabla-contenedor"><table class="table table-dark table-striped align-middle tabla-admin">
      <thead><tr><th scope="col">Fecha</th><th scope="col">Persona</th><th scope="col">Grupo</th><th scope="col">Aciertos</th><th scope="col">%</th><th scope="col">Nivel</th></tr></thead>
      <tbody>${filas.map((e) => `<tr><td>${new Date(e.creado_en).toLocaleString("es-MX")}</td><td>${escaparHTML(e.perfiles ? e.perfiles.nombre : "—")}</td>
        <td>${escaparHTML(e.perfiles && e.perfiles.grupo ? e.perfiles.grupo : "—")}</td><td>${e.correctas}/${e.total}</td><td>${Number(e.porcentaje).toFixed(0)}%</td>
        <td>${EducCalculos.nivel(Number(e.porcentaje)).titulo}</td></tr>`).join("") || '<tr><td colspan="6">Sin evaluaciones.</td></tr>'}</tbody>
    </table></div>`;
  return filas;
}

async function cargarUsuarios() {
  const zona = document.getElementById("tab-perfiles");
  const filas = await EducDB.listar("perfiles");
  zona.innerHTML = `
    <h2 class="h5">Usuarios y roles <span class="badge text-bg-secondary">${filas.length}</span></h2>
    <p class="small texto-suave">El rol <strong>admin</strong> da acceso a este panel. Las cuentas nuevas se crean con rol usuario.</p>
    <div class="table-responsive tabla-contenedor"><table class="table table-dark table-striped align-middle tabla-admin">
      <thead><tr><th scope="col">Nombre</th><th scope="col">Correo</th><th scope="col">Grupo</th><th scope="col">Alta</th><th scope="col">Rol</th></tr></thead>
      <tbody>${filas.map((u) => `<tr><td>${escaparHTML(u.nombre || "—")}</td><td>${escaparHTML(u.correo || "—")}</td><td>${escaparHTML(u.grupo || "—")}</td>
        <td>${u.creado_en ? new Date(u.creado_en).toLocaleDateString("es-MX") : "—"}</td>
        <td><select class="form-select form-select-sm selector-rol" data-id="${u.id}" aria-label="Rol de ${escaparHTML(u.nombre || "")}" ${u.id === estadoAdmin.perfil.id ? "disabled title='No puedes cambiar tu propio rol'" : ""}>
          <option value="usuario" ${u.rol === "usuario" ? "selected" : ""}>usuario</option>
          <option value="admin" ${u.rol === "admin" ? "selected" : ""}>admin</option></select></td></tr>`).join("")}</tbody>
    </table></div>`;
  zona.querySelectorAll(".selector-rol").forEach((s) => s.addEventListener("change", async () => {
    try { await EducDB.actualizar("perfiles", s.dataset.id, { rol: s.value }); avisoAdmin("ok", "Rol actualizado."); }
    catch (e) { avisoAdmin("error", e.message); cargarUsuarios(); }
  }));
}

/* ---------- Resumen ---------- */
const graficasAdmin = {};
async function cargarResumen() {
  const r = await EducDB.estadisticasPublicas();
  const evaluaciones = await EducDB.listar("evaluaciones");
  const pendientes = (await EducDB.listar("mensajes_anonimos")).filter((m) => m.estado === "pendiente").length;
  const kpi = (v, e, i) => `<div class="col-6 col-lg-3"><div class="tarjeta-kpi"><i class="fa-solid ${i}" aria-hidden="true"></i><strong>${v}</strong><span>${e}</span></div></div>`;
  document.getElementById("kpisAdmin").innerHTML =
    kpi(r.usuarios, "usuarios registrados", "fa-users") + kpi(r.evaluaciones, "evaluaciones", "fa-clipboard-check") +
    kpi(`${Number(r.promedio).toFixed(1)}%`, "promedio de aciertos", "fa-chart-simple") + kpi(pendientes, "preguntas anónimas sin responder", "fa-envelope-open-text");

  if (typeof Chart === "undefined") return;
  Chart.defaults.color = "#dbe4f3";
  Chart.defaults.borderColor = "rgba(255,255,255,.12)";
  Object.values(graficasAdmin).forEach((g) => g.destroy());
  graficasAdmin.temas = new Chart(document.getElementById("graficaTemasAdmin"), {
    type: "bar",
    data: { labels: r.por_tema.map((t) => t.tema), datasets: [{ label: "% de aciertos", data: r.por_tema.map((t) => Number(t.porcentaje)), backgroundColor: "#22d3ff", borderRadius: 4 }] },
    options: { indexAxis: "y", responsive: true, maintainAspectRatio: false, scales: { x: { min: 0, max: 100 } }, plugins: { legend: { display: false } } }
  });
  const niveles = { "Puedes seguir aprendiendo": 0, "Vas por buen camino": 0, "¡Buen trabajo!": 0, "¡Excelente resultado!": 0 };
  evaluaciones.forEach((e) => { niveles[EducCalculos.nivel(Number(e.porcentaje)).titulo] += 1; });
  graficasAdmin.niveles = new Chart(document.getElementById("graficaNiveles"), {
    type: "doughnut",
    data: { labels: Object.keys(niveles), datasets: [{ data: Object.values(niveles), backgroundColor: ["#ff6b9d", "#ffc83c", "#22d3ff", "#3dff9a"], borderColor: "#0b1020" }] },
    options: { responsive: true, maintainAspectRatio: false }
  });
}

/* ---------- Inicio ---------- */
document.addEventListener("DOMContentLoaded", async () => {
  const perfil = await EducAuth.proteger("admin");
  if (!perfil) return;
  estadoAdmin.perfil = perfil;
  document.getElementById("contenidoPanel").hidden = false;
  document.getElementById("nombrePersona").textContent = perfil.nombre;
  document.getElementById("btnSalir").addEventListener("click", async () => {
    await EducDB.cerrarSesion();
    window.location.href = "index.html";
  });

  modalEditor = new bootstrap.Modal(document.getElementById("modalEditor"));
  document.getElementById("formEditor").addEventListener("submit", guardarEditor);

  document.querySelectorAll("#tab-mensajes .btn-filtro").forEach((b) => b.addEventListener("click", () => {
    estadoAdmin.filtroMensajes = b.dataset.filtro;
    document.querySelectorAll("#tab-mensajes .btn-filtro").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    cargarMensajes();
  }));

  Object.keys(ESQUEMAS).forEach(cargarTabla);
  await Promise.all([cargarResumen(), cargarMensajes(), cargarEvaluaciones(), cargarUsuarios()]).catch((e) => avisoAdmin("error", e.message));

  // Permite abrir una pestaña directamente: panel-admin.html#mensajes
  const pestana = location.hash.replace("#", "");
  const boton = document.querySelector(`[data-bs-target="#tab-${pestana}"]`);
  if (boton) bootstrap.Tab.getOrCreateInstance(boton).show();
});
