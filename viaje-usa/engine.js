"use strict";
const P = window.PLACES,
  IDs = Object.keys(P),
  zones = {
    FL: "Florida",
    LA: "Luisiana",
    TX: "Texas",
    NM: "Nuevo México",
    AZ: "Arizona",
    NV: "Nevada",
    CA: "California",
    GA: "Georgia",
    TN: "Tennessee",
    OK: "Oklahoma",
    UT: "Utah",
    MS: "Misisipi",
    AL: "Alabama",
    AR: "Arkansas",
    CO: "Colorado",
    KS: "Kansas",
    MO: "Misuri",
    NC: "Carolina del Norte",
    KY: "Kentucky",
    SC: "Carolina del Sur",
    IL: "Illinois",
    IN: "Indiana",
    IA: "Iowa",
    WI: "Wisconsin",
    OR: "Oregón",
    NE: "Nebraska",
    WY: "Wyoming",
    ID: "Idaho",
  };
const TYPES = {
  city: "Ciudad",
  park: "Parque nacional",
  town: "Localidad",
  road: "Carretera panorámica",
  monument: "Monumento",
  view: "Mirador",
};
const TAGS = [
  "Naturaleza",
  "Grandes ciudades",
  "Gastronomía",
  "Vida nocturna",
  "Historia y cultura",
  "Fotografía",
  "Experiencias únicas",
  "Carreteras panorámicas",
  "Comodidad",
  "Menos conducción",
];
const presets = [
  [
    "Southern Experience",
    "mia2 tal1 nol2 aus1 fts1 ws1 hol1 gc1 lv2 dv0 bak1 sf1",
    "gc",
    "Jazz en Nueva Orleans, barbacoa en Austin y dunas blancas antes del Gran Cañón. Dos noches en Las Vegas dan margen para descansar.",
    "Mucho contraste y días completos en Miami, Nueva Orleans y Las Vegas.",
    "Largas etapas en Florida y Texas. Death Valley exige salir temprano.",
    "Los Ángeles, Zion y la costa del Pacífico",
    17,
  ],
  [
    "California Dream",
    "mia2 orl1 tal1 nol1 hou1 sa1 fts1 tuc1 sd1 la2 mb0 mt1 sf1",
    "sf",
    "Del golfo de México al Pacífico. Cruzad el desierto de Sonora y reservad la recta final para las playas, los estudios de cine y la fauna de la costa.",
    "Más tiempo para el sur de California y las paradas junto al mar.",
    "Casi una jornada entera entre Fort Stockton y Tucson. La ruta rápida usa tramos interiores, no todo Big Sur.",
    "Gran Cañón, Las Vegas y Utah",
    17,
  ],
  [
    "American Classics",
    "mia2 gnv1 atl1 nas1 mem1 okc1 ama1 sfe1 hol1 gc1 lv1 bak1 sf1",
    "nas",
    "Una noche de country, otra de blues y una sucesión de moteles históricos en la Ruta 66. Acaba entre los miradores del cañón y las luces de Las Vegas.",
    "La más equilibrada para vuestro ritmo. Reparte mejor el volante, conserva el Gran Cañón y combina música, pueblos, ciudades y desierto.",
    "Muchos cambios de alojamiento. Dejad margen para descansar tras las noches de música.",
    "Nueva Orleans, Austin y la costa sur de California",
    16,
  ],
  [
    "Gulf & Red Rocks",
    "mia1 tal1 pen0 nol2 laf0 hou1 sa1 fts1 ep1 tuc1 phx0 sed1 flg1 lv1 bak1 sf1",
    "sed",
    "Costa de Florida, cocina cajún en Lafayette y paseos junto al río en San Antonio. Desde Tucson el paisaje cambia de cactus a roca roja.",
    "Los trayectos de Texas se reparten entre varias noches. Las paradas breves permiten probar la cocina local.",
    "Sedona y Flagstaff quedan muy cerca. Se puede mover una noche al inicio.",
    "Gran Cañón, Los Ángeles y Yosemite",
    17,
  ],
  [
    "The Grand Crossing",
    "mia1 tal1 nol2 dal1 ama1 abq1 mon1 pg1 zio1 lv1 fre1 yose1 sf1",
    "mon",
    "De los balcones del Barrio Francés a los altiplanos de la Nación Navajo. Page, Zion y Yosemite concentran los días de senderismo.",
    "La combinación más variada de grandes paisajes, con ciudades y cocina del suroeste.",
    "Reservas, husos y nieve en altura. Entrad en Yosemite por el oeste desde Fresno.",
    "Austin, Gran Cañón y las playas de California",
    19,
  ],
  [
    "Desert to Pacific",
    "mia2 tal1 nol2 hou1 sa1 fts1 ep1 tuc1 jt0 ps1 la1 mt1 sf1",
    "nol",
    "Jazz y tacos al principio, un recorrido por el desierto fronterizo y las rocas de Joshua Tree antes de Palm Springs, Los Ángeles y Monterey.",
    "Pocos rodeos y dos noches para explorar Nueva Orleans.",
    "La visita a Joshua Tree es corta por el largo acceso desde Tucson.",
    "Las Vegas, Gran Cañón y San Diego",
    16,
  ],
].map(([name, spec, cover, desc, pro, con, out, ideal], id) => ({
  name,
  spec,
  cover,
  desc,
  pro,
  con,
  out,
  ideal,
  id,
}));
const sum = (a, f = (x) => x) => a.reduce((s, x, i) => s + f(x, i), 0),
  clamp = (n, a, b) => Math.max(a, Math.min(b, n)),
  uniq = (a) => [...new Set(a)],
  clone = (o) => JSON.parse(JSON.stringify(o)),
  dayMS = 86400000;
function stop(id, n = 1) {
  return { id, n, lock: false, acts: [], done: [], note: "", edits: {} };
}
function plan(i = 0, from) {
  const b = presets[i],
    p = {
      v: 2,
      name: b?.name || "Mi ruta",
      base: i,
      start: "2027-04-12",
      end: "2027-04-26",
      max: 8,
      pace: 1,
      weights: [4, 4, 4, 3, 4, 4, 4, 3, 3, 3],
      favs: [],
      avoid: [],
      stops: b ? b.spec.split(" ").map((x) => stop(x.slice(0, -1), +x.at(-1))) : [stop("mia", 2), stop("sf", 1)],
    };
  if (from) for (const k of ["start", "end", "max", "pace", "weights", "favs"]) p[k] = clone(from[k]);
  return p;
}
const dateAt = (p, d) => new Date(Date.parse(p.start) + d * dayMS),
  fmtDate = (p, d, week = false) =>
    dateAt(p, d)
      .toLocaleDateString("es-ES", {
        timeZone: "UTC",
        day: "numeric",
        month: "short",
        weekday: week ? "short" : undefined,
      })
      .replaceAll(".", "");
const duration = (p) => Math.round((Date.parse(p.end) - Date.parse(p.start)) / dayMS);
const num = (n) => Math.round(n).toLocaleString("de-DE"),
  km = (n) => num(n) + " km",
  hrs = (h) => {
    let m = Math.round(h * 60);
    return (
      (m >= 60 ? Math.floor(m / 60) + " h" : "") +
      (m % 60 ? (m >= 60 ? " " : "") + (m % 60) + " min" : m ? "" : "0 min")
    );
  },
  clock = (h) =>
    `${String(Math.floor((h * 60) / 60) % 24).padStart(2, "0")}:${String(Math.floor(h * 60) % 60).padStart(2, "0")}${h >= 24 ? " (+1)" : ""}`,
  nights = (n) => (n ? (n === 1 ? "1 noche" : n + " noches") : "De paso");
const instant = {},
  timezones = {};
function offset(id, d) {
  const key = P[id].tz + d.toISOString().slice(0, 10);
  if (timezones[key] == null)
    timezones[key] =
      Number(
        new Intl.DateTimeFormat("en-US", { timeZone: P[id].tz, timeZoneName: "shortOffset" })
          .formatToParts(d)
          .find((x) => x.type === "timeZoneName")
          .value.replace("GMT", ""),
      ) || 0;
  return timezones[key];
}
function leg(a, b, p) {
  const k = a + "-" + b,
    alt = window.FREE?.[k];
  let item = (p?.avoid.includes(k) && alt) || ROADS[k] || instant[k];
  if (item) return { ...item, k, a, b, alt };
  const [dist, h] = MATRIX[k],
    rev = ROADS[b + "-" + a];
  return {
    a,
    b,
    k,
    km: dist,
    h,
    path: rev?.path?.slice().reverse(),
    states: window.roadStates(a, b),
    approx: true,
    alt,
  };
}
function roads(p) {
  return p.stops.slice(1).map((s, i) => leg(p.stops[i].id, s.id, p));
}
function visit(s) {
  return Math.max(P[s.id].min, s.acts.length * 1.25);
}
function study(p) {
  const legs = roads(p),
    stops = p.stops,
    N = duration(p),
    total = sum(legs, (x) => x.km),
    drive = sum(legs, (x) => x.h),
    assigned = sum(stops, (x) => x.n),
    days = [],
    need = sum(stops, visit),
    states = uniq(legs.flatMap((l) => l.states || []).concat(stops.map((s) => P[s.id].state))),
    longest = legs.reduce((a, b) => (a.h > b.h ? a : b));
  let prev = 0,
    arrive = 0;
  function add(i, j) {
    const n = days.length,
      d = dateAt(p, n),
      s = stops[i],
      edit = s.edits[j] || {},
      trip = legs.slice(prev, i),
      moving = trip.length > 0,
      route = moving ? stops.slice(prev + 1, i + 1) : [s],
      time = sum(trip, (x) => x.h),
      dist = sum(trip, (x) => x.km),
      shift = offset(s.id, d) - offset(stops[prev].id, d),
      pauses = Math.floor(time / 2) * 0.25 + (time > 5 ? 0.5 : 0),
      layover = sum(route.slice(0, -1), visit),
      start = edit.time ? parseInt(edit.time) + Number(edit.time.slice(3)) / 60 : n ? 8 : 15,
      end = start + time + layover + pauses + shift,
      finish = i === stops.length - 1 && j === s.n,
      cap = (n === 0 ? 6 : [10, 12, 13][p.pace]) - (finish ? 3 : 0);
    const free = Math.max(0, Math.min(cap, 21 - start - shift) - time - pauses);
    const activities = route.flatMap((x) =>
      x.acts.filter((a) => a[1] === (x === s ? j : 0)).map((a) => [x.id, a[0]]),
    );
    const warnings = [];
    if (time > p.max) warnings.push(`${hrs(time - p.max)} por encima de vuestro límite de conducción.`);
    if (end > 21) warnings.push(`Llegada tardía, hacia las ${clock(end)}.`);
    if (shift) warnings.push(`Cambio de hora local ${shift > 0 ? "+" : ""}${shift} h.`);
    if (
      layover +
        Math.max(
          activities.filter((a) => a[0] === s.id).length * 1.25,
          j ? 0 : Math.min(visit(s), s.n <= 1 && !finish ? visit(s) : 1),
        ) >
      free + 0.2
    )
      warnings.push("Las visitas previstas superan el margen de esta jornada.");
    if (finish) warnings.push("Reservadas 3 h para devolver el coche y completar la salida. Ajustad al vuelo.");
    if (n > N) warnings.push("Fuera de las fechas seleccionadas.");
    days.push({
      n,
      prev,
      i,
      j,
      time,
      dist,
      shift,
      pauses,
      route,
      trip,
      free,
      start,
      end,
      edit,
      activities,
      warnings,
      finish,
      from: stops[prev].id,
      to: s.id,
      type: !time ? "Turismo" : time >= 6 ? "Traslado" : "Mixto",
    });
    prev = i;
  }
  stops.forEach((s, i) => {
    for (let j = 0; j < s.n; j++) add(i, j);
    if (i === stops.length - 1) add(i, s.n);
  });
  const max = Math.max(...days.map((d) => d.time)),
    long = days.filter((d) => d.time > p.max),
    available = sum(days.slice(0, N + 1), (d) => d.free),
    tight = days.filter((d) => d.warnings.some((w) => w.startsWith("Las visitas"))).length;
  const min = Math.max(Math.ceil(drive / p.max), Math.ceil((drive * 1.16 + need + 3) / [10, 12, 13][p.pace]));
  const level =
    assigned > N || max > 12 || min > N + 2 || available < need * 0.65
      ? 3
      : max > p.max + 2 || long.length > 3 || tight >= 4 || available < need * 0.88 || min > N
        ? 2
        : long.length || tight || max > p.max * 0.85 || available < need * 1.2
          ? 1
          : 0;
  return {
    legs,
    total,
    drive,
    assigned,
    N,
    days,
    states,
    longest,
    max,
    long,
    available,
    need,
    tight,
    level,
    min,
    ideal: Math.max(min + 2, Math.ceil(sum(stops, (s) => Math.max(1, P[s.id].ideal)) * 0.9)),
    detour: total - MATRIX["mia-sf"][0],
    tour: days.filter((d) => d.type !== "Traslado" && !d.finish).length,
  };
}
const verdict = ["Cómoda", "Exigente", "Muy ajustada", "Inviable"],
  colors = ["#5ce1aa", "#ffc15b", "#ff944e", "#ff7178"];
function fixes(p, m) {
  const res = [],
    no = p.stops.map((s, i) => ({ s, i })).filter(({ s, i }) => !s.lock && i && i < p.stops.length - 1);
  if (m.assigned > m.N) {
    let c = no.filter((x) => x.s.n > 1).sort((a, b) => b.s.n - a.s.n)[0];
    res.push(
      c
        ? `Quitad una noche en ${P[c.s.id].name} o ampliad las fechas.`
        : `Faltan ${m.assigned - m.N} noches. Ampliad la fecha de regreso o eliminad una etapa.`,
    );
  }
  if (m.long.length) {
    const d = m.long.slice().sort((x, y) => y.time - x.time)[0],
      r = IDs.filter((id) => !p.stops.some((s) => s.id === id))
        .map((id) => [id, leg(d.from, id).h, leg(id, d.to).h])
        .filter((x) => Math.max(x[1], x[2]) < d.time * 0.85)
        .sort((a, b) => Math.max(a[1], a[2]) - Math.max(b[1], b[2]))[0];
    res.push(
      `La etapa ${P[d.from].name} – ${P[d.to].name} suma ${hrs(d.time)}. ` +
        (d.route.length > 1
          ? `Pasad la noche en ${P[d.route[0].id].name} para dividirla.`
          : r
            ? `Dormir en ${P[r[0]].name} la reparte en ${hrs(r[1])} y ${hrs(r[2])}.`
            : "Reservad el día para el traslado y ajustad la salida."),
    );
  }
  const cut = no
    .map(({ s, i }) => [s.id, m.legs[i - 1].h + m.legs[i].h - leg(p.stops[i - 1].id, p.stops[i + 1].id).h])
    .sort((a, b) => b[1] - a[1])[0];
  if (cut?.[1] > 0.6)
    res.push(
      `Prescindir de ${P[cut[0]].name} ahorraría unos ${hrs(cut[1])} al volante. Revisad la duración de la jornada resultante.`,
    );
  if (m.N > m.assigned)
    res.push(`Quedan ${m.N - m.assigned} noches por repartir. Usadlas para separar las etapas largas.`);
  return res;
}
function recommend(p, idx) {
  const m = study(p),
    a = p.stops[idx].id,
    b = p.stops[idx + 1].id,
    base = leg(a, b, p),
    left = m.N - sum(p.stops.slice(0, idx + 1), (s) => s.n),
    budget = left - sum(p.stops.slice(idx + 1), (s) => s.n);
  return IDs.filter((id) => !p.stops.some((x) => x.id === id))
    .map((id) => {
      const place = P[id],
        x = leg(a, id),
        y = leg(id, b),
        extra = x.h + y.h - base.h,
        dist = x.km + y.km - base.km,
        remain = leg(id, "sf").h,
        night = place.min <= 3 && x.h + y.h + place.min <= 11 ? 0 : 1,
        days = Math.ceil(remain / p.max),
        tags = place.tags.slice().sort((i, j) => p.weights[j] - p.weights[i]),
        match = sum(tags.slice(0, 4), (i) => p.weights[i]),
        over = Math.max(0, days + night - left),
        heading = place.lon > P[a].lon + 1 ? 9 : 0;
      const score =
        match * 1.7 +
        (p.favs.includes(id) ? 9 : 0) -
        Math.max(0, extra) * (2 + p.weights[9] * 0.65) -
        Math.abs(x.h - p.max * 0.58) * (1 + p.weights[8] * 0.36) -
        Math.max(0, x.h - p.max) * 6 -
        heading -
        over * 14 -
        Math.max(0, night - budget) * 4 -
        (x.h < 0.75 ? 2 : 0);
      return { id, x, y, extra, dist, night, days, remain, budget, left, score, tags, over };
    })
    .sort((u, v) => v.score - u.score);
}
function optimize(p) {
  let best = clone(p),
    cost = (r) => {
      let m = study(r);
      return (
        m.drive +
        sum(m.days, (d) => Math.max(0, d.time - r.max) ** 2) * 0.8 +
        Math.max(0, m.assigned - m.N) * 10 +
        m.tight * 0.4
      );
    };
  let score = cost(best);
  for (let pass = 0; pass < 4; pass++) {
    let next = best;
    for (let a = 1; a < best.stops.length - 1; a++)
      for (let b = a + 1; b < best.stops.length - 1; b++) {
        let q = clone(best);
        if (q.stops.slice(a, b + 1).some((s) => s.lock)) continue;
        q.stops.splice(a, b - a + 1, ...q.stops.slice(a, b + 1).reverse());
        let c = cost(q);
        if (c < score - 0.01) {
          score = c;
          next = q;
        }
      }
    if (next === best) break;
    best = next;
  }
  for (let i = 1; i < best.stops.length - 1; i++) {
    let s = best.stops[i];
    if (s.lock || s.note || s.acts.length || Object.keys(s.edits).length) continue;
    let q = clone(best);
    q.stops.splice(i, 1);
    const c = cost(q);
    if (c < score - 1.6 && study(q).max <= study(best).max + 0.2) {
      best = q;
      break;
    }
  }
  return best;
}
