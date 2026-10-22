// Páginas del calendario laboral 2027: una por comunidad (/calendario-laboral-2027/<comunidad>.html) y tablas del índice.
// Todo sale de data/calendario-2027.json (BOE-A-2026-21254) y de assets/js/calendario/core.js, así que cada página tiene sus
// propios festivos, días laborables y puentes calculados.
import { readFileSync } from "node:fs";
import { COMUNIDADES, festivos, resumenAnual, puentes, puentesSinPedir, planVacaciones, fechaLarga, diaSemana, nombreMes, isWeekend, rangoTexto, listaFechas } from "../assets/js/calendario/core.js";

const DATA = JSON.parse(readFileSync(new URL("../data/calendario-2027.json", import.meta.url), "utf8"));
const Y = DATA.anio;
export const CAL_DIR = `calendario-laboral-${Y}`;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const Cap = (t) => t[0].toUpperCase() + t.slice(1);
const slug = (k) => `${CAL_DIR}/${k}.html`;
const EN = { andalucia: "en Andalucía", aragon: "en Aragón", asturias: "en Asturias", baleares: "en Baleares", canarias: "en Canarias", cantabria: "en Cantabria", "castilla-la-mancha": "en Castilla-La Mancha", "castilla-y-leon": "en Castilla y León", cataluna: "en Cataluña", "comunidad-valenciana": "en la Comunitat Valenciana", extremadura: "en Extremadura", galicia: "en Galicia", madrid: "en Madrid", murcia: "en la Región de Murcia", navarra: "en Navarra", "pais-vasco": "en el País Vasco", "la-rioja": "en La Rioja", ceuta: "en Ceuta", melilla: "en Melilla" };
const CORTO = { baleares: "Baleares", madrid: "Madrid", murcia: "Murcia", "comunidad-valenciana": "Comunitat Valenciana" };
const nombre = (k) => CORTO[k] || COMUNIDADES[k];
const VECINAS = {
  andalucia: ["extremadura", "castilla-la-mancha", "murcia"], aragon: ["cataluna", "comunidad-valenciana", "castilla-la-mancha", "castilla-y-leon", "navarra", "la-rioja"],
  asturias: ["galicia", "castilla-y-leon", "cantabria"], baleares: ["cataluna", "comunidad-valenciana"], canarias: ["andalucia", "madrid"],
  cantabria: ["asturias", "castilla-y-leon", "pais-vasco"], "castilla-la-mancha": ["madrid", "castilla-y-leon", "aragon", "comunidad-valenciana", "murcia", "andalucia", "extremadura"],
  "castilla-y-leon": ["galicia", "asturias", "cantabria", "pais-vasco", "la-rioja", "aragon", "madrid", "castilla-la-mancha", "extremadura"],
  cataluna: ["aragon", "comunidad-valenciana", "baleares"], "comunidad-valenciana": ["cataluna", "aragon", "castilla-la-mancha", "murcia"],
  extremadura: ["castilla-y-leon", "castilla-la-mancha", "andalucia"], galicia: ["asturias", "castilla-y-leon"], madrid: ["castilla-la-mancha", "castilla-y-leon"],
  murcia: ["comunidad-valenciana", "castilla-la-mancha", "andalucia"], navarra: ["pais-vasco", "la-rioja", "aragon"], "pais-vasco": ["cantabria", "castilla-y-leon", "la-rioja", "navarra"],
  "la-rioja": ["pais-vasco", "navarra", "aragon", "castilla-y-leon"], ceuta: ["melilla", "andalucia"], melilla: ["ceuta", "andalucia"],
};
const TIPO = { nacional: "Nacional", "nacional-opcional": "Nacional", autonomica: "Autonómica", insular: "Insular" };
const lista = (a) => (a.length > 1 ? a.slice(0, -1).join(", ") + " y " + a.at(-1) : a[0] || "");
const dias = (n) => (n === 1 ? "1 día" : `${n} días`);
const rango = (p) => rangoTexto(p.desde, p.hasta);

function info(k, opciones = {}) {
  const f = festivos(DATA, k, opciones);
  return { f, r: resumenAnual(DATA, f), sin: puentesSinPedir(DATA, f), pts: puentes(DATA, f), plan5: planVacaciones(DATA, f, 5) };
}

// Tabla de festivos de una comunidad.
function tablaFestivos(f) {
  return `<div class="table-wrap"><table class="cal-table"><thead><tr><th scope="col">Fecha</th><th scope="col">Día</th><th scope="col">Festivo</th><th scope="col">Ámbito</th></tr></thead><tbody>
${f.map((x) => `<tr${isWeekend(x.fecha) ? ' class="finde"' : ""}><td>${fechaLarga(x.fecha, false)}</td><td>${diaSemana(x.fecha)}${isWeekend(x.fecha) ? " ⚠️" : ""}</td><td>${esc(x.nombre)}</td><td>${TIPO[x.tipo] || x.tipo}</td></tr>`).join("\n")}
</tbody></table></div>`;
}

// Comparativa con todas las comunidades (índice) o con las vecinas (cada página).
function tablaComparada(keys, actual = null, root = "{{root}}") {
  const filas = keys.map((k) => ({ k, ...info(k) })).map(({ k, f, r, sin }) => `<tr${k === actual ? ' class="here"' : ""}><td>${k === actual ? esc(COMUNIDADES[k]) : `<a href="${root}${slug(k)}">${esc(COMUNIDADES[k])}</a>`}</td><td>${f.length}</td><td>${r.entreSemana}</td><td>${r.laborables}</td><td>${sin.length}</td></tr>`).join("\n");
  return `<div class="table-wrap"><table class="cal-table"><thead><tr><th scope="col">Comunidad</th><th scope="col">Festivos</th><th scope="col">En día laborable</th><th scope="col">Días laborables</th><th scope="col">Puentes sin pedir días</th></tr></thead><tbody>
${filas}
</tbody></table></div>`;
}

export function calTablaTodas(root) { return tablaComparada(Object.keys(COMUNIDADES), null, root); }

// Festivos nacionales (comunes a todas las comunidades) para el índice.
export function calTablaNacional() {
  const comunes = DATA.festivos.filter((x) => x.ambito === "todas");
  return `<div class="table-wrap"><table class="cal-table"><thead><tr><th scope="col">Fecha</th><th scope="col">Día</th><th scope="col">Festivo</th></tr></thead><tbody>
${comunes.map((x) => `<tr${isWeekend(x.fecha) ? ' class="finde"' : ""}><td>${fechaLarga(x.fecha, false)}</td><td>${diaSemana(x.fecha)}</td><td>${esc(x.nombre)}</td></tr>`).join("\n")}
</tbody></table></div>`;
}

export function calendarioPages(owner) {
  return Object.keys(COMUNIDADES).map((k) => {
    const nom = COMUNIDADES[k], en = EN[k];
    const { f, r, sin, pts, plan5 } = info(k);
    const propias = f.filter((x) => x.tipo === "autonomica");
    const finde = r.enFinde;
    const mejor1 = pts.filter((p) => p.pedir.length === 1).sort((a, b) => b.dias - a.dias)[0];
    const largo = pts.filter((p) => p.pedir.length <= 4).sort((a, b) => b.dias - a.dias || a.pedir.length - b.pedir.length)[0];
    const todas = Object.keys(COMUNIDADES).map((x) => ({ x, lab: info(x).r.laborables }));
    const media = Math.round(todas.reduce((a, b) => a + b.lab, 0) / todas.length);
    const mesMax = r.porMes.indexOf(Math.max(...r.porMes)), mesMin = r.porMes.indexOf(Math.min(...r.porMes));

    const extraCanarias = k === "canarias" ? `
  <h2>Fiestas insulares de 2027</h2>
  <p>Además de las 11 fiestas de toda Canarias, cada isla tiene la suya (Decreto 115/2026 del Gobierno de Canarias). Elige tu isla en el calendario de arriba para sumarla.</p>
  <div class="table-wrap"><table class="cal-table"><thead><tr><th scope="col">Isla</th><th scope="col">Fecha</th><th scope="col">Festividad</th></tr></thead><tbody>
${DATA.islasCanarias.map((i) => `<tr><td>${esc(i.isla)}</td><td>${fechaLarga(i.fecha)}</td><td>${esc(i.nombre)}</td></tr>`).join("\n")}
</tbody></table></div>` : "";
    const extraAran = k === "cataluna" ? `
  <p>En el Valle de Arán, el Lunes de Pascua (29 de marzo) se sustituye por la Fiesta de Arán, el jueves 17 de junio. Marca la casilla en el calendario para verlo.</p>` : "";
    const findeTxt = finde.length
      ? `${finde.length === 1 ? "Un festivo cae" : `${finde.length} festivos caen`} en fin de semana y no se recupera${finde.length === 1 ? "" : "n"}: ${lista(finde.map((x) => `${x.nombre} (${fechaLarga(x.fecha)})`))}.`
      : "Ningún festivo cae en fin de semana.";

    const body = `<section class="hero">
  <h1>Calendario laboral 2027 ${esc(en)}</h1>
  <p class="lead">${esc(nom)} tendrá <strong>${f.length} festivos</strong> en ${Y}${k === "canarias" ? " más el de cada isla" : ""}, ${r.entreSemana} de ellos en día laborable, y <strong>${r.laborables} días laborables</strong>${k === "canarias" ? ` (${r.laborables - 1} contando la fiesta de tu isla)` : ""} antes de sumar las dos fiestas locales de tu municipio. Aquí tienes todas las fechas, los puentes y cuántos días libres puedes encadenar con tus vacaciones.</p>
</section>

{{tool}}

<article class="content">
  <h2>Festivos de 2027 ${esc(en)}</h2>
  <p>${propias.length ? `${propias.length === 1 ? `La fiesta propia de ${esc(nombre(k))} es` : `Las fiestas propias de ${esc(nombre(k))} son`} ${lista(propias.map((x) => `${esc(x.nombre)} (${fechaLarga(x.fecha)})`))}. ` : ""}${findeTxt}</p>
  ${tablaFestivos(f)}${extraCanarias}${extraAran}

  {{ad:content}}

  <h2>Puentes de 2027 ${esc(en)}</h2>
  ${sin.length ? `<p>Sin pedir ningún día de vacaciones tendrás ${sin.length} fines de semana largos:</p>
  <ul>${sin.map((p) => `<li><strong>${Cap(rango(p))}</strong> (${dias(p.dias)}): ${p.festivos.map((x) => esc(x.nombre)).join(" y ")}.</li>`).join("")}</ul>` : "<p>En 2027 no hay fines de semana largos sin pedir días.</p>"}
  ${mejor1 ? `<p>El mejor puente pidiendo un solo día: <strong>${rango(mejor1)}</strong>, ${dias(mejor1.dias)} libres si pides el ${fechaLarga(mejor1.pedir[0])}.</p>` : ""}
  ${largo ? `<p>La escapada más larga con pocos días: <strong>${rango(largo)}</strong>, ${dias(largo.dias)} seguidos pidiendo ${dias(largo.pedir.length)} (${listaFechas(largo.pedir)}).</p>` : ""}
  ${plan5.elegidos.length ? `<p>Y si reservas <strong>5 días de vacaciones</strong> para puentes, el mejor reparto te da <strong>${plan5.libres} días libres</strong>: ${plan5.elegidos.map((p) => `${rango(p)} (${dias(p.dias)})`).join("; ")}. Cambia los días en el planificador de arriba para ver el tuyo.</p>` : ""}

  <h2>Días laborables por mes</h2>
  <p>${Cap(nombreMes(mesMax))} es el mes con más días de trabajo (${r.porMes[mesMax]}) y ${nombreMes(mesMin)} el que menos (${r.porMes[mesMin]}). En total, ${r.laborables} días laborables, ${r.laborables > media ? `${dias(r.laborables - media)} más` : r.laborables < media ? `${dias(media - r.laborables)} menos` : "los mismos"} que la media de las comunidades (${media}). Resta tus dos fiestas locales para tener tu cifra exacta.</p>
  <div class="table-wrap"><table class="cal-table cal-meses"><thead><tr>${r.porMes.map((_, m) => `<th scope="col">${nombreMes(m).slice(0, 3)}</th>`).join("")}<th scope="col">Total</th></tr></thead><tbody><tr>${r.porMes.map((n) => `<td>${n}</td>`).join("")}<td><strong>${r.laborables}</strong></td></tr></tbody></table></div>

  <h2>${esc(nombre(k))} frente a sus vecinas</h2>
  ${tablaComparada([k, ...(VECINAS[k] || [])], k)}

  <h2>Preguntas frecuentes</h2>
  <details>
    <summary>¿Cuántos festivos hay en ${esc(nombre(k))} en 2027?</summary>
    <div><p>${f.length} festivos de ámbito nacional y autonómico${k === "canarias" ? ", más la fiesta de cada isla" : ""}, a los que se suman dos fiestas locales que elige cada ayuntamiento. En total, ${k === "canarias" ? "15" : "14"} días como máximo.</p></div>
  </details>
  <details>
    <summary>¿Cuántos días laborables tiene 2027 ${esc(en)}?</summary>
    <div><p>${r.laborables} días de lunes a viernes que no son festivo nacional ni autonómico. Con las dos fiestas locales de tu municipio, normalmente ${r.laborables - 2}.</p></div>
  </details>
  <details>
    <summary>¿Qué pasa si un festivo cae en sábado o domingo?</summary>
    <div><p>Si cae en domingo, la comunidad puede trasladarlo al lunes, y así lo publica en su calendario. Si cae en sábado, no se recupera: quien trabaja de lunes a viernes lo pierde. ${findeTxt}</p></div>
  </details>
  <details>
    <summary>¿Cuándo se conocen las fiestas locales de mi municipio?</summary>
    <div><p>Cada ayuntamiento propone sus dos fiestas y se publican en el boletín oficial de la provincia o de la comunidad, normalmente entre octubre y diciembre. Puedes añadirlas en el calendario de arriba para recalcular tus días laborables y puentes.</p></div>
  </details>

  <p class="muted small">Fuente: Resolución de 8 de octubre de 2026 de la Dirección General de Trabajo (BOE-A-2026-21254, BOE de 13 de octubre de 2026)${k === "canarias" ? " y Decreto 115/2026 del Gobierno de Canarias" : ""}${k === "cataluna" ? " y Orden EMT/52/2026 de la Generalitat" : ""}. Días laborables contados de lunes a viernes.</p>
</article>`;

    return {
      lang: "es", file: slug(k), slug: slug(k), tool: "calendario", faqSchema: true,
      cal: { ccaa: k },
      appName: `Calendario laboral ${Y} ${en}`,
      nav: `Calendario laboral ${Y} ${en}`,
      title: (`Calendario laboral ${Y} ${en}: festivos y puentes`.length > 65 ? `Calendario laboral ${Y} ${en}: festivos` : `Calendario laboral ${Y} ${en}: festivos y puentes`),
      description: `Festivos de ${Y} ${en} (${f.length}), ${r.laborables} días laborables y los mejores puentes: ${sin.length} fines de semana largos sin pedir días. Planificador de vacaciones gratis.`,
      generated: "scripts/calendario-pages.mjs",
      body,
    };
  });
}
