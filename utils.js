"use strict";
/* Utilidades compartidas por todas las páginas. */
"use strict";

/* ---------- 1. Utilidades ---------- */

/** Quita acentos y pasa a minúsculas para comparar textos. */
function normalizar(texto) {
  return String(texto).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
}

/** Escapa texto escrito por la persona usuaria antes de mostrarlo en HTML. */
function escaparHTML(texto) {
  return String(texto)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
