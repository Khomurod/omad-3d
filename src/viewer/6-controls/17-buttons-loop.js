  /* ---------- кнопки, запуск и цикл отрисовки (последняя часть: закрывает общую функцию) ---------- */
  document.querySelectorAll("[data-floor]").forEach(function (b) {
    b.onclick = function () {
      setFloor(b.dataset.floor);
      if (!state.inside) flyTo(view(b.dataset.floor === "all" ? "home" : b.dataset.floor));
    };
  });
  document.querySelectorAll("[data-view]").forEach(function (b) {
    b.onclick = function () {
      if (state.inside) setInside(false);
      flyTo(view(b.dataset.view));
    };
  });
  $("b-reset").onclick = function () {
    setCut(false);
    setInside(false);
    setFloor("all");
    flyTo(view("home"));
  };
  $("b-out").onclick = function () {
    setInside(false);
  };
  $("b-in").onclick = function () {
    setInside(true);
  };
  // «Оригинал | Проект»; «Что меняется» — подсветка нового и полупрозрачное убранное (только в проекте)
  $("b-orig").onclick = function () {
    setMode("orig");
  };
  $("b-proj").onclick = function () {
    setMode("proj");
  };
  $("b-changes").onclick = function () {
    setMode("proj", !state.changes);
  };
  $("b-labels").onclick = function () {
    state.labels = !state.labels;
    this.setAttribute("aria-pressed", String(state.labels));
    buildLabels();
  };
  $("b-signs").onclick = function () {
    state.signs = !state.signs;
    this.setAttribute("aria-pressed", String(state.signs));
    groups.signs.visible = state.signs && state.floor === "all";
  };
  $("b-trees").onclick = function () {
    state.trees = !state.trees;
    this.setAttribute("aria-pressed", String(state.trees));
    groups.trees.visible = groups.site.visible && state.trees;
  };
  $("b-plot").onclick = function () {
    state.plot = !state.plot;
    this.setAttribute("aria-pressed", String(state.plot));
    groups.plot.visible = groups.site.visible && state.plot;
    buildLabels();
  };
  if (!M.site.boundaryLine) $("b-plot").hidden = true;
  $("b-layers").onclick = function () {
    var el = $("layers"),
      open = el.hidden;
    el.hidden = !open;
    this.setAttribute("aria-expanded", String(open));
    if (open) $("cutbar").hidden = true; // срез остаётся, его полоска откроется кнопкой «Разрез»
  };
  $("b-measure").onclick = function () {
    state.measure = !state.measure;
    this.setAttribute("aria-pressed", String(state.measure));
    $("measure-out").hidden = !state.measure;
    mPts = [];
    if (mLine) {
      scene.remove(mLine);
      mLine = null;
    }
    $("measure-out").textContent = "Рулетка: нажмите две точки на модели.";
  };
  // «Внутри» на сенсорном экране: держите ▲ ▼ — идти, ◀ ▶ — поворачиваться; с клавиатуры — шаг 1 м или 15°
  [
    ["w-fwd", "w", 1, 0],
    ["w-back", "s", -1, 0],
    ["w-left", "arrowleft", 0, -1],
    ["w-right", "arrowright", 0, 1]
  ].forEach(function (b) {
    var el = $(b[0]);
    function go(on) {
      keys[b[1]] = on;
      el.classList.toggle("on", on);
    }
    el.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      try {
        el.setPointerCapture(e.pointerId);
      } catch (err) {}
      go(true);
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) {
      el.addEventListener(t, function () {
        go(false);
      });
    });
    el.addEventListener("contextmenu", function (e) {
      e.preventDefault();
    });
    el.onclick = function (e) {
      if (e.detail === 0) walkNudge(b[2], b[3]);
    };
  });
  $("info-close").onclick = closeAll;
  $("list-close").onclick = closeAll;
  $("b-panel").onclick = function () {
    if (sheetMode() === "list") closeAll();
    else openSheet("list");
  };
  // телефон: полоска сверху окна — нажать, чтобы развернуть или свернуть;
  // потянуть вверх — развернуть, вниз — свернуть или закрыть
  document.querySelectorAll("#panel .grab").forEach(function (g) {
    var card = g.parentNode,
      y0 = null,
      dragged = false;
    function reset() {
      y0 = null;
      card.style.transform = "";
      card.style.transition = "";
    }
    g.addEventListener("pointerdown", function (e) {
      y0 = e.clientY;
      dragged = false;
      try {
        g.setPointerCapture(e.pointerId);
      } catch (err) {}
      card.style.transition = "none";
    });
    g.addEventListener("pointermove", function (e) {
      if (y0 == null) return;
      var dy = e.clientY - y0;
      if (Math.abs(dy) > 8) dragged = true;
      card.style.transform = dy > 0 ? "translateY(" + dy.toFixed(0) + "px)" : "";
    });
    g.addEventListener("pointerup", function (e) {
      if (y0 == null) return;
      var dy = e.clientY - y0,
        p = $("panel");
      reset();
      if (!dragged) return; // простое нажатие — обработает click
      if (dy < -30) p.classList.add("full");
      else if (dy > 40) {
        if (p.classList.contains("full")) p.classList.remove("full");
        else closeAll();
      }
    });
    g.addEventListener("pointercancel", reset);
    g.onclick = function () {
      if (dragged) {
        dragged = false;
        return;
      }
      $("panel").classList.toggle("full");
    };
  });
  // «Что не проверено»
  $("unverified").innerHTML = M.unverified
    .map(function (t) {
      return "<li>" + t + "</li>";
    })
    .join("");
  $("fp").textContent = fmt(footprint, 0) + " м² в модели · " + fmt(M.footprintCadastre) + " м² по кадастру";
  $("ver").textContent = M.version;

  /* ---------- loop ---------- */
  function resize() {
    var w = stage.clientWidth,
      h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    var shift = w > 820 && !state.clean ? Math.min(180, w * 0.12) : 0; // в «Чистом виде» правого окна нет
    if (shift) camera.setViewOffset(w, h, shift, 0, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    placeModebar();
  }
  window.addEventListener("resize", resize);
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (fly) {
      var k = Math.min(1, (now - fly.s) / fly.d),
        e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      camera.position.lerpVectors(fly.p0, fly.p1, e);
      controls.target.lerpVectors(fly.t0, fly.t1, e);
      if (k >= 1) fly = null;
    }
    stepKeys(dt);
    if (cut.on) cutFrame();
    controls.update();
    renderer.render(scene, camera);
    placeLabels();
    updateCube();
    requestAnimationFrame(frame);
  }

  resize();
  var h0 = view("home");
  camera.position.copy(h0.p);
  controls.target.copy(h0.t);
  setFloor("all");
  buildChangeList();
  applyProjMode();
  placeModebar();
  if (document.fonts) document.fonts.ready.then(placeModebar);
  try {
    if (/^#(проект|project)$/i.test(decodeURIComponent(location.hash || ""))) setMode("proj");
  } catch (err) {} // ссылка …#проект открывает проект
  if ((window.OMAD_PROJECT || {}).open === "proj") setMode("proj"); // черновик проекта открывается сразу проектом
  $("loading").hidden = true;
  requestAnimationFrame(frame);

  // для сохранения модели в GLB (используется при сборке)
  window.OMAD_VIEW = {
    scene: scene,
    groups: groups,
    setFloor: setFloor,
    setInside: setInside,
    flyTo: flyTo,
    view: view,
    camera: camera,
    controls: controls,
    select: select,
    units: M.units,
    footprint: footprint,
    setMode: setMode,
    walk: { keys: keys, step: stepKeys, nudge: walkNudge, stop: walkStop, floorUnder: floorUnder, ready: colReady },
    project: {
      list: function () {
        return PRJ.list;
      },
      mode: function () {
        return state.mode;
      },
      changes: function () {
        return state.changes;
      },
      meshes: projMeshes
    },
    details: {
      els: DET.els,
      parts: DET.parts,
      byCode: detByCode,
      orphans: DET.orphans,
      group: {
        toggle: function (code) {
          groupToggle(detByCode[code]);
        },
        items: function () {
          return group
            ? group.map(function (d) {
                return d.code;
              })
            : [];
        },
        label: function () {
          return group ? groupLabel(group) : "";
        }
      },
      select: function (code) {
        var d = detByCode[code];
        select(null, true);
        if (d) revealDet(d);
        selectDetail(d || null, true);
        return !!d;
      },
      current: function () {
        return selDet;
      }
    },
    // точка модели под точкой экрана (для проверок мыши): [x, y, z] сцены или null
    pointAt: function (x, y) {
      camera.updateMatrixWorld();
      var h = pick({ clientX: x, clientY: y });
      return h ? h.point.toArray() : null;
    },
    jump: function (name) {
      var v = view(name);
      camera.position.copy(v.p);
      controls.target.copy(v.t);
      fly = null;
      controls.update();
    }
  };
})();
