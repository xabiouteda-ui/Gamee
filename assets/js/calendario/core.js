// Calendario laboral: festivos por comunidad, días laborables y puentes. Sin DOM: se prueba con Node (tests/unit-calendario.mjs).
// Los datos salen de data/calendario-<año>.json (relación oficial de fiestas laborales publicada en el BOE).

export const COMUNIDADES = {
  andalucia: "Andalucía", aragon: "Aragón", asturias: "Asturias", baleares: "Illes Balears", canarias: "Canarias",
  cantabria: "Cantabria", "castilla-la-mancha": "Castilla-La Mancha", "castilla-y-leon": "Castilla y León", cataluna: "Cataluña",
  "comunidad-valenciana": "Comunitat Valenciana", extremadura: "Extremadura", galicia: "Galicia", madrid: "Comunidad de Madrid",
  murcia: "Región de Murcia", navarra: "Navarra", "pais-vasco": "País Vasco", "la-rioja": "La Rioja", ceuta: "Ceuta", melilla: "Melilla",
};

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

// Fechas como "AAAA-MM-DD" en UTC para no depender de la zona horaria.
export const parse = (s) => new Date(s + "T00:00:00Z");
export const iso = (d) => d.toISOString().slice(0, 10);
export const addDays = (s, n) => { const d = parse(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
export const weekday = (s) => parse(s).getUTCDay();
export const isWeekend = (s) => { const w = weekday(s); return w === 0 || w === 6; };
export const diaSemana = (s) => DIAS[weekday(s)];
export const fechaLarga = (s, conDia = true) => { const d = parse(s); return `${conDia ? DIAS[d.getUTCDay()] + " " : ""}${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`; };
export const nombreMes = (m) => MESES[m];

// Festivos de una comunidad (y, en Canarias, de una isla; en Cataluña, Arán).
// opciones: { isla, aran, locales: ["AAAA-MM-DD", ...] }
export function festivos(data, ccaa, opciones = {}) {
  if (!COMUNIDADES[ccaa]) throw new Error("Comunidad desconocida: " + ccaa);
  let lista = data.festivos
    .filter((f) => f.ambito === "todas" || f.ambito.includes(ccaa))
    .map((f) => ({ fecha: f.fecha, nombre: f.nombre, tipo: f.tipo }));
  if (ccaa === "canarias" && opciones.isla) {
    const i = data.islasCanarias.find((x) => x.isla === opciones.isla);
    if (i) lista.push({ fecha: i.fecha, nombre: i.nombre, tipo: "insular" });
  }
  if (ccaa === "cataluna" && opciones.aran && data.aran) {
    lista = lista.filter((f) => f.fecha !== data.aran.sustituye);
    lista.push({ fecha: data.aran.por, nombre: data.aran.nombre, tipo: "autonomica" });
  }
  for (const l of opciones.locales || []) if (/^\d{4}-\d{2}-\d{2}$/.test(l)) lista.push({ fecha: l, nombre: "Fiesta local", tipo: "local" });
  // Una sola entrada por día (si dos coinciden, se queda la primera).
  const vistos = new Set();
  return lista.sort((a, b) => a.fecha.localeCompare(b.fecha)).filter((f) => (vistos.has(f.fecha) ? false : vistos.add(f.fecha)));
}

// Días laborables (lunes a viernes que no son festivo) entre dos fechas, ambas incluidas.
export function diasLaborables(desde, hasta, fest) {
  const set = new Set(fest.map((f) => f.fecha));
  let n = 0;
  for (let d = desde; d <= hasta; d = addDays(d, 1)) if (!isWeekend(d) && !set.has(d)) n++;
  return n;
}

// Resumen del año: laborables por mes y total, y festivos que caen en fin de semana.
export function resumenAnual(data, fest) {
  const y = data.anio, porMes = [];
  for (let m = 0; m < 12; m++) {
    const ini = `${y}-${String(m + 1).padStart(2, "0")}-01`;
    const fin = addDays(m === 11 ? `${y + 1}-01-01` : `${y}-${String(m + 2).padStart(2, "0")}-01`, -1);
    porMes.push(diasLaborables(ini, fin, fest));
  }
  return {
    laborables: porMes.reduce((a, b) => a + b, 0), porMes,
    entreSemana: fest.filter((f) => !isWeekend(f.fecha)).length,
    enFinde: fest.filter((f) => isWeekend(f.fecha)),
  };
}

// Puentes: bloques de días libres (fin de semana + festivos) que se pueden unir pidiendo pocos días de vacaciones.
// Devuelve cada oportunidad con los días que hay que pedir y los días libres seguidos que se consiguen.
export function puentes(data, fest, { maxPedir = 4 } = {}) {
  const y = data.anio, set = new Set(fest.map((f) => f.fecha));
  const libre = (d) => isWeekend(d) || set.has(d);
  // Bloques de días libres del año (incluye los días de fin de semana pegados a 1 ene / 31 dic).
  const bloques = [];
  for (let d = addDays(`${y}-01-01`, -3); d <= addDays(`${y}-12-31`, 3); d = addDays(d, 1)) {
    if (!libre(d)) continue;
    const last = bloques[bloques.length - 1];
    if (last && addDays(last.hasta, 1) === d) last.hasta = d; else bloques.push({ desde: d, hasta: d });
  }
  const conFestivo = (b) => { for (let d = b.desde; d <= b.hasta; d = addDays(d, 1)) if (set.has(d)) return true; return false; };
  const out = [];
  // Unir bloques consecutivos i..j si los laborables entre ellos suman como mucho maxPedir y alguno tiene festivo.
  for (let i = 0; i < bloques.length; i++) {
    let pedir = [];
    for (let j = i + 1; j < bloques.length; j++) {
      for (let d = addDays(bloques[j - 1].hasta, 1); d < bloques[j].desde; d = addDays(d, 1)) pedir.push(d);
      if (pedir.length > maxPedir) break;
      const tramo = bloques.slice(i, j + 1);
      if (!tramo.some(conFestivo)) continue;
      const desde = bloques[i].desde, hasta = bloques[j].hasta;
      const dias = Math.round((parse(hasta) - parse(desde)) / 864e5) + 1;
      if (hasta < `${y}-01-01` || desde > `${y}-12-31`) continue;
      out.push({ desde, hasta, pedir: [...pedir], dias, rendimiento: dias / pedir.length, festivos: fest.filter((f) => f.fecha >= desde && f.fecha <= hasta) });
    }
  }
  // Para cada número de días pedidos, se descartan las opciones que otra mejora (mismo tramo más largo con los mismos días).
  const mejores = out.filter((a) => !out.some((b) => b !== a && b.pedir.length <= a.pedir.length && b.desde <= a.desde && b.hasta >= a.hasta && b.dias > a.dias));
  return mejores.sort((a, b) => b.rendimiento - a.rendimiento || b.dias - a.dias || a.desde.localeCompare(b.desde));
}

// Puentes «de serie»: fines de semana de 3 o más días sin pedir nada.
export function puentesSinPedir(data, fest) {
  const y = data.anio, set = new Set(fest.map((f) => f.fecha)), out = [];
  for (const f of fest) {
    if (isWeekend(f.fecha)) continue;
    let desde = f.fecha, hasta = f.fecha;
    while (isWeekend(addDays(desde, -1)) || set.has(addDays(desde, -1))) desde = addDays(desde, -1);
    while (isWeekend(addDays(hasta, 1)) || set.has(addDays(hasta, 1))) hasta = addDays(hasta, 1);
    const dias = Math.round((parse(hasta) - parse(desde)) / 864e5) + 1;
    if (dias >= 3 && !out.some((o) => o.desde === desde)) out.push({ desde, hasta, dias, festivos: fest.filter((x) => x.fecha >= desde && x.fecha <= hasta) });
  }
  return out.filter((o) => o.hasta >= `${y}-01-01` && o.desde <= `${y}-12-31`);
}

// Plan de vacaciones: con N días, escoge los puentes que más días libres dan sin solaparse.
export function planVacaciones(data, fest, n) {
  const ops = puentes(data, fest, { maxPedir: Math.min(n, 9) }).filter((p) => p.pedir.length <= n);
  // Mochila 0/1 sobre los días pedidos, maximizando días libres conseguidos; sin solapes entre opciones.
  ops.sort((a, b) => a.desde.localeCompare(b.desde));
  let mejor = { libres: 0, usados: 0, elegidos: [] };
  const rec = (i, restantes, libres, elegidos, ultimoHasta) => {
    if (libres > mejor.libres || (libres === mejor.libres && n - restantes < mejor.usados)) mejor = { libres, usados: n - restantes, elegidos: [...elegidos] };
    for (let k = i; k < ops.length; k++) {
      const o = ops[k];
      if (o.desde <= ultimoHasta || o.pedir.length > restantes) continue;
      elegidos.push(o); rec(k + 1, restantes - o.pedir.length, libres + o.dias, elegidos, o.hasta); elegidos.pop();
    }
  };
  rec(0, n, 0, [], "0000");
  return mejor;
}

// Archivo .ics con los festivos (para añadirlos a Google Calendar, Outlook o el móvil).
export function ics(fest, titulo) {
  const stamp = "20261013T000000Z";
  const ev = fest.map((f, i) => {
    const d = f.fecha.replace(/-/g, ""), d2 = addDays(f.fecha, 1).replace(/-/g, "");
    return `BEGIN:VEVENT\r\nUID:${d}-${i}@herramientaslibres.es\r\nDTSTAMP:${stamp}\r\nDTSTART;VALUE=DATE:${d}\r\nDTEND;VALUE=DATE:${d2}\r\nSUMMARY:${f.nombre.replace(/[,;]/g, "\\$&")} (festivo)\r\nTRANSP:TRANSPARENT\r\nEND:VEVENT`;
  });
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Herramientas Libres//Calendario laboral//ES\r\nCALSCALE:GREGORIAN\r\nX-WR-CALNAME:${titulo}\r\n${ev.join("\r\n")}\r\nEND:VCALENDAR\r\n`;
}

// «del viernes 1 al domingo 3 de enero» (o con los dos meses si cambian).
export function rangoTexto(desde, hasta) {
  const a = parse(desde), b = parse(hasta);
  if (a.getUTCMonth() === b.getUTCMonth()) return `del ${DIAS[a.getUTCDay()]} ${a.getUTCDate()} al ${DIAS[b.getUTCDay()]} ${b.getUTCDate()} de ${MESES[b.getUTCMonth()]}`;
  return `del ${fechaLarga(desde)} al ${fechaLarga(hasta)}`;
}
// «22, 23 y 24 de marzo», «31 de diciembre y 3 de enero».
export function listaFechas(fechas) {
  const grupos = [];
  for (const f of fechas) { const d = parse(f), m = d.getUTCMonth(), g = grupos[grupos.length - 1]; if (g && g.m === m) g.d.push(d.getUTCDate()); else grupos.push({ m, d: [d.getUTCDate()] }); }
  const partes = grupos.map((g) => `${g.d.length > 1 ? g.d.slice(0, -1).join(", ") + " y " + g.d.at(-1) : g.d[0]} de ${MESES[g.m]}`);
  return partes.length > 1 ? partes.slice(0, -1).join(", ") + " y " + partes.at(-1) : partes[0] || "";
}
