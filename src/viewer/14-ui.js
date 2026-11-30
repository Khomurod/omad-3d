  /* =================== UI =================== */
  var $ = function (id) { return document.getElementById(id); };
  var state = { floor: "all", inside: false, labels: true, measure: false, signs: true, trees: true, plot: true, mode: "orig", changes: false };   // mode: "orig" — оригинал, "proj" — проект
  var labelsEl = $("labels");

  function setFloor(f) {
    state.floor = f;
    var show = { all: ["site", "f1", "f2", "roof"], f2: ["site", "f1", "f2"], f1: ["site", "f1"], b: ["b"] }[f];
    Object.keys(groups).forEach(function (k) { groups[k].visible = show.indexOf(k) >= 0; });
    if (f === "b") { groups.f1.visible = false; }
    groups.signs.visible = state.signs && f === "all";
    groups.trees.visible = groups.site.visible && state.trees;
    groups.plot.visible = groups.site.visible && state.plot;
    unitMeshes.forEach(function (m) { var u = m.userData.unit; m.visible = (f === u.floor) || (f === "all" && false); });
    document.querySelectorAll("[data-floor]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.floor === f)); });
    buildList(); buildLabels(); select(null);
    if (f === "b") flyTo(view("b"));
  }
  function setGhostSite(on) { groups.site.visible = on; groups.trees.visible = on && state.trees; groups.plot.visible = on && state.plot; }

  /* ---------- camera views ---------- */
  function V(px, py, pz, tx, ty, tz) { return { p: new THREE.Vector3(px - OX, py, pz - OZ), t: new THREE.Vector3(tx - OX, ty, tz - OZ) }; }
  function view(name) {
    var v = view0(name), asp = camera.aspect || 1.6;
    if (asp < 1 && name !== "inside") { var k = Math.min(2.2, 1.25 / asp); v.p.sub(v.t).multiplyScalar(k).add(v.t); }
    return v;
  }
  function view0(name) {
    switch (name) {
      case "home": return V(-18, 32, 74, 20, 3, 14);
      case "top": return V(18.6, 78, 15.6, 18.6, 0, 15.5);
      case "front": return V(18.6, 6, 62, 18.6, 6, 20);
      case "rear": return V(14, 10, -34, 18, 5, 8);
      case "b": return V(-6, 18, 52, 29, -2, 18);
      case "f1": return V(2, 44, 52, 19.5, 0, 15.5);
      case "f2": return V(2, 48, 52, 19.5, 4.2, 15.5);
      case "inside": return V(17.65, 1.65, 27.2, 17.65, 2.4, 16);
    }
  }
  var fly = null;
  function stopInertia() {                         // гасим остаток вращения после рывка: иначе он докручивает камеру в конце подлёта
    var p = camera.position.clone(), t = controls.target.clone();
    controls.enableDamping = false; controls.update(); controls.enableDamping = true;
    camera.position.copy(p); controls.target.copy(t); controls.update();
  }
  function flyTo(v, ms) {
    stopInertia();
    fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: v.p, t1: v.t, s: performance.now(), d: matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : (ms || 900) };
  }
  function setInside(on) {
    state.inside = on;
    $("b-out").setAttribute("aria-pressed", String(!on)); $("b-in").setAttribute("aria-pressed", String(on));
    controls.maxPolarAngle = on ? Math.PI * 0.9 : Math.PI * 0.495;
    $("walkpad").hidden = !on; keys.w = keys.s = false;   // кнопки шага видны только на сенсорных экранах (см. CSS)
    if (on) {
      if (state.floor === "b") setFloor("all");
      var v = view("inside");
      if (state.floor === "f2") v = V(25, LV.floor2 + 1.65, 25, 17.6, LV.floor2 + 1.2, 16);
      flyTo(v, 1200);
      $("hint").textContent = "Внутри: тяните, чтобы осмотреться. Двойной клик или двойное касание по полу — перейти туда. Клавиши W A S D — шаг.";
    } else {
      flyTo(view(state.floor === "all" ? "home" : state.floor));
      $("hint").textContent = "Тяните — вращать, колесо или щипок — масштаб, правая кнопка или два пальца — сдвиг. Нажмите на любую деталь или помещение — откроется карточка с номером и размерами.";
    }
  }

  /* ---------- list & info ---------- */
  var fmt = function (v, d) { return v == null ? "—" : Number(v).toLocaleString("ru-RU", { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d }); };
  var STATUS = { doc: ["по документам", "s-doc"], photo: ["по фото, ±1 м", "s-photo"], approx: ["предварительно", "s-approx"] };
  function unitsOf(f) { return M.units.filter(function (u) { return u.floor === f; }); }
  function buildList() {
    var f = state.floor === "all" ? null : state.floor, box = $("list");
    var fl = M.floors.filter(function (x) { return x.id === f; })[0];
    $("list-title").textContent = f ? "Помещения: " + fl.name.toLowerCase() : "Помещения";
    if (!f) {
      box.innerHTML = '<p class="muted">Выберите этаж слева, чтобы увидеть помещения и нажимать на них в модели.</p>' +
        '<table class="tbl"><tbody>' + M.floors.filter(function (x) { return x.cadastre; }).map(function (x) {
          return '<tr><td><button class="lnk" data-go="' + x.id + '">' + x.name + '</button></td><td class="n">' + fmt(x.cadastre) + ' м²</td></tr>'; }).join("") +
        '<tr class="tot"><td>Полезная площадь здания</td><td class="n">' + fmt(1659.87) + ' м²</td></tr></tbody></table>' +
        '<p class="muted small">Площади — кадастровое дело 2009 г. Подвал в полезную площадь не входит.</p>';
      box.querySelectorAll("[data-go]").forEach(function (b) { b.onclick = function () { setFloor(b.dataset.go); }; });
      return;
    }
    var rows = unitsOf(f).map(function (u) {
      var st = STATUS[u.status];
      return '<tr data-u="' + u._id + '" tabindex="0"><td class="num">' + u.num + '</td><td>' + u.name + ' <span class="pill ' + st[1] + '">' + st[0] + '</span></td><td class="n">' + (u.area ? fmt(u.area) : "—") + '</td></tr>';
    }).join("");
    box.innerHTML = '<table class="tbl sel"><thead><tr><th>№</th><th>Помещение</th><th class="n">м²</th></tr></thead><tbody>' + rows + '</tbody><tfoot><tr><td></td><td>Всего по кадастру</td><td class="n">' + fmt(fl.cadastre) + '</td></tr></tfoot></table>';
    box.querySelectorAll("tr[data-u]").forEach(function (tr) {
      var go = function () { var u = M.units[+tr.dataset.u]; select(u); var c = u._c, y = floorY[u.floor]; flyTo(V(c[0] - 6, y + 16, c[1] + 16, c[0], y, c[1]), 800); };
      tr.onclick = go; tr.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
    });
  }
  /* ---------- телефон: нижнее окно (карточка или список) ---------- */
  var MOB = matchMedia("(max-width:820px)");
  function sheetMode() { var p = $("panel"); return p.classList.contains("open") ? p.dataset.mode : null; }
  function openSheet(mode) {                       // mode: "info" — карточка, "list" — список
    if (!MOB.matches) return;
    var p = $("panel"), was = sheetMode();
    if (was !== mode) p.classList.remove("full");  // новое окно открывается невысоким
    p.dataset.mode = mode; p.classList.add("open"); $("b-panel").setAttribute("aria-expanded", "true");
  }
  function closeSheet() { var p = $("panel"); p.classList.remove("open", "full"); $("b-panel").setAttribute("aria-expanded", "false"); }
  function closeAll() { select(null); closeSheet(); }   // ✕, смахивание вниз, касание пустого места
  function select(u, keepDetail) {
    selected = u;
    if (!keepDetail) { selDet = null; group = null; multiPick = false; clearHL(); markDetRows(); }
    unitMeshes.forEach(function (m) {
      var on = m.userData.unit === u;
      m.material.opacity = on ? (m.userData.unit.slab ? 0.25 : 0.85) : m.userData.baseOpacity;
      m.material.emissive = new THREE.Color(on ? 0x332200 : 0x000000);
    });
    document.querySelectorAll("tr[data-u]").forEach(function (tr) { tr.classList.toggle("on", u && +tr.dataset.u === u._id); });
    var card = $("info");
    if (!u) { card.hidden = true; if (!keepDetail && sheetMode() === "info") closeSheet(); return; }
    var st = STATUS[u.status];
    card.hidden = false; openSheet("info"); $("info-body").scrollTop = 0;
    $("info-body").innerHTML =
      '<div class="eyebrow">' + M.floors.filter(function (x) { return x.id === u.floor; })[0].name + ' · № ' + u.num + ' по кадастру</div>' +
      '<h2>' + u.name + '</h2><span class="pill ' + st[1] + '">' + st[0] + '</span>' +
      '<dl class="kv"><dt>Площадь по кадастру</dt><dd>' + (u.area ? fmt(u.area) + ' м²' : "—") + '</dd>' +
      '<dt>Размеры</dt><dd>' + u.dims + '</dd>' +
      (u._modelArea ? '<dt>Площадь в модели</dt><dd>' + fmt(u._modelArea, 1) + ' м²</dd>' : '') + '</dl>' +
      '<p class="note">' + u.note + '</p>';
  }

  /* ---------- детали: выбор по клику, подсветка, карточка ---------- */
  var selDet = null, hl = null;
  function pidOfHit(hit) {
    if (!hit) return -1;
    var o = hit.object; if (o.userData.pid != null) return o.userData.pid;
    var a = o.geometry && o.geometry.attributes.pid; if (!a || !hit.face) return -1;
    return a.getX(hit.face.a);
  }
  function clearHL() { if (hl) { scene.remove(hl); hl.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); hl = null; } }
  function highlight(ids) {
    clearHL(); var set = {}; ids.forEach(function (i) { set[i] = 1; });
    var pos = [], v = new THREE.Vector3();
    function take(o, P, from, to) { for (var i = from; i < to; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z); } }
    scene.updateMatrixWorld(true);
    scene.traverse(function (o) {
      if (!o.isMesh || !o.geometry) return;
      var P = o.geometry.attributes.position;
      if (o.userData.pid != null) {
        if (!set[o.userData.pid]) return;
        var g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry; take(o, g.attributes.position, 0, g.attributes.position.count); return;
      }
      var a = o.geometry.attributes.pid; if (!a) return;
      for (var t = 0; t < a.count; t += 3) if (set[a.array[t]]) take(o, P, t, t + 3);
    });
    if (!pos.length) return;
    var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    hl = new THREE.Group(); hl.name = "highlight";
    var fill = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffa21a, transparent: true, opacity: 0.38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }));
    fill.renderOrder = 11; hl.add(fill);
    var ln = new THREE.LineSegments(new THREE.EdgesGeometry(g, 25), new THREE.LineBasicMaterial({ color: 0xff6a00, transparent: true, opacity: 0.95, depthTest: false }));
    ln.renderOrder = 12; hl.add(ln);
    scene.add(hl);
  }
  var GROUPNAME = { f1: "1-й этаж", f2: "2-й этаж", roof: "кровля", site: "участок", trees: "деревья", plot: "граница", signs: "банкомат и киоски", b: "подвал" };
  function fy(v) { return (v > 0.004 ? "+" : (v < -0.004 ? "−" : "±")) + fmt(Math.abs(v)); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function detBox(d) {                             // габарит в осях модели
    var bb = d.bb; return { x0: bb.min.x + OX, x1: bb.max.x + OX, y0: bb.min.y, y1: bb.max.y, z0: bb.min.z + OZ, z1: bb.max.z + OZ };
  }
  function srcOf(d) { var e = d.parts ? d : d.el; return (d.info && d.info.src) || (e && e.info.src) || "approx"; }
  function noteOf(d) { var e = d.parts ? d : d.el, a = d.info && d.info.note, b = e && e.info.note; return [a, b].filter(Boolean).filter(function (t, i, arr) { return arr.indexOf(t) === i; }).join(" "); }
  function selectDetail(d, fly) {
    selDet = d || null; group = null;                // одна деталь вместо группы (15-group.js)
    if (!d) { clearHL(); markDetRows(); return; }
    var isEl = !!d.parts, e = isEl ? d : d.el, z = ZONES[e.zone] || { name: e.zone, axis: "x" };
    highlight(isEl ? d.parts.map(function (p) { return p.id; }) : [d.id]);
    var b = detBox(d), along = z.axis === "z", wdt = along ? b.z1 - b.z0 : b.x1 - b.x0, dep = along ? b.x1 - b.x0 : b.z1 - b.z0;
    var mats = {}, grp = {}; (isEl ? d.parts : [d]).forEach(function (p) { Object.keys(p.mats).forEach(function (m) { mats[MATNAME[m] || m] = 1; }); Object.keys(p.groups).forEach(function (g) { grp[GROUPNAME[g] || g] = 1; }); });
    var st = STATUS[srcOf(d)] || STATUS.approx, note = noteOf(d);
    var html = '<div class="eyebrow">' + esc(z.name) + ' · № ' + d.code + '</div><h2>' + esc(d.name) + '</h2>' +
      (isEl ? '' : '<p class="muted" style="margin:0 0 6px">Часть элемента <button class="lnk mono" data-code="' + e.code + '">' + e.code + '</button> «' + esc(e.name) + '»</p>') +
      (e.proj ? '<span class="pill s-proj">проект · ' + esc(ACT[e.proj.action] || e.proj.action) + '</span> ' : '') +
      '<span class="pill ' + st[1] + '">' + st[0] + '</span>' +
      (e.projRemoved ? '<p class="note" style="margin:8px 0 0">В проекте убирается: ' + esc(e.projRemoved.id) + ' «' + esc(e.projRemoved.title) + '».</p>' : '') +
      '<dl class="kv"><dt>Габарит</dt><dd>' + [wdt, dep, b.y1 - b.y0].map(function (v) { return v < 0.005 ? "0" : fmt(v); }).join(" × ") + ' м</dd>' +
      '<dt></dt><dd class="muted" style="font-family:var(--f-body);font-size:11.5px">ширина × глубина × высота</dd>' +
      '<dt>Высота</dt><dd>от ' + fy(b.y0) + ' до ' + fy(b.y1) + '</dd>' +
      '<dt>Где</dt><dd>x ' + fmt(b.x0, 1) + '…' + fmt(b.x1, 1) + ' · z ' + fmt(b.z0, 1) + '…' + fmt(b.z1, 1) + ' м</dd>' +
      '<dt>Материал</dt><dd style="font-family:var(--f-body)">' + esc(Object.keys(mats).join(", ")) + '</dd>' +
      '<dt>Слой</dt><dd style="font-family:var(--f-body)">' + esc(Object.keys(grp).join(", ")) + '</dd></dl>' +
      (note ? '<p class="note">' + esc(note) + '</p>' : '') +
      '<div class="det-act"><button class="btn" id="det-fly" type="button">Показать</button>' + (isEl ? '' : '<button class="btn" data-code="' + e.code + '" type="button">Весь элемент</button>') +
      '<button class="btn" id="det-multi" type="button" aria-pressed="' + multiPick + '">' + (multiPick ? 'Выбираю несколько' : 'Выбрать несколько') + '</button></div>' +
      (multiPick ? '<p class="muted small" style="margin:4px 0 0">Нажимайте другие детали: каждое нажатие добавляет деталь в группу или убирает. Нажмите кнопку ещё раз, чтобы выключить.</p>' : '') +
      (e.resize ? sizeBox(e) : '');                // сосна: ползунки размера (15-sizes.js)
    var list = e.parts;
    html += '<div class="sect"><h3>' + (isEl ? 'Части' : 'Все части элемента') + ' · ' + list.length + '</h3><div class="det-parts">' +
      list.map(function (p) { return '<button class="det-row' + (p === d ? ' on' : '') + '" type="button" data-code="' + p.code + '"><span class="mono">' + p.code + '</span> ' + esc(p.name) + '</button>'; }).join("") + '</div></div>';
    $("info-body").innerHTML = html; $("info").hidden = false; $("info-body").scrollTop = 0;
    openSheet("info");
    $("info-body").querySelectorAll("[data-code]").forEach(function (bt) { bt.onclick = function () { selectDetail(detByCode[bt.dataset.code]); }; });
    $("det-fly").onclick = function () { $("panel").classList.remove("full"); revealDet(d); selectDetail(d, true); };   // на телефоне окно сворачивается, чтобы было видно деталь
    $("det-multi").onclick = function () { multiPick = !multiPick; var st = $("info-body").scrollTop; selectDetail(d); $("info-body").scrollTop = st; };   // группа на телефоне (15-group.js)
    if (e.resize) wireSize(e);
    markDetRows();
    if (fly) flyToDet(d);
  }
  // перед показом из списка: включить этаж и слой, где лежит деталь (иначе она скрыта)
  function revealDet(d) {
    var g = {}, e = d.parts ? d : d.el, want = null, f = state.floor;
    (d.parts || [d]).forEach(function (p) { Object.keys(p.groups).forEach(function (k) { g[k] = 1; }); });
    if (e.zone === "И" || e.zone === "П") want = g.b ? "b" : (g.f2 ? "f2" : "f1");
    else if (f !== "all" && (g.roof || g.signs || (g.f2 && f !== "f2") || ((g.f1 || g.site || g.trees || g.plot) && f === "b"))) want = "all";
    if (want && want !== f) setFloor(want);
    if (g.signs && !state.signs) $("b-signs").click();
    if (g.trees && !state.trees) $("b-trees").click();
    if (g.plot && !state.plot && !$("b-plot").hidden) $("b-plot").click();
    if (e.proj && state.mode !== "proj") setMode("proj");                       // новое видно только в проекте
    if (e.projRemoved && state.mode === "proj" && !state.changes) setMode("orig");   // убранное — в оригинале
  }
  // откуда смотреть на деталь: с наружной стороны её фасада, чуть сверху
  var ZDIR = { "Ф": [0, 0.35, 1], "З": [-1, 0.35, 0.15], "В": [1, 0.35, 0.15], "С": [0, 0.35, -1], "К": [0.25, 1, 0.6], "Б": [0.7, 0.45, 1],
    "И": [0.2, 1.2, 0.5], "П": [0.2, 1.2, 0.5], "У": [0.25, 1, 0.7], "Т": [0, 0.4, 1], "Н": [0.3, 0.8, 0.8] };
  function flyToDet(d) {
    var bb = d.bb, c = bb.getCenter(new THREE.Vector3()), r = Math.max(bb.getSize(new THREE.Vector3()).length(), 1.2);
    var e = d.parts ? d : d.el, z = ZDIR[e.zone] || [0, 0.5, 1], dir = new THREE.Vector3(z[0], z[1], z[2]).normalize();
    if (state.inside) setInside(false);
    flyTo({ p: c.clone().add(dir.multiplyScalar(Math.min(Math.max(r * 1.5, 3.5), 70))), t: c }, 800);
  }

  /* ---------- список деталей с поиском ---------- */
  function detMatch(d, q) { return d.code.toLowerCase().indexOf(q) === 0 || d.name.toLowerCase().indexOf(q) >= 0; }
  function buildDetList() {
    var q = ($("dsearch").value || "").trim().toLowerCase().replace(/^([фзвскбипутн])(\d)/, "$1-$2"), zf = $("dzone").value, rows = [], max = 250, total = 0;
    ZORDER.forEach(function (z) {
      if (zf && zf !== z) return;
      var els = DET.els.filter(function (e) { return e.zone === z && e.code; }).sort(function (a, b) { return a.code < b.code ? -1 : 1; });
      var zr = [];
      els.forEach(function (e) {
        var hitEl = !q || detMatch(e, q), hitParts = q ? e.parts.filter(function (p) { return detMatch(p, q); }) : [];
        if (!hitEl && !hitParts.length) return;
        total++; if (rows.length + zr.length > max) return;
        zr.push('<tr data-code="' + e.code + '" tabindex="0"><td class="num">' + e.code + '</td><td>' + esc(e.name) + '</td><td class="n">' + e.parts.length + '</td></tr>');
        if (q && !hitEl) hitParts.slice(0, 6).forEach(function (p) { zr.push('<tr data-code="' + p.code + '" tabindex="0" class="sub"><td class="num">' + p.code + '</td><td>' + esc(p.name) + '</td><td></td></tr>'); });
      });
      if (zr.length) rows.push('<tr class="zh"><td colspan="3">' + z + ' · ' + esc(ZONES[z].name) + '</td></tr>' + zr.join(""));
    });
    $("dlist").innerHTML = rows.length ? '<table class="tbl sel"><thead><tr><th>№</th><th>Деталь</th><th class="n">частей</th></tr></thead><tbody>' + rows.join("") + '</tbody></table>' +
      (total > max ? '<p class="muted small">Показаны первые ' + max + ' из ' + total + '. Уточните поиск.</p>' : '') : '<p class="muted">Ничего не найдено.</p>';
    $("dlist").querySelectorAll("tr[data-code]").forEach(function (tr) {
      var go = function (ev) { var d = detByCode[tr.dataset.code]; revealDet(d); if (ev && (ev.shiftKey || ev.ctrlKey || ev.metaKey)) { groupToggle(d); return; } select(null, true); selectDetail(d, true); };
      tr.onclick = go; tr.onkeydown = function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); go(ev); } };
    });
    markDetRows();
  }
  function markDetRows() {
    var c = selDet && selDet.code;
    document.querySelectorAll("#dlist tr[data-code]").forEach(function (tr) { tr.classList.toggle("on", !!(c && (tr.dataset.code === c || (selDet.el && tr.dataset.code === selDet.el.code)))); });
  }
  (function () {
    var sel = $("dzone"); ZORDER.forEach(function (z) { if (DET.els.some(function (e) { return e.zone === z && e.code; })) { var o = document.createElement("option"); o.value = z; o.textContent = z + " · " + ZONES[z].name; sel.appendChild(o); } });
    var t = null; $("dsearch").oninput = function () { clearTimeout(t); t = setTimeout(buildDetList, 120); }; sel.onchange = buildDetList;
    var nParts = DET.parts.filter(function (p) { return p.code; }).length;
    $("dcount").textContent = DET.els.filter(function (e) { return e.code; }).length + " элементов, " + nParts + " частей";
    document.querySelectorAll("[data-tab]").forEach(function (b) { b.onclick = function () {
      document.querySelectorAll("[data-tab]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      ["units", "details", "changes"].forEach(function (t) { $("pane-" + t).hidden = b.dataset.tab !== t; });
      if (b.dataset.tab === "details" && !$("dlist").firstChild) buildDetList();
      if (b.dataset.tab === "changes") buildChangeList();
    }; });
  })();

  /* ---------- labels ---------- */
  var labelItems = [];
  function buildLabels() {
    labelsEl.innerHTML = ""; labelItems = [];
    if (!state.labels) return;
    var add = function (txt, pos, cls, u) {
      var d = document.createElement(u ? "button" : "div"); d.className = "lbl " + (cls || ""); d.textContent = txt; labelsEl.appendChild(d);
      if (u) { d.type = "button"; d.onclick = function () { select(u); }; }
      labelItems.push({ el: d, p: pos, u: u });
    };
    if (state.floor === "all") {
      add("ул. Ахмада Яссавий", new THREE.Vector3(2 - OX, LV.ground, 57.5 - OZ), "street");
      add("ул. Қайқубод", new THREE.Vector3(57.5 - OX, LV.ground, 2 - OZ), "street");
      if (state.plot && M.site.boundaryLine) add(M.site.boundaryLabel || "Граница участка", new THREE.Vector3(26 - OX, LV.ground, 40.4 - OZ), "feat ap");
      add("Главный вход", new THREE.Vector3(17.48 - OX, 1.2, 34.8 - OZ), "feat");
      add("Стеклянный зал · +9,7, фонарь ≈ +12,1", new THREE.Vector3(17.63 - OX, 12.6, 4 - OZ), "feat");
      add("Восьмигранная башня · +12,4", new THREE.Vector3(34.3 - OX, LV.octagonCrown + 0.4, 29.3 - OZ), "feat");
      add("Свод · +14,15", new THREE.Vector3(17.65 - OX, LV.vaultTop + 0.6, 19 - OZ), "feat");
      add("Пристройка (после 2009)", new THREE.Vector3(7.6 - OX, 3.2, 33.2 - OZ), "feat ap");
      return;
    }
    unitsOf(state.floor).forEach(function (u) {
      if (u.num === "5*") return;
      add(u.num + (u.area ? " · " + fmt(u.area, 1) + " м²" : ""), new THREE.Vector3(u._c[0] - OX, floorY[u.floor] + 0.3, u._c[1] - OZ), u.status === "approx" ? "ap" : "", u);
    });
  }
  var tmpV = new THREE.Vector3(), occT = 0, occRay = new THREE.Raycaster(), occObjs = [];
  function occlusion() {
    occObjs = []; scene.traverseVisible(function (o) { if (o.isMesh && !o.userData.unit && !(o.material && o.material.transparent)) occObjs.push(o); });
    labelItems.forEach(function (it) {
      var d = new THREE.Vector3().subVectors(it.p, camera.position), dist = d.length();
      occRay.set(camera.position, d.normalize()); occRay.far = dist - 0.6;
      it.hidden = occRay.intersectObjects(occObjs, false).length > 0;
    });
  }
  function placeLabels() {
    if (performance.now() - occT > 250) { occT = performance.now(); occlusion(); }
    var w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
    labelItems.forEach(function (it) {
      tmpV.copy(it.p).project(camera);
      var vis = !it.hidden && tmpV.z < 1 && tmpV.z > -1 && Math.abs(tmpV.x) < 1.1 && Math.abs(tmpV.y) < 1.1;
      it.el.style.display = vis ? "" : "none";
      if (vis) it.el.style.transform = "translate(-50%,-50%) translate(" + ((tmpV.x + 1) / 2 * w).toFixed(1) + "px," + ((1 - tmpV.y) / 2 * h).toFixed(1) + "px)";
    });
  }

  /* ---------- picking / measure / walking ---------- */
  var ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), downAt = null;
  // all = true: все попадания, включая стекло (для выбора деталей); иначе — первое непрозрачное (замер, ходьба)
  function pick(ev, all) {
    var r = renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    var objs = []; scene.traverseVisible(function (o) {
      if (!o.isMesh || o.parent === hl) return;
      var glass = o.material && o.material.transparent && !o.userData.unit;
      if (!glass || (all && (o.userData.pid != null || (o.geometry && o.geometry.attributes.pid)))) objs.push(o);
    });
    var hits = ray.intersectObjects(objs, false);
    return all ? hits : (hits[0] || null);
  }
  var mPts = [], mLine = null, mLabel = $("mlabel");
  function measureClick(hit) {
    if (!hit) return;
    if (mPts.length >= 2) { mPts = []; }
    mPts.push(hit.point.clone());
    if (mLine) { scene.remove(mLine); mLine = null; }
    var g = new THREE.BufferGeometry().setFromPoints(mPts.length === 1 ? [mPts[0], mPts[0].clone().add(new THREE.Vector3(0, 0.01, 0))] : mPts);
    mLine = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xd2472c, depthTest: false })); mLine.renderOrder = 10; scene.add(mLine);
    var dot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: 0xd2472c, depthTest: false })); dot.position.copy(hit.point); dot.renderOrder = 11; mLine.add(dot);
    if (mPts.length === 2) {
      var dot2 = dot.clone(); dot2.position.copy(mPts[0]); mLine.add(dot2); dot.position.copy(mPts[1]);
      $("measure-out").textContent = "Расстояние: " + fmt(mPts[0].distanceTo(mPts[1])) + " м (по прямой). Точность — как у модели.";
    } else $("measure-out").textContent = "Нажмите вторую точку.";
  }
  // касание и клик. Карточка — только от чистого одиночного касания (один палец, без сдвига);
  // на телефоне выбор ждёт 0,3 с: если следует второе касание, это двойное касание — подлёт без карточки.
  var touchIds = {}, nTouch = 0, multi = false, pendTap = null;
  function touchGone(e) { if (touchIds[e.pointerId]) { delete touchIds[e.pointerId]; nTouch--; } }
  renderer.domElement.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "touch") { if (!nTouch) multi = false; if (!touchIds[e.pointerId]) { touchIds[e.pointerId] = 1; nTouch++; } if (nTouch > 1) multi = true; }
    downAt = [e.clientX, e.clientY, e.timeStamp];   // время события, а не обработки: на медленном телефоне кадры тормозят
  });
  renderer.domElement.addEventListener("pointercancel", touchGone);
  function chooseAt(e) {                           // что под точкой: помещение, деталь или пусто (фон и небо — пусто)
    var hits = pick(e, true), hit = hits[0] || null;
    // помещение за стеклом важнее стекла: при выбранном этаже клик по залу сквозь витрину открывает помещение
    var uh = hits.filter(function (h) { return h.object.userData.unit; })[0];
    if (uh && (uh === hit || hits.indexOf(uh) <= hits.findIndex(function (h) { return !(h.object.material && h.object.material.transparent); }) || hits.every(function (h) { return h.object.material && h.object.material.transparent; }))) return { unit: uh.object.userData.unit };
    var pid = pidOfHit(hit), part = pid >= 0 ? DET.parts[pid] : null;
    if (part && part.code && !(part.el && part.el.info.pick === false)) return { part: part };
    return null;
  }
  function labelAt(x, y) {                         // на телефоне подписи пропускают пальцы к сцене — подпись под касанием ищем сами
    for (var i = labelItems.length - 1; i >= 0; i--) {
      var it = labelItems[i]; if (!it.u || it.el.style.display === "none") continue;
      var r = it.el.getBoundingClientRect(); if (x >= r.left - 4 && x <= r.right + 4 && y >= r.top - 4 && y <= r.bottom + 4) return it.u;
    }
    return null;
  }
  function applyChoice(c, add) {                  // add — Shift/Ctrl/⌘ или «Выбрать несколько»: деталь в группу (15-group.js)
    if (add && c && c.part) { groupToggle(c.part); return; }
    if (add && (group || selDet) && !(c && c.unit)) return;   // пустое место при наборе группы ничего не снимает
    if (c && c.unit) { select(c.unit); return; }
    if (c && c.part) { select(null, true); selectDetail(c.part); return; }
    closeAll();                                    // пустое место: снять выбор, на телефоне — закрыть окно
  }
  renderer.domElement.addEventListener("pointerup", function (e) {
    var touch = e.pointerType === "touch", wasMulti = touch && multi;
    if (touch) touchGone(e);
    var follow = touch && pendTap && downAt && downAt[2] - pendTap.t < 320;   // касание сразу после касания
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > (touch ? 10 : 6) || e.timeStamp - downAt[2] > 450 || wasMulti) {
      if (follow) { clearTimeout(pendTap.timer); pendTap = null; }   // касание и следом жест — карточку не открываем
      return;                                      // сдвиг, долгое нажатие или конец жеста двумя пальцами — не касание
    }
    if (state.measure) { measureClick(pick(e)); return; }
    if (!touch) { applyChoice(chooseAt(e), e.shiftKey || e.ctrlKey || e.metaKey || multiPick); return; }
    var pt = { clientX: e.clientX, clientY: e.clientY };
    if (follow && Math.hypot(pt.clientX - pendTap.x, pt.clientY - pendTap.y) < 40) {
      clearTimeout(pendTap.timer); pendTap = null; walkTo(pt); return;
    }
    if (pendTap) { clearTimeout(pendTap.timer); pendTap = null; }
    var lu = labelAt(pt.clientX, pt.clientY), choice = lu ? { unit: lu } : chooseAt(pt), tap = { t: e.timeStamp, x: pt.clientX, y: pt.clientY };
    tap.timer = setTimeout(function fire() {
      // палец уже снова на экране сразу после касания — ждём, чем это кончится (двойное касание или жест)
      if (nTouch > 0 && downAt && downAt[2] - tap.t < 320) { tap.timer = setTimeout(fire, 120); return; }
      if (pendTap === tap) pendTap = null;
      applyChoice(choice, multiPick);
    }, 300);
    pendTap = tap;
  });
  function walkTo(e) {
    var hit = pick(e); if (!hit) return;
    var p = hit.point, dir = new THREE.Vector3().subVectors(controls.target, camera.position); dir.y = 0; if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1); dir.normalize();
    if (state.inside) {
      var eye = new THREE.Vector3(p.x, p.y + 1.65, p.z);
      flyTo({ p: eye, t: eye.clone().add(dir.multiplyScalar(1.5)) }, 700);
    } else {
      var off = new THREE.Vector3().subVectors(camera.position, controls.target);
      flyTo({ p: p.clone().add(off.multiplyScalar(0.6)), t: p.clone() }, 700);
    }
  }
  renderer.domElement.addEventListener("dblclick", walkTo);
  var keys = {};
  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && (selDet || selected)) { select(null); return; }
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return; keys[e.key.toLowerCase()] = true;
  });
  window.addEventListener("keyup", function (e) { keys[e.key.toLowerCase()] = false; });
  function stepKeys(dt) {
    var f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0), r = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
    if (!f && !r) return;
    var dir = new THREE.Vector3().subVectors(controls.target, camera.position); dir.y = 0; dir.normalize();
    var right = new THREE.Vector3(-dir.z, 0, dir.x), sp = (state.inside ? 3 : 12) * dt;
    var mv = dir.multiplyScalar(f * sp).add(right.multiplyScalar(r * sp));
    camera.position.add(mv); controls.target.add(mv);
  }

