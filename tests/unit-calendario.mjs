// Pruebas del calendario laboral 2027 (datos del BOE-A-2026-21254 y cálculos de días laborables y puentes).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { festivos, diasLaborables, resumenAnual, puentes, puentesSinPedir, planVacaciones, ics, weekday, COMUNIDADES } from "../assets/js/calendario/core.js";

const data = JSON.parse(readFileSync(new URL("../data/calendario-2027.json", import.meta.url), "utf8"));
let n = 0;
const t = (name, fn) => { fn(); n++; console.log("  ✓ " + name); };
const fechas = (c, o) => festivos(data, c, o).map((f) => f.fecha);

t("Fuente: resolución del BOE de 13/10/2026", () => assert.equal(data.fuente.boe, "BOE-A-2026-21254"));
t("Fechas bien puestas: 1 de enero de 2027 es viernes y 6 de diciembre, lunes", () => { assert.equal(weekday("2027-01-01"), 5); assert.equal(weekday("2027-12-06"), 1); });
t("Nacionales comunes a todas: 1/1, 6/1, Viernes Santo, 1/5, 12/10, 1/11, 6/12, 8/12, 25/12", () => {
  for (const c of Object.keys(COMUNIDADES)) for (const d of ["2027-01-01", "2027-01-06", "2027-03-26", "2027-05-01", "2027-10-12", "2027-11-01", "2027-12-06", "2027-12-08", "2027-12-25"]) assert.ok(fechas(c).includes(d), `${c} ${d}`);
});
t("Jueves Santo en todas menos Cataluña y Comunitat Valenciana", () => {
  for (const c of Object.keys(COMUNIDADES)) assert.equal(fechas(c).includes("2027-03-25"), !["cataluna", "comunidad-valenciana"].includes(c), c);
});
t("San José (19/3) en Galicia, Madrid, Murcia, Navarra y Comunitat Valenciana", () => {
  const con = Object.keys(COMUNIDADES).filter((c) => fechas(c).includes("2027-03-19")).sort();
  assert.deepEqual(con, ["comunidad-valenciana", "galicia", "madrid", "murcia", "navarra"]);
});
t("Lunes de Pascua (29/3) en Baleares, Cataluña, Navarra, País Vasco, C. Valenciana y La Rioja", () => {
  const con = Object.keys(COMUNIDADES).filter((c) => fechas(c).includes("2027-03-29")).sort();
  assert.deepEqual(con, ["baleares", "cataluna", "comunidad-valenciana", "la-rioja", "navarra", "pais-vasco"]);
});
t("Lunes 16 de agosto en Andalucía, Aragón, Asturias, Canarias, Castilla y León y Madrid", () => {
  const con = Object.keys(COMUNIDADES).filter((c) => fechas(c).includes("2027-08-16")).sort();
  assert.deepEqual(con, ["andalucia", "aragon", "asturias", "canarias", "castilla-y-leon", "madrid"]);
});
t("Fiestas propias: Galicia 17/5, Cataluña 11/9 y 24/6, Extremadura 11/10 (sustitución del 15 de agosto)", () => {
  assert.ok(fechas("galicia").includes("2027-05-17"));
  assert.ok(fechas("cataluna").includes("2027-09-11") && fechas("cataluna").includes("2027-06-24"));
  assert.ok(fechas("extremadura").includes("2027-10-11"));
});
t("12 festivos por comunidad (Canarias 11 + el de su isla)", () => {
  for (const c of Object.keys(COMUNIDADES)) assert.equal(festivos(data, c).length, c === "canarias" ? 11 : 12, c);
  assert.equal(festivos(data, "canarias", { isla: "Tenerife" }).length, 12);
  assert.ok(fechas("canarias", { isla: "Tenerife" }).includes("2027-02-02"));
});
t("Arán: el Lunes de Pascua se cambia por el 17 de junio", () => {
  const f = fechas("cataluna", { aran: true });
  assert.ok(!f.includes("2027-03-29") && f.includes("2027-06-17"));
});
t("Días laborables 2027: Madrid 251, Cataluña 252 (sin fiestas locales)", () => {
  assert.equal(resumenAnual(data, festivos(data, "madrid")).laborables, 251);
  assert.equal(resumenAnual(data, festivos(data, "cataluna")).laborables, 252);
});
t("Enero 2027 en Madrid: 21 días de lunes a viernes menos 2 festivos = 19", () => assert.equal(diasLaborables("2027-01-01", "2027-01-31", festivos(data, "madrid")), 19));
t("Fiestas locales: restan días laborables", () => assert.equal(resumenAnual(data, festivos(data, "madrid", { locales: ["2027-05-14"] })).laborables, 250));
t("Puente de la Constitución: pidiendo el martes 7 son 5 días (sábado 4 a miércoles 8)", () => {
  const p = puentes(data, festivos(data, "madrid")).find((x) => x.desde === "2027-12-04" && x.pedir.length === 1);
  assert.equal(p.hasta, "2027-12-08"); assert.deepEqual(p.pedir, ["2027-12-07"]); assert.equal(p.dias, 5);
});
t("Semana Santa en Madrid: 3 días pedidos (22-24 de marzo) dan 10 libres (19 al 28)", () => {
  const p = puentes(data, festivos(data, "madrid")).find((x) => x.desde === "2027-03-19" && x.hasta === "2027-03-28");
  assert.equal(p.pedir.length, 3); assert.equal(p.dias, 10);
});
t("Puentes sin pedir nada en Madrid: Año Nuevo, San José, Semana Santa, 16 de agosto, Todos los Santos y Constitución", () => {
  assert.deepEqual(puentesSinPedir(data, festivos(data, "madrid")).map((p) => p.desde), ["2027-01-01", "2027-03-19", "2027-03-25", "2027-08-14", "2027-10-30", "2027-12-04"]);
});
t("Plan de vacaciones en Madrid: con 5 días pedidos se consiguen 19 libres seguidos en tres tramos", () => {
  const p = planVacaciones(data, festivos(data, "madrid"), 5);
  assert.equal(p.libres, 19); assert.equal(p.usados, 5);
});
t("Archivo .ics válido con un evento por festivo", () => {
  const s = ics(festivos(data, "galicia"), "Festivos Galicia 2027");
  assert.match(s, /^BEGIN:VCALENDAR/); assert.equal((s.match(/BEGIN:VEVENT/g) || []).length, 12);
  assert.match(s, /DTSTART;VALUE=DATE:20270517/);
});

console.log(`\n${n} pruebas del calendario laboral correctas.`);
