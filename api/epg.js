export default function handler(req, res) {
  // Permitir que páginas web externas y reproductores lean el EPG sin errores de CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // ====================================================================
  // 1. FECHAS EXACTAS (PRIORIDAD MÁXIMA - NO SE REPITE EL DÍA NORMAL)
  // Usa el formato "YYYY-MM-DD" (ejemplo: "2026-12-31")
  // ====================================================================
  const programacionPorFecha = {
    "2026-12-31": [
      { inicio: "09:00", fin: "10:00", titulo: "películas", desc: ".", categoria: "películas" },
      { inicio: "10:00", fin: "10:30", titulo: "magazine zuliano", desc: ".", categoria: "entrevista" },
      { inicio: "10:30", fin: "12:00", titulo: "películas", desc: ".", categoria: "películas" },
      { inicio: "12:00", fin: "15:00", titulo: "especial", desc: ".", categoria: "películas" },
      { inicio: "15:00", fin: "19:00", titulo: "Evento Gaitero", desc: "Lo mejor del año en Canal C del Zulia.", categoria: "Especial" },
      { inicio: "19:00", fin: "19:30", titulo: "Especial del canal", desc: "Transmisión especial de cierre de año.", categoria: "Especial" },
      { inicio: "19:30", fin: "24:00", titulo: "Cine C", desc: "Especial de cine para despedir el año y recibir el 2027.", categoria: "películas" }
    ]
  };

  // ====================================================================
  // 2. PROGRAMACIÓN NORMAL POR DÍA DE LA SEMANA (Formato 24h)
  // ====================================================================
  const parrillaDiariaEstandar = [
    { inicio: "00:00", fin: "03:00", titulo: "musica", desc: ".", categoria: "Nocturno" },
    { inicio: "03:00", fin: "06:00", titulo: "Canal C Musica", desc: "Espacio de continuidad.", categoria: "musica" },
    { inicio: "06:00", fin: "08:00", titulo: "sin programacion", desc: ".", categoria: "Noticias" },
    { inicio: "08:00", fin: "08:30", titulo: "Secreto y Prosperidad", desc: "Bloque de motivación, reflexión y bienestar personal.", categoria: "Bienestar" },
    { inicio: "08:30", fin: "10:00", titulo: "Sin programación", desc: "Espacio de continuidad.", categoria: "" },
    { inicio: "10:00", fin: "10:30", titulo: "Magazine Zuliano", desc: "Actualidad, entrevistas, cultura y entretenimiento de la región.", categoria: "Variedades" },
    { inicio: "10:30", fin: "13:00", titulo: "Sin programación", desc: "Espacio de continuidad.", categoria: "" },
    { inicio: "13:00", fin: "15:00", titulo: "sin programacion", desc: ".", categoria: "Opinión" },
    { inicio: "15:00", fin: "15:30", titulo: "Magazine Zuliano (Repetición)", desc: "Resumen y repetición de la edición matutina.", categoria: "Variedades" },
    { inicio: "15:30", fin: "18:00", titulo: "Sin programación", desc: "Espacio de continuidad.", categoria: "" },
    { inicio: "18:00", fin: "19:00", titulo: "sin programacion", desc: ".", categoria: "Noticias" },
    { inicio: "19:00", fin: "24:00", titulo: "Sin programación", desc: "Espacio de continuidad.", categoria: "" }
  ];

  const programacionSemanal = {
    lunes: [...parrillaDiariaEstandar],
    martes: [...parrillaDiariaEstandar],
    miercoles: [...parrillaDiariaEstandar],
    jueves: [...parrillaDiariaEstandar],
    viernes: [...parrillaDiariaEstandar],
    sabado: [
      { inicio: "00:00", fin: "04:00", titulo: "Retransmisión Señal TVES", desc: "Programación especial nocturna.", categoria: "Nocturno" },
      { inicio: "04:00", fin: "24:00", titulo: "Programación de Fin de Semana", desc: "Espacio de continuidad y retransmisiones especiales.", categoria: "Variedades" }
    ],
    domingo: [
      { inicio: "00:00", fin: "04:00", titulo: "Retransmisión Señal TVES", desc: "Programación especial nocturna.", categoria: "Nocturno" },
      { inicio: "04:00", fin: "24:00", titulo: "Programación de Fin de Semana", desc: "Espacio de continuidad y retransmisiones especiales.", categoria: "Variedades" }
    ]
  };

  const diasSemana = [
    "domingo",
    "lunes",
    "martes",
    "miercoles",
    "jueves",
    "viernes",
    "sabado"
  ];

  function escapeXML(str = "") {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function formatISOFecha(dateObj) {
    const yyyy = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const day = String(dateObj.getDate()).padStart(2, "0");
    return `${yyyy}-${month}-${day}`;
  }

  function formatDateXML(dateObj, hhmm) {
    const [hh, mm] = hhmm.split(":").map(Number);
    const d = new Date(dateObj);

    if (hh === 24) {
      d.setDate(d.getDate() + 1);
      d.setHours(0, mm, 0, 0);
    } else {
      d.setHours(hh, mm, 0, 0);
    }

    const yyyy = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const hour = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");

    return `${yyyy}${month}${day}${hour}${min}00 -0400`;
  }

  // Fecha actual en hora de Venezuela (America/Caracas)
  const ahoraVE = new Date(
    new Date().toLocaleString("en-US", { timeZone: "America/Caracas" })
  );
  ahoraVE.setHours(0, 0, 0, 0);

  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  xml += `<!DOCTYPE tv SYSTEM "xmltv.dtd">\n`;
  xml += `<tv generator-info-name="Canal C del Zulia EPG Diario" generator-info-url="https://canalc.vercel.app" source-info-name="Canal C del Zulia">\n`;
  xml += `  <channel id="CanalCdelZulia.ve@HD">\n`;
  xml += `    <display-name lang="es">Canal C del Zulia</display-name>\n`;
  xml += `    <icon src="https://i.postimg.cc/mrp5CGmj/Canal-C-del-Zulia-online.png" />\n`;
  xml += `    <url>https://canalc.vercel.app</url>\n`;
  xml += `  </channel>\n\n`;

  // Solo el día actual (24 horas): se rota automáticamente cada día en hora de Venezuela
  const claveFecha = formatISOFecha(ahoraVE);
  const nombreDia = diasSemana[ahoraVE.getDay()];

  const programasDelDia = Object.prototype.hasOwnProperty.call(programacionPorFecha, claveFecha)
    ? programacionPorFecha[claveFecha]
    : (programacionSemanal[nombreDia] || []);

  for (const p of programasDelDia) {
    const startStr = formatDateXML(ahoraVE, p.inicio);
    const stopStr = formatDateXML(ahoraVE, p.fin);

    xml += `  <programme start="${startStr}" stop="${stopStr}" channel="CanalCdelZulia.ve@HD">\n`;
    xml += `    <title lang="es">${escapeXML(p.titulo)}</title>\n`;
    xml += `    <desc lang="es">${escapeXML(p.desc)}</desc>\n`;
    if (p.categoria) {
      xml += `    <category lang="es">${escapeXML(p.categoria)}</category>\n`;
    }
    xml += `  </programme>\n`;
  }

  xml += `</tv>`;

  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate");
  res.status(200).send(xml);
}
