"use strict";
/*
 * Capa de datos de EducSex Villa Victoria.
 * Todas las páginas usan el objeto global EducDB; nunca llaman a Supabase directamente.
 *
 *  - Modo "supabase": si js/config.js tiene url y anonKey. Usa Supabase Auth,
 *    las tablas de supabase/schema.sql y sus funciones RPC. Las reglas de acceso
 *    reales las aplican las políticas RLS en el servidor.
 *  - Modo "demo": si config.js está vacío. Simula la base de datos en
 *    sessionStorage (solo esta pestaña; se borra al cerrarla) con dos cuentas:
 *      admin@educsex.demo / Admin123*     usuario@educsex.demo / Usuario123*
 *
 * Requiere: config.js, datos.js y (en modo supabase) la librería supabase-js por CDN.
 */

const EducDB = (() => {
  const configurado = typeof SUPABASE_CONFIG !== "undefined" && SUPABASE_CONFIG.url && SUPABASE_CONFIG.anonKey;
  const modo = configurado && window.supabase ? "supabase" : "demo";
  const sb = modo === "supabase" ? window.supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey) : null;

  const TABLAS = ["perfiles", "centros_salud", "mitos", "preguntas", "evaluaciones", "respuestas_evaluacion", "mensajes_anonimos", "estadisticas_embarazo"];
  const ORDEN = {
    perfiles: ["creado_en", false], centros_salud: ["nombre", true], mitos: ["id", true], preguntas: ["id", true],
    evaluaciones: ["creado_en", false], mensajes_anonimos: ["creado_en", false], estadisticas_embarazo: ["anio", true]
  };

  function error(mensaje) { return new Error(mensaje); }
  function exigir(resultado) {
    if (resultado.error) throw error(traducirError(resultado.error.message));
    return resultado.data;
  }
  function traducirError(msg) {
    const m = String(msg || "");
    if (/Invalid login credentials/i.test(m)) return "Correo o contraseña incorrectos.";
    if (/Email not confirmed/i.test(m)) return "Debes confirmar tu correo antes de iniciar sesión (revisa tu bandeja).";
    if (/already registered/i.test(m)) return "Ese correo ya tiene una cuenta.";
    if (/Password should be/i.test(m)) return "La contraseña debe tener al menos 8 caracteres.";
    if (/row-level security|permission denied/i.test(m)) return "No tienes permiso para realizar esta acción.";
    return m || "Ocurrió un error. Intenta de nuevo.";
  }

  /* ---------- Conversión entre el formato de la base de datos y el de datos.js ---------- */
  const aApp = {
    centro: (r) => ({
      id: r.clave || String(r.id), dbId: r.id, tipo: r.tipo, categoria: r.categoria, nombre: r.nombre,
      institucion: r.institucion || "", clues: r.clues || "", localidad: r.localidad || "",
      direccion: r.direccion || PENDIENTE, servicios: r.servicios || "", horario: r.horario || PENDIENTE,
      telefono: r.telefono || PENDIENTE, fuente: r.fuente || "", nota: r.nota || undefined,
      lat: r.latitud === null || r.latitud === undefined ? undefined : Number(r.latitud),
      lng: r.longitud === null || r.longitud === undefined ? undefined : Number(r.longitud)
    }),
    mito: (r) => ({ id: r.id, mito: r.mito, realidad: r.realidad, fuente: { nombre: r.fuente_nombre || "Fuente", url: r.fuente_url || "#" } }),
    pregunta: (r) => ({ id: r.id, tema: r.tema, texto: r.enunciado, opciones: r.opciones, respuesta: r.correcta, explicacion: r.explicacion })
  };

  /* ---------- Semilla del modo demo (a partir de datos.js) ---------- */
  function semillaDemo() {
    const ahora = Date.now();
    const iso = (diasAtras) => new Date(ahora - diasAtras * 864e5).toISOString();
    let n = 1;
    const centros = DIRECTORIO.map((l) => ({
      id: n++, clave: l.id, tipo: l.tipo, categoria: l.categoria, nombre: l.nombre, institucion: l.institucion,
      clues: l.clues || null, localidad: l.localidad, direccion: l.direccion, servicios: l.servicios, horario: l.horario,
      telefono: l.telefono, fuente: l.fuente, nota: l.nota || null, latitud: l.lat ?? null, longitud: l.lng ?? null, activo: true
    }));
    const mitos = MITOS.map((m, i) => ({ id: i + 1, mito: m.mito, realidad: m.realidad, fuente_nombre: m.fuente.nombre, fuente_url: m.fuente.url, activo: true }));
    const preguntas = PREGUNTAS.map((p, i) => ({ id: i + 1, tema: p.tema, enunciado: p.texto, opciones: p.opciones, correcta: p.respuesta, explicacion: p.explicacion, activa: true }));
    const estadisticas = ESTADISTICAS_EMBARAZO.map((e, i) => ({ id: i + 1, ...e }));
    const usuarios = [
      { id: "demo-admin", correo: "admin@educsex.demo", clave: "Admin123*", nombre: "Administración EducSex", rol: "admin", grupo: "Docentes", creado_en: iso(30) },
      { id: "demo-usuario", correo: "usuario@educsex.demo", clave: "Usuario123*", nombre: "Estudiante de ejemplo", rol: "usuario", grupo: "5° A", creado_en: iso(20) }
    ];
    // Dos intentos de ejemplo para que el panel muestre historial y gráficas.
    const evaluaciones = [
      { id: 1, usuario_id: "demo-usuario", correctas: 6, total: 10, porcentaje: 60, creado_en: iso(6) },
      { id: 2, usuario_id: "demo-usuario", correctas: 9, total: 10, porcentaje: 90, creado_en: iso(1) }
    ];
    const respuestas = [];
    let r = 1;
    evaluaciones.forEach((ev) => preguntas.forEach((p, i) => {
      const ok = i < ev.correctas;
      respuestas.push({ id: r++, evaluacion_id: ev.id, pregunta_id: p.id, opcion_elegida: ok ? p.correcta : (p.correcta + 1) % 4, es_correcta: ok });
    }));
    const mensajes = [
      { id: 1, folio: "VV-7K2M9Q", categoria: "Anticonceptivos", mensaje: "¿En el centro de salud me pueden dar condones aunque sea menor de edad?",
        respuesta: "Sí. Las y los adolescentes tienen derecho a recibir métodos anticonceptivos y orientación de forma confidencial en los servicios públicos de salud (NOM-047-SSA2-2015). Puedes acudir sin cita.",
        estado: "respondido", respondido_por: "demo-admin", creado_en: iso(3), respondido_en: iso(2) },
      { id: 2, folio: "VV-P4X8LD", categoria: "Relaciones saludables", mensaje: "Mi novio revisa mi celular y se enoja si hablo con mis amigas, ¿eso es normal?",
        respuesta: null, estado: "pendiente", respondido_por: null, creado_en: iso(0.2), respondido_en: null }
    ];
    return { usuarios, sesion: null, centros_salud: centros, mitos, preguntas, estadisticas_embarazo: estadisticas, evaluaciones, respuestas_evaluacion: respuestas, mensajes_anonimos: mensajes };
  }

  const CLAVE_DEMO = "educsex_demo_v1";
  function leerDemo() {
    try {
      const guardado = sessionStorage.getItem(CLAVE_DEMO);
      if (guardado) return JSON.parse(guardado);
    } catch (e) { /* sessionStorage no disponible: se usa memoria */ }
    const s = semillaDemo();
    guardarDemo(s);
    return s;
  }
  function guardarDemo(estado) {
    try { sessionStorage.setItem(CLAVE_DEMO, JSON.stringify(estado)); } catch (e) { /* ignorar */ }
  }
  function perfilPublico(u) {
    return u ? { id: u.id, correo: u.correo, nombre: u.nombre, rol: u.rol, grupo: u.grupo, creado_en: u.creado_en } : null;
  }
  function siguienteId(filas) { return filas.reduce((m, f) => Math.max(m, Number(f.id) || 0), 0) + 1; }
  function nuevoFolio() {
    const letras = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let f = "VV-";
    for (let i = 0; i < 6; i++) f += letras[Math.floor(Math.random() * letras.length)];
    return f;
  }

  /* ---------- Autenticación ---------- */
  async function sesion() {
    if (modo === "demo") {
      const s = leerDemo();
      return perfilPublico(s.usuarios.find((u) => u.id === s.sesion));
    }
    const { data } = await sb.auth.getSession();
    if (!data.session) return null;
    const perfil = exigir(await sb.from("perfiles").select("*").eq("id", data.session.user.id).maybeSingle());
    return perfil || { id: data.session.user.id, correo: data.session.user.email, nombre: data.session.user.email, rol: "usuario" };
  }

  async function iniciarSesion(correo, clave) {
    if (modo === "demo") {
      const s = leerDemo();
      const u = s.usuarios.find((x) => x.correo.toLowerCase() === correo.toLowerCase() && x.clave === clave);
      if (!u) throw error("Correo o contraseña incorrectos.");
      s.sesion = u.id;
      guardarDemo(s);
      return perfilPublico(u);
    }
    exigir(await sb.auth.signInWithPassword({ email: correo, password: clave }));
    return sesion();
  }

  async function registrar(correo, clave, nombre, grupo) {
    if (modo === "demo") {
      const s = leerDemo();
      if (s.usuarios.some((x) => x.correo.toLowerCase() === correo.toLowerCase())) throw error("Ese correo ya tiene una cuenta.");
      const u = { id: "demo-" + Date.now(), correo, clave, nombre, grupo, rol: "usuario", creado_en: new Date().toISOString() };
      s.usuarios.push(u);
      s.sesion = u.id;
      guardarDemo(s);
      return { perfil: perfilPublico(u), requiereConfirmacion: false };
    }
    const data = exigir(await sb.auth.signUp({ email: correo, password: clave, options: { data: { nombre, grupo } } }));
    return { perfil: data.session ? await sesion() : null, requiereConfirmacion: !data.session };
  }

  async function cerrarSesion() {
    if (modo === "demo") {
      const s = leerDemo();
      s.sesion = null;
      guardarDemo(s);
      return;
    }
    await sb.auth.signOut();
  }

  /* ---------- CRUD genérico (los permisos reales los decide RLS) ---------- */
  async function listar(tabla) {
    if (!TABLAS.includes(tabla)) throw error("Tabla desconocida: " + tabla);
    const [campo, asc] = ORDEN[tabla] || ["id", true];
    if (modo === "demo") {
      const s = leerDemo();
      let filas = tabla === "perfiles" ? s.usuarios.map(perfilPublico) : [...s[tabla]];
      if (tabla === "evaluaciones") {
        filas = filas.map((e) => ({ ...e, perfiles: perfilPublico(s.usuarios.find((u) => u.id === e.usuario_id)) }));
      }
      filas.sort((a, b) => (a[campo] > b[campo] ? 1 : a[campo] < b[campo] ? -1 : 0) * (asc ? 1 : -1));
      return filas;
    }
    const seleccion = tabla === "evaluaciones" ? "*, perfiles(nombre, correo, grupo)" : "*";
    return exigir(await sb.from(tabla).select(seleccion).order(campo, { ascending: asc }));
  }

  async function insertar(tabla, fila) {
    if (modo === "demo") {
      const s = leerDemo();
      const nueva = { id: siguienteId(s[tabla]), ...fila };
      s[tabla].push(nueva);
      guardarDemo(s);
      return nueva;
    }
    return exigir(await sb.from(tabla).insert(fila).select().single());
  }

  async function actualizar(tabla, id, cambios) {
    if (modo === "demo") {
      const s = leerDemo();
      const lista = tabla === "perfiles" ? s.usuarios : s[tabla];
      const fila = lista.find((f) => String(f.id) === String(id));
      if (!fila) throw error("Registro no encontrado.");
      Object.assign(fila, cambios);
      guardarDemo(s);
      return fila;
    }
    return exigir(await sb.from(tabla).update(cambios).eq("id", id).select().single());
  }

  async function eliminar(tabla, id) {
    if (modo === "demo") {
      const s = leerDemo();
      s[tabla] = s[tabla].filter((f) => String(f.id) !== String(id));
      guardarDemo(s);
      return;
    }
    exigir(await sb.from(tabla).delete().eq("id", id));
  }

  /* ---------- Contenido público (lo usa index.html) ---------- */
  async function cargarContenidoPublico() {
    if (modo === "demo") {
      const s = leerDemo();
      return {
        centros: s.centros_salud.filter((c) => c.activo),
        mitos: s.mitos.filter((m) => m.activo),
        preguntas: s.preguntas.filter((p) => p.activa),
        estadisticas: s.estadisticas_embarazo
      };
    }
    const [centros, mitos, preguntas, estadisticas] = await Promise.all([
      sb.from("centros_salud").select("*").eq("activo", true).order("id"),
      sb.from("mitos").select("*").eq("activo", true).order("id"),
      sb.from("preguntas").select("*").eq("activa", true).order("id"),
      sb.from("estadisticas_embarazo").select("*").order("anio")
    ]);
    return { centros: exigir(centros), mitos: exigir(mitos), preguntas: exigir(preguntas), estadisticas: exigir(estadisticas) };
  }

  /* ---------- Chat de orientación anónimo ---------- */
  async function crearMensajeAnonimo(categoria, mensaje) {
    if (modo === "demo") {
      const s = leerDemo();
      const folio = nuevoFolio();
      s.mensajes_anonimos.push({ id: siguienteId(s.mensajes_anonimos), folio, categoria, mensaje, respuesta: null, estado: "pendiente",
        respondido_por: null, creado_en: new Date().toISOString(), respondido_en: null });
      guardarDemo(s);
      return folio;
    }
    return exigir(await sb.rpc("crear_mensaje_anonimo", { p_categoria: categoria, p_mensaje: mensaje }));
  }

  async function consultarFolio(folio) {
    const limpio = String(folio).trim().toUpperCase();
    if (modo === "demo") {
      const m = leerDemo().mensajes_anonimos.find((x) => x.folio === limpio);
      return m ? { categoria: m.categoria, mensaje: m.mensaje, respuesta: m.respuesta, estado: m.estado, creado_en: m.creado_en, respondido_en: m.respondido_en } : null;
    }
    const filas = exigir(await sb.rpc("consultar_folio", { p_folio: limpio }));
    return filas && filas.length ? filas[0] : null;
  }

  async function responderMensaje(id, respuesta) {
    const yo = await sesion();
    return actualizar("mensajes_anonimos", id, {
      respuesta, estado: "respondido", respondido_por: yo ? yo.id : null, respondido_en: new Date().toISOString()
    });
  }

  /* ---------- Evaluaciones ---------- */
  /** respuestas: [{ pregunta_id, opcion }] — en Supabase la calificación se calcula en el servidor. */
  async function guardarEvaluacion(respuestas) {
    if (modo === "demo") {
      const s = leerDemo();
      if (!s.sesion) throw error("Inicia sesión para guardar tu resultado.");
      const preguntas = s.preguntas;
      const detalle = respuestas.map((r) => {
        const p = preguntas.find((x) => x.id === r.pregunta_id);
        return { pregunta_id: r.pregunta_id, opcion_elegida: r.opcion, es_correcta: !!p && r.opcion === p.correcta };
      });
      const r = EducCalculos.calificar(detalle.map((d) => d.es_correcta));
      const ev = { id: siguienteId(s.evaluaciones), usuario_id: s.sesion, correctas: r.correctas, total: r.total, porcentaje: r.porcentaje, creado_en: new Date().toISOString() };
      s.evaluaciones.push(ev);
      let n = siguienteId(s.respuestas_evaluacion);
      detalle.forEach((d) => s.respuestas_evaluacion.push({ id: n++, evaluacion_id: ev.id, ...d }));
      guardarDemo(s);
      return ev;
    }
    return exigir(await sb.rpc("guardar_evaluacion", { p_respuestas: respuestas }));
  }

  async function misEvaluaciones() {
    const yo = await sesion();
    if (!yo) return [];
    if (modo === "demo") {
      return leerDemo().evaluaciones.filter((e) => e.usuario_id === yo.id).sort((a, b) => (a.creado_en < b.creado_en ? 1 : -1));
    }
    return exigir(await sb.from("evaluaciones").select("*").eq("usuario_id", yo.id).order("creado_en", { ascending: false }));
  }

  /** Resumen anónimo y agregado (sin datos personales) para el Módulo de Estadística e Impacto. */
  async function estadisticasPublicas() {
    if (modo === "demo") {
      const s = leerDemo();
      return EducCalculos.resumenEvaluaciones(s.evaluaciones, s.respuestas_evaluacion, s.preguntas, s.mensajes_anonimos, s.usuarios.length);
    }
    return exigir(await sb.rpc("estadisticas_publicas"));
  }

  function reiniciarDemo() {
    try { sessionStorage.removeItem(CLAVE_DEMO); } catch (e) { /* ignorar */ }
  }

  // Solo en modo demo: ?demo-sesion=admin|usuario abre la sesión de ejemplo
  // (se usa para tomar capturas del manual de forma automática).
  if (modo === "demo") {
    const cuenta = new URLSearchParams(location.search).get("demo-sesion");
    if (cuenta === "admin" || cuenta === "usuario") {
      const s = leerDemo();
      s.sesion = "demo-" + cuenta;
      guardarDemo(s);
    }
  }

  return {
    modo, aApp, sesion, iniciarSesion, registrar, cerrarSesion, listar, insertar, actualizar, eliminar,
    cargarContenidoPublico, crearMensajeAnonimo, consultarFolio, responderMensaje,
    guardarEvaluacion, misEvaluaciones, estadisticasPublicas, reiniciarDemo
  };
})();
