  /* =================== UI =================== */
  var $ = function (id) {
    return document.getElementById(id);
  };
  var state = {
    floor: "all",
    inside: false,
    labels: true,
    measure: false,
    signs: true,
    trees: true,
    plot: true,
    mode: "orig",
    changes: false
  }; // mode: "orig" — оригинал, "proj" — проект
  var labelsEl = $("labels");

  function setFloor(f) {
    state.floor = f;
    var show = { all: ["site", "f1", "f2", "roof"], f2: ["site", "f1", "f2"], f1: ["site", "f1"], b: ["b"] }[f];
    Object.keys(groups).forEach(function (k) {
      groups[k].visible = show.indexOf(k) >= 0;
    });
    if (f === "b") {
      groups.f1.visible = false;
    }
    groups.signs.visible = state.signs && f === "all";
    groups.trees.visible = groups.site.visible && state.trees;
    groups.plot.visible = groups.site.visible && state.plot;
    unitMeshes.forEach(function (m) {
      var u = m.userData.unit;
      m.visible = f === u.floor || (f === "all" && false);
    });
    document.querySelectorAll("[data-floor]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.floor === f));
    });
    buildList();
    buildLabels();
    select(null);
    if (f === "b") flyTo(view("b"));
  }
  function setGhostSite(on) {
    groups.site.visible = on;
    groups.trees.visible = on && state.trees;
    groups.plot.visible = on && state.plot;
  }

  /* ---------- camera views ---------- */
  function V(px, py, pz, tx, ty, tz) {
    return { p: new THREE.Vector3(px - OX, py, pz - OZ), t: new THREE.Vector3(tx - OX, ty, tz - OZ) };
  }
  function view(name) {
    var v = view0(name),
      asp = camera.aspect || 1.6;
    if (asp < 1 && name !== "inside") {
      var k = Math.min(2.2, 1.25 / asp);
      v.p.sub(v.t).multiplyScalar(k).add(v.t);
    }
    return v;
  }
  function view0(name) {
    switch (name) {
      case "home":
        return V(-18, 32, 74, 20, 3, 14);
      case "top":
        return V(18.6, 78, 15.6, 18.6, 0, 15.5);
      case "front":
        return V(18.6, 6, 62, 18.6, 6, 20);
      case "rear":
        return V(14, 10, -34, 18, 5, 8);
      case "west":
        return V(-52, 10, 15.5, 12, 4, 15.5);
      case "east":
        return V(89, 10, 15.5, 25, 4, 15.5);
      case "b":
        return V(-6, 18, 52, 29, -2, 18);
      case "f1":
        return V(2, 44, 52, 19.5, 0, 15.5);
      case "f2":
        return V(2, 48, 52, 19.5, 4.2, 15.5);
      case "inside":
        return V(17.65, 1.65, 27.2, 17.65, 2.4, 16);
    }
  }
  var fly = null;
  function stopInertia() {
    // гасим остаток вращения после рывка: иначе он докручивает камеру в конце подлёта
    var p = camera.position.clone(),
      t = controls.target.clone();
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = true;
    camera.position.copy(p);
    controls.target.copy(t);
    controls.update();
  }
  function flyTo(v, ms) {
    stopInertia();
    fly = {
      p0: camera.position.clone(),
      t0: controls.target.clone(),
      p1: v.p,
      t1: v.t,
      s: performance.now(),
      d: matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : ms || 900
    };
  }
  var HINT_OUT =
    "Тяните — вращать, колесо — приблизить, правая кнопка — сдвиг. Стрелки — лететь и поворачивать, " +
    "Shift + ← → — вбок, Q и E — ниже и выше. Нажмите на деталь — карточка с номером.";
  function setInside(on) {
    state.inside = on;
    $("b-out").setAttribute("aria-pressed", String(!on));
    $("b-in").setAttribute("aria-pressed", String(on));
    controls.maxPolarAngle = on ? Math.PI * 0.9 : Math.PI * 0.495;
    $("walkpad").hidden = !on;
    walkStop(); // кнопки шага видны только на сенсорных экранах (см. CSS)
    if (on) {
      if (state.floor === "b") setFloor("all");
      var v = view("inside");
      if (state.floor === "f2") v = V(25, LV.floor2 + 1.65, 25, 17.6, LV.floor2 + 1.2, 16);
      flyTo(v, 1200);
      $("hint").textContent =
        "Внутри: ↑ ↓ — идти, ← → — повернуться, Shift + ← → — шаг вбок, Shift + ↑ — бегом. " +
        "Тяните мышью — осмотреться, двойной клик по полу — перейти туда.";
    } else {
      flyTo(view(state.floor === "all" ? "home" : state.floor));
      $("hint").textContent = HINT_OUT;
    }
  }

  /* ---------- list & info ---------- */
  var fmt = function (v, d) {
    return v == null
      ? "—"
      : Number(v).toLocaleString("ru-RU", {
          minimumFractionDigits: d == null ? 2 : d,
          maximumFractionDigits: d == null ? 2 : d
        });
  };
  var STATUS = {
    doc: ["по документам", "s-doc"],
    photo: ["по фото, ±1 м", "s-photo"],
    approx: ["предварительно", "s-approx"]
  };
  function unitsOf(f) {
    return M.units.filter(function (u) {
      return u.floor === f;
    });
  }
  function buildList() {
    var f = state.floor === "all" ? null : state.floor,
      box = $("list");
    var fl = M.floors.filter(function (x) {
      return x.id === f;
    })[0];
    $("list-title").textContent = f ? "Помещения: " + fl.name.toLowerCase() : "Помещения";
    if (!f) {
      box.innerHTML =
        '<p class="muted">Выберите этаж слева, чтобы увидеть помещения и нажимать на них в модели.</p>' +
        '<table class="tbl"><tbody>' +
        M.floors
          .filter(function (x) {
            return x.cadastre;
          })
          .map(function (x) {
            return (
              '<tr><td><button class="lnk" data-go="' +
              x.id +
              '">' +
              x.name +
              '</button></td><td class="n">' +
              fmt(x.cadastre) +
              " м²</td></tr>"
            );
          })
          .join("") +
        '<tr class="tot"><td>Полезная площадь здания</td><td class="n">' +
        fmt(1659.87) +
        " м²</td></tr></tbody></table>" +
        '<p class="muted small">Площади — кадастровое дело 2009 г. Подвал в полезную площадь не входит.</p>';
      box.querySelectorAll("[data-go]").forEach(function (b) {
        b.onclick = function () {
          setFloor(b.dataset.go);
        };
      });
      return;
    }
    var rows = unitsOf(f)
      .map(function (u) {
        var st = STATUS[u.status];
        return (
          '<tr data-u="' +
          u._id +
          '" tabindex="0"><td class="num">' +
          u.num +
          "</td><td>" +
          u.name +
          ' <span class="pill ' +
          st[1] +
          '">' +
          st[0] +
          '</span></td><td class="n">' +
          (u.area ? fmt(u.area) : "—") +
          "</td></tr>"
        );
      })
      .join("");
    box.innerHTML =
      '<table class="tbl sel"><thead><tr><th>№</th><th>Помещение</th><th class="n">м²</th></tr></thead><tbody>' +
      rows +
      '</tbody><tfoot><tr><td></td><td>Всего по кадастру</td><td class="n">' +
      fmt(fl.cadastre) +
      "</td></tr></tfoot></table>";
    box.querySelectorAll("tr[data-u]").forEach(function (tr) {
      var go = function () {
        var u = M.units[+tr.dataset.u];
        select(u);
        var c = u._c,
          y = floorY[u.floor];
        flyTo(V(c[0] - 6, y + 16, c[1] + 16, c[0], y, c[1]), 800);
      };
      tr.onclick = go;
      tr.onkeydown = function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          go();
        }
      };
    });
  }
  /* ---------- телефон: нижнее окно (карточка или список) ---------- */
  var MOB = matchMedia("(max-width:820px)");
  function sheetMode() {
    var p = $("panel");
    return p.classList.contains("open") ? p.dataset.mode : null;
  }
  function openSheet(mode) {
    // mode: "info" — карточка, "list" — список
    if (!MOB.matches) return;
    var p = $("panel"),
      was = sheetMode();
    if (was !== mode) p.classList.remove("full"); // новое окно открывается невысоким
    p.dataset.mode = mode;
    p.classList.add("open");
    $("b-panel").setAttribute("aria-expanded", "true");
  }
  function closeSheet() {
    var p = $("panel");
    p.classList.remove("open", "full");
    $("b-panel").setAttribute("aria-expanded", "false");
  }
  function closeAll() {
    select(null);
    closeSheet();
  } // ✕, смахивание вниз, касание пустого места
  function select(u, keepDetail) {
    selected = u;
    if (!keepDetail) {
      selDet = null;
      group = null;
      multiPick = false;
      clearHL();
      markDetRows();
    }
    unitMeshes.forEach(function (m) {
      var on = m.userData.unit === u;
      m.material.opacity = on ? (m.userData.unit.slab ? 0.25 : 0.85) : m.userData.baseOpacity;
      m.material.emissive = new THREE.Color(on ? 0x332200 : 0x000000);
    });
    document.querySelectorAll("tr[data-u]").forEach(function (tr) {
      tr.classList.toggle("on", u && +tr.dataset.u === u._id);
    });
    var card = $("info");
    if (!u) {
      card.hidden = true;
      if (!keepDetail && sheetMode() === "info") closeSheet();
      return;
    }
    var st = STATUS[u.status];
    card.hidden = false;
    openSheet("info");
    $("info-body").scrollTop = 0;
    $("info-body").innerHTML =
      '<div class="eyebrow">' +
      M.floors.filter(function (x) {
        return x.id === u.floor;
      })[0].name +
      " · № " +
      u.num +
      " по кадастру</div>" +
      "<h2>" +
      u.name +
      '</h2><span class="pill ' +
      st[1] +
      '">' +
      st[0] +
      "</span>" +
      '<dl class="kv"><dt>Площадь по кадастру</dt><dd>' +
      (u.area ? fmt(u.area) + " м²" : "—") +
      "</dd>" +
      "<dt>Размеры</dt><dd>" +
      u.dims +
      "</dd>" +
      (u._modelArea ? "<dt>Площадь в модели</dt><dd>" + fmt(u._modelArea, 1) + " м²</dd>" : "") +
      "</dl>" +
      '<p class="note">' +
      u.note +
      "</p>";
  }
