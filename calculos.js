"use strict";
/*
 * Funciones de cálculo puras (sin DOM). Las usan la página, los paneles y las
 * pruebas automatizadas de tests/pruebas.html.
 */
const EducCalculos = {
  /** Recibe un arreglo de booleanos (true = acierto) y devuelve la calificación. */
  calificar(aciertos) {
    const total = aciertos.length;
    const correctas = aciertos.filter(Boolean).length;
    const porcentaje = total ? Math.round((correctas / total) * 10000) / 100 : 0;
    const calificacion10 = total ? Math.round((correctas / total) * 100) / 10 : 0;
    return { correctas, incorrectas: total - correctas, total, porcentaje, calificacion10 };
  },

  /** Mensaje de retroalimentación según el porcentaje de aciertos. */
  nivel(porcentaje) {
    if (porcentaje <= 30) return { clave: "bajo", titulo: "Puedes seguir aprendiendo", mensaje: "Te sugerimos repasar los temas de consentimiento, prevención de ITS y anticonceptivos, y volver a intentarlo." };
    if (porcentaje <= 60) return { clave: "medio", titulo: "Vas por buen camino", mensaje: "Revisa las explicaciones de las preguntas falladas y lee los temas relacionados para mejorar." };
    if (porcentaje <= 80) return { clave: "bueno", titulo: "¡Buen trabajo!", mensaje: "Refuerza tus conocimientos con las explicaciones de abajo y la sección de mitos y realidades." };
    return { clave: "excelente", titulo: "¡Excelente resultado!", mensaje: "Sigue consultando información confiable y comparte fuentes oficiales con tus amistades." };
  },

  /** Distancia en km entre dos coordenadas (fórmula de Haversine). */
  distanciaKm(lat1, lng1, lat2, lng2) {
    const rad = (g) => (g * Math.PI) / 180;
    const dLat = rad(lat2 - lat1);
    const dLng = rad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  },

  /** Devuelve los lugares con coordenadas, ordenados del más cercano al más lejano. */
  ordenarPorDistancia(lugares, lat, lng) {
    return lugares
      .filter((l) => typeof l.lat === "number" && typeof l.lng === "number")
      .map((l) => ({ ...l, distancia: EducCalculos.distanciaKm(lat, lng, l.lat, l.lng) }))
      .sort((a, b) => a.distancia - b.distancia);
  },

  /** Folio del chat anónimo: VV- seguido de 6 letras o números. */
  folioValido(folio) {
    return /^VV-[A-Z0-9]{6}$/.test(String(folio).trim().toUpperCase());
  },

  /** Diferencia en puntos porcentuales entre dos porcentajes (a - b), con 2 decimales. */
  diferenciaPuntos(a, b) {
    return Math.round((a - b) * 100) / 100;
  },

  /** Proporción de nacimientos de madres menores de 15 años sobre el total adolescente. */
  proporcionMenores15(registro) {
    if (!registro || !registro.total) return null;
    return Math.round((registro.menores_15 / registro.total) * 10000) / 100;
  },

  /** Resumen agregado y anónimo de evaluaciones (mismo formato que la RPC estadisticas_publicas). */
  resumenEvaluaciones(evaluaciones, respuestas, preguntas, mensajes, usuarios) {
    const n = evaluaciones.length;
    const promedio = n ? Math.round((evaluaciones.reduce((s, e) => s + Number(e.porcentaje), 0) / n) * 100) / 100 : 0;
    const porTema = {};
    respuestas.forEach((r) => {
      const p = preguntas.find((x) => x.id === r.pregunta_id);
      if (!p) return;
      porTema[p.tema] = porTema[p.tema] || { tema: p.tema, aciertos: 0, total: 0 };
      porTema[p.tema].total += 1;
      if (r.es_correcta) porTema[p.tema].aciertos += 1;
    });
    return {
      evaluaciones: n,
      promedio,
      usuarios: usuarios || 0,
      mensajes: mensajes ? mensajes.length : 0,
      respondidos: mensajes ? mensajes.filter((m) => m.estado === "respondido").length : 0,
      por_tema: Object.values(porTema)
        .map((t) => ({ tema: t.tema, porcentaje: Math.round((t.aciertos / t.total) * 10000) / 100 }))
        .sort((a, b) => a.porcentaje - b.porcentaje)
    };
  }
};
