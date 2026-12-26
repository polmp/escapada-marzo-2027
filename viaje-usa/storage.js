"use strict";
const DB = "crossing27.v2",
  currentKey = DB + ".last",
  prefKey = DB + ".config",
  e = (s) =>
    String(s ?? "").replace(
      /[<>&"']/g,
      (x) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" })[x],
    );
let persistent = true;
function read(k, d) {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    persistent = false;
    return d;
  }
}
function put(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    persistent = true;
    return true;
  } catch {
    persistent = false;
    return false;
  }
}
function uid() {
  return globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
}
function validate(x) {
  const fail = () => {
      throw Error("Ruta inválida o versión incompatible");
    },
    check = (v) => {
      if (!v) fail();
    },
    integer = (v, m, M) => Number.isInteger(v) && v >= m && v <= M,
    str = (v, n) => typeof v === "string" && v.length <= n,
    arr = (v, n) => Array.isArray(v) && v.length <= n;
  check(x && [1, 2].includes(x.v) && str(x.name, 64) && x.name.trim() && integer(x.base, -1, 5));
  for (let d of [x.start, x.end])
    check(
      str(d, 10) &&
        /^20\d\d-\d\d-\d\d$/.test(d) &&
        Number.isFinite(Date.parse(d)) &&
        new Date(d).toISOString().slice(0, 10) === d,
    );
  check(
    integer(duration(x), 1, 90) &&
      integer(x.max, 3, 12) &&
      integer(x.pace, 0, 2) &&
      arr(x.weights, 10) &&
      x.weights.length === 10 &&
      x.weights.every((a) => integer(a, 0, 5)),
  );
  check(
    arr(x.favs, 50) &&
      x.favs.every((a) => IDs.includes(a)) &&
      arr(x.stops, 50) &&
      x.stops[0].id === "mia" &&
      x.stops.at(-1).id === "sf" &&
      uniq(x.stops.map((s) => s.id)).length === x.stops.length,
  );
  const p = plan(x.base);
  for (let key of ["name", "start", "end", "max", "pace", "weights", "favs"]) p[key] = x[key];
  p.avoid = x.avoid ?? [];
  check(arr(p.avoid, 50) && p.avoid.every((k) => Object.hasOwn(window.FREE || {}, k)));
  p.stops = x.stops.map((s) => {
    check(
      IDs.includes(s.id) &&
        integer(s.n, s.id === "mia" ? 1 : 0, 30) &&
        str(s.note, 1200) &&
        typeof s.lock === "boolean" &&
        arr(s.acts, 4) &&
        arr(s.done, 4),
    );
    check(
      s.acts.every(
        (a) =>
          arr(a, 2) &&
          a.length === 2 &&
          integer(a[0], 0, 3) &&
          integer(a[1], 0, Math.max(0, s.n - (s.id === "sf" ? 0 : 1))),
      ) &&
        uniq(s.acts.map((a) => a[0])).length === s.acts.length &&
        s.done.every((k) => integer(k, 0, 3)),
    );
    let edits = {};
    for (const [k, v] of Object.entries(s.edits || {})) {
      check(
        /^\d{1,2}$/.test(k) &&
          +k <= s.n &&
          str(v.note, 900) &&
          str(v.time, 5) &&
          (!v.time || /^([01]\d|2[0-3]):[0-5]\d$/.test(v.time)),
      );
      edits[k] = { time: v.time, note: v.note };
    }
    return { id: s.id, n: s.n, lock: s.lock, acts: s.acts, done: s.done, note: s.note, edits };
  });
  check(sum(p.stops, (s) => s.n) <= 180);
  return p;
}
function encode(p) {
  const x = [
    2,
    p.name,
    p.base,
    p.start,
    p.end,
    p.max,
    p.pace,
    p.weights,
    p.favs,
    p.avoid,
    p.stops.map((s) => [s.id, s.n, +s.lock, s.acts, s.done, s.note, s.edits]),
  ];
  return LZString.compressToEncodedURIComponent(JSON.stringify(x));
}
function decode(s) {
  if (!s || s.length > 18000 || !/^[a-zA-Z0-9+$-]+$/.test(s)) throw Error();
  const raw = LZString.decompressFromEncodedURIComponent(s);
  if (!raw || raw.length > 115000) throw Error();
  const v = JSON.parse(raw);
  if (v.v === 1 || v.v === 2) return validate(v);
  const [version, name, base, start, end, max, pace, weights, favs, avoid, r] = v;
  return validate({
    v: version,
    name,
    base,
    start,
    end,
    max,
    pace,
    weights,
    favs,
    avoid,
    stops: r.map(([id, n, l, acts, done, note, edits]) => ({ id, n, lock: !!l, acts, done, note, edits })),
  });
}
let book = {},
  activeId = "",
  initialMessage = "",
  mode = "plan",
  prefs = read(prefKey, {}),
  current,
  undo = [],
  redo = [];
const seen = read(DB, {});
for (let [id, val] of Object.entries(seen))
  try {
    if (/^[\w-]{1,60}$/.test(id) && id !== "__proto__") book[id] = { date: val.date, p: validate(val.p) };
  } catch {}
function save() {
  if (!activeId) return;
  book[activeId] = { date: Date.now(), p: clone(current) };
  if (put(DB, book)) put(currentKey, activeId);
}
function removeHash() {
  if (location.hash)
    try {
      history.replaceState(null, "", location.href.split("#")[0]);
    } catch {}
}
function sharedHash() {
  if (!location.hash) return false;
  try {
    const hash = location.hash.match(/^#(?:r|ruta|v[12])=(.+)$/);
    if (!hash) throw Error();
    current = decode(hash[1]);
    activeId = "";
    mode = "view";
    initialMessage = "Ruta recibida en modo lectura. Guarda una copia para editarla.";
    return true;
  } catch {
    initialMessage = "El enlace no es válido. Tus rutas guardadas siguen intactas.";
    removeHash();
    return false;
  }
}
if (!sharedHash()) {
  activeId = read(currentKey, "");
  if (book[activeId]?.p) current = clone(book[activeId].p);
  else {
    current = plan();
    activeId = uid();
    save();
  }
}
function activate(p, id = uid()) {
  removeHash();
  current = clone(p);
  activeId = id;
  undo = [];
  redo = [];
  mode = "plan";
  save();
}
function adjustN(s, n) {
  s.n = clamp(n, s.id === "mia" ? 1 : 0, 30);
  let last = Math.max(0, s.n - (s.id === "sf" ? 0 : 1));
  for (let a of s.acts) a[1] = Math.min(a[1], last);
  for (let k of Object.keys(s.edits).sort((a, b) => a - b))
    if (+k > last) {
      let prior = s.edits[last] || {};
      s.edits[last] = {
        time: prior.time || s.edits[k].time,
        note: [prior.note, s.edits[k].note].filter(Boolean).join(" · ").slice(0, 900),
      };
      delete s.edits[k];
    }
}
