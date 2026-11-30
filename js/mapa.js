"use strict";
/*
 * Mapa de centros de atención médica para jóvenes (Leaflet + OpenStreetMap)
 * con geolocalización: "Usar mi ubicación" ordena los centros por distancia.
 * La ubicación se calcula solo en el navegador; no se envía ni se guarda.
 */
const COLORES_MAPA = { centros: "#22d3ff", hospitales: "#3dff9a", psicologico: "#b98cff", violencia: "#ff6b9d", adolescentes: "#ffc83c", juvenil: "#ffc83c" };
const CENTRO_VILLA_VICTORIA = [19.4381543, -99.995998];

let mapaLeaflet = null;
let marcadorPersona = null;

function urlComoLlegar(lugar) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lugar.lat},${lugar.lng}`;
}

function popupLugar(lugar) {
  return `<strong>${escaparHTML(lugar.nombre)}</strong><br>
    ${escaparHTML(lugar.institucion)}<br>
    <small>Localidad: ${escaparHTML(lugar.localidad)} (ubicación aproximada)</small><br>
    <a href="${urlComoLlegar(lugar)}" target="_blank" rel="noopener noreferrer">Cómo llegar</a>`;
}

function itemCercano(lugar) {
  const distancia = typeof lugar.distancia === "number" ? `<span class="badge text-bg-dark ms-1">${lugar.distancia.toFixed(1)} km</span>` : "";
  return `<li class="item-cercano">
      <button type="button" class="btn btn-link p-0 text-start btn-centrar" data-lat="${lugar.lat}" data-lng="${lugar.lng}">
        <span class="punto-mapa" style="background:${COLORES_MAPA[lugar.categoria] || "#22d3ff"}" aria-hidden="true"></span>${escaparHTML(lugar.nombre)}
      </button>${distancia}
      <span class="d-block small texto-suave">${escaparHTML(lugar.localidad)} · ${escaparHTML(nombreCategoria(lugar.categoria))}</span>
    </li>`;
}

function pintarListaCercanos(lugares) {
  const lista = document.getElementById("listaCercanos");
  lista.innerHTML = lugares.map(itemCercano).join("");
}

function iniciarMapa() {
  const contenedor = document.getElementById("mapaCentros");
  if (!contenedor) return;
  const lugares = DIRECTORIO.filter((l) => typeof l.lat === "number" && typeof l.lng === "number");
  const estado = document.getElementById("estadoUbicacion");

  if (typeof L === "undefined") {
    contenedor.innerHTML = '<p class="p-3">No se pudo cargar el mapa (revisa tu conexión a internet). La lista de centros sigue disponible abajo.</p>';
    pintarListaCercanos(lugares);
    return;
  }

  mapaLeaflet = L.map(contenedor, { scrollWheelZoom: false }).setView(CENTRO_VILLA_VICTORIA, 11);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(mapaLeaflet);

  // Varios lugares comparten el centro de la cabecera: se separan un poco para que todos sean visibles.
  const repetidos = {};
  lugares.forEach((l) => {
    const clave = `${l.lat},${l.lng}`;
    const k = (repetidos[clave] = (repetidos[clave] || 0) + 1) - 1;
    const desplazamiento = k * 0.0025;
    L.circleMarker([l.lat + desplazamiento, l.lng + desplazamiento], {
      radius: 9, color: "#0b1020", weight: 2, fillColor: COLORES_MAPA[l.categoria] || "#22d3ff", fillOpacity: 0.95
    }).addTo(mapaLeaflet).bindPopup(popupLugar(l));
  });
  pintarListaCercanos(lugares);

  document.getElementById("listaCercanos").addEventListener("click", (e) => {
    const b = e.target.closest(".btn-centrar");
    if (b) mapaLeaflet.setView([Number(b.dataset.lat), Number(b.dataset.lng)], 14);
  });

  document.getElementById("btnMiUbicacion").addEventListener("click", () => {
    if (!navigator.geolocation) {
      estado.textContent = "Tu navegador no permite obtener la ubicación.";
      return;
    }
    estado.textContent = "Buscando tu ubicación…";
    navigator.geolocation.getCurrentPosition((pos) => {
      const { latitude: lat, longitude: lng } = pos.coords;
      const ordenados = EducCalculos.ordenarPorDistancia(lugares, lat, lng);
      pintarListaCercanos(ordenados);
      if (marcadorPersona) marcadorPersona.remove();
      marcadorPersona = L.marker([lat, lng]).addTo(mapaLeaflet).bindPopup("Estás aquí (aproximado)").openPopup();
      mapaLeaflet.setView([lat, lng], 12);
      const primero = ordenados[0];
      estado.textContent = primero ? `El centro más cercano es ${primero.nombre}, a unos ${primero.distancia.toFixed(1)} km en línea recta.` : "Sin centros con coordenadas.";
    }, () => {
      estado.textContent = "No se pudo obtener tu ubicación (permiso denegado o sin señal). Puedes elegir un centro de la lista.";
    }, { enableHighAccuracy: false, timeout: 10000 });
  });
}
