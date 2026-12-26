"use strict";
const modal = $("#modal"),
  ask = $("#confirm"),
  left = $("#left"),
  right = $("#right");
const btn = (a, icon, label = "", title = label, cls = "", attrs = "") =>
    `<button data-do="${a}" class="${cls} ${label ? "" : "square"}" title="${e(title)}" aria-label="${e(title)}" ${attrs}>${icon ? I(icon) : ""}${label ? `<span>${label}</span>` : ""}</button>`,
  pic = (id, cls = "thumb") =>
    `<img class="${cls}" alt="${e(P[id].name)}" loading="${cls === "heroimg" ? "eager" : "lazy"}" src="photos/${id}.webp">`,
  link = (url, txt) =>
    `<a target="_blank" rel="noopener noreferrer" href="${e(url)}">${txt} ${I("ExternalLink", 14)}</a>`,
  iconsOnly = (a, b, c, d = "") => btn(a, b, "", c, d),
  empty = (t) => `<p class="empty">${t}</p>`,
  info = (t, d = "") => `<div class="info"><strong>${t}</strong>${d ? `<small>${d}</small>` : ""}</div>`,
  pill = (icon, t, cls = "") => `<span class="pill ${cls}">${icon ? I(icon, 14) : ""}${t}</span>`,
  stopIndex = (id) => current.stops.findIndex((s) => s.id === id),
  dates = (p) => `${fmtDate(p, 0)} – ${fmtDate(p, duration(p))} ${p.end.slice(0, 4)}`,
  poi = (id, k) => [...P[id].must, ...P[id].extra][k],
  extMap = (ids, avoid = false) =>
    ids.length === 1
      ? `https://www.google.com/maps/search/?api=1&query=${ll(ids[0])}`
      : `https://www.google.com/maps/dir/?api=1&origin=${ll(ids[0])}&destination=${ll(ids.at(-1))}&travelmode=driving${ids.length > 2 ? "&waypoints=" + ids.slice(1, -1).map(ll).join("%7C") : ""}${avoid ? "&avoid=tolls" : ""}`,
  editable = () => mode === "plan" && !!activeId,
  locked = () => (!editable() ? "disabled" : "");
let showSuggestions = false,
  tipTimer,
  prevMetrics = {},
  insertAt = null,
  lastDialog = "",
  searchText = "",
  tourFilter = "",
  compared = ["live", "p2", "p4"],
  timelineStyle = "list",
  pending = null,
  showRoutes = false;
function toast(msg) {
  const elm = $("#tip");
  elm.textContent = msg;
  elm.classList.add("visible");
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => elm.classList.remove("visible"), 4500);
}
function openPanel(title, content, wide = false, tag = "", keep = false) {
  const old = keep ? $(".content")?.scrollTop || 0 : 0;
  if (compMap) {
    compMap.remove();
    compMap = null;
  }
  modal.className = wide ? "wide" : "";
  modal.innerHTML = `<div class="dialogHead"><div>${tag ? `<div class="eyebrow">${tag}</div>` : ""}<h2>${title}</h2></div>${iconsOnly("close", "X", "Cerrar", "muted")}</div><div class="content">${content}</div>`;
  if (!modal.open) modal.showModal();
  $(".content").scrollTop = old;
}
function closePanel() {
  if (compMap) {
    compMap.remove();
    compMap = null;
  }
  modal.close();
  lastDialog = "";
}
function confirmBox(title, body, yes, fn) {
  pending = fn;
  ask.innerHTML = `<div class="content"><h2>${title}</h2>${body}<div class="row end">${btn("cancel", null, "Cancelar")}${btn("confirm", null, yes, yes, "primary")}</div></div>`;
  if (!ask.open) ask.showModal();
}
function offsetAt(id, p = current) {
  return sum(
    p.stops.slice(
      0,
      p.stops.findIndex((s) => s.id === id),
    ),
    (x) => x.n,
  );
}
function insertionIndex(id) {
  if (current.base === -1) return current.stops.length - 2;
  const ls = roads(current);
  return ls.map((l, i) => [i, leg(l.a, id).h + leg(id, l.b).h - l.h]).sort((a, b) => a[1] - b[1])[0][0];
}
function toolbar() {
  $("#nav").innerHTML = [
    ["home", "Map", "Planificador"],
    ["routes", "Route", "Rutas"],
    ["explore", "Compass", "Explorar"],
    ["compare", "Columns2", "Comparar"],
  ]
    .map(([a, i, l]) => btn(a, i, l, l, (mode === "explore" ? a === "explore" : a === "home") ? "active" : ""))
    .join("");
  $("#actions").innerHTML =
    iconsOnly("saved", "Bookmark", "Mis rutas") +
    iconsOnly("prefs", "SlidersHorizontal", "Preferencias") +
    `<span class="divider"></span>` +
    btn("share", "Share2", "Compartir", "Compartir y exportar", "primary share") +
    iconsOnly("menu", "Menu", "Más opciones", "more");
  $("#mobile").innerHTML =
    btn("left", "ListOrdered", "Etapas") +
    btn("explore", "Compass", "Explorar") +
    btn("compare", "Columns2", "Comparar") +
    btn("timeline", "CalendarDays", "Agenda") +
    btn("menu", "Menu", "Más");
}
function renderLeft(scroll = false) {
  const old = $("#stops")?.scrollTop || 0;
  left.hidden = !showLeft;
  if (!showLeft) return;
  const ls = roads(current);
  left.innerHTML = `<div class="sidehead"><div class="row"><div class="eyebrow">${I("Route", 16)} ${mode === "plan" ? "Mi itinerario" : mode === "view" ? "Solo lectura" : "Exploración libre"}</div><div class="flex mini">${editable() ? iconsOnly("undo", "Undo2", "Deshacer") + iconsOnly("redo", "Redo2", "Rehacer") : ""}${iconsOnly("left", small() ? "X" : "PanelLeftClose", "Plegar itinerario")}</div></div>
 <button class="tripname" data-do="routes"><h1>${e(current.name)}</h1>${I("ChevronDown", 19)}</button>
 <div class="row"><button class="dates" data-do="dates">${I("CalendarDays", 15)}${dates(current)}</button>${iconsOnly("editroute", "Ellipsis", "Opciones de itinerario")}</div></div>
 <div id="stops">${current.stops
   .map(({ id, n, lock }, i) => {
     const l = ls[i - 1],
       s = P[id],
       fix = i === 0 || i === ls.length,
       act = selected === id,
       from = offsetAt(id),
       day = fmtDate(current, from);
     return `<div class="step ${act ? "on" : ""}" data-id="${id}" ${!fix && editable() ? 'draggable="true"' : ""}>
 ${l ? `<button class="segment ${l.h > current.max ? "long" : ""}" data-do="leg:${i - 1}">${I("CarFront", 13)} ${km(l.km)} <b>·</b> ${hrs(l.h)}${l.h > current.max ? I("TriangleAlert", 12) : ""}</button>` : ""}
 <div class="stopline"><button class="stop" data-do="select:${id}"><span class="dot ${fix ? "fixed" : ""}">${fix ? I(i ? "Flag" : "Navigation", 12) : i + 1}</span>${pic(id)}${info(e(s.name) + (lock ? " " + I("LockKeyhole", 12) : ""), `${day} <b>·</b> ${nights(n)}`)}</button>
 ${iconsOnly("stage:" + id, "Ellipsis", "Editar " + s.name, "editstep")}</div></div>`;
   })
   .join("")}</div>
 <div class="sidefoot">${editable() ? btn("add", "Plus", "Añadir parada", "Añadir parada", "outline full") : btn("resume", activeId ? "Pencil" : "Copy", activeId ? "Volver a editar" : "Guardar una copia", activeId ? "Volver a editar" : "Guardar una copia", "primary full")}</div>`;
  $("#stops").scrollTop = old;
  if (editable()) {
    left.querySelector('[data-do="undo"]').disabled = !undo.length;
    left.querySelector('[data-do="redo"]').disabled = !redo.length;
  }
  if (scroll) {
    const list = $("#stops"),
      el = left.querySelector(".on");
    if (el) {
      const delta = el.getBoundingClientRect().top - list.getBoundingClientRect().top;
      if (delta < 0 || delta + el.offsetHeight > list.clientHeight)
        list.scrollTop += delta - list.clientHeight * 0.38;
    }
  }
}
function climate(id) {
  const c = CLIMATE[id],
    p = P[id],
    rad = Math.PI / 180,
    daylight =
      (24 / Math.PI) *
      Math.acos(
        (Math.sin(-0.833 * rad) - Math.sin(p.lat * rad) * Math.sin(11 * rad)) /
          (Math.cos(p.lat * rad) * Math.cos(11 * rad)),
      );
  return `<div class="climate">${[
    ["Thermometer", `${Math.round(c.low)}–${Math.round(c.high)}°C`, "En abril"],
    ["CloudRain", c.rain + " %", "Lluvia / día"],
    ["Sun", hrs(daylight), "Luz solar"],
  ]
    .map(([ic, v, k]) => `<div>${I(ic, 18)}<strong>${v}</strong><small>${k}</small></div>`)
    .join("")}</div>`;
}
function suggestions(id) {
  const i = stopIndex(id);
  if (!editable() || i < 0 || i === current.stops.length - 1 || !showSuggestions || autoRun) return "";
  const r = recommend(current, i).slice(0, 2);
  if (!r.length) return "";
  return (
    '<div class="next"><div class="row"><div class="sectionlabel">Siguiente parada</div>' +
    iconsOnly("after:" + i, "SlidersHorizontal", "Todas las alternativas") +
    "</div>" +
    r
      .map(
        (q) =>
          '<button data-do="insert:' +
          q.id +
          ":" +
          i +
          '">' +
          pic(q.id) +
          info(P[q.id].name, km(q.x.km) + " · " + hrs(q.x.h)) +
          I("Plus", 16) +
          "</button>",
      )
      .join("") +
    "</div>"
  );
}
function renderRight() {
  right.hidden = !showRight;
  if (!showRight) return;
  if (right.dataset.place !== selected) right.scrollTop = 0;
  right.dataset.place = selected;
  const id = selected,
    p = P[id],
    idx = stopIndex(id),
    s = current.stops[idx],
    fav = current.favs.includes(id);
  right.innerHTML = `<div class="hero">${pic(id, "heroimg")}<div class="heroActions">${mode === "view" ? "" : iconsOnly("fav:" + id, "Heart", fav ? "Quitar de favoritos" : "Añadir a favoritos", fav ? "liked" : "")}${iconsOnly("right", "X", "Cerrar ficha")}</div>
 <div class="heroTitle"><div class="loc">${I("MapPin", 14)} ${zones[p.state] || p.state}</div><h2>${e(p.name)}</h2></div></div>
 <div class="context"><div class="row meta"><span>${I(typeIcon[p.type], 16)} ${TYPES[p.type]}</span>${s ? `<span>${I(s.n ? "Moon" : "Timer", 14)} ${nights(s.n)}</span>` : ""}</div>
 <p class="intro">${e(p.desc)}</p>
 ${climate(id)}
 <div class="spot"><div class="sectionlabel">Imprescindibles</div>${p.must.map((t, i) => `<button data-do="poi:${id}:${i}" ${!s || !editable() ? "disabled" : ""} title="${s ? "Añadir o quitar del plan" : "Disponible al añadir la parada"}">${I(s?.acts.some((a) => a[0] === i) ? "CircleCheck" : "MapPin", 15)}<span>${e(t)}</span>${s && editable() ? I(s.acts.some((a) => a[0] === i) ? "Minus" : "Plus", 14) : ""}</button>`).join("")}</div>
 <div class="flex cta">${btn("details:" + id, "BookOpen", "Ver destino", "Ver destino", "outline grow")}${editable() ? (s ? iconsOnly("stage:" + id, "Pencil", "Editar parada", "outline") : btn("insert:" + id, "Plus", "Añadir", "Añadir parada", "primary")) : ""}</div>${suggestions(id)}</div>`;
}
function renderControls() {
  $("#find").innerHTML =
    `${!showLeft ? iconsOnly("left", "PanelLeftOpen", "Abrir itinerario", "glass") : ""}<button class="search glass" data-do="search">${I("Search", 18)}<span>Buscar destino…</span><kbd>/</kbd></button>${iconsOnly("layers", "Layers", "Capas y filtros del mapa", "glass")}${iconsOnly("focus", focusMode ? "Minimize" : "Maximize", "Ampliar o restaurar mapa", "glass")}${iconsOnly("about", "CircleHelp", "Guía rápida y fuentes", "glass help")}`;
  $("#tools").innerHTML =
    `<div class="glass">${iconsOnly("zoomIn", "Plus", "Acercar")}${iconsOnly("zoomOut", "Minus", "Alejar")}</div>${iconsOnly("fit", "LocateFixed", "Encuadrar ruta", "glass")}`;
  updatePlay();
}
function updatePlay() {
  $("#play").innerHTML =
    `${ride !== null ? btn("stop", "Square", `${P[current.stops[ride].id].name} · ${P[current.stops[ride + 1].id].name}`, "Detener recorrido", "glass fly live") : btn("play", "Play", "Recorrer ruta", "Animar el viaje completo", "glass fly")}${focusMode ? "" : iconsOnly("warnings", "TriangleAlert", "Avisos de carretera", "glass warning")}`;
}
function renderStats() {
  const m = study(current);
  const fields = [
    ["Route", "Distancia", Math.round(m.total), "km"],
    [
      "Clock3",
      "Conducción",
      Math.floor(Math.round(m.drive * 60) / 60),
      "h " + (Math.round(m.drive * 60) % 60) + " min",
    ],
    ["CalendarDays", "Duración", m.N, "días"],
    ["MapPinned", "Paradas", current.stops.length, ""],
  ];
  $("#stats").innerHTML =
    fields
      .map(
        ([icon, name, value, unit], k) =>
          `<button class="metric m${k}" data-do="${k === 2 ? "dates" : "stats"}">${I(icon, 22)}<span><small>${name}</small><strong data-count="${value}">${num(value)}</strong> <em>${unit}</em></span></button>`,
      )
      .join("") +
    `<button class="metric vibe" data-do="stats" style="--level:${colors[m.level]}"><span class="gauge">${I("Gauge", 28)}</span><span><small>Viabilidad</small><strong>${verdict[m.level]}</strong></span></button>` +
    `<button class="agenda" data-do="timeline">${I("CalendarRange", 19)} Cronología ${I("ChevronUp", 15)}</button>`;
  $$("[data-count]").forEach((el, k) => {
    let v = +el.dataset.count,
      old = prevMetrics[k] ?? 0;
    prevMetrics[k] = v;
    if (!reduce() && v !== old) {
      let start = performance.now();
      const tick = (now) => {
        const t = clamp((now - start) / 550, 0, 1);
        el.textContent = num(old + (v - old) * (1 - (1 - t) ** 3));
        if (t < 1 && el.isConnected) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  });
}
function update(fit = true, scroll = false) {
  document.body.classList.toggle("left", showLeft);
  document.body.classList.toggle("right", showRight);
  document.body.classList.toggle("focus", focusMode);
  document.body.classList.toggle("static", reduce());
  toolbar();
  renderLeft(scroll);
  renderRight();
  renderStats();
  renderControls();
  map.invalidateSize({ pan: false });
  drawMap();
  if (fit) fitTrip(false);
}
function selectStop(id, animate = true) {
  if (!P[id]) return;
  stopTour();
  showSuggestions = true;
  selected = id;
  showRight = true;
  focusMode = false;
  if (innerWidth < 1030) showLeft = false;
  const i = stopIndex(id);
  update(false, true);
  const p = pad(),
    pos = map.latLngToContainerPoint(ll(id));
  if (pos.x < p.l - 32 || pos.x > map.getSize().x - p.r + 32 || pos.y < 70 || pos.y > map.getSize().y - 76)
    adjustCamera(id);
  if (i > 0 && animate && !small()) animateLeg(i - 1);
}
function commit(q, opts = {}) {
  if (!editable()) {
    toast("Guarda una copia o vuelve al planificador para editar.");
    return;
  }
  try {
    q = validate(q);
  } catch {
    toast("Revisa las fechas, el número de noches y el nombre de la ruta.");
    return;
  }
  const before = study(current),
    after = study(q);
  const finish = () => {
    stopTour();
    undo.push(clone(current));
    if (undo.length > 60) undo.shift();
    redo = [];
    current = q;
    save();
    if (!persistent) toast("Sin espacio local. Exporta la ruta en JSON.");
    if (opts.sel) selected = opts.sel;
    if (!opts.keep) closePanel();
    update(opts.fit ?? false, !!opts.sel);
    if (opts.after) opts.after();
    if (opts.message) toast(opts.message);
  };
  if (
    !opts.silent &&
    (after.level > before.level ||
      (after.assigned > Math.max(before.assigned, before.N) && after.assigned > after.N) ||
      after.max > Math.max(before.max + 0.1, q.max) ||
      after.long.length > before.long.length ||
      (after.tight > before.tight && after.tight >= 3))
  ) {
    confirmBox(
      "Revisad el ritmo",
      `<p>${after.assigned} noches para ${after.N} disponibles. La jornada más larga es de ${hrs(after.max)}, con un límite de ${q.max} h.</p><p>${e(fixes(q, after)[0] || "Hay jornadas con poco margen para visitas.")}</p>`,
      "Continuar igualmente",
      finish,
    );
  } else finish();
}
function change(fn, opts) {
  let q = clone(current);
  fn(q);
  commit(q, opts);
}
function openTrip(p, id) {
  stopTour();
  closePanel();
  activate(p, id);
  selected = p.stops.some((s) => s.id === "gc") ? "gc" : "mia";
  showSuggestions = false;
  showRight = innerWidth >= 1030;
  showLeft = !small();
  focusMode = false;
  filters = [];
  update();
  if ($("#stops")) $("#stops").scrollTop = 0;
  toast("Ruta abierta · " + current.name);
}
