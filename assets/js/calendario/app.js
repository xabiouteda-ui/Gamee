// Interfaz del calendario laboral: calendario anual, planificador de puentes, días laborables entre fechas y descarga .ics.
import { COMUNIDADES, festivos, resumenAnual, puentesSinPedir, planVacaciones, diasLaborables, ics, addDays, isWeekend, fechaLarga, nombreMes, parse, rangoTexto, listaFechas } from "./core.js";

const root = document.getElementById("calendario");
if (root) init();

async function init() {
  const $ = (id) => document.getElementById(id);
  let data;
  try { data = await (await fetch(root.dataset.json)).json(); } catch { root.insertAdjacentHTML("afterbegin", '<p class="error">No se han podido cargar los festivos. Recarga la página.</p>'); return; }
  const Y = data.anio;
  const q = new URLSearchParams(location.search);
  const ccaa = $("cal-ccaa");
  ccaa.value = COMUNIDADES[q.get("ccaa")] ? q.get("ccaa") : root.dataset.ccaa || "madrid";
  if (q.get("isla")) $("cal-isla").value = q.get("isla");
  if (q.get("dias")) $("cal-dias").value = Math.min(15, Math.max(1, +q.get("dias") || 5));
  if (q.get("aran") === "1") $("cal-aran").checked = true;

  const opciones = () => ({
    isla: ccaa.value === "canarias" ? $("cal-isla").value : "",
    aran: ccaa.value === "cataluna" && $("cal-aran").checked,
    locales: [$("cal-local1").value, $("cal-local2").value].filter(Boolean),
  });

  function render() {
    $("cal-isla-wrap").hidden = ccaa.value !== "canarias";
    $("cal-aran-wrap").hidden = ccaa.value !== "cataluna";
    const fest = festivos(data, ccaa.value, opciones());
    const res = resumenAnual(data, fest);
    const sin = puentesSinPedir(data, fest);
    $("cal-n-fest").textContent = fest.length;
    $("cal-n-lab").textContent = res.laborables;
    $("cal-n-puentes").textContent = sin.length;

    const n = +$("cal-dias").value;
    $("cal-dias-out").textContent = n === 1 ? "1 día" : `${n} días`;
    const plan = planVacaciones(data, fest, n);
    const vac = new Set(plan.elegidos.flatMap((p) => p.pedir));
    $("cal-plan-res").innerHTML = plan.elegidos.length
      ? `Pidiendo <strong>${plan.usados} ${plan.usados === 1 ? "día" : "días"}</strong> tienes <strong>${plan.libres} días libres</strong> repartidos en ${plan.elegidos.length} ${plan.elegidos.length === 1 ? "escapada" : "escapadas"}:`
      : "Con esos días no hay ningún puente que unir.";
    $("cal-plan-list").innerHTML = plan.elegidos.map((p) => `<li><strong>${rangoTexto(p.desde, p.hasta).replace(/^d/, "D")}</strong>: ${p.dias} días libres. Pide el ${listaFechas(p.pedir)}. <span class="muted">(${p.festivos.map((f) => f.nombre).join(", ")})</span></li>`).join("");

    const fmap = new Map(fest.map((f) => [f.fecha, f]));
    let html = "";
    for (let m = 0; m < 12; m++) {
      const first = `${Y}-${String(m + 1).padStart(2, "0")}-01`;
      const offset = (parse(first).getUTCDay() + 6) % 7; // lunes primero
      let cells = "";
      for (let i = 0; i < offset; i++) cells += "<span></span>";
      for (let d = first; d.slice(5, 7) === first.slice(5, 7); d = addDays(d, 1)) {
        const f = fmap.get(d), day = +d.slice(8);
        const cls = [isWeekend(d) ? "w" : "", f ? (f.tipo === "local" ? "l" : "f") : "", vac.has(d) ? "v" : ""].filter(Boolean).join(" ");
        cells += f ? `<span class="${cls}" title="${f.nombre}"><abbr title="${fechaLarga(d)}: ${f.nombre}">${day}</abbr></span>` : `<span class="${cls}">${day}</span>`;
      }
      html += `<div class="cal-m"><h3>${nombreMes(m)} <small>${res.porMes[m]} lab.</small></h3><div class="cal-g"><b>L</b><b>M</b><b>X</b><b>J</b><b>V</b><b>S</b><b>D</b>${cells}</div></div>`;
    }
    $("cal-year").innerHTML = html;

    const desde = $("cal-desde").value, hasta = $("cal-hasta").value;
    $("cal-rango-res").innerHTML = desde && hasta && desde <= hasta
      ? `<strong>${diasLaborables(desde, hasta, fest)} días laborables</strong> entre el ${fechaLarga(desde)} y el ${fechaLarga(hasta)}, ambos incluidos.`
      : "Elige una fecha de inicio anterior a la final.";
  }

  $("cal-form").addEventListener("input", render);
  $("cal-form").addEventListener("change", render);
  for (const id of ["cal-dias", "cal-desde", "cal-hasta"]) $(id).addEventListener("input", render);
  $("cal-ics").addEventListener("click", () => {
    const nombre = COMUNIDADES[ccaa.value];
    const blob = new Blob([ics(festivos(data, ccaa.value, opciones()), `Festivos ${Y} ${nombre}`)], { type: "text/calendar" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `festivos-${Y}-${ccaa.value}.ics`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  $("cal-link").addEventListener("click", async () => {
    const u = new URL(location.href.split("?")[0]);
    u.searchParams.set("ccaa", ccaa.value); u.searchParams.set("dias", $("cal-dias").value);
    if (ccaa.value === "canarias" && $("cal-isla").value) u.searchParams.set("isla", $("cal-isla").value);
    if (ccaa.value === "cataluna" && $("cal-aran").checked) u.searchParams.set("aran", "1");
    try { await navigator.clipboard.writeText(u.toString()); $("cal-link").textContent = "¡Enlace copiado!"; } catch { history.replaceState(null, "", u); $("cal-link").textContent = "Copia la dirección de arriba"; }
    setTimeout(() => ($("cal-link").textContent = "Copiar enlace"), 2500);
  });
  render();
}
