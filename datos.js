"use strict";
/* Datos base del sitio. Con Supabase configurado, mitos, directorio y preguntas se reemplazan por los de la base de datos. */

const PENDIENTE = "Información pendiente de verificación";

/* Fuentes oficiales reutilizables */
const F = {
  omsSalud: { nombre: "OMS — Salud sexual", url: "https://www.who.int/es/health-topics/sexual-health" },
  omsAdolescentes: { nombre: "OMS — Salud de los adolescentes", url: "https://www.who.int/es/news-room/fact-sheets/detail/adolescents-health-risks-and-solutions" },
  omsIts: { nombre: "OMS — Infecciones de transmisión sexual", url: "https://www.who.int/es/news-room/fact-sheets/detail/sexually-transmitted-infections-(stis)" },
  omsVih: { nombre: "OMS — VIH y sida", url: "https://www.who.int/es/news-room/fact-sheets/detail/hiv-aids" },
  omsAnticoncepcion: { nombre: "OMS — Planificación familiar y anticoncepción", url: "https://www.who.int/es/news-room/fact-sheets/detail/family-planning-contraception" },
  omsEmergencia: { nombre: "OMS — Anticoncepción de emergencia", url: "https://www.who.int/es/news-room/fact-sheets/detail/emergency-contraception" },
  omsEmbarazoAdol: { nombre: "OMS — Embarazo en la adolescencia", url: "https://www.who.int/es/news-room/fact-sheets/detail/adolescent-pregnancy" },
  omsViolencia: { nombre: "OMS — Violencia contra la mujer", url: "https://www.who.int/es/news-room/fact-sheets/detail/violence-against-women" },
  ssa: { nombre: "Secretaría de Salud", url: "https://www.gob.mx/salud" },
  censida: { nombre: "CENSIDA", url: "https://www.gob.mx/censida" },
  unfpa: { nombre: "UNFPA México", url: "https://mexico.unfpa.org/es" },
  isem: { nombre: "Instituto de Salud del Estado de México", url: "https://salud.edomex.gob.mx/isem/" }
};

/* ---------- 2. Datos ---------- */

/* Temas educativos. revision: true indica que requiere revisión de personal de salud o docente. */
const TEMAS = [
  {
    id: "tema-salud-sexual", icono: "fa-heart-pulse", titulo: "Salud sexual y reproductiva",
    descripcion: "Qué significa cuidar tu bienestar físico, emocional y social en la sexualidad.",
    contenido: "<p>La salud sexual es un estado de bienestar físico, emocional, mental y social relacionado con la sexualidad; no es solo la ausencia de enfermedades. Incluye vivir la sexualidad de forma segura, informada, sin coerción, discriminación ni violencia.</p><p>La salud reproductiva se refiere a poder decidir si tener hijas o hijos, cuándo y cuántos, con acceso a información y servicios.</p>",
    recomendaciones: ["Busca información en fuentes oficiales.", "Acude a revisiones en tu centro de salud.", "Habla con personas adultas de confianza o personal de salud."],
    fuentes: [F.omsSalud, F.unfpa], revision: true, palabras: "bienestar sexualidad reproductiva salud"
  },
  {
    id: "tema-pubertad", icono: "fa-seedling", titulo: "Pubertad",
    descripcion: "Cambios físicos que preparan al cuerpo para la etapa adulta.",
    contenido: "<p>La pubertad es una etapa en la que el cuerpo cambia por la acción de las hormonas. Puede incluir crecimiento rápido, aparición de vello, cambios en la piel (como acné), desarrollo de mamas, inicio de la menstruación, cambios en la voz, crecimiento de genitales y eyaculaciones nocturnas.</p><p>Comienza y avanza a ritmos distintos en cada persona. No hay una edad “correcta” exacta.</p>",
    recomendaciones: ["No te compares: cada cuerpo tiene su ritmo.", "Si algo te preocupa (dolor fuerte, cambios muy tempranos o tardíos), consulta a personal de salud."],
    fuentes: [F.omsAdolescentes, F.ssa], revision: true, palabras: "menstruacion regla vello acne voz crecimiento hormonas"
  },
  {
    id: "tema-adolescencia", icono: "fa-user-group", titulo: "Cambios durante la adolescencia",
    descripcion: "Emociones, identidad, amistades y nuevas responsabilidades.",
    contenido: "<p>Además de los cambios físicos, en la adolescencia cambian las emociones, la forma de pensar, los intereses y las relaciones. Es común sentir emociones intensas, buscar más independencia y preguntarse sobre la propia identidad.</p><p>La salud mental también es parte de la salud. Pedir ayuda es una muestra de cuidado, no de debilidad.</p>",
    recomendaciones: ["Identifica personas adultas de confianza.", "Si sientes tristeza o ansiedad persistente, busca apoyo. Línea de la Vida: 800 911 2000 (24 horas)."],
    fuentes: [F.omsAdolescentes], revision: true, palabras: "emociones identidad ansiedad tristeza salud mental"
  },
  {
    id: "tema-higiene", icono: "fa-soap", titulo: "Higiene íntima",
    descripcion: "Cuidados básicos y sencillos para la zona genital.",
    contenido: "<p>La higiene íntima diaria puede hacerse con agua y, si se desea, jabón suave en la parte externa. No es necesario usar duchas vaginales ni productos perfumados, porque pueden irritar.</p><p>Usar ropa interior limpia y cambiar toallas, tampones o copas menstruales con la frecuencia indicada ayuda a prevenir molestias.</p>",
    recomendaciones: ["Evita duchas vaginales y perfumes íntimos.", "Si hay comezón, ardor, mal olor o flujo diferente, consulta a personal de salud: no te automediques."],
    fuentes: [F.ssa], revision: true, palabras: "limpieza aseo genitales menstrual toalla flujo"
  },
  {
    id: "tema-consentimiento", icono: "fa-handshake", titulo: "Consentimiento",
    descripcion: "Una decisión libre, informada, voluntaria y que se puede retirar.",
    contenido: "<p>El consentimiento es un acuerdo <strong>libre, informado, voluntario y entusiasta</strong> para participar en una actividad. Se puede retirar en cualquier momento.</p><p>No hay consentimiento si hay presión, amenazas, chantaje, engaño, o si la persona está dormida o bajo efectos de alcohol o drogas. El silencio no significa “sí”.</p>",
    recomendaciones: ["Pregunta y respeta la respuesta.", "Decir “no” o cambiar de opinión es válido.", "Si alguien te obligó o presionó, no es tu culpa: busca ayuda."],
    fuentes: [F.omsSalud, F.unfpa], revision: true, palabras: "permiso presion acuerdo decir no obligar"
  },
  {
    id: "tema-relaciones", icono: "fa-heart", titulo: "Relaciones respetuosas",
    descripcion: "Respeto, comunicación, confianza y límites personales.",
    contenido: "<p>Una relación saludable (de amistad o noviazgo) se basa en el respeto, la comunicación, la confianza, la igualdad y el cuidado mutuo. Cada persona conserva sus amistades, sus decisiones y su privacidad.</p><p>Los celos excesivos, el control del celular, las prohibiciones o las burlas no son muestras de amor.</p>",
    recomendaciones: ["Expresa tus límites con claridad.", "Observa si te sientes libre y en calma en tu relación.", "Si sientes miedo, busca apoyo."],
    fuentes: [F.omsViolencia, F.unfpa], revision: true, palabras: "noviazgo pareja amistad celos comunicacion respeto"
  },
  {
    id: "tema-its", icono: "fa-shield-virus", titulo: "Prevención de infecciones de transmisión sexual",
    descripcion: "Cómo reducir riesgos y cuándo hacerse pruebas.",
    contenido: "<p>Las infecciones de transmisión sexual (ITS), como VIH, virus del papiloma humano (VPH), clamidia, gonorrea, sífilis o herpes, se transmiten principalmente por contacto sexual. <strong>Muchas no presentan síntomas</strong>, por eso las pruebas son importantes.</p><p>El uso correcto y constante del condón reduce mucho el riesgo. Existen vacunas para algunas, como el VPH y la hepatitis B. Varias ITS tienen tratamiento y otras pueden controlarse.</p>",
    recomendaciones: ["Usa condón en cada relación sexual.", "Pregunta en tu centro de salud por pruebas y vacunas.", "No te automediques ni compartas medicamentos."],
    fuentes: [F.omsIts, F.omsVih, F.censida], revision: true, palabras: "its ets vih sida vph herpes sifilis clamidia gonorrea condon prueba vacuna"
  },
  {
    id: "tema-anticonceptivos", icono: "fa-pills", titulo: "Métodos anticonceptivos",
    descripcion: "Opciones para prevenir el embarazo y cuáles protegen de ITS.",
    contenido: "<p>Hay métodos de barrera (condón externo e interno), hormonales (pastillas, inyecciones, parche, implante subdérmico), dispositivo intrauterino (DIU) y métodos permanentes. Los métodos de larga duración, como el implante o el DIU, son muy eficaces.</p><p><strong>Solo el condón ayuda a prevenir embarazo e ITS a la vez.</strong> La anticoncepción de emergencia puede usarse después de una relación sin protección o si falló un método; funciona mejor mientras antes se tome, no es un método de uso regular y no protege de ITS.</p>",
    recomendaciones: ["Elige el método con orientación de personal de salud.", "Usa “doble protección”: condón + otro método.", "El coito interrumpido no es un método confiable."],
    fuentes: [F.omsAnticoncepcion, F.omsEmergencia, F.ssa], revision: true, palabras: "condon pastilla implante diu inyeccion emergencia anticonceptivo metodo"
  },
  {
    id: "tema-embarazo", icono: "fa-baby", titulo: "Prevención del embarazo no planificado",
    descripcion: "Decidir con información si y cuándo tener hijas o hijos.",
    contenido: "<p>El embarazo en la adolescencia puede tener riesgos para la salud y afectar estudios y proyectos de vida. Prevenirlo implica tener información, acceso a métodos anticonceptivos y poder decidir sin presiones.</p><p>Puede haber embarazo desde la primera relación sexual con penetración vaginal sin protección.</p>",
    recomendaciones: ["Conoce y usa métodos anticonceptivos con orientación profesional.", "Si crees que puedes estar embarazada, acude pronto a un servicio de salud."],
    fuentes: [F.omsEmbarazoAdol, F.unfpa], revision: true, palabras: "embarazo adolescente prevencion plan de vida"
  },
  {
    id: "tema-mitos", icono: "fa-lightbulb", titulo: "Mitos y realidades",
    descripcion: "Creencias falsas comunes y lo que dicen las fuentes de salud.",
    contenido: "<p>Muchas ideas que circulan entre amistades o en redes sociales no son ciertas. Revisa la sección <a href=\"#mitos\">Mitos y realidades</a> para conocer las más comunes y su explicación.</p>",
    recomendaciones: ["Verifica antes de compartir.", "Prefiere fuentes oficiales con fecha y autor."],
    fuentes: [F.omsSalud], revision: false, palabras: "mito creencia falso verdad"
  },
  {
    id: "tema-derechos", icono: "fa-scale-balanced", titulo: "Derechos sexuales y reproductivos",
    descripcion: "Lo que te corresponde por ser persona: información, decisión y respeto.",
    contenido: "<p>Las y los adolescentes tienen derecho a recibir información científica y educación sexual integral, a decidir sobre su cuerpo, a vivir libres de violencia y discriminación, a la privacidad y a acceder a servicios de salud amigables y confidenciales.</p>",
    recomendaciones: ["Conoce tus derechos y los de las demás personas.", "Si un servicio te niega información, puedes acudir a otra unidad o a instancias oficiales."],
    fuentes: [F.unfpa, F.omsSalud], revision: true, palabras: "derecho privacidad confidencial decidir educacion"
  },
  {
    id: "tema-violencia", icono: "fa-hand", titulo: "Prevención de la violencia",
    descripcion: "Reconocer señales de violencia y saber dónde pedir ayuda.",
    contenido: "<p>La violencia puede ser física, psicológica, sexual, económica o digital (por ejemplo, difundir fotos íntimas sin permiso). Algunas señales: control, aislamiento, amenazas, humillaciones, golpes o presión sexual.</p><p>Nunca es culpa de quien la vive. Existen servicios que pueden orientarte y protegerte.</p>",
    recomendaciones: ["En peligro inmediato llama al 911.", "Habla con una persona adulta de confianza.", "Guarda evidencias si es seguro hacerlo."],
    fuentes: [F.omsViolencia, F.unfpa], revision: true, palabras: "violencia abuso acoso golpes maltrato control digital sexting"
  }
];

/* Mitos y realidades */
const MITOS = [
  { mito: "En la primera relación sexual no hay embarazo.", realidad: "Sí puede haber embarazo desde la primera relación con penetración vaginal sin protección.", fuente: F.omsEmbarazoAdol },
  { mito: "Si una persona se ve sana, no tiene ITS.", realidad: "Muchas ITS no tienen síntomas visibles. Solo las pruebas indicadas por personal de salud pueden confirmarlo.", fuente: F.omsIts },
  { mito: "Usar dos condones a la vez protege más.", realidad: "No. La fricción entre ellos puede romperlos. Se usa un solo condón, nuevo, en cada relación.", fuente: F.omsAnticoncepcion },
  { mito: "Los celos son una prueba de amor.", realidad: "Los celos excesivos y el control son señales de una relación no saludable y pueden ser violencia.", fuente: F.omsViolencia },
  { mito: "Si ya dijiste que sí, no puedes cambiar de opinión.", realidad: "El consentimiento se puede retirar en cualquier momento.", fuente: F.omsSalud },
  { mito: "La pastilla de emergencia sirve como método regular.", realidad: "Es para situaciones de emergencia. No sustituye un método regular y no protege de ITS.", fuente: F.omsEmergencia }
];

/* Categorías del directorio */
const CATEGORIAS = [
  { id: "todos", nombre: "Todos" },
  { id: "centros", nombre: "Centros de salud" },
  { id: "hospitales", nombre: "Hospitales y unidades médicas" },
  { id: "adolescentes", nombre: "Orientación para adolescentes" },
  { id: "psicologico", nombre: "Apoyo psicológico" },
  { id: "violencia", nombre: "Atención a la violencia" },
  { id: "juvenil", nombre: "Organizaciones de apoyo juvenil" }
];

/* Directorio local.
   Fuente principal: Catálogo CLUES, Secretaría de Salud (DGIS), cierre 2019, unidades "EN OPERACIÓN"
   del municipio de Villa Victoria (clave 15-114). Los datos no localizados en fuentes oficiales se marcan como PENDIENTE.
   tipo: "lugar" (tiene ubicación física) o "telefono" (servicio telefónico nacional). */
/** Nombre legible de una categoría del directorio. */
function nombreCategoria(id) {
  const c = CATEGORIAS.find((x) => x.id === id);
  return c ? c.nombre : id;
}

const FUENTE_CLUES = "Catálogo CLUES de la Secretaría de Salud (cierre 2019). Confirma que la unidad siga en operación.";
const DIRECTORIO = [
  {
    id: "hosp-gvb", tipo: "lugar", categoria: "hospitales",
    nombre: "Hospital Guadalupe Victoria Bicentenario",
    institucion: "Secretaría de Salud (servicios de salud pública)", clues: "MCSSA008320",
    localidad: "Villa Victoria", lat: 19.4381543, lng: -99.995998, direccion: PENDIENTE,
    servicios: "Registrado en CLUES como hospital integral (comunitario), de hospitalización. Servicios específicos para adolescentes: " + PENDIENTE + ".",
    horario: PENDIENTE, telefono: PENDIENTE, fuente: FUENTE_CLUES
  },
  {
    id: "umf-243", tipo: "lugar", categoria: "hospitales",
    nombre: "Unidad de Medicina Familiar 243 Villa Victoria (IMSS)",
    institucion: "Instituto Mexicano del Seguro Social", clues: "MCIMS000932",
    localidad: "Villa Victoria", lat: 19.4381543, lng: -99.995998, direccion: PENDIENTE,
    nota: "Referencia no oficial: Vialidad Lázaro Cárdenas s/n, Col. Jesús María, C.P. 50960. Confírmala en el directorio del IMSS.",
    servicios: "Registrada en CLUES como unidad de medicina familiar (consulta externa). Las UMF del IMSS atienden principalmente a personas derechohabientes; confirma requisitos.",
    horario: PENDIENTE, telefono: PENDIENTE, fuente: FUENTE_CLUES
  },
  {
    id: "cce-vv", tipo: "lugar", categoria: "hospitales",
    nombre: "Clínica de Consulta Externa Villa Victoria",
    institucion: "Servicios médicos estatales (según CLUES)", clues: "MCSME001365",
    localidad: "Villa Victoria", lat: 19.4381543, lng: -99.995998, direccion: PENDIENTE,
    servicios: "Registrada en CLUES como unidad de consulta externa. Población que atiende y servicios: " + PENDIENTE + ".",
    horario: PENDIENTE, telefono: PENDIENTE, fuente: FUENTE_CLUES
  },
  {
    id: "umr-gavia", tipo: "lugar", categoria: "hospitales",
    nombre: "Unidad Médica Rural San Luis (IMSS-Bienestar)",
    institucion: "IMSS Régimen Bienestar", clues: "MCIMO000204",
    localidad: "San Luis La Gavia", direccion: PENDIENTE,
    servicios: "Registrada en CLUES como unidad médica rural de consulta externa.",
    horario: PENDIENTE, telefono: PENDIENTE, fuente: FUENTE_CLUES
  },
  {
    id: "umr-loma", tipo: "lugar", categoria: "hospitales",
    nombre: "Unidad Médica Rural Loma de San José (IMSS-Bienestar)",
    institucion: "IMSS Régimen Bienestar", clues: "MCIMO000233",
    localidad: "Loma de San José", direccion: PENDIENTE,
    servicios: "Registrada en CLUES como unidad médica rural de consulta externa.",
    horario: PENDIENTE, telefono: PENDIENTE, fuente: FUENTE_CLUES
  },
  { id: "cs-palizada", tipo: "lugar", categoria: "centros", nombre: "Centro de Salud Palizada", institucion: "Secretaría de Salud", clues: "MCSSA008390", localidad: "Palizada", lat: 19.5047605, lng: -100.1012829, direccion: PENDIENTE, servicios: "Registrado en CLUES como unidad rural de consulta externa (2 núcleos básicos).", horario: PENDIENTE, telefono: PENDIENTE, fuente: FUENTE_CLUES },
  { id: "cs-suchitepec", tipo: "lugar", categoria: "centros", nombre: "Centro de Salud San Diego Suchitepec", institucion: "Secretaría de Salud", clues: "MCSSA008426", localidad: "San Diego Suchitepec", lat: 19.5281406, lng: -100.027342, direccion: PENDIENTE, servicios: "Registrado en CLUES como unidad rural de consulta externa (2 núcleos básicos).", horario: PENDIENTE, telefono: PENDIENTE, fuente: FUENTE_CLUES },
  { id: "cs-altamirano", tipo: "lugar", categoria: "centros", nombre: "Centro de Salud San Agustín Altamirano", institucion: "Secretaría de Salud", clues: "MCSSA008501", localidad: "San Agustín Altamirano Primera Sección", direccion: PENDIENTE, servicios: "Registrado en CLUES como unidad rural de consulta externa (2 núcleos básicos).", horario: PENDIENTE, telefono: PENDIENTE, fuente: FUENTE_CLUES },
  { id: "cs-sanmarcos", tipo: "lugar", categoria: "centros", nombre: "Centro de Salud San Marcos de la Loma", institucion: "Secretaría de Salud", clues: "MCSSA008443", localidad: "San Marcos de la Loma", direccion: PENDIENTE, servicios: "Registrado en CLUES como unidad rural de consulta externa (2 núcleos básicos).", horario: PENDIENTE, telefono: PENDIENTE, fuente: FUENTE_CLUES },
  { id: "cs-santiago", tipo: "lugar", categoria: "centros", nombre: "Centro de Salud Santiago del Monte", institucion: "Secretaría de Salud", clues: "MCSSA008455", localidad: "Santiago del Monte", direccion: PENDIENTE, servicios: "Registrado en CLUES como unidad rural de consulta externa (2 núcleos básicos).", horario: PENDIENTE, telefono: PENDIENTE, fuente: FUENTE_CLUES },
  { id: "cs-casas", tipo: "lugar", categoria: "centros", nombre: "Centro de Salud Casas Coloradas", institucion: "Secretaría de Salud", clues: "MCSSA008332", localidad: "Casas Coloradas", lat: 19.4730813, lng: -100.0537447, direccion: PENDIENTE, servicios: "Registrado en CLUES como unidad rural de consulta externa (2 núcleos básicos).", horario: PENDIENTE, telefono: PENDIENTE, fuente: FUENTE_CLUES },
  { id: "cs-turcio", tipo: "lugar", categoria: "centros", nombre: "Centro de Salud Turcio", institucion: "Secretaría de Salud", clues: "MCSSA008472", localidad: "Turcio Segunda Sección", lat: 19.3334721, lng: -99.9675754, direccion: PENDIENTE, servicios: "Registrado en CLUES como unidad rural de consulta externa (2 núcleos básicos).", horario: PENDIENTE, telefono: PENDIENTE, fuente: FUENTE_CLUES },
  { id: "cs-capulin", tipo: "lugar", categoria: "centros", nombre: "Centro de Salud El Capulín", institucion: "Secretaría de Salud", clues: "MCSSA016930", localidad: "El Capulín", lat: 19.4871116, lng: -100.0956261, direccion: PENDIENTE, servicios: "Registrado en CLUES como unidad rural de consulta externa (2 núcleos básicos).", horario: PENDIENTE, telefono: PENDIENTE, fuente: FUENTE_CLUES },
  {
    id: "dif-vv", tipo: "lugar", categoria: "psicologico",
    nombre: "Sistema Municipal DIF Villa Victoria",
    institucion: "Sistema para el Desarrollo Integral de la Familia (municipal)", clues: "MCDIF000391",
    localidad: "Villa Victoria", lat: 19.4381543, lng: -99.995998, direccion: PENDIENTE,
    servicios: "Registrado en CLUES como establecimiento de asistencia social. Su Manual de Políticas y Procedimientos 2022-2024 (publicado en villavictoria.edomex.gob.mx) incluye un apartado de Psicología. Requisitos y disponibilidad actual: " + PENDIENTE + ".",
    horario: PENDIENTE, telefono: PENDIENTE,
    fuente: "CLUES 2019 y Manual de Políticas y Procedimientos del SMDIF Villa Victoria 2022-2024."
  },
  {
    id: "linea-vida", tipo: "telefono", categoria: "psicologico",
    nombre: "Línea de la Vida (servicio telefónico nacional)",
    institucion: "Secretaría de Salud — Comisión Nacional de Salud Mental y Adicciones",
    localidad: "Nacional (atiende también a Villa Victoria)", direccion: "No aplica: servicio telefónico",
    servicios: "Orientación telefónica en salud mental, crisis emocionales, consumo de sustancias e ideación suicida; puede canalizar a servicios especializados.",
    horario: "24 horas, todos los días", telefono: "800 911 2000",
    fuente: "Secretaría de Salud (difusión oficial de la Línea de la Vida)."
  },
  {
    id: "emergencias-911", tipo: "telefono", categoria: "violencia",
    nombre: "Número de emergencias 911",
    institucion: "Sistema Nacional de Atención de Llamadas de Emergencia",
    localidad: "Nacional (atiende también a Villa Victoria)", direccion: "No aplica: servicio telefónico",
    servicios: "Atención de emergencias, incluidas situaciones de violencia o riesgo inmediato.",
    horario: "24 horas, todos los días", telefono: "911",
    fuente: "Número único de emergencias en México."
  }
];

/* Coordenadas: centro aproximado de la LOCALIDAD (OpenStreetMap/Nominatim), no la puerta del establecimiento.
   Los lugares sin lat/lng no se dibujan en el mapa; solo aparecen en la lista. */

/* Embarazo adolescente en Villa Victoria: nacimientos registrados de madres de 10 a 19 años.
   Fuente: COESPO Estado de México con base en INEGI, Estadísticas de Natalidad; GEPEA/ENAPEA para 2019. */
const ESTADISTICAS_EMBARAZO = [
  { anio: 2019, ambito: "Villa Victoria", total: null, menores_15: null, de_15_19: null, porcentaje: 18.54,
    fuente: "Informe GEPEA Estado de México (ENAPEA), con datos de INEGI", url: "https://www.gob.mx/cms/uploads/attachment/file/628537/Informe_GEPEA_EDOMEX_FINAL.pdf" },
  { anio: 2020, ambito: "Villa Victoria", total: 424, menores_15: 3, de_15_19: 421, porcentaje: 18.56,
    fuente: "COESPO Estado de México, Embarazo adolescente 2020 (INEGI)", url: "https://coespo.edomex.gob.mx/sites/coespo.edomex.gob.mx/files/files/2022/EMBARAZO%20ADOLESCENTE%202020%20-%20DIGITAL.pdf" },
  { anio: 2020, ambito: "Estado de México", total: 27157, menores_15: 348, de_15_19: 26809, porcentaje: 14.72,
    fuente: "COESPO Estado de México, Embarazo adolescente 2020 (INEGI)", url: "https://coespo.edomex.gob.mx/sites/coespo.edomex.gob.mx/files/files/2022/EMBARAZO%20ADOLESCENTE%202020%20-%20DIGITAL.pdf" },
  { anio: 2023, ambito: "Villa Victoria", total: 402, menores_15: 7, de_15_19: 395, porcentaje: 17.75,
    fuente: "COESPO Estado de México, Embarazo adolescente 2023 (INEGI, nacimientos registrados)", url: "https://coespo.edomex.gob.mx/sites/coespo.edomex.gob.mx/files/files/PDF/Embarazo_Adolescente_2023%20digital%20(1).pdf" }
];

/* Preguntas del examen (respuesta = índice de la opción correcta) */
const PREGUNTAS = [
  { tema: "Consentimiento", texto: "¿Qué significa el consentimiento?",
    opciones: ["Aceptar por presión.", "Una decisión libre, informada y voluntaria.", "Hacer siempre lo que otra persona pide.", "No poder cambiar de opinión."],
    respuesta: 1, explicacion: "El consentimiento es libre, informado y voluntario, y se puede retirar en cualquier momento." },
  { tema: "Fuentes confiables", texto: "¿Dónde es recomendable consultar información sobre salud?",
    opciones: ["Publicaciones sin verificar.", "Únicamente con amigos.", "Fuentes sanitarias oficiales y profesionales.", "Mensajes anónimos sin referencias."],
    respuesta: 2, explicacion: "Las fuentes oficiales (Secretaría de Salud, OMS, CENSIDA, UNFPA) y el personal de salud ofrecen información verificada." },
  { tema: "Relaciones saludables", texto: "¿Qué caracteriza una relación saludable?",
    opciones: ["Control constante.", "Presión.", "Respeto, comunicación y límites personales.", "Prohibir amistades."],
    respuesta: 2, explicacion: "El respeto, la comunicación y los límites son la base; el control y la presión son señales de alerta." },
  { tema: "Salud sexual", texto: "¿Qué hacer ante una duda médica?",
    opciones: ["Confiar en cualquier consejo de internet.", "Ignorar síntomas.", "Consultar personal de salud capacitado.", "Seguir recomendaciones sin verificar."],
    respuesta: 2, explicacion: "Solo el personal de salud puede valorar síntomas y dar indicaciones adecuadas." },
  { tema: "Prevención de infecciones", texto: "¿Qué afirmación sobre las infecciones de transmisión sexual es correcta?",
    opciones: ["Todas se identifican solo por apariencia.", "Algunas pueden no presentar síntomas.", "Nunca requieren atención.", "No hay formas de reducir el riesgo."],
    respuesta: 1, explicacion: "Muchas ITS no tienen síntomas; por eso existen las pruebas. El condón reduce el riesgo." },
  { tema: "Anticonceptivos", texto: "¿Qué método ayuda a prevenir tanto el embarazo como las infecciones de transmisión sexual?",
    opciones: ["Pastillas anticonceptivas.", "Implante subdérmico.", "Condón usado correctamente en cada relación.", "Coito interrumpido."],
    respuesta: 2, explicacion: "Según la OMS, el condón es el método que ofrece doble protección: embarazo e ITS. Los métodos hormonales no protegen de ITS." },
  { tema: "Adolescencia", texto: "¿Cuál afirmación sobre la pubertad es correcta?",
    opciones: ["Ocurre igual y a la misma edad en todas las personas.", "Es una enfermedad que requiere tratamiento.", "Es una etapa de cambios físicos y emocionales que avanza a ritmos distintos en cada persona.", "Solo implica cambios emocionales."],
    respuesta: 2, explicacion: "La pubertad es una etapa normal del desarrollo; su inicio y ritmo varían entre personas." },
  { tema: "Derechos sexuales", texto: "¿Cuál es un derecho sexual y reproductivo de las y los adolescentes?",
    opciones: ["Recibir información científica y servicios de salud con respeto y confidencialidad.", "Solo recibir información cuando cumplan 21 años.", "Que otras personas decidan sobre su cuerpo.", "Ser atendidos solo si nadie se entera de su duda."],
    respuesta: 0, explicacion: "Las y los adolescentes tienen derecho a información y servicios de salud de calidad, con privacidad y sin discriminación." },
  { tema: "Prevención de violencia", texto: "¿Cuál de estas conductas es una señal de violencia en el noviazgo?",
    opciones: ["Respetar las decisiones de la otra persona.", "Revisar el celular sin permiso y controlar con quién hablas.", "Platicar sobre lo que les molesta.", "Pasar tiempo con sus propias amistades."],
    respuesta: 1, explicacion: "El control y la vigilancia son formas de violencia psicológica o digital. Ante peligro, llama al 911." },
  { tema: "Lugares de orientación", texto: "En Villa Victoria, ¿dónde puedes solicitar información y atención sobre salud sexual?",
    opciones: ["En redes sociales anónimas.", "En un centro de salud o unidad médica pública.", "En ningún lugar, debo resolverlo sola o solo.", "Solo con personas desconocidas en internet."],
    respuesta: 1, explicacion: "Los centros de salud y unidades médicas públicas son lugares adecuados para pedir orientación. Consulta el directorio local." }
];

/* Plan de pruebas de usabilidad. Todas inician como "Pendiente": no se inventan resultados. */
const PRUEBAS = [
  ["Menú de navegación", "Pulsar cada opción del menú en computadora y celular.", "Lleva a la sección correcta y marca la opción activa."],
  ["Enlaces internos", "Pulsar “Explorar temas”, “Buscar orientación” y tarjetas de inicio.", "Desplaza a la sección o tema indicado."],
  ["Buscador de temas", "Escribir “condón” y luego “xyz”.", "Filtra tarjetas; con “xyz” muestra mensaje de sin coincidencias."],
  ["Formularios", "Enviar vacíos, con correo inválido y con datos válidos.", "Muestra errores con texto e icono; con datos válidos aclara que es demostrativo."],
  ["Acordeones y mitos", "Abrir y cerrar preguntas frecuentes; revelar mitos.", "Se expanden/colapsan y actualizan aria-expanded."],
  ["Contraste", "Revisar textos y botones con un verificador de contraste (WCAG AA).", "Relación de contraste mínima 4.5:1 en texto normal."],
  ["Navegación por teclado", "Recorrer la página solo con Tab, Shift+Tab, Enter y Espacio.", "Todo es alcanzable y el foco es visible."],
  ["Lector de pantalla", "Recorrer con NVDA, VoiceOver o TalkBack.", "Se anuncian títulos, etiquetas, estados y mensajes."],
  ["Diseño móvil", "Abrir en celular (360 px) y tableta.", "Sin desplazamiento horizontal; menú colapsable funcional."],
  ["Directorio: tarjetas e imágenes", "Revisar tarjetas; bloquear una imagen para probar respaldo.", "Muestra datos, texto alternativo e imagen de respaldo."],
  ["Directorio: filtros y buscador", "Filtrar por categoría y buscar “Palizada”.", "Filtra sin recargar; muestra aviso si no hay resultados."],
  ["Directorio: mapas", "Pulsar “Ver ubicación” en varias tarjetas.", "Abre una búsqueda del establecimiento en un mapa en pestaña nueva."],
  ["Directorio: verificación de datos", "Comparar datos con fuentes oficiales o por llamada.", "Datos confirmados; los no confirmados dicen “pendiente de verificación”."],
  ["Asistente: preguntas sugeridas", "Pulsar cada pregunta rápida.", "Responde según la categoría."],
  ["Asistente: envío de mensajes", "Escribir una pregunta y pulsar Enter.", "Se muestra el mensaje y la respuesta."],
  ["Asistente: servicios locales", "Preguntar “¿dónde hay un centro de salud?”.", "Muestra tarjetas pertinentes del directorio."],
  ["Asistente: cierre y móvil", "Cerrar con el botón y con Esc; abrir en celular.", "Se cierra y regresa el foco; ocupa la pantalla en celular."],
  ["Asistente: privacidad", "Recargar la página tras conversar; revisar almacenamiento del navegador.", "La conversación no se conserva ni se guarda."],
  ["Examen: preguntas pendientes", "Finalizar dejando preguntas sin contestar.", "Avisa cuáles faltan y permite volver a ellas."],
  ["Examen: cálculo de puntuación", "Contestar con un número conocido de aciertos.", "Porcentaje y calificación correctos; cambiar respuesta no cuenta doble."],
  ["Examen: revisión y mensajes", "Revisar resultados en los 4 rangos.", "Muestra mensaje correcto y explicación de preguntas falladas."],
  ["Examen: repetir intento", "Pulsar “Volver a intentarlo”.", "El examen inicia desde cero."]
];

/* ---------- 3. Temas y buscador ---------- */
