"use strict";
/* Lógica de la página pública (index.html). Requiere utils.js, datos.js y db.js. */


function renderizarTemas() {
  const contenedor = document.getElementById("contenedorTemas");
  contenedor.innerHTML = TEMAS.map((tema) => {
    const idDetalle = tema.id + "-detalle";
    const fuentes = tema.fuentes.map((f) =>
      `<li><a href="${f.url}" target="_blank" rel="noopener noreferrer">${f.nombre}<span class="visually-hidden"> (abre en pestaña nueva)</span></a></li>`).join("");
    const recomendaciones = tema.recomendaciones.map((r) => `<li>${r}</li>`).join("");
    const insignia = tema.revision
      ? `<span class="badge insignia-revision"><i class="fa-solid fa-user-doctor" aria-hidden="true"></i> Requiere revisión</span>` : "";
    return `
      <div class="col-md-6 col-lg-4 tema-item">
        <article class="tarjeta-neon tarjeta-tema h-100" id="${tema.id}" aria-labelledby="${tema.id}-titulo">
          <div class="d-flex align-items-center gap-3 mb-2">
            <span class="icono-tema" aria-hidden="true"><i class="fa-solid ${tema.icono}"></i></span>
            <h3 id="${tema.id}-titulo">${tema.titulo}</h3>
          </div>
          ${insignia}
          <p class="mt-2">${tema.descripcion}</p>
          <button type="button" class="btn btn-sm btn-neon-azul btn-leer-mas" aria-expanded="false" aria-controls="${idDetalle}">
            <i class="fa-solid fa-plus" aria-hidden="true"></i> Leer más<span class="visually-hidden"> sobre ${tema.titulo}</span>
          </button>
          <div class="detalle-tema" id="${idDetalle}" hidden>
            ${tema.contenido}
            <h4>Recomendaciones responsables</h4>
            <ul>${recomendaciones}</ul>
            <h4>Fuentes de información</h4>
            <ul class="fuentes-tema">${fuentes}</ul>
          </div>
        </article>
      </div>`;
  }).join("");

  // Botones "Leer más" / "Ver menos"
  contenedor.querySelectorAll(".btn-leer-mas").forEach((boton) => {
    boton.addEventListener("click", () => alternarDetalle(boton));
  });
}

function alternarDetalle(boton, forzarAbrir = false) {
  const detalle = document.getElementById(boton.getAttribute("aria-controls"));
  const abrir = forzarAbrir || boton.getAttribute("aria-expanded") !== "true";
  detalle.hidden = !abrir;
  boton.setAttribute("aria-expanded", String(abrir));
  const titulo = boton.querySelector(".visually-hidden").outerHTML;
  boton.innerHTML = abrir
    ? `<i class="fa-solid fa-minus" aria-hidden="true"></i> Ver menos${titulo}`
    : `<i class="fa-solid fa-plus" aria-hidden="true"></i> Leer más${titulo}`;
}

/** Filtra tarjetas de temas y de mitos según las palabras escritas. */
function filtrarTemas() {
  const consulta = normalizar(document.getElementById("campoBusqueda").value);
  const estado = document.getElementById("estadoBusqueda");
  const estadoMitos = document.getElementById("estadoMitos");
  let visiblesTemas = 0;
  let visiblesMitos = 0;

  document.querySelectorAll("#contenedorTemas .tema-item").forEach((item, i) => {
    const t = TEMAS[i];
    const texto = normalizar([t.titulo, t.descripcion, t.contenido, t.palabras, t.recomendaciones.join(" ")].join(" "));
    const coincide = !consulta || consulta.split(/\s+/).every((p) => texto.includes(p));
    item.hidden = !coincide;
    if (coincide) visiblesTemas++;
  });

  document.querySelectorAll("#contenedorMitos .mito-item").forEach((item, i) => {
    const texto = normalizar(MITOS[i].mito + " " + MITOS[i].realidad);
    const coincide = !consulta || consulta.split(/\s+/).every((p) => texto.includes(p));
    item.hidden = !coincide;
    if (coincide) visiblesMitos++;
  });

  if (!consulta) {
    estado.textContent = "";
    estadoMitos.textContent = "";
  } else if (visiblesTemas + visiblesMitos === 0) {
    estado.textContent = `No encontramos coincidencias para “${document.getElementById("campoBusqueda").value}”. Prueba con otra palabra o consulta al asistente EduSex AI.`;
    estadoMitos.textContent = "Ningún mito coincide con la búsqueda.";
  } else {
    estado.textContent = `Se encontraron ${visiblesTemas} tema(s) y ${visiblesMitos} mito(s).`;
    estadoMitos.textContent = visiblesMitos === 0 ? "Ningún mito coincide con la búsqueda." : "";
  }
}

/* ---------- 4. Mitos y realidades ---------- */

function renderizarMitos() {
  const contenedor = document.getElementById("contenedorMitos");
  contenedor.innerHTML = MITOS.map((m, i) => `
    <div class="col-md-6 col-lg-4 mito-item">
      <article class="tarjeta-neon tarjeta-mito h-100">
        <span class="etiqueta-mito">MITO</span>
        <p class="fw-semibold mt-2">${m.mito}</p>
        <button type="button" class="btn btn-sm btn-neon-verde" aria-expanded="false" aria-controls="realidad-${i}">
          <i class="fa-solid fa-eye" aria-hidden="true"></i> Revelar explicación
        </button>
        <div class="realidad" id="realidad-${i}" hidden>
          <span class="etiqueta-realidad">REALIDAD</span>
          <p class="mb-1 mt-2">${m.realidad}</p>
          <p class="small mb-0">Fuente: <a href="${m.fuente.url}" target="_blank" rel="noopener noreferrer">${m.fuente.nombre}</a></p>
        </div>
      </article>
    </div>`).join("");

  contenedor.querySelectorAll("button[aria-controls]").forEach((boton) => {
    boton.addEventListener("click", () => {
      const panel = document.getElementById(boton.getAttribute("aria-controls"));
      const abrir = panel.hidden;
      panel.hidden = !abrir;
      boton.setAttribute("aria-expanded", String(abrir));
      boton.innerHTML = abrir
        ? '<i class="fa-solid fa-eye-slash" aria-hidden="true"></i> Ocultar explicación'
        : '<i class="fa-solid fa-eye" aria-hidden="true"></i> Revelar explicación';
    });
  });
}

/* ---------- 5. Directorio local ---------- */

let categoriaActiva = "todos";

/** Ilustraciones SVG por categoría (no son fotografías de los establecimientos). */
function ilustracion(categoria) {
  const colores = {
    centros: ["#22d3ff", "#0d1424"], hospitales: ["#3dff9a", "#0d1424"],
    psicologico: ["#b98cff", "#0d1424"], violencia: ["#ff6b9d", "#0d1424"],
    adolescentes: ["#ffc83c", "#0d1424"], juvenil: ["#ffc83c", "#0d1424"]
  };
  const [c1, c2] = colores[categoria] || ["#22d3ff", "#0d1424"];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 160">
    <defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="${c2}"/><stop offset="1" stop-color="#1a2540"/></linearGradient></defs>
    <rect width="400" height="160" fill="url(#g)"/>
    <rect x="150" y="45" width="100" height="80" rx="8" fill="none" stroke="${c1}" stroke-width="5"/>
    <rect x="190" y="60" width="20" height="50" fill="${c1}"/><rect x="175" y="75" width="50" height="20" fill="${c1}"/>
    <circle cx="70" cy="40" r="18" fill="${c1}" opacity=".25"/><circle cx="340" cy="120" r="26" fill="${c1}" opacity=".2"/>
  </svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
const IMAGEN_RESPALDO = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 160"><rect width="400" height="160" fill="#1a2540"/><text x="200" y="88" font-family="sans-serif" font-size="18" fill="#b9c4d8" text-anchor="middle">Imagen no disponible</text></svg>');


function urlMapa(lugar) {
  const q = `${lugar.nombre}, ${lugar.localidad}, Villa Victoria, Estado de México`;
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);
}

function textoDato(valor) {
  return valor === PENDIENTE ? `<span class="pendiente">${PENDIENTE}</span>` : escaparHTML(valor);
}

function enlaceTelefono(lugar) {
  if (lugar.telefono === PENDIENTE) return textoDato(PENDIENTE);
  return `<a href="tel:${lugar.telefono.replace(/\s/g, "")}">${lugar.telefono}</a>`;
}

/** Crea el HTML de una tarjeta del directorio. compacta = versión para el chat. */
function tarjetaLugar(lugar) {
  const botonUbicacion = lugar.tipo === "lugar"
    ? `<a class="btn btn-sm btn-neon-azul" href="${urlMapa(lugar)}" target="_blank" rel="noopener noreferrer">
         <i class="fa-solid fa-map-pin" aria-hidden="true"></i> Ver ubicación<span class="visually-hidden"> de ${lugar.nombre} (abre mapa en pestaña nueva)</span></a>`
    : `<a class="btn btn-sm btn-neon-azul" href="tel:${lugar.telefono.replace(/\s/g, "")}">
         <i class="fa-solid fa-phone" aria-hidden="true"></i> Llamar<span class="visually-hidden"> a ${lugar.nombre}</span></a>`;
  return `
    <div class="col-md-6 col-lg-4">
      <article class="tarjeta-neon tarjeta-lugar">
        <figure>
          <img src="${ilustracion(lugar.categoria)}" alt="Ilustración genérica de ${nombreCategoria(lugar.categoria).toLowerCase()}; no es una fotografía de ${lugar.nombre}" loading="lazy" onerror="this.onerror=null;this.src=IMAGEN_RESPALDO;">
          <figcaption>Ilustración, no fotografía</figcaption>
        </figure>
        <div class="cuerpo-lugar">
          <span class="categoria-lugar">${nombreCategoria(lugar.categoria)}</span>
          <h3>${lugar.nombre}</h3>
          <p class="dato-lugar"><i class="fa-solid fa-location-dot" aria-hidden="true"></i> <strong>Localidad:</strong> ${escaparHTML(lugar.localidad)}</p>
          <p class="dato-lugar"><i class="fa-solid fa-road" aria-hidden="true"></i> <strong>Dirección:</strong> ${textoDato(lugar.direccion)}</p>
          <p class="dato-lugar"><i class="fa-solid fa-stethoscope" aria-hidden="true"></i> ${escaparHTML(lugar.servicios)}</p>
          <p class="dato-lugar"><i class="fa-solid fa-clock" aria-hidden="true"></i> <strong>Horario:</strong> ${textoDato(lugar.horario)}</p>
          <p class="dato-lugar"><i class="fa-solid fa-phone" aria-hidden="true"></i> <strong>Teléfono:</strong> ${enlaceTelefono(lugar)}</p>
          <div class="acciones-lugar">
            ${botonUbicacion}
            <button type="button" class="btn btn-sm btn-outline-light btn-mas-info" data-id="${lugar.id}">
              <i class="fa-solid fa-circle-info" aria-hidden="true"></i> Más información<span class="visually-hidden"> sobre ${lugar.nombre}</span>
            </button>
          </div>
        </div>
      </article>
    </div>`;
}

function renderizarFiltros() {
  const contenedor = document.getElementById("filtrosDirectorio");
  contenedor.innerHTML = CATEGORIAS.map((c) =>
    `<button type="button" class="btn btn-filtro" data-categoria="${c.id}" aria-pressed="${c.id === categoriaActiva}">${c.nombre}</button>`).join("");
  contenedor.querySelectorAll(".btn-filtro").forEach((b) => {
    b.addEventListener("click", () => {
      categoriaActiva = b.dataset.categoria;
      contenedor.querySelectorAll(".btn-filtro").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      renderizarDirectorio();
    });
  });
}

function renderizarDirectorio() {
  const consulta = normalizar(document.getElementById("buscadorDirectorio").value);
  const contenedor = document.getElementById("contenedorDirectorio");
  const estado = document.getElementById("estadoDirectorio");

  const resultados = DIRECTORIO.filter((l) => {
    const enCategoria = categoriaActiva === "todos" || l.categoria === categoriaActiva;
    const texto = normalizar([l.nombre, nombreCategoria(l.categoria), l.localidad, l.institucion, l.servicios].join(" "));
    return enCategoria && (!consulta || consulta.split(/\s+/).every((p) => texto.includes(p)));
  });

  if (resultados.length === 0) {
    const sinRegistros = !consulta && categoriaActiva !== "todos";
    contenedor.innerHTML = `
      <div class="col-12"><div class="categoria-vacia">
        <p class="fw-bold mb-1"><i class="fa-solid fa-circle-info" aria-hidden="true"></i>
          ${sinRegistros ? "Aún no hay lugares verificados en esta categoría." : "No hay lugares que coincidan con tu búsqueda."}</p>
        <p class="mb-0">${sinRegistros
          ? "No encontramos en fuentes oficiales un servicio de esta categoría con datos comprobables en Villa Victoria. Puedes preguntar en tu centro de salud más cercano o consultar los recursos oficiales."
          : "Prueba con otra palabra (por ejemplo, el nombre de tu localidad) o elige “Todos”."}</p>
      </div></div>`;
    estado.textContent = sinRegistros ? "0 lugares verificados en esta categoría." : "Sin coincidencias.";
  } else {
    contenedor.innerHTML = resultados.map(tarjetaLugar).join("");
    estado.textContent = `Mostrando ${resultados.length} lugar(es).`;
  }
}

/** Abre el panel de detalles de un lugar. */
function mostrarDetalleLugar(id) {
  const l = DIRECTORIO.find((x) => x.id === id);
  if (!l) return;
  document.getElementById("modalDirectorioTitulo").textContent = l.nombre;
  document.getElementById("modalDirectorioCuerpo").innerHTML = `
    <dl>
      <dt>Categoría</dt><dd>${nombreCategoria(l.categoria)}</dd>
      <dt>Institución</dt><dd>${escaparHTML(l.institucion)}</dd>
      ${l.clues ? `<dt>Clave CLUES</dt><dd>${l.clues}</dd>` : ""}
      <dt>Localidad</dt><dd>${escaparHTML(l.localidad)}, municipio de Villa Victoria, Estado de México</dd>
      <dt>Dirección</dt><dd>${textoDato(l.direccion)}${l.nota ? `<br><small>${escaparHTML(l.nota)}</small>` : ""}</dd>
      <dt>Servicios</dt><dd>${escaparHTML(l.servicios)}</dd>
      <dt>Horario</dt><dd>${textoDato(l.horario)}</dd>
      <dt>Teléfono</dt><dd>${enlaceTelefono(l)}</dd>
      <dt>Fuente</dt><dd>${escaparHTML(l.fuente)}</dd>
    </dl>
    <p class="small mb-0"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
      No aseguramos que este lugar ofrezca un servicio específico. Confirma antes de acudir.</p>`;
  bootstrap.Modal.getOrCreateInstance(document.getElementById("modalDirectorio")).show();
}

/* ---------- 6. Asistente EduSex AI ---------- */

const PREGUNTAS_RAPIDAS = [
  ["Cambios de la adolescencia", "adolescencia"],
  ["Infecciones de transmisión sexual", "its"],
  ["Métodos anticonceptivos", "anticonceptivos"],
  ["Consentimiento", "consentimiento"],
  ["Relaciones saludables", "relaciones"],
  ["Centros de salud", "servicios"],
  ["Derechos sexuales y reproductivos", "derechos"],
  ["Orientación psicológica", "psicologico"]
];

/* Base de respuestas: palabras clave (sin acentos) y respuesta preparada. */
const RESPUESTAS = {
  crisis: {
    claves: ["suicid", "matarme", "quitarme la vida", "no quiero vivir", "hacerme dano", "lastimarme"],
    texto: "Lamento que estés pasando por esto. No estás solo, sola ni sole. <strong>Si estás en peligro ahora, llama al <a href=\"tel:911\">911</a>.</strong> Puedes hablar gratis las 24 horas con la Línea de la Vida: <a href=\"tel:8009112000\">800 911 2000</a>. También busca a una persona adulta de confianza.",
    categoriaLugares: "psicologico"
  },
  violencia: {
    claves: ["violencia", "golpe", "abuso", "abusa", "acoso", "maltrat", "amenaza", "me obligo", "me obligan", "violacion"],
    texto: "Nadie tiene derecho a lastimarte y no es tu culpa. <strong>Si estás en peligro inmediato, llama al <a href=\"tel:911\">911</a>.</strong> Habla con una persona adulta de confianza. Estos servicios pueden orientarte:",
    categoriaLugares: "violencia", extraCategoria: "psicologico", tema: "tema-violencia"
  },
  psicologico: {
    claves: ["psicolog", "ansiedad", "triste", "depres", "emocion", "estres", "angustia", "llorar", "salud mental"],
    texto: "Cuidar tu salud emocional es importante. Puedes llamar gratis a la Línea de la Vida (<a href=\"tel:8009112000\">800 911 2000</a>, 24 horas) y acercarte a servicios locales:",
    categoriaLugares: "psicologico", tema: "tema-adolescencia"
  },
  servicios: {
    claves: ["centro de salud", "hospital", "clinica", "donde", "lugar", "cerca", "servicio", "imss", "dif", "ubicacion", "doctor", "medico", "consulta", "unidad"],
    texto: "Estos son algunos lugares públicos de salud en Villa Victoria registrados en fuentes oficiales. Algunos datos están pendientes de verificación; confirma antes de acudir:",
    categoriaLugares: "centros", extraCategoria: "hospitales", limite: 4
  },
  its: {
    claves: ["its", "ets", "infeccion", "vih", "sida", "vph", "papiloma", "herpes", "sifilis", "clamidia", "gonorrea", "contagi", "prueba"],
    texto: "Las infecciones de transmisión sexual (ITS) se transmiten principalmente por contacto sexual. <strong>Muchas no tienen síntomas.</strong><ul><li>El condón, usado bien en cada relación, reduce mucho el riesgo.</li><li>Existen vacunas para algunas, como el VPH.</li><li>Pide pruebas en tu centro de salud.</li></ul>No puedo hacer diagnósticos: si tienes síntomas o dudas, acude a personal de salud.",
    tema: "tema-its"
  },
  anticonceptivos: {
    claves: ["anticoncep", "metodo", "pastilla", "condon", "preservativo", "implante", "diu", "inyeccion", "embaraz", "emergencia", "cuidarme"],
    texto: "Hay métodos de barrera (condón), hormonales (pastillas, inyección, parche, implante), DIU y otros. <ul><li><strong>Solo el condón</strong> ayuda a prevenir embarazo e ITS a la vez.</li><li>La anticoncepción de emergencia funciona mejor mientras antes se use y no es un método regular.</li></ul>Personal de salud puede ayudarte a elegir el método adecuado para ti.",
    tema: "tema-anticonceptivos"
  },
  consentimiento: {
    claves: ["consentim", "permiso", "presion", "obligar", "decir que no", "no quiero", "aceptar"],
    texto: "El consentimiento es una decisión <strong>libre, informada y voluntaria</strong>, y puedes retirarlo en cualquier momento. Si hay presión, amenazas, alcohol o drogas, no hay consentimiento. Tu “no” siempre es válido.",
    tema: "tema-consentimiento"
  },
  relaciones: {
    claves: ["relacion", "novi", "pareja", "celos", "amistad", "amigo", "amiga", "control", "celular"],
    texto: "Una relación saludable se basa en respeto, comunicación, confianza y límites. Los celos excesivos, revisar tu celular o prohibirte amistades son señales de alerta.",
    tema: "tema-relaciones"
  },
  derechos: {
    claves: ["derecho", "confidencial", "privacidad", "decidir", "discrimin"],
    texto: "Tienes derecho a recibir información científica, a decidir sobre tu cuerpo, a la privacidad, a vivir sin violencia ni discriminación y a servicios de salud que te traten con respeto.",
    tema: "tema-derechos"
  },
  adolescencia: {
    claves: ["adolescen", "pubertad", "cambio", "menstrua", "regla", "periodo", "vello", "acne", "voz", "crecer", "cuerpo"],
    texto: "En la adolescencia hay cambios físicos (crecimiento, vello, menstruación, cambios de voz, acné) y emocionales. Cada persona tiene su propio ritmo. Si algo te preocupa, consulta a personal de salud.",
    tema: "tema-pubertad"
  },
  higiene: {
    claves: ["higiene", "limpi", "aseo", "olor", "flujo", "comezon", "ardor"],
    texto: "Para la higiene íntima basta agua y, si quieres, jabón suave en la parte externa. Evita duchas vaginales y perfumes. Si hay comezón, ardor, mal olor o flujo diferente, acude a consulta: no te automediques.",
    tema: "tema-higiene"
  }
};

/* Orden de evaluación: primero situaciones de riesgo. */
const ORDEN_CATEGORIAS = ["crisis", "violencia", "psicologico", "servicios", "its", "anticonceptivos", "consentimiento", "relaciones", "derechos", "adolescencia", "higiene"];

let ultimoFocoAntesDeChat = null;

function abrirChat() {
  const ventana = document.getElementById("ventanaChat");
  const boton = document.getElementById("btnChatFlotante");
  if (ventana.hidden) ultimoFocoAntesDeChat = document.activeElement;
  ventana.hidden = false;
  boton.setAttribute("aria-expanded", "true");
  if (!document.getElementById("chatMensajes").children.length) saludoInicial();
  document.getElementById("campoChat").focus();
}

function cerrarChat() {
  const ventana = document.getElementById("ventanaChat");
  ventana.hidden = true;
  document.getElementById("btnChatFlotante").setAttribute("aria-expanded", "false");
  (ultimoFocoAntesDeChat && document.body.contains(ultimoFocoAntesDeChat)
    ? ultimoFocoAntesDeChat : document.getElementById("btnChatFlotante")).focus();
}

function agregarMensaje(html, autor) {
  const lista = document.getElementById("chatMensajes");
  const burbuja = document.createElement("div");
  burbuja.className = "burbuja aparecer-suave " + (autor === "usuario" ? "burbuja-usuario" : "burbuja-bot");
  burbuja.innerHTML = (autor === "usuario" ? '<span class="visually-hidden">Tú: </span>' : '<span class="visually-hidden">EduSex AI: </span>') + html;
  lista.appendChild(burbuja);
  lista.scrollTop = lista.scrollHeight;
}

function saludoInicial() {
  agregarMensaje("¡Hola! Soy <strong>EduSex AI</strong>. Respondo dudas generales con información educativa preparada a partir de fuentes oficiales. No necesitas darme tu nombre ni datos personales. Elige una pregunta rápida o escribe la tuya.", "bot");
}

/** Mini tarjetas del directorio para mostrar dentro del chat. */
function lugaresParaChat(categoria, extra, limite) {
  const lista = DIRECTORIO.filter((l) => l.categoria === categoria || (extra && l.categoria === extra)).slice(0, limite || 6);
  if (!lista.length) return "";
  return lista.map((l) => `
    <div class="mini-lugar">
      <strong>${l.nombre}</strong><br>
      ${escaparHTML(l.localidad)} · Tel.: ${enlaceTelefono(l)}<br>
      ${l.tipo === "lugar" ? `<a href="${urlMapa(l)}" target="_blank" rel="noopener noreferrer">Ver ubicación</a> · ` : ""}
      <a href="#directorio" class="enlace-detalle-chat" data-id="${l.id}">Más información</a>
    </div>`).join("") + '<p class="mt-2 mb-0"><a href="#directorio">Ver el directorio completo</a></p>';
}

function responder(categoria) {
  const r = RESPUESTAS[categoria];
  let html = r.texto;
  if (r.categoriaLugares) html += lugaresParaChat(r.categoriaLugares, r.extraCategoria, r.limite);
  if (r.tema) html += `<p class="mt-2 mb-0"><a href="#${r.tema}" class="enlace-tema-chat" data-tema="${r.tema}">Leer el tema completo</a></p>`;
  agregarMensaje(html, "bot");
}

/** Busca la categoría según palabras clave. */
function clasificar(texto) {
  const t = " " + normalizar(texto) + " ";
  return ORDEN_CATEGORIAS.find((cat) => RESPUESTAS[cat].claves.some((clave) => {
    // Claves cortas (its, ets, diu, vih) deben coincidir como palabra completa
    if (clave.length <= 3) return new RegExp("[^a-z]" + clave + "[^a-z]").test(t);
    return t.includes(clave);
  }));
}

function procesarMensaje(texto) {
  const limpio = texto.trim();
  if (!limpio) return;
  agregarMensaje(escaparHTML(limpio), "usuario");
  const categoria = clasificar(limpio);
  window.setTimeout(() => {
    if (categoria) {
      responder(categoria);
    } else {
      agregarMensaje('No tengo una respuesta preparada para eso. Te recomiendo consultar <a href="#recursos">fuentes oficiales</a> o acudir a personal de salud en tu <a href="#directorio">centro de salud</a>. También puedes elegir una pregunta rápida.', "bot");
    }
  }, 250);
}

function iniciarChat() {
  const rapidas = document.getElementById("chatRapidas");
  rapidas.innerHTML = PREGUNTAS_RAPIDAS.map(([texto, cat]) =>
    `<button type="button" class="btn btn-outline-light" data-cat="${cat}">${texto}</button>`).join("");
  rapidas.querySelectorAll("button").forEach((b) => {
    b.addEventListener("click", () => {
      agregarMensaje(escaparHTML(b.textContent), "usuario");
      window.setTimeout(() => responder(b.dataset.cat), 250);
    });
  });

  // Enviar con el botón o con Enter (el formulario maneja ambos)
  document.getElementById("formChat").addEventListener("submit", (e) => {
    e.preventDefault();
    const campo = document.getElementById("campoChat");
    procesarMensaje(campo.value);
    campo.value = "";
  });

  document.getElementById("btnChatFlotante").addEventListener("click", () => {
    document.getElementById("ventanaChat").hidden ? abrirChat() : cerrarChat();
  });
  document.getElementById("btnCerrarChat").addEventListener("click", cerrarChat);
  document.getElementById("btnBorrarChat").addEventListener("click", () => {
    document.getElementById("chatMensajes").innerHTML = "";
    saludoInicial();
  });
  document.getElementById("btnRecursosChat").addEventListener("click", () => {
    if (window.innerWidth <= 576) cerrarChat();
  });
  document.getElementById("btnAbrirAsistenteSeccion").addEventListener("click", abrirChat);
  document.getElementById("btnAyudaServicio").addEventListener("click", () => {
    abrirChat();
    agregarMensaje("¿Necesitas ayuda para encontrar un servicio?", "usuario");
    window.setTimeout(() => responder("servicios"), 250);
  });

  // Cerrar con Escape
  document.getElementById("ventanaChat").addEventListener("keydown", (e) => {
    if (e.key === "Escape") cerrarChat();
  });

  // Enlaces dentro del chat (delegación de eventos)
  document.getElementById("chatMensajes").addEventListener("click", (e) => {
    const detalle = e.target.closest(".enlace-detalle-chat");
    if (detalle) {
      e.preventDefault();
      mostrarDetalleLugar(detalle.dataset.id);
      return;
    }
    const tema = e.target.closest(".enlace-tema-chat");
    if (tema) {
      const boton = document.querySelector(`#${tema.dataset.tema} .btn-leer-mas`);
      if (boton) alternarDetalle(boton, true);
    }
    if (window.innerWidth <= 576 && e.target.closest("a[href^='#']")) cerrarChat();
  });
}

/* ---------- 7. Examen interactivo ---------- */

const examen = {
  actual: 0,
  respuestas: new Array(PREGUNTAS.length).fill(null) // índice elegido o null
};

function reiniciarExamen() {
  examen.actual = 0;
  examen.respuestas = new Array(PREGUNTAS.length).fill(null);
  document.getElementById("zonaResultados").classList.add("d-none");
  document.getElementById("zonaResultados").innerHTML = "";
  document.getElementById("zonaExamen").classList.remove("d-none");
  document.getElementById("avisoPendientes").classList.add("d-none");
  mostrarPregunta();
}

function mostrarPregunta() {
  const p = PREGUNTAS[examen.actual];
  const n = examen.actual;
  document.getElementById("contenedorPregunta").innerHTML = `
    <fieldset class="pregunta-examen aparecer-suave">
      <legend>${n + 1}. ${p.texto}</legend>
      ${p.opciones.map((op, i) => `
        <label class="opcion-examen" for="op-${n}-${i}">
          <input type="radio" name="pregunta-${n}" id="op-${n}-${i}" value="${i}" ${examen.respuestas[n] === i ? "checked" : ""}>
          <span><strong>${"ABCD"[i]})</strong> ${op}</span>
        </label>`).join("")}
    </fieldset>`;

  // Guardar respuesta (reemplaza la anterior: nunca se cuenta dos veces)
  document.querySelectorAll(`input[name="pregunta-${n}"]`).forEach((input) => {
    input.addEventListener("change", () => {
      examen.respuestas[n] = Number(input.value);
      actualizarProgreso();
    });
  });

  document.getElementById("btnAnterior").disabled = n === 0;
  document.getElementById("btnSiguiente").disabled = n === PREGUNTAS.length - 1;
  actualizarProgreso();
}

function actualizarProgreso() {
  const total = PREGUNTAS.length;
  const contestadas = examen.respuestas.filter((r) => r !== null).length;
  const porcentaje = Math.round((contestadas / total) * 100);
  document.getElementById("indicadorPregunta").textContent = `Pregunta ${examen.actual + 1} de ${total}`;
  document.getElementById("indicadorContestadas").textContent = `Contestadas: ${contestadas} de ${total}`;
  const barra = document.getElementById("barraExamen");
  barra.setAttribute("aria-valuenow", String(porcentaje));
  barra.setAttribute("aria-valuetext", `${contestadas} de ${total} preguntas contestadas`);
  document.getElementById("barraExamenRelleno").style.width = porcentaje + "%";
}

function irAPregunta(indice) {
  examen.actual = indice;
  mostrarPregunta();
  const primera = document.querySelector("#contenedorPregunta input");
  if (primera) primera.focus();
}

function finalizarExamen(forzar = false) {
  const pendientes = examen.respuestas.map((r, i) => (r === null ? i : -1)).filter((i) => i >= 0);
  const aviso = document.getElementById("avisoPendientes");

  if (pendientes.length && !forzar) {
    aviso.innerHTML = `
      <p class="fw-bold mb-2"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
        Te faltan ${pendientes.length} pregunta(s) por contestar:</p>
      <div class="d-flex flex-wrap gap-2 mb-2">
        ${pendientes.map((i) => `<button type="button" class="btn btn-sm btn-outline-light btn-ir" data-i="${i}">Ir a la pregunta ${i + 1}</button>`).join("")}
      </div>
      <button type="button" class="btn btn-sm btn-neon-verde" id="btnFinalizarIgual">Finalizar de todos modos (las no contestadas cuentan como incorrectas)</button>`;
    aviso.classList.remove("d-none");
    aviso.focus();
    aviso.querySelectorAll(".btn-ir").forEach((b) => b.addEventListener("click", () => {
      aviso.classList.add("d-none");
      irAPregunta(Number(b.dataset.i));
    }));
    document.getElementById("btnFinalizarIgual").addEventListener("click", () => finalizarExamen(true));
    return;
  }
  aviso.classList.add("d-none");
  mostrarResultados();
}

/** Calcula y muestra resultados. Se calcula desde cero en cada intento. */
function mostrarResultados() {
  const r = EducCalculos.calificar(examen.respuestas.map((resp, i) => resp === PREGUNTAS[i].respuesta));
  const { correctas, incorrectas, porcentaje } = r;
  const calificacion = r.calificacion10;
  const { titulo, mensaje } = EducCalculos.nivel(porcentaje);

  const revision = PREGUNTAS.map((p, i) => {
    const elegida = examen.respuestas[i];
    const ok = elegida === p.respuesta;
    if (ok) return "";
    return `
      <div class="revision-pregunta incorrecta">
        <p class="mb-1 fw-bold">${i + 1}. ${p.texto} <span class="badge bg-secondary">${p.tema}</span></p>
        <p class="mb-1"><span class="marca-incorrecta"><i class="fa-solid fa-xmark" aria-hidden="true"></i> Tu respuesta:</span>
          ${elegida === null ? "Sin contestar" : `${"ABCD"[elegida]}) ${p.opciones[elegida]}`}</p>
        <p class="mb-1"><span class="marca-correcta"><i class="fa-solid fa-check" aria-hidden="true"></i> Respuesta correcta:</span>
          ${"ABCD"[p.respuesta]}) ${p.opciones[p.respuesta]}</p>
        <p class="mb-0"><strong>Explicación:</strong> ${p.explicacion}</p>
      </div>`;
  }).join("");

  const zona = document.getElementById("zonaResultados");
  zona.innerHTML = `
    <div class="tarjeta-neon tarjeta-resultado aparecer-suave">
      <h3 class="h4">${titulo}</h3>
      <p class="calificacion-grande">${calificacion}<span class="fs-4">/10</span></p>
      <div class="progress barra-progreso my-3" role="progressbar" aria-label="Porcentaje de aciertos"
           aria-valuenow="${porcentaje}" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-bar" style="width:${porcentaje}%"></div>
      </div>
      <div class="estadisticas">
        <div class="estadistica"><strong class="marca-correcta">${correctas}</strong> Correctas</div>
        <div class="estadistica"><strong class="marca-incorrecta">${incorrectas}</strong> Incorrectas</div>
        <div class="estadistica"><strong>${porcentaje}%</strong> Aciertos</div>
        <div class="estadistica"><strong>${calificacion}</strong> Calificación</div>
      </div>
      <p>${mensaje}</p>
      <p class="small">Este resultado es solo una actividad educativa; no evalúa conocimientos médicos profesionales.</p>
      <div id="estadoGuardado" class="mb-3" role="status" aria-live="polite"></div>
      <div class="d-flex flex-wrap justify-content-center gap-2 mb-4">
        <button type="button" class="btn btn-neon-verde" id="btnReintentar"><i class="fa-solid fa-rotate-right" aria-hidden="true"></i> Volver a intentarlo</button>
        <a href="#salud" class="btn btn-neon-azul"><i class="fa-solid fa-book" aria-hidden="true"></i> Repasar temas</a>
        <a href="#inicio" class="btn btn-outline-light"><i class="fa-solid fa-house" aria-hidden="true"></i> Volver al inicio</a>
      </div>
      ${revision ? `<h4 class="h5 text-start">Preguntas para repasar</h4>${revision}` : '<p class="marca-correcta">¡Contestaste todas correctamente!</p>'}
    </div>`;

  document.getElementById("zonaExamen").classList.add("d-none");
  zona.classList.remove("d-none");
  zona.focus();
  guardarResultado();
  document.getElementById("btnReintentar").addEventListener("click", () => {
    reiniciarExamen();
    document.getElementById("examen").scrollIntoView();
    document.querySelector("#contenedorPregunta input").focus();
  });
}

/* Sesión de la persona usuaria (null si no inició sesión). */
let sesionActual = null;

function actualizarAvisoGuardado() {
  const aviso = document.getElementById("avisoGuardadoExamen");
  if (!aviso) return;
  aviso.innerHTML = sesionActual
    ? `<i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> Sesión iniciada como <strong>${escaparHTML(sesionActual.nombre)}</strong>: tu resultado se guardará en tu panel.`
    : `<i class="fa-solid fa-circle-info" aria-hidden="true"></i> Puedes contestar sin cuenta. Para guardar tu resultado y ver tu avance, <a href="login.html?destino=index.html%23examen">inicia sesión</a>.`;
}

/** Envía las respuestas a la base de datos (la calificación oficial se recalcula en el servidor). */
async function guardarResultado() {
  const caja = document.getElementById("estadoGuardado");
  if (!sesionActual) {
    caja.innerHTML = '<p class="small mb-0">Resultado no guardado: no has iniciado sesión. <a href="login.html?destino=index.html%23examen">Inicia sesión</a> para guardar tus próximos intentos.</p>';
    return;
  }
  caja.innerHTML = '<p class="small mb-0"><i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> Guardando resultado…</p>';
  try {
    const respuestas = PREGUNTAS.map((p, i) => ({ pregunta_id: p.id ?? i + 1, opcion: examen.respuestas[i] }));
    await EducDB.guardarEvaluacion(respuestas);
    caja.innerHTML = `<p class="small mb-0 marca-correcta"><i class="fa-solid fa-check" aria-hidden="true"></i> Resultado guardado. Consúltalo en <a href="${EducAuth.panelDe(sesionActual)}">tu panel</a>.</p>`;
  } catch (e) {
    caja.innerHTML = `<p class="small mb-0 marca-incorrecta"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i> No se pudo guardar: ${escaparHTML(e.message)}</p>`;
  }
}

function iniciarExamen() {
  document.getElementById("btnAnterior").addEventListener("click", () => {
    if (examen.actual > 0) irAPregunta(examen.actual - 1);
  });
  document.getElementById("btnSiguiente").addEventListener("click", () => {
    if (examen.actual < PREGUNTAS.length - 1) irAPregunta(examen.actual + 1);
  });
  document.getElementById("btnFinalizar").addEventListener("click", () => finalizarExamen(false));
  reiniciarExamen();
}

/* ---------- 8. Formularios (demostrativos, sin envío ni almacenamiento) ---------- */

function marcarCampo(campo, valido) {
  campo.classList.toggle("is-invalid", !valido);
  campo.setAttribute("aria-invalid", String(!valido));
  return valido;
}

function iniciarFormularios() {
  const formOri = document.getElementById("formOrientacion");
  formOri.addEventListener("submit", async (e) => {
    e.preventDefault();
    const categoria = document.getElementById("oriCategoria");
    const duda = document.getElementById("oriDuda");
    const v1 = marcarCampo(categoria, categoria.value !== "");
    const v2 = marcarCampo(duda, duda.value.trim().length >= 10);
    const salida = document.getElementById("resultadoOrientacion");
    if (!v1 || !v2) {
      salida.innerHTML = '<p class="marca-incorrecta mb-0"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i> Revisa los campos marcados.</p>';
      (v1 ? duda : categoria).focus();
      return;
    }
    const boton = formOri.querySelector("button[type=submit]");
    boton.disabled = true;
    try {
      // Se envía SOLO la categoría y el texto: sin nombre, correo ni cuenta.
      const folio = await EducDB.crearMensajeAnonimo(categoria.value, duda.value.trim());
      salida.innerHTML = `<div class="alerta-neon">
        <p class="mb-1"><i class="fa-solid fa-check" aria-hidden="true"></i> <strong>Tu pregunta se envió de forma anónima.</strong></p>
        <p class="mb-1">Guarda este folio para consultar la respuesta del equipo de orientación:</p>
        <p class="folio-grande" tabindex="0">${escaparHTML(folio)}</p>
        <p class="small mb-0">Nadie puede saber quién escribió la pregunta. Si es urgente, llama al <a href="tel:911">911</a> o a la Línea de la Vida <a href="tel:8009112000">800 911 2000</a>.</p></div>`;
      document.getElementById("campoFolio").value = folio;
      formOri.reset();
      [categoria, duda].forEach((c) => c.classList.remove("is-invalid"));
    } catch (err) {
      salida.innerHTML = `<p class="marca-incorrecta mb-0"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i> No se pudo enviar: ${escaparHTML(err.message)}</p>`;
    } finally {
      boton.disabled = false;
    }
  });

  const formFolio = document.getElementById("formFolio");
  formFolio.addEventListener("submit", async (e) => {
    e.preventDefault();
    const campo = document.getElementById("campoFolio");
    const salida = document.getElementById("resultadoFolio");
    if (!marcarCampo(campo, EducCalculos.folioValido(campo.value))) {
      salida.innerHTML = '<p class="marca-incorrecta mb-0"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i> El folio tiene el formato VV-XXXXXX.</p>';
      return;
    }
    try {
      const m = await EducDB.consultarFolio(campo.value);
      if (!m) {
        salida.innerHTML = '<p class="mb-0">No encontramos ese folio. Revisa que esté bien escrito.</p>';
        return;
      }
      salida.innerHTML = `<div class="burbuja-chat burbuja-usuario"><span class="small d-block">Tu pregunta · ${escaparHTML(m.categoria)}</span>${escaparHTML(m.mensaje)}</div>
        ${m.respuesta
          ? `<div class="burbuja-chat burbuja-orientador"><span class="small d-block"><i class="fa-solid fa-user-nurse" aria-hidden="true"></i> Equipo de orientación</span>${escaparHTML(m.respuesta)}</div>`
          : '<p class="small mb-0"><i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> Tu pregunta aún no tiene respuesta. Vuelve a consultar más tarde.</p>'}`;
    } catch (err) {
      salida.innerHTML = `<p class="marca-incorrecta mb-0">No se pudo consultar: ${escaparHTML(err.message)}</p>`;
    }
  });

  const formCon = document.getElementById("formContacto");
  formCon.addEventListener("submit", (e) => {
    e.preventDefault();
    const correo = document.getElementById("conCorreo");
    const tema = document.getElementById("conTema");
    const mensaje = document.getElementById("conMensaje");
    const privacidad = document.getElementById("conPrivacidad");
    const correoValor = correo.value.trim();
    const correoOk = correoValor === "" || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correoValor);
    const v = [
      marcarCampo(correo, correoOk),
      marcarCampo(tema, tema.value !== ""),
      marcarCampo(mensaje, mensaje.value.trim().length >= 10),
      marcarCampo(privacidad, correoValor === "" || privacidad.checked)
    ];
    const salida = document.getElementById("resultadoContacto");
    if (v.includes(false)) {
      salida.innerHTML = '<p class="marca-incorrecta mb-0"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i> Revisa los campos marcados.</p>';
      formCon.querySelector(".is-invalid").focus();
      return;
    }
    salida.innerHTML = `<div class="alerta-neon"><strong>Validación correcta.</strong> Este formulario es demostrativo:
      <strong>no se envió ningún mensaje</strong> porque el proyecto no tiene servidor.</div>`;
    formCon.reset();
  });
}

/* ---------- 9. Tabla de pruebas ---------- */

function renderizarPruebas() {
  document.getElementById("cuerpoPruebas").innerHTML = PRUEBAS.map(([func, proc, esperado], i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${func}</td>
      <td>${proc}</td>
      <td>${esperado}</td>
      <td>Sin ejecutar</td>
      <td><span class="estado-prueba estado-pendiente">Pendiente</span></td>
      <td>Registrar tras la prueba con usuarios.</td>
    </tr>`).join("");
}

/* ---------- 10. Inicialización ---------- */

/** Reemplaza el contenido de un arreglo sin cambiar la referencia (las demás funciones lo siguen usando). */
function reemplazarArreglo(destino, nuevos) {
  destino.splice(0, destino.length, ...nuevos);
}

/** Carga mitos, directorio, preguntas y estadísticas desde Supabase (o el modo demo). */
async function cargarDesdeBaseDeDatos() {
  try {
    const datos = await EducDB.cargarContenidoPublico();
    if (datos.mitos.length) reemplazarArreglo(MITOS, datos.mitos.map(EducDB.aApp.mito));
    if (datos.centros.length) reemplazarArreglo(DIRECTORIO, datos.centros.map(EducDB.aApp.centro));
    if (datos.preguntas.length) reemplazarArreglo(PREGUNTAS, datos.preguntas.map(EducDB.aApp.pregunta));
    if (datos.estadisticas.length) reemplazarArreglo(ESTADISTICAS_EMBARAZO, datos.estadisticas);
  } catch (e) {
    // Si la base de datos no responde, el sitio sigue funcionando con los datos de datos.js.
    console.warn("No se pudo cargar el contenido desde la base de datos:", e.message);
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  EducAuth.pintarSesion("cajaSesion").then((perfil) => { sesionActual = perfil; actualizarAvisoGuardado(); });
  await cargarDesdeBaseDeDatos();

  renderizarTemas();
  renderizarMitos();
  renderizarFiltros();
  renderizarDirectorio();
  renderizarPruebas();
  iniciarChat();
  iniciarExamen();
  iniciarFormularios();
  iniciarMapa();
  iniciarEstadistica();

  // Buscador de temas
  const campo = document.getElementById("campoBusqueda");
  campo.addEventListener("input", filtrarTemas);
  document.getElementById("formBuscador").addEventListener("submit", (e) => e.preventDefault());
  document.getElementById("btnLimpiarBusqueda").addEventListener("click", () => {
    campo.value = "";
    filtrarTemas();
    campo.focus();
  });

  // Buscador del directorio
  document.getElementById("buscadorDirectorio").addEventListener("input", renderizarDirectorio);

  // "Más información" en el directorio (delegación de eventos)
  document.getElementById("contenedorDirectorio").addEventListener("click", (e) => {
    const boton = e.target.closest(".btn-mas-info");
    if (boton) mostrarDetalleLugar(boton.dataset.id);
  });

  // Tarjetas de inicio: abrir el tema al que llevan
  document.querySelectorAll("#tarjetasInicio a").forEach((a) => {
    a.addEventListener("click", () => {
      const boton = document.querySelector(`${a.getAttribute("href")} .btn-leer-mas`);
      if (boton) alternarDetalle(boton, true);
    });
  });

  // Cerrar el menú colapsable en móvil al elegir una sección
  document.querySelectorAll("#menuPrincipal .nav-link").forEach((enlace) => {
    enlace.addEventListener("click", () => {
      const menu = document.getElementById("menuColapsable");
      if (menu.classList.contains("show")) bootstrap.Collapse.getOrCreateInstance(menu).hide();
    });
  });
});
