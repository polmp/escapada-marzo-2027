"use strict";
const tiny = (v, t) => `<div class="tiny"><b>${v}</b><small>${t}</small></div>`,
  line = (title, value) => `<div class="row datum"><span>${title}</span><b>${value}</b></div>`,
  options = (a, sel) =>
    a
      .map(([v, t]) => `<option value="${e(v)}" ${String(sel) === String(v) ? "selected" : ""}>${e(t)}</option>`)
      .join(""),
  field = (name, ctrl) => `<label class="field"><span>${name}</span>${ctrl}</label>`,
  checked = (b) => (b ? "checked" : ""),
  group = (name, html) => `<section><h3>${name}</h3>${html}</section>`,
  notice = (t) => `<div class="notice">${I("Info", 17)}<span>${t}</span></div>`,
  score = (p, i) =>
    Math.min(
      5,
      Math.round(((sum(p.stops, (s) => (P[s.id].tags.includes(i) ? 1 : 0)) * 7.5) / p.stops.length) * 10) / 10,
    ),
  bar = (n, color = "var(--cyan)") =>
    `<span class="meter"><i style="width:${clamp(n, 0, 100)}%;background:${color}"></i></span>`,
  rating = (p, i) =>
    `<div class="rating"><span>${TAGS[i]}</span>${bar(score(p, i) * 20)}<b>${score(p, i)}/5</b></div>`;
const risk = (m) => `<span style="color:${colors[m.level]}">${I("Gauge", 17)} ${verdict[m.level]}</span>`,
  byId = (id) =>
    id === "live" ? current : id[0] === "p" && id.length === 2 ? plan(+id[1], current) : book[id]?.p;
function routeChooser() {
  openPanel(
    "Elegir ruta",
    `<div class="row wrap">${btn("new", "Plus", "Crear desde cero", "Crear desde cero", "primary")}<div class="flex">${btn("saved", "Bookmark", "Mis rutas")}${btn("compare", "Columns2", "Comparar")}</div></div>
 <div class="two routes">${presets
   .map((b) => {
     const p = plan(b.id, current),
       m = study(p);
     return `<article class="card"><button class="cover" data-do="routeinfo:${b.id}">${pic(b.cover, "routepic")}<span>${b.id === 2 ? pill("Star", "Recomendada", "gold") : ""}<h2>${b.name}</h2></span></button><div class="inset">
 <div class="row wrap"><b>${km(m.total)} · ${hrs(m.drive)}</b>${risk(m)}</div>
 <p>${b.desc}</p><div class="row">${btn("routeinfo:" + b.id, "Map", "Ver recorrido")}${btn("choose:" + b.id, "Check", "Elegir", "Elegir " + b.name, "outline")}</div></div></article>`;
   })
   .join("")}</div>`,
    true,
    "Miami · San Francisco",
  );
}
function mapCompare(plans, cs) {
  compMap = L.map("compareMap", {
    zoomSnap: 0,
    attributionControl: false,
    scrollWheelZoom: false,
    zoomControl: true,
    minZoom: 2,
    maxZoom: 8,
  });
  L.imageOverlay("atlas.webp", [
    [7, -146],
    [62, -55],
  ]).addTo(compMap);
  const bounds = [];
  plans.forEach((p, k) => {
    for (const l of roads(p))
      L.polyline(pathOf(l), {
        color: cs[k],
        weight: 3,
        opacity: 0.9,
        dashArray: plans.length === 1 ? null : ["", "9 5", "3 5"][k],
      }).addTo(compMap);
    for (const s of p.stops) {
      bounds.push(ll(s.id));
      L.circleMarker(ll(s.id), { radius: 4, color: cs[k], weight: 2, fillOpacity: 1, fillColor: "#081728" })
        .bindTooltip(P[s.id].name)
        .addTo(compMap);
    }
  });
  compMap.fitBounds(bounds, { padding: [22, 24] });
}
const miniMap = `<div id="compareMap"></div><small>Natural Earth · OSRM · ${link("https://www.openstreetmap.org/copyright", "© OpenStreetMap")}</small>`;
function routeInfo(k) {
  const b = presets[k],
    p = plan(k, current),
    m = study(p);
  openPanel(
    b.name,
    `${miniMap}<div class="row wrap">${risk(m)}${btn("routes", "List", "Otras rutas")}${btn("choose:" + k, "Check", "Usar esta ruta", "Usar esta ruta", "primary")}</div>
 <div class="summary">${tiny(km(m.total), "Distancia")}${tiny(hrs(m.drive), "Conducción")}${tiny(m.min + " días", "Mínimo teórico")}${tiny(b.ideal + " días", "Duración ideal")}</div>
 <p>${p.stops.map((s) => P[s.id].name).join(" · ")}</p><p>${b.desc}</p>
 ${group("Ventaja", `<p>${b.pro}</p>`)}${group("Compromisos", `<p>${b.con} Quedan fuera ${b.out}.</p>`)}
 ${group(
   "Experiencias destacadas",
   `<p>${p.stops
     .slice(1, -1)
     .filter((s, i) => i % 2 === 0)
     .map((s) => P[s.id].must[0])
     .join(" · ")}</p>`,
 )}
 ${group(
   "Perfil de la ruta",
   TAGS.slice(0, 8)
     .map((_, i) => rating(p, i))
     .join(""),
 )}<small>Las valoraciones miden la presencia de cada interés entre las paradas. El mínimo agrupa horas de visita y conducción, sin garantizar ese reparto por jornadas.</small>`,
    true,
    "Corredores · " + dates(p),
  );
  mapCompare([p], ["#32e5ff"]);
}
function compare() {
  const cs = ["#41defc", "#ffbe55", "#bc9bff"],
    list = [
      ["live", current.name + " · Actual"],
      ...presets.map((b) => ["p" + b.id, b.name]),
      ...Object.entries(book)
        .filter((x) => x[0] !== activeId)
        .map(([id, b]) => [id, b.p.name + " · Guardada"]),
    ];
  compared = compared.map((v, i) => (byId(v) ? v : ["live", "p2", "p4"][i]));
  const plans = compared.map(byId),
    ms = plans.map(study),
    common = plans[0].stops
      .filter((s) => plans.every((p) => p.stops.some((x) => x.id === s.id)))
      .map((s) => P[s.id].name);
  const tr = (key, fn) => `<tr><th>${key}</th>${plans.map((p, j) => `<td>${fn(p, ms[j], j)}</td>`).join("")}</tr>`;
  openPanel(
    "Comparar rutas",
    `<div class="choices">${plans.map((p, i) => `<label style="--c:${cs[i]}"><select aria-label="Ruta ${i + 1}" data-compare="${i}">${options(list, compared[i])}</select></label>`).join("")}</div>${miniMap}
 <p>En común · ${common.join(", ")}</p>
 <div class="scroll"><table><thead>${tr("Recorrido", (p, m, j) => `<b style="color:${cs[j]}">${e(p.name)}</b>`)}</thead><tbody>
 ${tr("Distancia", (p, m) => km(m.total))}${tr("Conducción", (p, m) => hrs(m.drive))}${tr("Jornada más larga", (p, m) => hrs(m.max))}${tr("Días mixtos o turísticos", (p, m) => m.tour)}${tr("Noches / disponibles", (p, m) => m.assigned + " / " + m.N)}${tr("Paradas / estados", (p, m) => p.stops.length + " / " + m.states.length)}${tr("Viabilidad", (p, m) => risk(m))}${tr("Días sobre el límite", (p, m) => m.long.length)}
 ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => tr(TAGS[i], (p, m, j) => score(p, i) + " / 5 " + bar(score(p, i) * 20, cs[j]))).join("")}
 ${tr(
   "Exclusivos",
   (p, m, j) =>
     p.stops
       .filter((s) => plans.every((q, i) => i === j || !q.stops.some((x) => x.id === s.id)))
       .map((s) => P[s.id].name)
       .join(", ") || "Ninguno",
 )}${tr("Experiencias", (p) =>
   p.stops
     .filter((s) => !["mia", "sf"].includes(s.id))
     .sort((a, b) => P[b.id].min - P[a.id].min)
     .slice(0, 3)
     .map((s) => P[s.id].must[0])
     .join(" · "),
 )}
 ${tr(
   "Se renuncia a",
   (p, m, j) =>
     uniq(plans.flatMap((q) => q.stops.map((s) => s.id)))
       .filter((id) => !p.stops.some((s) => s.id === id))
       .sort((a, b) => P[b].min - P[a].min)
       .slice(0, 5)
       .map((id) => P[id].name)
       .join(", ") || "Sin diferencias",
 )}
 ${tr("", (p, m, j) => btn("pickcomp:" + j, "Map", "Abrir", "Abrir " + e(p.name), "outline"))}</tbody></table></div><small>Notas editoriales según la proporción de destinos con cada etiqueta, hasta 5. Las líneas superpuestas comparten carretera. Los trazados reconstruidos son orientativos.</small>`,
    true,
    "Tres alternativas simultáneas",
  );
  mapCompare(plans, cs);
}
function saved() {
  const arr = Object.entries(book).sort((a, b) => b[1].date - a[1].date);
  openPanel(
    "Mis rutas",
    `<div class="flex wrap">${btn("routes", "Route", "Ver las seis rutas", "Ver las seis rutas", "outline")}${btn("new", "Plus", "Desde cero")}${btn("import", "Upload", "Importar JSON")}${btn("paste", "Link", "Abrir enlace")}</div>
 ${!activeId ? btn("resume", "Copy", "Guardar la ruta recibida", "Guardar la ruta recibida", "primary") : ""}
 ${notice(persistent ? "Guardado automático en este navegador. Exporta una copia para conservarla si borras sus datos." : "Almacenamiento no disponible. Exporta en JSON antes de cerrar.")}
 ${arr.map(([id, r]) => `<div class="savedrow"><button class="grow" data-do="load:${id}">${pic(r.p.stops[Math.floor(r.p.stops.length / 2)].id)}${info(e(r.p.name), `${r.p.stops.length} paradas · ${new Date(r.date).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })}`)}</button><div class="flex mini">${id === activeId ? I("CircleCheck", 16) : ""}${iconsOnly("rename:" + id, "Pencil", "Renombrar")}${iconsOnly("duplicate:" + id, "Copy", "Duplicar")}${iconsOnly("delete:" + id, "Trash2", "Eliminar", "red")}</div></div>`).join("") || empty("No hay rutas locales.")}`,
    false,
    "Solo en este dispositivo",
  );
}
function editName(id) {
  openPanel(
    "Nombre de ruta",
    `${field("Nombre", `<input id="rename" maxlength="64" required value="${e(book[id].p.name)}">`)}${btn("savename:" + id, "Check", "Guardar", "Guardar", "primary")}`,
  );
  $("#rename").select();
}
function menu() {
  const entries = [
    ["routes", "Route", "Cambiar de ruta"],
    ["saved", "Bookmark", "Mis rutas"],
    ["new", "Plus", "Crear desde cero"],
    ["search", "Search", "Buscar destinos"],
    ["check", "ListChecks", "Lista de lugares"],
    ["stats", "ChartNoAxesCombined", "Estadísticas"],
    ["warnings", "TriangleAlert", "Avisos de carretera"],
    ["timeline", "CalendarDays", "Cronología"],
    ["prefs", "SlidersHorizontal", "Preferencias"],
    ["share", "Share2", "Compartir y exportar"],
    ["import", "Upload", "Importar JSON"],
    ["about", "CircleHelp", "Guía y fuentes"],
  ];
  if (editable())
    entries.splice(
      3,
      0,
      ["rename:" + activeId, "Pencil", "Renombrar"],
      ["duplicate:" + activeId, "Copy", "Duplicar"],
      ["optimize", "WandSparkles", "Optimizar recorrido"],
      ["restore", "RotateCcw", "Restaurar original"],
      ["readonly", "Eye", "Solo lectura"],
    );
  else entries.unshift(["resume", "Pencil", activeId ? "Volver a editar" : "Guardar una copia"]);
  openPanel(
    "Opciones de ruta",
    `<div class="two menu">${entries.map(([a, i, l]) => btn(a, i, l)).join("")}</div>`,
    false,
    e(current.name),
  );
}
function prefsPanel() {
  const p = current;
  openPanel(
    "Preferencias",
    `<div class="two">${field("Llegada a Miami", `<input type="date" id="start" min="2000-01-01" max="2099-12-30" value="${p.start}">`)}${field("Fin en San Francisco", `<input type="date" id="end" min="2000-01-02" max="2099-12-31" value="${p.end}">`)}</div>
 <div class="two">${field(
   "Límite diario al volante",
   `<select id="max">${options(
     Array.from({ length: 10 }, (_, i) => [i + 3, i + 3 + " horas"]),
     p.max,
   )}</select>`,
 )}${field(
   "Ritmo de viaje",
   `<select id="pace">${options(
     [
       [0, "Tranquilo · 10 h activas"],
       [1, "Equilibrado · 12 h"],
       [2, "Intenso · 13 h"],
     ],
     p.pace,
   )}</select>`,
 )}</div>
 <label class="check"><input type="checkbox" id="motion" ${checked(prefs.motion !== false)}>Animaciones de cámara y vehículo</label>
 ${group("Qué os interesa", `<p>Asignad de 0 a 5 a cada criterio. Los pesos cambian la prioridad de las sugerencias.</p>${TAGS.map((t, i) => `<label class="range">${t}<input type="range" min="0" max="5" class="weight" value="${p.weights[i]}"><output>${p.weights[i]}</output></label>`).join("")}`)}
 ${notice("El calendario admite de 1 a 90 noches. Las normales y los avisos estacionales corresponden a abril. La preferencia de movimiento reducido del sistema tiene prioridad.")}
 ${editable() ? btn("applyprefs", "Check", "Aplicar preferencias", "Aplicar preferencias", "primary full") : btn("resume", "Copy", activeId ? "Volver a editar" : "Guardar una copia")}`,
  );
}
function layersPanel() {
  openPanel(
    "Capas del mapa",
    `<div class="two menu">${[
      ["dark", "Moon", "Oscuro"],
      ["plain", "Map", "Convencional"],
      ["relief", "Mountain", "Relieve"],
      ["sat", "Globe", "Satélite"],
    ]
      .map(([k, i, l]) => btn("layer:" + k, i, l, l, k === mapType ? "outline" : "muted"))
      .join("")}</div>
 ${group(
   "Puntos de interés",
   `<div class="two">${Object.entries(TYPES)
     .map(
       ([k, v]) =>
         `<label class="check"><input type="checkbox" name="layer" value="${k}" ${checked(filters.includes(k) || (mode === "explore" && !filters.length))}>${I(typeIcon[k], 15)} ${v}</label>`,
     )
     .join("")}</div>`,
 )}
 ${notice("El mapa oscuro y la ruta funcionan localmente. Las otras capas requieren conexión y dependen de sus proveedores. Los puntos de la ruta siempre permanecen visibles.")}
 ${btn("applayers", "Check", "Mostrar selección", "Mostrar selección", "primary full")}`,
  );
}
const normalize = (t) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
function searchPanel(add = false, at = null) {
  insertAt = add ? (at ?? Math.min(current.stops.length - 2, Math.max(0, stopIndex(selected)))) : null;
  if (add && current.base === -1 && at == null) insertAt = current.stops.length - 2;
  searchText = "";
  tourFilter = "";
  openPanel(
    add ? "Añadir parada" : mode === "explore" ? "Exploración libre" : "Explorar destinos",
    `
 ${
   add
     ? field(
         "Insertar entre",
         `<select id="position">${options(
           roads(current).map((l, i) => [i, P[l.a].name + "  ·  " + P[l.b].name]),
           insertAt,
         )}</select>`,
       )
     : ""
 }
 <div class="flex searchline"><input type="search" id="query" placeholder="Destino, estado o actividad" aria-label="Buscar en el catálogo"><select id="tourFilter" aria-label="Filtrar por interés">${options([["", "Todos"], ["fav", "Favoritos"], ...TAGS.slice(0, 8).map((n, i) => [i, n])], "")}</select></div>
 <div id="results"></div>`,
    true,
    add ? "Sugerencias personalizadas" : `Catálogo · ${IDs.length} destinos`,
  );
  searchResults();
  if (!small()) $("#query").focus();
}
function searchResults() {
  const add = insertAt != null;
  let arr = (add ? recommend(current, insertAt) : IDs.map((id) => ({ id }))).filter(({ id }) => {
    let p = P[id];
    return (
      (tourFilter === "" || (tourFilter === "fav" ? current.favs.includes(id) : p.tags.includes(+tourFilter))) &&
      normalize(
        [
          p.name,
          zones[p.state],
          p.state,
          ...p.must,
          ...p.extra,
          p.food,
          p.near,
          id,
          {
            gc: "grand canyon",
            nol: "new orleans",
            la: "los angeles",
            pg: "antelópe canyon",
            mon: "monument valley",
          }[id],
        ].join(" "),
      ).includes(normalize(searchText))
    );
  });
  if (!add)
    arr.sort(
      (a, b) =>
        Number(current.favs.includes(b.id)) - Number(current.favs.includes(a.id)) ||
        P[a.id].name.localeCompare(P[b.id].name),
    );
  $("#results").innerHTML =
    `${add ? `<p>Ordenadas por afinidad, rodeo, descanso y margen hasta San Francisco. Se conservan las demás noches.</p>` : ""}
 <div class="two searchgrid">${
   arr
     .map(({ id, x, extra, dist, night, days, remain, budget, left, over, tags }, j) => {
       const p = P[id],
         why = add
           ? `${tags
               .slice(0, 2)
               .map((i) => TAGS[i])
               .join(
                 " · ",
               )}. ${extra > 2 ? "Desvío largo." : extra < 0.55 ? "Apenas os desvía." : "Desvío moderado."} ${over ? "Faltará margen para llegar a San Francisco." : p.con}`
           : "";
       return `<article class="card result"><button class="resultpic" data-do="details:${id}">${pic(id, "routepic")}</button><div class="inset">
 <div class="row"><button class="txt" data-do="details:${id}"><h3>${p.name}</h3></button>${mode !== "view" ? iconsOnly("fav:" + id, "Heart", "Favorito", current.favs.includes(id) ? "liked" : "") : ""}</div>
 <small>${zones[p.state]} · ${TYPES[p.type]}</small>
 ${
   add
     ? `<b class="teal">${km(x.km)} · ${hrs(x.h)} desde ${P[current.stops[insertAt].id].name}</b>
 <small>Desvío ${dist >= 0 ? "+" : ""}${km(dist)} · ${extra >= 0 ? "+" : "−"}${hrs(Math.abs(extra)).trim()}</small>`
     : ""
 }
 <p>${p.must.join(" · ")}</p><small>Mín. ${hrs(p.min)} de visita · Ideal · ${nights(p.ideal).toLowerCase()}</small>
 ${add ? `<p>${why}</p><small class="${budget < night ? "amber" : ""}">${night ? "Una noche sugerida" : "De paso"} · ${budget - night < 0 ? `${night - budget === 1 ? "Falta 1 noche" : "Faltan " + (night - budget) + " noches"}` : `${budget - night === 1 ? "Queda 1 noche libre" : "Quedan " + (budget - night) + " noches libres"}`} · Desde aquí, al menos ${days} jornadas de conducción hasta San Francisco.</small>` : ""}
 <div class="row">${btn("select:" + id, "MapPin", "En mapa")}${editable() && stopIndex(id) < 0 ? btn("insert:" + id + ":" + (add ? insertAt : insertionIndex(id)), "Plus", "Añadir", "Añadir " + p.name, "outline") : btn("details:" + id, "BookOpen", "Ficha", "Ver ficha", "outline")}</div></div></article>`;
     })
     .join("") || empty("Sin coincidencias en el catálogo. Prueba otro filtro.")
 }</div>`;
}
function stage(id, add = false, at = null) {
  const i = stopIndex(id),
    s = add ? stop(id) : current.stops[i],
    p = P[id],
    last = current.stops.length - 1,
    fix = i === 0 || i === last;
  if (!add && !editable()) {
    details(id);
    return;
  }
  const idx = add ? clamp(at ?? insertionIndex(id), 0, last - 1) : i - 1;
  const rec = add ? recommend(current, idx).find((x) => x.id === id) : null;
  let n = add ? rec.night : s.n;
  openPanel(
    add ? "Añadir " + p.name : p.name,
    `<div class="flex">${pic(id)}${info(TYPES[p.type] + " · " + zones[p.state], `Visita mín. ${hrs(p.min)} · Ideal · ${nights(p.ideal).toLowerCase()}`)}</div>
 ${
   add
     ? field(
         "Posición en la ruta",
         `<select id="addat" data-id="${id}">${options(
           roads(current).map((l, j) => [j, P[l.a].name + " · " + P[l.b].name]),
           idx,
         )}</select>`,
       ) +
       notice(
         `${km(rec.x.km)} y ${hrs(rec.x.h)} desde ${P[current.stops[idx].id].name}. Cambio total de ${km(rec.dist)} y ${rec.extra < 0 ? "−" : "+"}${hrs(Math.abs(rec.extra))}.`,
       )
     : ""
 }
 <div class="two">${field(
   "Noches asignadas",
   `<select id="night">${options(
     Array.from({ length: 31 }, (_, i) => [i, nights(i)]).filter((x) => id !== "mia" || x[0]),
     n,
   )}</select>`,
 )}
 ${
   !fix && !add
     ? field(
         "Posición",
         `<select id="reorder">${options(
           current.stops.slice(1, -1).map((t, j) => [j + 1, j + 2 + " · " + P[t.id].name]),
           i,
         )}</select>`,
       )
     : ""
 }</div>
 <small id="impact"></small>
 ${!fix ? `<label class="check"><input id="lock" type="checkbox" ${checked(s.lock)}>${I("Lock", 15)} Imprescindible al optimizar</label>` : ""}
 ${field("Notas personales", `<textarea rows="3" maxlength="1200" id="snote" placeholder="Reservas, ideas y recordatorios…">${e(s.note)}</textarea>`)}
 ${btn(`savestage:${id}`, "Check", add ? "Añadir al itinerario" : "Guardar cambios", "Confirmar parada", "primary full")}
 ${!add ? `<div class="row wrap">${btn("details:" + id, "BookOpen", "Ver destino")}${i < last ? btn("after:" + i, "Plus", "Insertar después") : ""}${!fix ? btn("remove:" + id, "Trash2", "Eliminar", "Eliminar parada", "red") : ""}</div>` : ""}`,
    false,
    add ? "Nueva parada" : `Etapa ${i + 1} · ${fmtDate(current, offsetAt(id), true)}`,
  );
  const impact = () => {
    let n = study(current).assigned + +$("#night").value - (add ? 0 : s.n);
    $("#impact").textContent =
      `${n} de ${duration(current)} noches asignadas. ${n > duration(current) ? "Se supera el plazo de llegada." : ""}`;
  };
  $("#night").onchange = impact;
  impact();
}
function details(id, keep = false) {
  const p = P[id],
    s = current.stops[stopIndex(id)],
    c = CLIMATE[id],
    ph = PHOTOS[id],
    idx = stopIndex(id);
  lastDialog = "details:" + id;
  const lists = (ks) =>
    ks
      .map((k) => {
        const a = s?.acts.find((x) => x[0] === k);
        return `<div class="row activity">${s && editable() ? `<label class="check grow"><input type="checkbox" data-act="${id}:${k}" ${checked(a)}>${e(poi(id, k))}</label>` : `<span>${a ? "✓ " : ""}${e(poi(id, k))}</span>`}
 ${
   a && editable()
     ? `<select class="dayopt" aria-label="Día de actividad" data-dayact="${id}:${k}">${options(
         Array.from({ length: Math.max(1, s.n + (id === "sf" ? 1 : 0)) }, (_, j) => [
           j,
           fmtDate(current, offsetAt(id) + j, true),
         ]),
         a[1],
       )}</select>`
     : ""
 }</div>`;
      })
      .join("");
  openPanel(
    e(p.name),
    `<div class="detailpic">${pic(id, "routepic")}</div>
 <div class="row wrap">${pill(typeIcon[p.type], TYPES[p.type])}${pill("Timer", `Mín. ${hrs(p.min)} · Ideal · ${nights(p.ideal).toLowerCase()}`)}${mode !== "view" ? iconsOnly("fav:" + id, "Heart", "Marcar favorito", current.favs.includes(id) ? "liked" : "") : ""}</div>
 <p>${e(p.desc)}</p>
 <div class="row wrap">${btn("select:" + id, "MapPin", "Ver en mapa", "Ver en mapa", "muted")}${editable() ? (s ? btn("stage:" + id, "Pencil", "Editar parada", "Editar parada", "outline") : btn("insert:" + id + ":" + (insertAt ?? insertionIndex(id)), "Plus", "Añadir parada", "Añadir parada", "primary")) : ""}</div>
 ${group("Imprescindibles", lists([0, 1]))}${group("Si os queda tiempo", lists([2, 3]))}
 ${[
   ["Gastronomía", p.food],
   ["Al caer la noche", p.night],
   ["Para la cámara", p.photo],
   ["Excursión cercana", p.near],
   ["Antes de ir", p.access],
   ["A tener en cuenta", p.con],
 ]
   .map(([k, v]) => group(k, `<p>${e(v)}</p>`))
   .join("")}
 ${s?.note ? group("Notas", `<p>${e(s.note)}</p>`) : ""}
 ${group("Abril · clima histórico", `${climate(id)}<small>Normales NOAA 1991–2020 · ${e(c.station)}, a ${c.distance} km. Días con al menos 0,254 mm divididos entre 30. Luz estimada para el 19 de abril. No es una previsión.</small>`)}
 <div class="flex wrap">${link(p.url, "Información del destino")}${link(c.url, "Datos NOAA")}${link(extMap([id]), "Google Maps")}</div>
 <small>${p.lat.toFixed(4)}, ${p.lon.toFixed(4)} · ${p.tz}</small>
 <small>Foto ${link(ph.url, e(ph.author))} · ${ph.licenseURL ? link(ph.licenseURL, e(ph.license)) : e(ph.license)} · Wikimedia Commons, convertida a WebP y redimensionada.</small>
 ${editable() && s && id !== "sf" ? btn("after:" + idx, "Compass", "Sugerir siguiente parada", "Sugerir siguiente parada", "primary full") : ""}`,
    false,
    zones[p.state],
    keep,
  );
}

function roadText(l) {
  const r = [];
  if (current.avoid.includes(l.k))
    r.push("Desvío seleccionado para evitar el peaje principal. Verificad otros posibles cargos.");
  if (l.toll) r.push(`Posible peaje electrónico en ${l.toll}. Consultad las condiciones del alquiler.`);
  else if (l.approx || l.external) r.push("Peajes sin verificar para este tramo.");
  if (l.h > current.max) r.push(`Supera el límite diario en ${hrs(l.h - current.max)}.`);
  if ([l.a, l.b].some((id) => ["dv", "ws", "mon", "jt", "ep", "fts", "pg", "tuc"].includes(id)))
    r.push("Zona desértica. Pocos servicios en algunos tramos. Llevad agua y repostad antes de salir.");
  if ([l.a, l.b].includes("yose"))
    r.push("En abril, contad con Tioga Road cerrada. Acceded por el oeste. Pueden exigir cadenas.");
  if ([l.a, l.b].some((id) => ["gc", "flg", "sfe", "zio", "sed"].includes(id)))
    r.push("Carretera de montaña. Posibles heladas y nieve en cotas altas.");
  if ([l.a, l.b].some((id) => ["mb", "mt"].includes(id)))
    r.push("Para un desvío por Big Sur consultad Caltrans. No se presupone que toda la Highway 1 esté abierta.");
  return r;
}
function legPanel(i) {
  const l = roads(current)[i],
    orig = ROADS[l.k],
    alt = l.alt,
    on = current.avoid.includes(l.k),
    d = study(current).days.find((d) => d.trip.some((t) => t.k === l.k));
  openPanel(
    `${P[l.a].name} – ${P[l.b].name}`,
    `<div class="summary">${tiny(km(l.km), "Por carretera")}${tiny(hrs(l.h), "Sin descansos")}${tiny(fmtDate(current, d.n), "Salida")}</div>
 <p>${e(l.summary || "Distancia y duración de OSRM")} · ${(l.states || []).join(" · ")}</p>
 ${notice(l.approx ? "Trazado reconstruido sobre tramos conocidos. La matriz OSRM proporciona los kilómetros y el tiempo." : "Trazado OSRM simplificado. Sin tráfico ni incidencias en tiempo real.")}
 ${[...roadText(l), ...d.warnings].map((v) => `<p>${e(v)}</p>`).join("")}
 ${alt ? group("Alternativa al peaje", `<p>Para evitar ${e(orig.toll || "la vía de peaje")}, recorrido por ${e(alt.summary)}. ${km(alt.km)} · ${hrs(alt.h)}. Diferencia de ${km(alt.km - orig.km)} y ${alt.h < orig.h ? "−" : "+"}${hrs(Math.abs(alt.h - orig.h))}. Confirmad que no haya otros cargos.</p>${editable() ? btn("avoid:" + i, "Route", on ? "Restablecer vía principal" : "Usar desvío", "Cambiar vía", "outline") : ""}`) : ""}
 <div class="row wrap">${link(extMap([l.a, l.b], on), "Abrir Google Maps")}${btn("zoomleg:" + i, "Scan", "Ver tramo")}${editable() ? btn("after:" + i, "Plus", "Insertar parada", "Insertar parada", "outline") : ""}</div>`,
    false,
    "Etapa por carretera",
  );
}
function warnings() {
  const m = study(current);
  openPanel(
    "Avisos de carretera",
    `${notice("Los avisos son preventivos. Reconfirmad carreteras, tiempo, permisos y lanzaderas antes de cada etapa de abril de 2027.")}
 ${group(
   "Peajes y trayectos",
   m.legs
     .map((l, i) => {
       const a = roadText(l);
       if (!a.length && !l.alt) return "";
       return `<div class="warningrow"><button data-do="leg:${i}">${I("Route", 16)} ${P[l.a].name} – ${P[l.b].name} ${I("ChevronRight", 15)}</button><p>${a.join(" ")}</p>${l.alt ? btn("leg:" + i, "Waypoints", "Ver alternativa", "Ver alternativa", "outline") : ""}</div>`;
     })
     .join("") || empty("Sin avisos específicos registrados."),
 )}
 <div class="flex wrap">${link("https://floridasturnpike.com/tolls/rental-vehicles/", "Florida y alquiler")}${link("https://www.bayareafastrak.org/en/help/rental-vehicles-guide.shtml", "FasTrak")}${link("https://quickmap.dot.ca.gov/", "Caltrans")}${link("https://www.weather.gov/", "Tiempo NWS")}</div>
 ${group(
   "Horarios locales",
   m.days
     .filter((d) => d.shift)
     .map((d) => line(fmtDate(current, d.n) + " · " + P[d.to].name, (d.shift > 0 ? "+" : "") + d.shift + " h"))
     .join("") || empty("Sin cambios netos de hora."),
 )}
 ${group("Accesos y condiciones habituales", current.stops.map(({ id }) => `<div class="warningrow">${link(P[id].url, P[id].name)}<p>${P[id].access}</p></div>`).join(""))}
 ${link("https://www.nps.gov/aboutus/nonresident-fees.htm", "Acceso de no residentes a parques nacionales")}`,
    false,
    "Revisar antes del viaje",
  );
}
function statsPanel() {
  const m = study(current),
    s = current.stops,
    i = Math.max(0, stopIndex(selected)),
    done = m.legs.slice(0, i),
    d = sum(done, (x) => x.km),
    h = sum(done, (x) => x.h),
    a = sum(s, (s) => s.acts.length),
    v = m.drive / (m.drive + m.available);
  openPanel(
    "Estadísticas del viaje",
    `<div class="row">${risk(m)}<b>${dates(current)}</b></div>
 <div class="summary">${tiny(km(m.total), "Distancia")}${tiny(hrs(m.drive), "Conducción")}${tiny(`${m.assigned} / ${m.N}`, "Noches")}${tiny(m.states.length, "Estados")}</div>
 ${group("Hasta " + P[s[i].id].name, `<div class="row"><small>Día ${offsetAt(s[i].id) + 1} · ${fmtDate(current, offsetAt(s[i].id))}</small><b>${Math.round((100 * d) / m.total)} % del recorrido</b></div>${bar((100 * d) / m.total)}${line("Acumulado", km(d) + " · " + hrs(h))}${line("Hasta San Francisco", km(m.total - d) + " · " + hrs(m.drive - h))}${line("Noches restantes", m.N - offsetAt(s[i].id))}`)}
 ${group("Reparto de tiempo", `${bar(100 * v)}${line("Volante · " + Math.round(v * 100) + " %", hrs(m.drive))}${line("Margen turístico · " + Math.round((1 - v) * 100) + " %", hrs(m.available))}${line("Visitas mínimas", hrs(m.need))}${line("Media diaria", km(m.total / m.N) + " · " + hrs(m.drive / m.N))}${line("Rodeo frente a la ruta directa", km(m.detour))}${line("Etapa más larga", P[m.longest.a].name + " – " + P[m.longest.b].name + " · " + hrs(m.longest.h))}${line("Jornada más larga", hrs(m.max))}${line("Sobre el límite de " + current.max + " h", m.long.length + " días")}`)}
 ${group("Destinos", line("Ciudades · parques · monumentos", ["city", "park", "monument"].map((t) => s.filter((x) => P[x.id].type === t).length).join(" · ")) + line("Actividades seleccionadas", a) + `<p>${m.states.map((k) => zones[k] || k).join(" · ")}</p>`)}
 ${group(
   "Cómo mejorar la ruta",
   fixes(current, m)
     .map((t) => notice(e(t)))
     .join("") || "<p>Hay margen suficiente para la distribución actual.</p>",
 )}
 <small>Estimaciones OSRM sin tráfico real. Los estados de tramos reconstruidos y el tiempo libre son aproximados. El progreso se mide por carretera hasta la parada seleccionada. El calendario descuenta descansos y 3 h finales.</small>
 <div class="row wrap">${btn("warnings", "TriangleAlert", "Avisos")}${btn("timeline", "CalendarDays", "Cronología")}${editable() ? btn("optimize", "WandSparkles", "Optimizar", "Optimizar", "primary") : ""}</div>`,
    false,
    e(current.name),
  );
}
function dayTitle(d) {
  return (d.from === d.to ? "" : P[d.from].name + " – ") + P[d.to].name;
}
function dayDesc(d) {
  return `${d.time ? `${clock(d.start)} – ${clock(d.end)} · ${km(d.dist)} · ${hrs(d.time)} al volante` : `Desde las ${clock(d.start)} · Sin traslados largos`} · ${hrs(d.free)} para visitas`;
}
function dayInfo(d, printing = false) {
  const route = d.route,
    visits = route.map((s) => `${P[s.id].name} · ${P[s.id].must[d.j % 2]}`).join(" / "),
    tasks = d.activities.map(([id, k]) => poi(id, k)).join(" · ");
  return `<p>${dayDesc(d)}</p>${
    route.length > 1
      ? `<p>De paso por ${route
          .slice(0, -1)
          .map((s) => P[s.id].name)
          .join(", ")}.</p>`
      : ""
  }
 <p>${tasks ? "Seleccionado · " + e(tasks) : "Sugerencia · " + e(visits)}</p>
 <small>${d.finish ? "Fin en San Francisco · devolución del coche" : "Noche en " + ({ ws: "Alamogordo", gc: "Grand Canyon Village o Tusayan", jt: "Joshua Tree o Twentynine Palms", zio: "Springdale", mon: "Monument Valley o Kayenta", dv: "Furnace Creek", pet: "Holbrook", eve: "Homestead" }[d.to] || P[d.to].name)}${d.pauses ? " · " + hrs(d.pauses) + " de descanso incluidas" : ""}</small>
 ${d.edit.note ? `<p>${e(d.edit.note)}</p>` : ""}${d.route
   .filter((s) => s.note && !d.j)
   .map((s) => `<p>${e(s.note)}</p>`)
   .join("")}
 ${[...d.warnings, ...d.trip.flatMap(roadText).filter((t) => t.includes("peaje") || t.includes("Tioga"))].map((v) => `<small class="amber">${e(v)}</small>`).join("")}
 ${
   printing
     ? ""
     : `<div class="flex wrap">${btn("day:" + d.n, editable() ? "Pencil" : "Eye", editable() ? "Editar día" : "Ver día", "Abrir jornada", "muted")}${btn("mapday:" + d.n, "Map", "En mapa")}${link(
         extMap(
           uniq([d.from, ...route.map((s) => s.id)]),
           d.trip.some((l) => current.avoid.includes(l.k)),
         ),
         "Google Maps",
       )}</div>`
 }`;
}
function timeline(keep = false) {
  const m = study(current),
    cal = timelineStyle === "cal",
    view = timelineStyle === "map";
  openPanel(
    "Cronología",
    `<div class="row wrap"><div class="flex wrap">${[
      ["list", "List", "Jornadas"],
      ["cal", "CalendarDays", "Calendario"],
      ["map", "Map", "Mapa"],
    ]
      .map(([k, i, l]) => btn("timeline:" + k, i, l, l, timelineStyle === k ? "outline" : ""))
      .join("")}</div>${btn("pdf", "FileDown", "PDF")}</div>
 <small>${m.assigned} noches asignadas · ${m.N} disponibles. Fechas y horas locales. El inicio de la primera jornada es orientativo. Ajustadlo al vuelo.</small>
 ${m.assigned !== m.N ? notice(m.assigned > m.N ? "El recorrido termina después de la fecha disponible." : `Quedan ${m.N - m.assigned} noches por asignar antes del regreso.`) : ""}
 ${view ? miniMap : ""}
 <div class="${cal ? "calendar" : "timeline"}">${cal ? ["L", "M", "X", "J", "V", "S", "D"].map((t) => `<b>${t}</b>`).join("") + "<div></div>".repeat((dateAt(current, 0).getUTCDay() + 6) % 7) : ""}
 ${m.days
   .map((d) =>
     cal
       ? `<button data-do="day:${d.n}" class="daycell"><small>${fmtDate(current, d.n)}</small><b>${P[d.to].name}</b><small class="${d.time > current.max ? "amber" : "teal"}">${d.time ? hrs(d.time) : d.finish ? "Regreso" : "Turismo"}</small></button>`
       : view
         ? `<button class="mapday" data-do="mapday:${d.n}">${fmtDate(current, d.n)} · ${dayTitle(d)}</button>`
         : `<article class="day">
 ${pic(d.to, "daypic")}<div class="stack"><div class="row wrap"><small class="teal">Día ${d.n + 1} · ${fmtDate(current, d.n, true)}</small>${pill("", d.finish ? "Regreso" : d.type)}</div><h3>${dayTitle(d)}</h3>${dayInfo(d)}</div></article>`,
   )
   .join("")}
 </div>`,
    true,
    e(current.name),
    keep,
  );
  if (view) mapCompare([current], ["#4be4ff"]);
}
function editDay(n) {
  const d = study(current).days[n];
  openPanel(
    dayTitle(d),
    `<div class="two">${field(d.time ? "Salida local" : "Inicio del día", `<input type="time" id="daytime" value="${clock(d.start).slice(0, 5)}" ${locked()}>`)}${info("Llegada estimada", clock(d.end) + " · " + km(d.dist))}</div>
 ${d.route.map((s) => group(P[s.id].name, [0, 1, 2, 3].map((k) => `<label class="check"><input type="checkbox" class="daytask" data-id="${s.id}" value="${k}" ${checked(d.activities.some((a) => a[0] === s.id && a[1] === k))} ${locked()}>${poi(s.id, k)}${k < 2 ? " · esencial" : ""}</label>`).join(""))).join("")}
 ${field("Observaciones", `<textarea rows="3" maxlength="900" id="daynote" ${locked()}>${e(d.edit.note)}</textarea>`)}
 ${d.warnings.map((x) => notice(e(x))).join("")}
 <div class="row">${btn("timeline", "CalendarDays", "Volver")}${editable() ? btn("saveday:" + n, "Check", "Guardar día", "Guardar día", "primary") : ""}</div>`,
    false,
    fmtDate(current, n, true),
  );
}
function checklist(keep = false) {
  openPanel(
    "Lugares pendientes",
    `<small>Marca los lugares ya visitados. Añade actividades desde la ficha de cada parada.</small>` +
      current.stops
        .map(
          (s) =>
            `<section><button class="txt" data-do="details:${s.id}">${I("MapPin", 16)} ${P[s.id].name} ${I("ChevronRight", 15)}</button>${uniq(
              [0, 1, ...s.acts.map((a) => a[0])],
            )
              .map(
                (k) =>
                  `<label class="check"><input type="checkbox" data-done="${s.id}:${k}" ${checked(s.done.includes(k))} ${locked()}>${poi(s.id, k)}</label>`,
              )
              .join("")}</section>`,
        )
        .join(""),
    false,
    e(current.name),
    keep,
  );
}
function sharePanel() {
  let file = location.protocol === "file:",
    url = (file ? "" : location.href.split("#")[0]) + "#r=" + encode(current),
    long = url.length > 1800;
  openPanel(
    "Compartir ruta",
    `<p>El enlace incluye el orden de las paradas, las fechas, las visitas, las preferencias y las notas. Cada persona recibe una copia independiente.</p>
 ${notice("Cualquier persona con el enlace puede leer lo incluido. Evitad datos privados. Los cambios posteriores no se sincronizan.")}
 ${file ? notice("Esta copia se ha abierto desde un archivo. Comparte el código de ruta y pégalo en Mis rutas de la otra copia. Para generar enlaces directos, usa la web alojada.") : notice("El enlace requiere acceso a la web. Si es privada, vuestro compañero puede pegarlo en Mis rutas › Abrir enlace desde una copia descargada.")}
 ${long ? notice("El enlace es largo y algunas aplicaciones podrían cortarlo. Recomendamos el archivo JSON.") : ""}
 ${url.length > 17900 ? notice("El código supera el límite compatible. Envía el JSON.") : `${field((file ? "Código · " : "Enlace · ") + url.length + " caracteres", `<textarea readonly id="link" rows="3">${e(url)}</textarea>`)}<div class="flex wrap">${btn("copy", "Copy", file ? "Copiar código" : "Copiar enlace", file ? "Copiar código" : "Copiar enlace", "primary")}${!file && navigator.share ? btn("native", "Share2", "Compartir") : ""}${!file && url.length <= 1100 ? btn("qr", "QrCode", "Ver QR", "Ver QR", "outline") : ""}</div><div id="qr"></div>`}
 ${group("Archivos", `<div class="flex wrap">${btn("json", "Download", "Exportar JSON", "Exportar JSON", "muted")}${btn("import", "Upload", "Importar JSON", "Importar JSON", "muted")}${btn("pdf", "Printer", "Guardar en PDF", "Guardar en PDF", "muted")}</div><small>Para obtener el PDF elige «Guardar como PDF» en el diálogo de impresión.</small>`)}`,
    false,
    e(current.name),
  );
}
function printPlan() {
  const m = study(current);
  $("#print").innerHTML =
    `<h1>USA Crossing 2027 · ${e(current.name)}</h1><p>${dates(current)} · ${km(m.total)} · ${hrs(m.drive)} · ${verdict[m.level]}</p><p>Duraciones de OSRM sin tráfico. Las horas de salida y llegada son orientativas. Comprueba los accesos antes del viaje.</p>` +
    m.days
      .map((d) => `<article><h3>${fmtDate(current, d.n, true)} · ${dayTitle(d)}</h3>${dayInfo(d, true)}</article>`)
      .join("") +
    `<h2>Accesos</h2>` +
    current.stops.map((s) => `<p>${P[s.id].name} · ${P[s.id].access}</p>`).join("");
  closePanel();
  window.print();
}
function about() {
  openPanel(
    "Guía de viaje",
    `${group("1 · Elegid el recorrido", "<p>Pulsad sobre Rutas o el nombre del itinerario para cambiar de ruta o salir de Miami desde cero. Comparar superpone tres opciones. La vista Explorar protege el recorrido mientras buscáis lugares.</p>")}
 ${group("2 · Ajustad las etapas", "<p>Arrastrad una parada o usad su menú para cambiar el orden y las noches. Cero noches significa visita de paso. Pulsad el trayecto entre dos fotos para insertar un desvío o ver peajes. Pulsad + junto a los imprescindibles para incorporarlos al plan.</p>")}
 ${group("3 · Comprobad el calendario", "<p>Abrid Cronología para repartir visitas y anotar ideas. El color de Viabilidad combina noches, jornadas largas y margen de visita. Compartir crea una instantánea. Una ruta recibida se abre en modo lectura.</p>")}
 ${group("Mapa y cálculo", "<p>Relieve y límites de Natural Earth con marcadores Leaflet. Trayectos OSRM sobre OpenStreetMap. Las líneas discontinuas indican tramos pendientes o reconstruidos a partir de otras carreteras. Se intenta obtener el trazado por internet enviando únicamente las coordenadas del tramo a OSRM. La matriz local proporciona distancias y tiempos de modelo, sin tráfico. Google Maps puede elegir otra vía.</p>")}
 ${group("Abril de 2027", "<p>Clima de estaciones NOAA de referencia, normales de 1991 a 2020. Confirmad meteorología, carreteras y accesos con las fuentes de cada lugar. El calendario reserva descansos y tres horas al final. Verificad el horario de vuelo y el punto de devolución del coche.</p>")}
 <div class="flex wrap">${link("https://www.naturalearthdata.com/", "Natural Earth")}${link("https://www.openstreetmap.org/copyright", "© OpenStreetMap")}${link("https://project-osrm.org/", "OSRM")}${link("https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals", "NOAA")}</div>
 <small>Fotos de Wikimedia Commons, redimensionadas y convertidas a WebP. Créditos y licencias al pie de cada ficha. Cada imagen conserva su licencia de origen.</small>
 ${btn("close", "Check", "Entendido", "Entendido", "primary full")}`,
    false,
    "USA Crossing 2027",
  );
}
