"use strict";
function doHistory(dir) {
  const from = dir === "undo" ? undo : redo,
    to = dir === "undo" ? redo : undo;
  if (!editable() || !from.length) return;
  stopTour();
  to.push(current);
  current = from.pop();
  if (stopIndex(selected) < 0) selected = "mia";
  save();
  update();
}
function toggleKey(arr, x) {
  let k = arr.indexOf(x);
  if (k < 0) arr.push(x);
  else arr.splice(k, 1);
}
function editPoi(id, k, fromDetail = false) {
  if (!editable() || stopIndex(id) < 0) return;
  change(
    (p) => {
      const s = p.stops[stopIndex(id)],
        a = s.acts.findIndex((x) => x[0] === k);
      if (a === -1) s.acts.push([k, 0]);
      else s.acts.splice(a, 1);
    },
    {
      keep: true,
      after: () => {
        if (fromDetail) details(id, true);
      },
      message: fromDetail ? "" : "Cronología actualizada",
    },
  );
}
function optimizeView() {
  const q = optimize(current),
    a = study(current),
    b = study(q),
    removed = current.stops.find((s) => !q.stops.some((t) => t.id === s.id));
  if (JSON.stringify(q.stops) === JSON.stringify(current.stops)) {
    openPanel(
      "Optimizar recorrido",
      `${notice("Con las paradas protegidas y las noches actuales no hemos encontrado un cambio de orden o recorte que mejore claramente la ruta.")}${fixes(
        current,
        a,
      )
        .map((x) => `<p>${x}</p>`)
        .join("")}${btn("timeline", "CalendarDays", "Revisar jornadas", "Revisar jornadas", "outline")}`,
    );
    return;
  }
  confirmBox(
    "Propuesta de optimización",
    `<p>${q.stops.map((s) => P[s.id].name).join(" · ")}</p>${removed ? notice("Se quitaría " + P[removed.id].name + " del recorrido.") : ""}${line("Distancia", km(a.total) + " → " + km(b.total))}${line("Al volante", hrs(a.drive) + " → " + hrs(b.drive))}${line("Nivel", risk(b))}<p>Las paradas imprescindibles se mantienen. Puedes deshacer el cambio.</p>`,
    "Aplicar",
    () => commit(q, { fit: true, sel: "mia" }),
  );
}
function run(a, arg, opt) {
  const i = +arg,
    id = arg;
  if (ride != null && a !== "stop") stopTour();
  if (a === "cancel") {
    pending = null;
    ask.close();
    return;
  }
  if (a === "confirm") {
    let f = pending;
    pending = null;
    ask.close();
    f?.();
    return;
  }
  switch (a) {
    case "close":
      closePanel();
      break;
    case "home":
    case "resume":
      if (!activeId) {
        if (a === "home") {
          toast("Ruta recibida en modo lectura. Guarda una copia desde Mis rutas.");
          break;
        }
        openTrip({ ...current, name: (current.name + " · copia").slice(0, 64) });
        break;
      }
      closePanel();
      mode = "plan";
      focusMode = false;
      filters = [];
      showLeft = !small();
      showRight = innerWidth >= 1030 && stopIndex(selected) >= 0;
      update();
      break;
    case "explore":
      mode = activeId ? "explore" : "view";
      showLeft = false;
      showRight = false;
      filters = activeId ? [] : Object.keys(TYPES);
      focusMode = false;
      update();
      searchPanel();
      break;
    case "readonly":
      mode = "view";
      closePanel();
      update();
      toast("Modo lectura. Vuelve al planificador para editar.");
      break;
    case "left":
      showLeft = !showLeft;
      if (small() || innerWidth < 1030) showRight = false;
      focusMode = false;
      update();
      break;
    case "right":
      showRight = false;
      if (innerWidth >= 761 && innerWidth < 1030 && mode === "plan") showLeft = true;
      update();
      break;
    case "focus":
      focusMode = !focusMode;
      showLeft = !focusMode && !small();
      showRight = !focusMode && innerWidth >= 1030;
      update();
      break;
    case "fit":
      fitTrip();
      break;
    case "zoomIn":
    case "zoomOut":
      map.setZoom(map.getZoom() + (a === "zoomIn" ? 0.65 : -0.65), { animate: !reduce() });
      autoFit = false;
      break;
    case "play":
      if (reduce()) {
        toast("Animaciones desactivadas en las preferencias o el sistema.");
        break;
      }
      animateLeg(0, true);
      break;
    case "stop":
      stopTour();
      fitTrip();
      break;
    case "layers":
      layersPanel();
      break;
    case "layer":
      layerStyle(id);
      layersPanel();
      break;
    case "applayers":
      filters = $$("input[name=layer]:checked").map((x) => x.value);
      if (mode === "explore" && !filters.length) filters = ["none"];
      closePanel();
      drawMap();
      break;
    case "menu":
    case "editroute":
      menu();
      break;
    case "undo":
    case "redo":
      doHistory(a);
      break;
    case "routes":
      routeChooser();
      break;
    case "routeinfo":
      routeInfo(i);
      break;
    case "choose":
      openTrip(plan(i, current));
      break;
    case "new":
      openTrip(plan(-1, current));
      searchPanel(true, 0);
      break;
    case "compare":
      compare();
      break;
    case "pickcomp": {
      const k = compared[i];
      if (k === "live") {
        closePanel();
        fitTrip();
      } else if (k.length === 2) openTrip(plan(+k[1], current));
      else openTrip(book[k].p, k);
      break;
    }
    case "saved":
      saved();
      break;
    case "rename":
      editName(id);
      break;
    case "savename": {
      let v = $("#rename").value.trim();
      if (!v) {
        $("#rename").focus();
        return;
      }
      if (id === activeId && editable()) change((p) => (p.name = v));
      else {
        book[id].p.name = v;
        book[id].date = Date.now();
        if (id === activeId) current.name = v;
        put(DB, book);
        saved();
        update(false);
      }
      break;
    }
    case "load":
      openTrip(book[id].p, id);
      break;
    case "duplicate": {
      let q = clone(book[id].p);
      q.name = q.name.slice(0, 54) + " · copia";
      openTrip(q);
      editName(activeId);
      break;
    }
    case "delete":
      confirmBox(
        "Eliminar ruta",
        `<p>Se eliminará «${e(book[id].p.name)}» de este navegador.</p>`,
        "Eliminar",
        () => {
          delete book[id];
          put(DB, book);
          if (id === activeId) {
            const k = Object.keys(book)[0];
            if (k) openTrip(book[k].p, k);
            else openTrip(plan());
          }
          saved();
        },
      );
      break;
    case "restore":
      confirmBox(
        "Restaurar el recorrido",
        `<p>Volverás al orden y las noches de la plantilla original. Se quitarán las actividades y notas. Tus fechas, favoritos y preferencias se conservan.</p>`,
        "Restaurar",
        () => commit(plan(current.base, current), { fit: true, sel: "mia", silent: true }),
      );
      break;
    case "optimize":
      optimizeView();
      break;
    case "prefs":
    case "dates":
      prefsPanel();
      break;
    case "applyprefs": {
      const start = $("#start").value,
        end = $("#end").value;
      if (
        !start ||
        !end ||
        !$("#start").validity.valid ||
        !$("#end").validity.valid ||
        !(duration({ start, end }) >= 1 && duration({ start, end }) <= 90)
      ) {
        displayError("Selecciona fechas válidas con una diferencia de entre 1 y 90 noches.");
        break;
      }
      let motion = $("#motion").checked;
      change(
        (p) =>
          Object.assign(p, {
            start,
            end,
            pace: +$("#pace").value,
            max: +$("#max").value,
            weights: $$(".weight").map((x) => +x.value),
          }),
        {
          after: () => {
            prefs.motion = motion;
            put(prefKey, prefs);
            document.body.classList.toggle("static", reduce());
          },
          message: "Preferencias actualizadas",
        },
      );
      break;
    }
    case "search":
      searchPanel();
      break;
    case "add":
      searchPanel(true);
      break;
    case "after":
      searchPanel(true, i);
      break;
    case "insert":
      stage(id, true, opt != null ? +opt : null);
      break;
    case "stage":
      stage(id);
      break;
    case "savestage": {
      const index = stopIndex(id),
        add = index < 0,
        n = +$("#night").value,
        at = add ? +$("#addat").value + 1 : +($("#reorder")?.value ?? index),
        lock = !!$("#lock")?.checked,
        note = $("#snote").value;
      change(
        (p) => {
          let s = add ? stop(id) : p.stops.splice(index, 1)[0];
          adjustN(s, n);
          s.lock = lock;
          s.note = note;
          p.stops.splice(at, 0, s);
        },
        {
          sel: id,
          fit: true,
          after: () => {
            if (add) {
              showSuggestions = true;
              showLeft = !small();
              showRight = innerWidth >= 1030;
              update(true, true);
              animateLeg(at - 1);
              if (small()) toast("Parada añadida. Abre Etapas para seguir.");
            }
          },
          message: add ? "" : "Etapa actualizada",
        },
      );
      break;
    }
    case "remove":
      confirmBox(
        "Quitar " + P[id].name,
        `<p>${current.stops[stopIndex(id)].lock ? "Esta parada está marcada como imprescindible. " : ""}Se quitarán también sus notas y actividades. El resto del viaje se recalculará.</p>`,
        "Quitar parada",
        () =>
          change((p) => p.stops.splice(stopIndex(id), 1), { fit: true, sel: current.stops[stopIndex(id) - 1].id }),
      );
      break;
    case "details":
      if (!$("#results")) insertAt = null;
      details(id);
      break;
    case "select":
      closePanel();
      selectStop(id);
      break;
    case "leg":
      legPanel(i);
      break;
    case "zoomleg":
      closePanel();
      fitTrip(true, [current.stops[i].id, current.stops[i + 1].id]);
      autoFit = false;
      break;
    case "avoid":
      change((p) => toggleKey(p.avoid, roads(p)[i].k), { fit: true, message: "Tramo actualizado" });
      break;
    case "fav": {
      if (mode === "view") break;
      if (editable()) change((p) => toggleKey(p.favs, id), { keep: true, silent: true });
      else {
        toggleKey(current.favs, id);
        save();
        renderRight();
      }
      if ($("#results")) searchResults();
      else if (modal.open) details(id, true);
      break;
    }
    case "poi":
      editPoi(id, +opt);
      break;
    case "stats":
      statsPanel();
      break;
    case "warnings":
      warnings();
      break;
    case "timeline":
      if (id) timelineStyle = id;
      timeline();
      break;
    case "mapday": {
      let d = study(current).days[i];
      closePanel();
      selectStop(d.to, false);
      fitTrip(true, uniq([d.from, ...d.route.map((x) => x.id)]));
      autoFit = false;
      break;
    }
    case "day":
      editDay(i);
      break;
    case "saveday": {
      const d = study(current).days[i],
        time = $("#daytime").value,
        note = $("#daynote").value;
      change(
        (p) => {
          p.stops[d.i].edits[d.j] = { time, note };
          for (let node of $$(".daytask")) {
            const s = p.stops[stopIndex(node.dataset.id)],
              k = +node.value,
              j = s.id === d.to ? d.j : 0;
            if (node.checked || s.acts.find((x) => x[0] === k && x[1] === j)) {
              s.acts = s.acts.filter((x) => x[0] !== k);
              if (node.checked) s.acts.push([k, j]);
            }
          }
        },
        {
          keep: true,
          after: () => {
            timeline();
            $$(".day")[i]?.scrollIntoView({ block: "center" });
          },
        },
      );
      break;
    }
    case "check":
      checklist();
      break;
    case "about":
      about();
      break;
    case "share":
      sharePanel();
      break;
    case "paste":
      openPanel(
        "Abrir ruta compartida",
        field(
          "Enlace o código",
          `<textarea id="pasted" rows="5" maxlength="18500" placeholder="Pega aquí el enlace completo o el código #r=…"></textarea>`,
        ) +
          notice("Solo se leerá el itinerario. El enlace se abre en modo lectura sin modificar tus rutas.") +
          btn("openpasted", "Eye", "Ver ruta", "Ver ruta", "primary"),
      );
      break;
    case "openpasted": {
      try {
        const hash = $("#pasted")
          .value.trim()
          .split("#")
          .at(-1)
          .replace(/^(r|ruta|v[12])=/, "");
        const obj = decode(hash);
        stopTour();
        removeHash();
        current = obj;
        activeId = "";
        mode = "view";
        undo = [];
        redo = [];
        selected = "mia";
        closePanel();
        showLeft = !small();
        showRight = innerWidth >= 1030;
        update();
        toast("Ruta recibida en modo lectura.");
      } catch {
        displayError("Enlace inválido. Comprueba que has copiado el texto completo.");
      }
      break;
    }
    case "copy": {
      const l = $("#link");
      l.focus();
      l.select();
      navigator.clipboard
        ?.writeText(l.value)
        .then(() => {
          const b = $('[data-do="copy"] span');
          if (b) b.textContent = "Enlace copiado";
        })
        .catch(() => displayError("Enlace seleccionado. Usa Copiar en tu dispositivo."));
      if (!navigator.clipboard) displayError("Enlace seleccionado. Usa Copiar en tu dispositivo.");
      break;
    }
    case "native":
      navigator.share({ title: current.name, url: $("#link").value }).catch((x) => {
        if (x.name !== "AbortError") displayError("Tu navegador no pudo compartirlo. Copia el enlace.");
      });
      break;
    case "qr": {
      let node = $("#qr");
      if (node.childNodes.length) {
        node.innerHTML = "";
        break;
      }
      const qr = qrcode(0, "M");
      qr.addData($("#link").value);
      qr.make();
      node.innerHTML = qr.createSvgTag(3, 14);
      node.scrollIntoView({ block: "nearest" });
      break;
    }
    case "pdf":
      printPlan();
      break;
    case "json": {
      const blob = new Blob([JSON.stringify(current, null, 2)], { type: "application/json" }),
        a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = (current.name.replace(/[^\p{L}\d -]/gu, "") || "USA Crossing") + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      break;
    }
    case "import":
      $("#importer").click();
      break;
  }
}
function displayError(t) {
  let node = $("#error");
  if (!node) {
    node = document.createElement("p");
    node.id = "error";
    node.className = "red";
    $(".content").append(node);
  }
  node.textContent = t;
  node.scrollIntoView({ block: "nearest" });
}
document.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-do]");
  if (!el || el.disabled) return;
  run(...el.dataset.do.split(":"));
});
for (let el of [modal, ask])
  el.addEventListener("click", (ev) => {
    if (ev.target === el) {
      const box = el.getBoundingClientRect();
      if (ev.clientX < box.left || ev.clientY < box.top || ev.clientX > box.right || ev.clientY > box.bottom)
        el.close();
    }
  });
document.addEventListener("input", (ev) => {
  const el = ev.target;
  if (el.id === "query") {
    searchText = el.value;
    searchResults();
  }
  if (el.matches(".weight")) el.nextElementSibling.textContent = el.value;
});
document.addEventListener("change", async (ev) => {
  const el = ev.target,
    ds = el.dataset;
  if (el.id === "tourFilter") {
    tourFilter = el.value;
    searchResults();
  }
  if (el.id === "position") {
    insertAt = +el.value;
    searchResults();
  }
  if (el.id === "addat") stage(ds.id, true, +el.value);
  if (ds.compare != null) {
    compared[+ds.compare] = el.value;
    compare();
  }
  if (ds.act) {
    let [id, k] = ds.act.split(":");
    el.checked = !el.checked;
    editPoi(id, +k, true);
  }
  if (ds.dayact) {
    let [id, k] = ds.dayact.split(":");
    change((p) => (p.stops[stopIndex(id)].acts.find((a) => a[0] === +k)[1] = +el.value), {
      keep: true,
      after: () => details(id, true),
    });
  }
  if (ds.done) {
    let [id, k] = ds.done.split(":");
    change((p) => toggleKey(p.stops[stopIndex(id)].done, +k), {
      keep: true,
      silent: true,
      after: () => checklist(true),
    });
  }
  if (el.id === "importer" && el.files[0]) {
    try {
      const file = el.files[0];
      if (file.size > 500000) throw Error();
      let p = validate(JSON.parse(await file.text()));
      openTrip(p);
    } catch {
      if (modal.open) displayError("JSON incorrecto, demasiado grande o incompatible. Se conserva tu ruta.");
      else toast("Archivo inválido. Se conserva tu ruta.");
    }
    el.value = "";
  }
});
document.addEventListener("keydown", (ev) => {
  if (modal.open || ask.open || ev.target.matches("input,textarea,select")) return;
  if (ev.key === "Escape") {
    if (ride !== null) run("stop");
    else if (focusMode) run("focus");
    else if (showRight) run("right");
  }
  if (ev.key === "/") {
    ev.preventDefault();
    searchPanel();
  }
  if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "z") {
    ev.preventDefault();
    doHistory(ev.shiftKey ? "redo" : "undo");
  }
});
let moving = null;
left.addEventListener("dragstart", (ev) => {
  const t = ev.target.closest(".step");
  if (!t || !t.draggable) {
    ev.preventDefault();
    return;
  }
  moving = t.dataset.id;
  ev.dataTransfer.setData("text/plain", moving);
  ev.dataTransfer.effectAllowed = "move";
});
left.addEventListener("dragover", (ev) => {
  const t = ev.target.closest(".step");
  if (t?.draggable && moving) {
    ev.preventDefault();
    $$(".drop").forEach((x) => x.classList.remove("drop"));
    t.classList.add("drop");
  }
});
left.addEventListener("dragend", () => {
  moving = null;
  $$(".drop").forEach((x) => x.classList.remove("drop"));
});
left.addEventListener("drop", (ev) => {
  ev.preventDefault();
  const t = ev.target.closest(".step");
  if (!t?.draggable || !moving || !editable()) return;
  const a = stopIndex(moving),
    b = stopIndex(t.dataset.id);
  if (a <= 0 || b <= 0 || a === b) return;
  change((p) => p.stops.splice(b, 0, p.stops.splice(a, 1)[0]), { fit: true, sel: moving });
});
let mobileWas = small(),
  resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (mobileWas !== small()) {
      mobileWas = small();
      showLeft = showRight = !mobileWas;
      focusMode = false;
    }
    if (innerWidth < 1030 && showLeft && showRight) showRight = false;
    update();
    compMap?.invalidateSize();
  }, 150);
});
window.addEventListener("hashchange", () => {
  if (location.hash) {
    if (sharedHash()) {
      closePanel();
      undo = [];
      redo = [];
      selected = current.stops[0].id;
      update();
    }
    toast(initialMessage);
  }
});
let touch0;
for (let side of [left, right]) {
  side.addEventListener(
    "touchstart",
    (ev) => {
      touch0 = ev.touches[0].clientY;
    },
    { passive: true },
  );
  side.addEventListener(
    "touchend",
    (ev) => {
      if (
        small() &&
        ev.changedTouches[0].clientY - touch0 > 100 &&
        !side.scrollTop &&
        !ev.target.closest("#stops")
      )
        run(side.id);
    },
    { passive: true },
  );
}
if (innerWidth < 1030 && showLeft) showRight = false;
layerStyle("dark");
update();
if (initialMessage) toast(initialMessage);
else if (!persistent) toast("Sin guardado local. Descarga una copia en JSON.");
