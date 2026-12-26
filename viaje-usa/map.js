"use strict";
const $ = (q) => document.querySelector(q),
  $$ = (q) => [...document.querySelectorAll(q)],
  icons = {};
function I(name, size = 18) {
  if (!icons[name]) {
    const n = lucide[name] || lucide.Circle;
    const markup = ([tag, attrs, children]) =>
      `<${tag} ${Object.entries(attrs)
        .map(([k, v]) => `${k}="${v}"`)
        .join(" ")}>${children?.map(markup).join("") || ""}</${tag}>`;
    icons[name] = markup(n).replace("<svg ", '<svg aria-hidden="true" class="ic" ');
  }
  return icons[name].replace('width="24"', `width="${size}"`).replace('height="24"', `height="${size}"`);
}
const typeIcon = {
    park: "Trees",
    city: "Building2",
    town: "House",
    view: "Camera",
    road: "Route",
    monument: "Mountain",
  },
  ll = (id) => [P[id].lat, P[id].lon],
  small = () => innerWidth <= 760,
  reduce = () => prefs.motion === false || matchMedia("(prefers-reduced-motion: reduce)").matches;
let selected = current.stops.some((s) => s.id === "gc") ? "gc" : current.stops[0].id,
  showRight = !small(),
  showLeft = !small(),
  filters = [],
  mapType = "dark",
  focusMode = false,
  previewId = null,
  autoRun = false,
  ride = null,
  overlay = null,
  renderToken = 0,
  autoFit = true,
  glowTrack = null,
  clockId = 0,
  compMap = null;
const map = L.map("map", {
  center: [34, -101],
  zoom: 4,
  zoomSnap: 0,
  zoomDelta: 0.6,
  minZoom: 2,
  maxZoom: 10,
  attributionControl: false,
  zoomControl: false,
  preferCanvas: false,
  fadeAnimation: false,
  maxBounds: [
    [-10, -173],
    [75, -24],
  ],
  maxBoundsViscosity: 0.95,
});
// Keep the offline image BELOW all online tiles and route/marker panes.
const offlinePane = map.createPane("offlineBasemap");
offlinePane.style.zIndex = "150";
offlinePane.style.pointerEvents = "none";
const terrain = L.imageOverlay(
    "atlas.webp",
    [
      [7, -146],
      [62, -55],
    ],
    { className: "terrain", pane: "offlineBasemap", interactive: false },
  ).addTo(map),
  tracks = L.layerGroup().addTo(map),
  labels = L.layerGroup().addTo(map),
  pins = L.layerGroup().addTo(map),
  tour = L.layerGroup().addTo(map);
const geoLabels = [
  [39.1, -98.3, "ESTADOS UNIDOS", 1],
  [24.8, -102.5, "MÉXICO", 1],
  [25.5, -90.7, "Golfo de México", 2],
  [31.6, -126.8, "Océano Pacífico", 2],
  [31, -73.5, "Atlántico", 2],
  [47, -109.6, "MONTANA"],
  [43.05, -107.5, "WYOMING"],
  [39.1, -105.55, "COLORADO"],
  [39.1, -111.5, "UTAH"],
  [39.4, -116.7, "NEVADA"],
  [34.1, -111.75, "ARIZONA"],
  [34.35, -106.5, "NUEVO MÉXICO"],
  [31.9, -99.65, "TEXAS"],
  [35.3, -97.3, "OKLAHOMA"],
  [38.3, -98.3, "KANSAS"],
  [41.55, -99.75, "NEBRASKA"],
  [42, -93.45, "IOWA"],
  [38.6, -92.6, "MISURI"],
  [35.2, -92.55, "ARKANSAS"],
  [32.35, -92.1, "LUISIANA"],
  [33.25, -89.7, "MS"],
  [32.9, -86.8, "ALABAMA"],
  [32.45, -83.3, "GEORGIA"],
  [28.4, -81.9, "FLORIDA"],
  [35.8, -86.4, "TENNESSEE"],
  [44.1, -120.45, "OREGÓN"],
  [44.2, -114.5, "IDAHO"],
  [37.95, -120.7, "CALIFORNIA"],
  [40.15, -89.1, "ILLINOIS"],
  [44.4, -100.5, "DAKOTA DEL SUR"],
  [47.5, -100.3, "DAKOTA DEL NORTE"],
  [46, -94.5, "MINNESOTA"],
  [44.5, -89.7, "WISCONSIN"],
  [40, -82.6, "OHIO"],
  [37.55, -84.7, "KENTUCKY"],
  [37.5, -78.3, "VIRGINIA"],
  [40.9, -77.7, "PENSILVANIA"],
  [43, -75.5, "NUEVA YORK"],
  [34, -80.6, "CAROLINA DEL SUR"],
  [35.5, -78.4, "CAROLINA DEL NORTE"],
  [47.4, -120.4, "WASHINGTON"],
];
const cities = [
  [39.74, -104.99, "Denver"],
  [41.88, -87.63, "Chicago"],
  [40.76, -111.89, "Salt Lake City"],
  [45.52, -122.68, "Portland"],
  [47.61, -122.33, "Seattle"],
  [39.1, -94.58, "Kansas City"],
  [38.63, -90.2, "St. Louis"],
  [44.98, -93.27, "Minneapolis"],
  [36.15, -95.99, "Tulsa"],
  [35.22, -80.84, "Charlotte"],
  [38.9, -77.04, "Washington"],
  [40.7, -74, "Nueva York"],
  [36.85, -119.7, "Fresno"],
  [25.67, -100.31, "Monterrey"],
  [20.68, -103.35, "Guadalajara"],
  [19.43, -99.1, "Ciudad de México"],
  [24.8, -107.4, "Culiacán"],
  [23.11, -82.37, "La Habana"],
  [29.1, -110.9, "Hermosillo"],
  [32.52, -117, "Tijuana"],
  [27.95, -82.46, "Tampa"],
  [32.35, -90.18, "Jackson"],
  [30.7, -88, "Mobile"],
  [29.65, -82.32, "Gainesville"],
  [43.61, -116.2, "Boise"],
];
function div(html, cls = "", size = [0, 0]) {
  return L.divIcon({ className: cls, html, iconSize: size, iconAnchor: [size[0] / 2, size[1] / 2] });
}
function coordLabel(xy, html, cl, g = labels) {
  return L.marker(xy, { icon: div(html, cl), interactive: false, keyboard: false, zIndexOffset: -1200 }).addTo(g);
}
function routePath(l) {
  return l.path || window.roadShape?.(l.a, l.b) || [ll(l.a).reverse(), ll(l.b).reverse()];
}
function pathOf(l) {
  return routePath(l).map((x) => [x[1], x[0]]);
}
const basemaps = {
  plain: [
    {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
      credit: " · © Esri, HERE, Garmin, USGS, NGA",
    },
  ],
  relief: [
    {
      url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
      credit: ' · <a href="https://opentopomap.org/about" target="_blank" rel="noopener">© OpenTopoMap (CC BY-SA) · SRTM</a>',
    },
    {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
      credit: " · © Esri, HERE, Garmin, USGS",
    },
  ],
  sat: [
    {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      credit: " · © Esri, Maxar, Earthstar Geographics",
    },
  ],
};
let layerSwitch = 0, tileTimer = 0, requestedMapType = "dark";
function syncLayerButtons() {
  for (const button of $$('button[data-do^="layer:"]')) {
    const kind = button.dataset.do.split(":")[1];
    const active = kind === mapType;
    button.classList.toggle("outline", active);
    button.classList.toggle("muted", !active);
    button.setAttribute("aria-pressed", String(active));
    button.setAttribute("aria-busy", String(kind === requestedMapType && kind !== mapType));
  }
}
function applyMapStyle(kind, credit = "") {
  mapType = kind;
  $("#map").dataset.style = kind;
  terrain.setOpacity(kind === "dark" ? 1 : 0);
  $("#credits").innerHTML =
    '<button data-do="about">Natural Earth · OSRM</button> · <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>' +
    credit;
  syncLayerButtons();
  if (document.querySelector("#nav").childElementCount) drawMap();
  else labelMap();
}
function clearBasemap() {
  clearTimeout(tileTimer);
  if (overlay) {
    const previous = overlay;
    overlay = null;
    previous.off("loading tileerror load");
    map.removeLayer(previous);
  }
}
function layerStyle(kind) {
  if (kind !== "dark" && !basemaps[kind]) return;
  const token = ++layerSwitch;
  requestedMapType = kind;
  clearBasemap();
  // The local atlas remains visible until a complete external viewport is ready.
  applyMapStyle("dark");
  queueMicrotask(syncLayerButtons);
  if (kind === "dark") return;
  toast("Cargando mapa…");
  function tryProvider(index) {
    if (token !== layerSwitch) return;
    clearBasemap();
    applyMapStyle("dark");
    const provider = basemaps[kind][index];
    if (!provider) {
      requestedMapType = "dark";
      syncLayerButtons();
      toast("Mapa externo no disponible. Se mantiene el mapa oscuro.");
      return;
    }
    const t = L.tileLayer(provider.url, {
      maxZoom: 12, opacity: 0, keepBuffer: 1, crossOrigin: false,
      updateWhenIdle: true, noWrap: true,
    });
    overlay = t;
    let failed = false, activated = false;
    const valid = () => token === layerSwitch && overlay === t;
    const fallback = () => {
      if (valid()) tryProvider(index + 1);
    };
    const startTimer = () => {
      clearTimeout(tileTimer);
      tileTimer = setTimeout(fallback, 15000);
    };
    t.on("loading", () => {
      if (!valid()) return;
      failed = false;
      startTimer();
    });
    t.on("tileerror", () => {
      if (!valid()) return;
      failed = true;
      // Defer removal until Leaflet has finished its tile event.
      setTimeout(fallback, 0);
    });
    t.on("load", () => {
      if (!valid() || failed) return;
      clearTimeout(tileTimer);
      if (!activated) {
        activated = true;
        t.setOpacity(1);
        applyMapStyle(kind, provider.credit);
        if ($("#tip").textContent === "Cargando mapa…") $("#tip").classList.remove("visible");
      }
    });
    startTimer();
    t.addTo(map);
  }
  tryProvider(0);
}
function pad() {
  const width = map.getSize().x,
    H = map.getSize().y,
    left = showLeft && !small() ? $("#left").offsetWidth + 34 : 0,
    right = showRight && !small() ? $("#right").offsetWidth + 30 : 0;
  const room = width - left - right;
  return {
    l: left + (small() ? 38 : Math.max(44, room * 0.075)),
    r: Math.max(small() ? 35 : 50, right + room * 0.055),
    t: small() ? Math.min(85, H * 0.22) : Math.max(65, H * 0.18),
    b: small() ? Math.min(95, H * 0.23) : Math.max(64, H * 0.13),
  };
}
function fitTrip(animate = true, ids = current.stops.map((s) => s.id)) {
  map.stop();
  const b = pad();
  map.fitBounds(ids.map(ll), {
    paddingTopLeft: [b.l, b.t],
    paddingBottomRight: [b.r, b.b],
    animate: animate && !reduce(),
    duration: 0.55,
    maxZoom: 7.6,
  });
  autoFit = true;
  labelMap();
}
function adjustCamera(id, zoom = map.getZoom(), animated = true) {
  const p = pad(),
    dest = map.project(ll(id), zoom).subtract([(p.l - p.r) / 2, (p.t - p.b) / 2]);
  map.setView(map.unproject(dest, zoom), zoom, { animate: animated && !reduce(), duration: 0.6 });
  autoFit = false;
}
function labelMap() {
  if (!map.getContainer() || !P) return;
  labels.clearLayers();
  const taken = [],
    W = map.getSize().x,
    H = map.getSize().y,
    z = map.getZoom(),
    ids = current.stops.map((s) => s.id);
  const xy = (q) => map.latLngToContainerPoint(q),
    put = (pt, w, h, dx = 0, dy = 0, force = false) => {
      let b = [pt.x + dx - w / 2, pt.y + dy - h / 2, pt.x + dx + w / 2, pt.y + dy + h / 2];
      if (
        !force &&
        (b[0] < 0 ||
          b[1] < 0 ||
          b[2] > W ||
          b[3] > H ||
          taken.some((r) => b[0] < r[2] && b[2] > r[0] && b[1] < r[3] && b[3] > r[1]))
      )
        return false;
      taken.push(b);
      return true;
    };
  for (let id of ids) {
    const point = xy(ll(id));
    put(point, id === selected ? 36 : 20, id === selected ? 35 : 18, 0, 0, true);
  }
  for (const id of uniq([
    selected,
    "sf",
    "mia",
    "lv",
    "nol",
    "aus",
    "ws",
    "tal",
    "gc",
    "la",
    "mem",
    "nas",
    ...ids,
  ])) {
    if (!ids.includes(id) && id !== selected) continue;
    const pt = xy(ll(id)),
      name = P[id].name,
      w = name.length * (small() ? 6.2 : 7.35) + 10,
      main = ["mia", "sf", selected].includes(id),
      off = main ? 32 : 22;
    let positions = [
      [0, -off],
      [0, off],
      [w * 0.32, -off],
      [-w * 0.32, off],
    ];
    if (["lv", "nol", "mia", "ws", "bak"].includes(id)) positions.reverse(), positions.unshift([0, off]);
    if (id === "sf") positions.unshift([14, -32]);
    if (id === "lv") positions.unshift([0, 30]);
    if (id === "dv") positions.unshift([-3, -23]);
    if (id === "bak") positions.unshift([-5, 23]);
    if (id === selected && showRight) positions.unshift([4, -46]);
    if (small() && id === "ws") positions.unshift([0, 31]);
    for (let [dx, dy] of positions)
      if (put(pt, w, main ? 23 : 19, dx, dy)) {
        coordLabel(
          ll(id),
          `<span class="cityname ${main ? "major" : ""} ${selected === id ? "amber" : ""}" style="margin:${dy}px 0 0 ${dx}px">${e(name)}</span>`,
          "roadname",
        );
        break;
      }
  }
  if (mapType !== "dark" && mapType !== "sat") return;
  const geo = geoLabels.filter((a) => (a[3] === 1 ? z < 3.6 : a[3] === 2 || z >= 3.65));
  for (let [a, b, t, c] of geo) {
    const point = xy([a, b]);
    if (put(point, t.length * (c ? 11 : 8.7) + 22, 24))
      coordLabel(
        [a, b],
        `<span class="state ${c === 1 ? "country" : c === 2 ? "water" : ""}">${t}</span>`,
        "geolabel",
      );
  }
  if (z >= 3.6)
    for (let [a, b, t] of [
      ...IDs.filter((id) => !ids.includes(id)).map((id) => [...ll(id), P[id].name]),
      ...cities,
    ]) {
      if (put(xy([a, b]), t.length * 6 + 19, 22, 10, 0))
        coordLabel([a, b], `<span class="town">${e(t)}</span>`, "geolabel");
    }
}
function drawMap() {
  const token = ++renderToken;
  tracks.clearLayers();
  pins.clearLayers();
  let approx = false,
    ls = roads(current);
  for (let [i, l] of ls.entries()) {
    const path = pathOf(l),
      pending = current.base === -1 && l.b === "sf" && l.h > current.max + 2,
      lineColor = mapType === "plain" || mapType === "relief" ? "#0068fa" : "#26ddff";
    approx ||= !!l.approx;
    for (let [weight, color, opacity] of [
      [10, "#008aff", 0.17],
      [6, "#00bfff", 0.36],
      [3.1, lineColor, 1],
    ]) {
      let poly = L.polyline(path, {
        weight,
        color,
        opacity,
        dashArray: pending ? "7 8" : l.approx ? "4 5" : null,
        lineCap: "round",
        lineJoin: "round",
        interactive: weight === 3.1,
        smoothFactor: 0.4,
        className: weight === 3.1 ? "route-line" : "",
      }).addTo(tracks);
      if (weight === 3.1) poly.on("click", () => selectStop(l.b));
    }
  }
  $("#mapNotice").innerHTML = approx ? `<button data-do="about">Trazos discontinuos · aprox.</button>` : "";
  const ids = current.stops.map((s) => s.id);
  let altIds = IDs.filter(
    (id) =>
      !ids.includes(id) &&
      (filters.includes(P[id].type) || id === selected || (mode === "explore" && !filters.length)),
  );
  if (!ids.includes(selected)) {
    const k = insertionIndex(selected);
    L.polyline([ll(ids[k]), ll(selected), ll(ids[k + 1])], {
      color: "#ffbe63",
      dashArray: "3 7",
      weight: 2,
      interactive: false,
    }).addTo(tracks);
  }
  for (let id of [...altIds, ...ids]) {
    const idx = ids.indexOf(id),
      end = id === "sf",
      start = id === "mia",
      sel = id === selected && showRight,
      alt = idx < 0;
    const symbol = sel
      ? typeIcon[P[id].type]
      : end
        ? "Flag"
        : start
          ? "Navigation"
          : alt
            ? typeIcon[P[id].type]
            : null;
    const html = `<span class="pin ${sel ? "picked" : alt ? "alt" : end || start ? "anchor" : P[id].type === "park" ? "nature" : ""}">${symbol ? I(symbol, sel ? 18 : alt ? 13 : 15) : ""}</span>`;
    const m = L.marker(ll(id), {
      icon: div(html, "mapPin", [24, 24]),
      title: P[id].name,
      alt: P[id].name,
      zIndexOffset: sel ? 2200 : alt ? -1500 : 0,
      riseOnHover: true,
    })
      .on("click", () => selectStop(id))
      .addTo(pins);
    if (alt) m.bindTooltip(P[id].name, { direction: "top", offset: [0, -10] });
  }
  labelMap();
  if (approx)
    resolveRoads(
      ls.filter((l) => l.approx),
      token,
    );
}
const attempted = new Set();
async function resolveRoads(ls, token) {
  for (const l of ls) {
    if (token !== renderToken) return;
    if (attempted.has(l.k)) continue;
    attempted.add(l.k);
    try {
      const coords = [l.a, l.b].map((x) => [P[x].lon, P[x].lat].join(",")).join(";");
      const r = await fetch(
        "https://router.project-osrm.org/route/v1/driving/" +
          coords +
          "?overview=simplified&geometries=geojson&steps=false",
        { signal: AbortSignal.timeout(8500) },
      );
      if (!r.ok) continue;
      const g = (await r.json()).routes[0];
      if (g?.geometry?.coordinates?.length > 1 && g.distance > 0 && g.duration > 0) {
        instant[l.k] = {
          km: l.km,
          h: l.h,
          path: g.geometry.coordinates,
          states: window.roadStates?.(l.a, l.b) || l.states,
          external: true,
        };
        if (token === renderToken) {
          update(false);
          return;
        }
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 1100));
  }
}
function stopTour() {
  cancelAnimationFrame(clockId);
  tour.clearLayers();
  ride = null;
  autoRun = false;
  updatePlay();
}
function animateLeg(i, all = false) {
  const l = roads(current)[i];
  if (!l || reduce()) {
    if (all) toast("Activa las animaciones para recorrer el mapa.");
    return;
  }
  if (!all) stopTour();
  tour.clearLayers();
  autoRun = all;
  ride = i;
  updatePlay();
  const pts = pathOf(l),
    dist = [0];
  for (let j = 1; j < pts.length; j++) dist.push(dist[j - 1] + L.latLng(pts[j]).distanceTo(pts[j - 1]));
  const end = dist.at(-1),
    start = performance.now(),
    secs = all ? clamp(l.h * 0.36, 1.35, 3.8) : 1.55,
    poly = L.polyline([], { color: "#ffc162", weight: 4, interactive: false }).addTo(tour),
    car = L.marker(pts[0], {
      interactive: false,
      keyboard: false,
      icon: div(`<span class="car">${I("CarFront", 18)}</span>`, "vehicle", [30, 30]),
      zIndexOffset: 4000,
    }).addTo(tour);
  if (all) {
    selected = l.a;
    showRight = !small() && !focusMode && !(showLeft && innerWidth < 1030);
    document.body.classList.toggle("right", showRight);
    renderRight();
    renderLeft(true);
    drawMap();
  }
  const b = pad(),
    w = map.getSize().x;
  if (all || !autoFit)
    map.fitBounds(pts, {
      paddingTopLeft: [Math.min(b.l, w * 0.4), 95],
      paddingBottomRight: [Math.min(b.r, w * 0.38), 105],
      animate: true,
      duration: 0.65,
      maxZoom: all ? 5.8 : map.getZoom(),
    });
  else
    map.panBy(
      [
        map.latLngToContainerPoint(ll(l.b)).x - (w + b.l - b.r) / 2,
        map.latLngToContainerPoint(ll(l.b)).y - map.getSize().y / 2,
      ].map((n) => n * 0.06),
      { animate: true, duration: 0.7 },
    );
  function frame(now) {
    const t = clamp((now - start) / 1000 / secs, 0, 1),
      v = (0.5 - 0.5 * Math.cos(t * Math.PI)) * end;
    let k = 1;
    while (k < dist.length - 1 && dist[k] < v) k++;
    const f = (v - dist[k - 1]) / Math.max(0.001, dist[k] - dist[k - 1]),
      pt = pts[k - 1].map((x, j) => x + (pts[k][j] - x) * f);
    car.setLatLng(pt);
    poly.setLatLngs([...pts.slice(0, k), pt]);
    if (t < 1) clockId = requestAnimationFrame(frame);
    else if (all && i < current.stops.length - 2) animateLeg(i + 1, true);
    else {
      if (all) {
        selected = "sf";
        renderRight();
        renderLeft(true);
        drawMap();
      }
      stopTour();
      if (all) fitTrip(true);
    }
  }
  clockId = requestAnimationFrame(frame);
}
map.on("zoomend moveend", labelMap).on("dragstart", () => {
  autoFit = false;
  if (ride !== null) stopTour();
});
