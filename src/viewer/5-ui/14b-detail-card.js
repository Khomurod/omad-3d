  /* продолжение 14a: выбор детали, подсветка, карточка детали, подлёт к детали */
  /* ---------- детали: выбор по клику, подсветка, карточка ---------- */
  var selDet = null,
    hl = null;
  function pidOfHit(hit) {
    if (!hit) return -1;
    var o = hit.object;
    if (o.userData.pid != null) return o.userData.pid;
    var a = o.geometry && o.geometry.attributes.pid;
    if (!a || !hit.face) return -1;
    return a.getX(hit.face.a);
  }
  function clearHL() {
    if (hl) {
      scene.remove(hl);
      hl.traverse(function (o) {
        if (o.geometry) o.geometry.dispose();
      });
      hl = null;
    }
  }
  function highlight(ids) {
    clearHL();
    var set = {};
    ids.forEach(function (i) {
      set[i] = 1;
    });
    var pos = [],
      v = new THREE.Vector3();
    function take(o, P, from, to) {
      for (var i = from; i < to; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
        pos.push(v.x, v.y, v.z);
      }
    }
    scene.updateMatrixWorld(true);
    scene.traverse(function (o) {
      if (!o.isMesh || !o.geometry) return;
      var P = o.geometry.attributes.position;
      if (o.userData.pid != null) {
        if (!set[o.userData.pid]) return;
        var g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
        take(o, g.attributes.position, 0, g.attributes.position.count);
        return;
      }
      var a = o.geometry.attributes.pid;
      if (!a) return;
      for (var t = 0; t < a.count; t += 3) if (set[a.array[t]]) take(o, P, t, t + 3);
    });
    if (!pos.length) return;
    var g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    hl = new THREE.Group();
    hl.name = "highlight";
    var fill = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({
        color: 0xffa21a,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        side: THREE.DoubleSide
      })
    );
    fill.renderOrder = 11;
    hl.add(fill);
    var ln = new THREE.LineSegments(
      new THREE.EdgesGeometry(g, 25),
      new THREE.LineBasicMaterial({ color: 0xff6a00, transparent: true, opacity: 0.95, depthTest: false })
    );
    ln.renderOrder = 12;
    hl.add(ln);
    scene.add(hl);
  }
  var GROUPNAME = {
    f1: "1-й этаж",
    f2: "2-й этаж",
    roof: "кровля",
    site: "участок",
    trees: "деревья",
    plot: "граница",
    signs: "банкомат и киоски",
    b: "подвал"
  };
  function fy(v) {
    return (v > 0.004 ? "+" : v < -0.004 ? "−" : "±") + fmt(Math.abs(v));
  }
  function esc(t) {
    return String(t).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function detBox(d) {
    // габарит в осях модели
    var bb = d.bb;
    return { x0: bb.min.x + OX, x1: bb.max.x + OX, y0: bb.min.y, y1: bb.max.y, z0: bb.min.z + OZ, z1: bb.max.z + OZ };
  }
  function srcOf(d) {
    var e = d.parts ? d : d.el;
    return (d.info && d.info.src) || (e && e.info.src) || "approx";
  }
  function noteOf(d) {
    var e = d.parts ? d : d.el,
      a = d.info && d.info.note,
      b = e && e.info.note;
    return [a, b]
      .filter(Boolean)
      .filter(function (t, i, arr) {
        return arr.indexOf(t) === i;
      })
      .join(" ");
  }
  function selectDetail(d, fly) {
    selDet = d || null;
    group = null; // одна деталь вместо группы (15-group.js)
    if (!d) {
      clearHL();
      markDetRows();
      return;
    }
    var isEl = !!d.parts,
      e = isEl ? d : d.el,
      z = ZONES[e.zone] || { name: e.zone, axis: "x" };
    highlight(
      isEl
        ? d.parts.map(function (p) {
            return p.id;
          })
        : [d.id]
    );
    var b = detBox(d),
      along = z.axis === "z",
      wdt = along ? b.z1 - b.z0 : b.x1 - b.x0,
      dep = along ? b.x1 - b.x0 : b.z1 - b.z0;
    var mats = {},
      grp = {};
    (isEl ? d.parts : [d]).forEach(function (p) {
      Object.keys(p.mats).forEach(function (m) {
        mats[MATNAME[m] || m] = 1;
      });
      Object.keys(p.groups).forEach(function (g) {
        grp[GROUPNAME[g] || g] = 1;
      });
    });
    var st = STATUS[srcOf(d)] || STATUS.approx,
      note = noteOf(d);
    var html =
      '<div class="eyebrow">' +
      esc(z.name) +
      " · № " +
      d.code +
      "</div><h2>" +
      esc(d.name) +
      "</h2>" +
      (isEl
        ? ""
        : '<p class="muted" style="margin:0 0 6px">Часть элемента <button class="lnk mono" data-code="' +
          e.code +
          '">' +
          e.code +
          "</button> «" +
          esc(e.name) +
          "»</p>") +
      (e.proj ? '<span class="pill s-proj">проект · ' + esc(ACT[e.proj.action] || e.proj.action) + "</span> " : "") +
      '<span class="pill ' +
      st[1] +
      '">' +
      st[0] +
      "</span>" +
      (e.projRemoved
        ? '<p class="note" style="margin:8px 0 0">В проекте убирается: ' +
          esc(e.projRemoved.id) +
          " «" +
          esc(e.projRemoved.title) +
          "».</p>"
        : "") +
      '<dl class="kv"><dt>Габарит</dt><dd>' +
      [wdt, dep, b.y1 - b.y0]
        .map(function (v) {
          return v < 0.005 ? "0" : fmt(v);
        })
        .join(" × ") +
      " м</dd>" +
      '<dt></dt><dd class="muted" style="font-family:var(--f-body);font-size:11.5px">ширина × глубина × высота</dd>' +
      "<dt>Высота</dt><dd>от " +
      fy(b.y0) +
      " до " +
      fy(b.y1) +
      "</dd>" +
      "<dt>Где</dt><dd>x " +
      fmt(b.x0, 1) +
      "…" +
      fmt(b.x1, 1) +
      " · z " +
      fmt(b.z0, 1) +
      "…" +
      fmt(b.z1, 1) +
      " м</dd>" +
      '<dt>Материал</dt><dd style="font-family:var(--f-body)">' +
      esc(Object.keys(mats).join(", ")) +
      "</dd>" +
      '<dt>Слой</dt><dd style="font-family:var(--f-body)">' +
      esc(Object.keys(grp).join(", ")) +
      "</dd></dl>" +
      (note ? '<p class="note">' + esc(note) + "</p>" : "") +
      '<div class="det-act"><button class="btn" id="det-fly" type="button">Показать</button>' +
      (isEl ? "" : '<button class="btn" data-code="' + e.code + '" type="button">Весь элемент</button>') +
      '<button class="btn" id="det-multi" type="button" aria-pressed="' +
      multiPick +
      '">' +
      (multiPick ? "Выбираю несколько" : "Выбрать несколько") +
      "</button></div>" +
      (multiPick
        ? '<p class="muted small" style="margin:4px 0 0">Нажимайте другие детали: ' +
          "каждое нажатие добавляет деталь в группу или убирает. Нажмите кнопку ещё " +
          "раз, чтобы выключить.</p>"
        : "") +
      (e.resize ? sizeBox(e) : ""); // сосна: ползунки размера (15-sizes.js)
    var list = e.parts;
    html +=
      '<div class="sect"><h3>' +
      (isEl ? "Части" : "Все части элемента") +
      " · " +
      list.length +
      '</h3><div class="det-parts">' +
      list
        .map(function (p) {
          return (
            '<button class="det-row' +
            (p === d ? " on" : "") +
            '" type="button" data-code="' +
            p.code +
            '"><span class="mono">' +
            p.code +
            "</span> " +
            esc(p.name) +
            "</button>"
          );
        })
        .join("") +
      "</div></div>";
    $("info-body").innerHTML = html;
    $("info").hidden = false;
    $("info-body").scrollTop = 0;
    openSheet("info");
    $("info-body")
      .querySelectorAll("[data-code]")
      .forEach(function (bt) {
        bt.onclick = function () {
          selectDetail(detByCode[bt.dataset.code]);
        };
      });
    $("det-fly").onclick = function () {
      $("panel").classList.remove("full");
      revealDet(d);
      selectDetail(d, true);
    }; // на телефоне окно сворачивается, чтобы было видно деталь
    $("det-multi").onclick = function () {
      multiPick = !multiPick;
      var st = $("info-body").scrollTop;
      selectDetail(d);
      $("info-body").scrollTop = st;
    }; // группа на телефоне (15-group.js)
    if (e.resize) wireSize(e);
    markDetRows();
    if (fly) flyToDet(d);
  }
  // перед показом из списка: включить этаж и слой, где лежит деталь (иначе она скрыта)
  function revealDet(d) {
    var g = {},
      e = d.parts ? d : d.el,
      want = null,
      f = state.floor;
    (d.parts || [d]).forEach(function (p) {
      Object.keys(p.groups).forEach(function (k) {
        g[k] = 1;
      });
    });
    if (e.zone === "И" || e.zone === "П") want = g.b ? "b" : g.f2 ? "f2" : "f1";
    else if (
      f !== "all" &&
      (g.roof || g.signs || (g.f2 && f !== "f2") || ((g.f1 || g.site || g.trees || g.plot) && f === "b"))
    )
      want = "all";
    if (want && want !== f) setFloor(want);
    if (g.signs && !state.signs) $("b-signs").click();
    if (g.trees && !state.trees) $("b-trees").click();
    if (g.plot && !state.plot && !$("b-plot").hidden) $("b-plot").click();
    if (e.proj && state.mode !== "proj") setMode("proj"); // новое видно только в проекте
    if (e.projRemoved && state.mode === "proj" && !state.changes) setMode("orig"); // убранное — в оригинале
  }
  // откуда смотреть на деталь: с наружной стороны её фасада, чуть сверху
  var ZDIR = {
    "Ф": [0, 0.35, 1],
    "З": [-1, 0.35, 0.15],
    "В": [1, 0.35, 0.15],
    "С": [0, 0.35, -1],
    "К": [0.25, 1, 0.6],
    "Б": [0.7, 0.45, 1],
    "И": [0.2, 1.2, 0.5],
    "П": [0.2, 1.2, 0.5],
    "У": [0.25, 1, 0.7],
    "Т": [0, 0.4, 1],
    "Н": [0.3, 0.8, 0.8]
  };
  function flyToDet(d) {
    var bb = d.bb,
      c = bb.getCenter(new THREE.Vector3()),
      r = Math.max(bb.getSize(new THREE.Vector3()).length(), 1.2);
    var e = d.parts ? d : d.el,
      z = ZDIR[e.zone] || [0, 0.5, 1],
      dir = new THREE.Vector3(z[0], z[1], z[2]).normalize();
    if (state.inside) setInside(false);
    flyTo({ p: c.clone().add(dir.multiplyScalar(Math.min(Math.max(r * 1.5, 3.5), 70))), t: c }, 800);
  }
