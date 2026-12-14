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

// Qué celebra cada fiesta propia. Solo hechos históricos o religiosos conocidos; la fecha de 2027 sale siempre del BOE.
const QUE_CELEBRA = {
  "Día de Andalucía": "Recuerda el referéndum del 28 de febrero de 1980, que abrió a Andalucía la vía rápida a la autonomía. En 2027 el 28 de febrero cae en domingo y la fiesta pasa al lunes 1 de marzo.",
  "Día de les Illes Balears": "Conmemora la entrada en vigor del Estatuto de Autonomía de las Illes Balears, el 1 de marzo de 1983.",
  "Fiesta del Eid Fitr": "La fiesta musulmana que cierra el mes de Ramadán. Su fecha depende del calendario lunar y cambia cada año.",
  "Eidul Adha-Fiesta Sacrificio": "La Fiesta del Sacrificio, una de las dos grandes fiestas musulmanas. Su fecha sigue el calendario lunar y cambia cada año.",
  "Fiesta Sacrificio-Aid Al Adha": "La Fiesta del Sacrificio, una de las dos grandes fiestas musulmanas. Su fecha sigue el calendario lunar y cambia cada año.",
  "San Jorge/Día de Aragón": "San Jorge es el patrón de Aragón, y su día es también la fiesta de la comunidad.",
  "Fiesta de Castilla y León": "Recuerda la batalla de Villalar del 23 de abril de 1521, en la que fueron derrotados los comuneros de Castilla.",
  "Día de las Letras Gallegas": "Homenajea cada año a un autor en lengua gallega. La fecha recuerda la publicación de «Cantares gallegos» de Rosalía de Castro, el 17 de mayo de 1863.",
  "Corpus Christi": "Fiesta religiosa que se celebra en jueves, sesenta días después del Domingo de Resurrección. En Castilla-La Mancha tiene mucha tradición, sobre todo en Toledo.",
  "Día de Castilla-La Mancha": "Conmemora la primera sesión de las Cortes de Castilla-La Mancha, el 31 de mayo de 1983.",
  "Día de la Región de Murcia": "Recuerda la aprobación del Estatuto de Autonomía de la Región de Murcia, el 9 de junio de 1982.",
  "Día de La Rioja": "Recuerda la aprobación del Estatuto de Autonomía de La Rioja, el 9 de junio de 1982.",
  "Día de San Juan": "Sant Joan, con la verbena de la noche anterior, una de las fiestas más celebradas en Cataluña.",
  "Día de las Instituciones de Cantabria": "Recuerda la constitución de la Provincia de Cantabria el 28 de julio de 1778.",
  "Nuestra Señora de África": "La patrona de Ceuta.",
  "Día de Asturias": "Coincide con la festividad de la Virgen de Covadonga, patrona de Asturias.",
  "Día de Extremadura": "Coincide con la festividad de la Virgen de Guadalupe, patrona de Extremadura.",
  "Fiesta Nacional de Cataluña": "La Diada recuerda la caída de Barcelona el 11 de septiembre de 1714, al final de la Guerra de Sucesión.",
  "La Bien Aparecida": "La patrona de Cantabria, con santuario en Hoz de Marrón (Ampuero).",
  "Aniversario 1er Gobierno Euskadi": "Recuerda la constitución del primer Gobierno Vasco el 7 de octubre de 1936.",
  "Día de la Comunitat Valenciana": "Conmemora la entrada de Jaime I en Valencia el 9 de octubre de 1238.",
  "Sustitución 15 de agosto": "Sustituye a la Asunción, que en 2027 cae en domingo.",
};
// Fiestas de la propia comunidad que en 2027 caen en domingo y no se trasladan (no figuran en el BOE para 2027).
const PROPIA_EN_DOMINGO = {
  madrid: "la Fiesta de la Comunidad de Madrid (2 de mayo)",
  canarias: "el Día de Canarias (30 de mayo)",
  galicia: "el Día Nacional de Galicia (25 de julio)",
};

// Para un festivo que no es de toda España: en qué otras comunidades se celebra esa misma fiesta (según el BOE).
function compartido(fecha, nombreFest, k) {
  const ambito = DATA.festivos.find((y) => y.fecha === fecha && y.nombre === nombreFest)?.ambito || [k];
  const otras = Object.keys(COMUNIDADES).filter((x) => x !== k && ambito.includes(x));
  const total = Object.keys(COMUNIDADES).length;
  if (!otras.length) return `solo es festivo en ${esc(nombre(k))}`;
  if (otras.length >= total / 2) {
    const no = Object.keys(COMUNIDADES).filter((x) => x !== k && !otras.includes(x)).map((x) => esc(COMUNIDADES[x]));
    return `es festivo en ${otras.length + 1} de las ${total} comunidades y ciudades autónomas; no lo es en ${lista(no)}`;
  }
  return `también es festivo en ${lista(otras.map((x) => esc(COMUNIDADES[x])))}`;
}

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
    // Festivos que no son de toda España: con quién se comparten y qué celebran.
    const noComunes = f.filter((x) => x.tipo !== "nacional" && DATA.festivos.some((y) => y.fecha === x.fecha && y.nombre === x.nombre && y.ambito !== "todas"));
    const propiosHtml = noComunes.length ? `
  <h2>Los festivos que no son en toda España</h2>
  <p>${noComunes.length === 1 ? "Uno de los festivos" : `${noComunes.length} de los ${f.length} festivos`} de ${esc(nombre(k))} no ${noComunes.length === 1 ? "es común" : "son comunes"} a todo el país. Si trabajas con gente de otras comunidades, ${noComunes.length === 1 ? "es el día" : "son los días"} en que unos libran y otros no.</p>
  <ul>${noComunes.map((x) => `<li><strong>${esc(x.nombre)}</strong>, ${fechaLarga(x.fecha)}: ${compartido(x.fecha, x.nombre, k)}.${QUE_CELEBRA[x.nombre] ? ` ${esc(QUE_CELEBRA[x.nombre])}` : ""}</li>`).join("")}</ul>` : "";
    // La Asunción cae en domingo en 2027: quién la traslada y quién no.
    const asuncion = f.find((x) => x.fecha === "2027-08-16") ? "La Asunción (15 de agosto) cae en domingo y aquí se traslada al lunes 16 de agosto, así que ese fin de semana es largo."
      : f.find((x) => x.nombre === "Sustitución 15 de agosto") ? "La Asunción (15 de agosto) cae en domingo y aquí se traslada al lunes 11 de octubre, que queda pegado a la Fiesta Nacional del martes 12."
      : "La Asunción (15 de agosto) cae en domingo y aquí no se traslada a otro día: ese festivo se pierde en 2027.";
    const domingoHtml = `
  <h2>Fiestas que caen en domingo en 2027</h2>
  <p>${asuncion}${PROPIA_EN_DOMINGO[k] ? ` También cae en domingo ${esc(PROPIA_EN_DOMINGO[k])}, que en 2027 no se traslada.` : ""}</p>`;
    // Respuesta propia sobre los festivos de Semana Santa y San José, que cambian de una comunidad a otra.
    const tiene = (n) => f.some((x) => x.nombre === n);
    const semanaSanta = `${tiene("Jueves Santo") ? "Sí, el Jueves Santo (25 de marzo) es festivo" : "No, el Jueves Santo (25 de marzo) no es festivo"} ${esc(en)}. El Viernes Santo (26 de marzo) es festivo en toda España. ${tiene("Lunes de Pascua") ? "Además, el Lunes de Pascua (29 de marzo) también es festivo" : "El Lunes de Pascua (29 de marzo) no es festivo"} ${esc(en)}${tiene("San José") ? ", y San José (viernes 19 de marzo) sí lo es" : ""}.`;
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
${propiosHtml}
${domingoHtml}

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
    <summary>¿Es festivo el Jueves Santo ${esc(en)} en 2027?</summary>
    <div><p>${semanaSanta}</p></div>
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
