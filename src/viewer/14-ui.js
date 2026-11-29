  /* =================== UI =================== */
  var $ = function (id) { return document.getElementById(id); };
  var state = { floor: "all", inside: false, labels: true, measure: false, signs: true, trees: true, plot: true };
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
  function flyTo(v, ms) {
    fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: v.p, t1: v.t, s: performance.now(), d: matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : (ms || 900) };
  }
  function setInside(on) {
    state.inside = on;
    $("b-out").setAttribute("aria-pressed", String(!on)); $("b-in").setAttribute("aria-pressed", String(on));
    controls.maxPolarAngle = on ? Math.PI * 0.9 : Math.PI * 0.495;
    if (on) {
      if (state.floor === "b") setFloor("all");
      var v = view("inside");
      if (state.floor === "f2") v = V(25, LV.floor2 + 1.65, 25, 17.6, LV.floor2 + 1.2, 16);
      flyTo(v, 1200);
      $("hint").textContent = "Внутри: тяните, чтобы осмотреться. Двойной клик или двойное касание по полу — перейти туда. Клавиши W A S D — шаг.";
    } else {
      flyTo(view(state.floor === "all" ? "home" : state.floor));
      $("hint").textContent = "Тяните — вращать, колесо или щипок — масштаб, правая кнопка или два пальца — сдвиг. Нажмите на помещение, чтобы увидеть размеры.";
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
  function select(u) {
    selected = u;
    unitMeshes.forEach(function (m) {
      var on = m.userData.unit === u;
      m.material.opacity = on ? (m.userData.unit.slab ? 0.25 : 0.85) : m.userData.baseOpacity;
      m.material.emissive = new THREE.Color(on ? 0x332200 : 0x000000);
    });
    document.querySelectorAll("tr[data-u]").forEach(function (tr) { tr.classList.toggle("on", u && +tr.dataset.u === u._id); });
    var card = $("info");
    if (!u) { card.hidden = true; return; }
    var st = STATUS[u.status];
    card.hidden = false;
    $("info-body").innerHTML =
      '<div class="eyebrow">' + M.floors.filter(function (x) { return x.id === u.floor; })[0].name + ' · № ' + u.num + ' по кадастру</div>' +
      '<h2>' + u.name + '</h2><span class="pill ' + st[1] + '">' + st[0] + '</span>' +
      '<dl class="kv"><dt>Площадь по кадастру</dt><dd>' + (u.area ? fmt(u.area) + ' м²' : "—") + '</dd>' +
      '<dt>Размеры</dt><dd>' + u.dims + '</dd>' +
      (u._modelArea ? '<dt>Площадь в модели</dt><dd>' + fmt(u._modelArea, 1) + ' м²</dd>' : '') + '</dl>' +
      '<p class="note">' + u.note + '</p>';
  }

  /* ---------- labels ---------- */
  var labelItems = [];
  function buildLabels() {
    labelsEl.innerHTML = ""; labelItems = [];
    if (!state.labels) return;
    var add = function (txt, pos, cls, u) {
      var d = document.createElement(u ? "button" : "div"); d.className = "lbl " + (cls || ""); d.textContent = txt; labelsEl.appendChild(d);
      if (u) { d.type = "button"; d.onclick = function () { select(u); }; }
      labelItems.push({ el: d, p: pos });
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
  function pick(ev) {
    var r = renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    var objs = []; scene.traverseVisible(function (o) { if (o.isMesh && !(o.material && o.material.transparent && !o.userData.unit)) objs.push(o); });
    var hits = ray.intersectObjects(objs, false);
    return hits[0] || null;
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
  renderer.domElement.addEventListener("pointerdown", function (e) { downAt = [e.clientX, e.clientY, performance.now()]; });
  renderer.domElement.addEventListener("pointerup", function (e) {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6 || performance.now() - downAt[2] > 450) return;
    var hit = pick(e);
    if (state.measure) { measureClick(hit); return; }
    var u = hit && hit.object.userData.unit;
    select(u || null);
  });
  var lastTap = 0;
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
  renderer.domElement.addEventListener("touchend", function (e) { var now = performance.now(); if (now - lastTap < 300 && e.changedTouches[0]) walkTo(e.changedTouches[0]); lastTap = now; });
  var keys = {};
  window.addEventListener("keydown", function (e) { if (e.target.tagName === "INPUT") return; keys[e.key.toLowerCase()] = true; });
  window.addEventListener("keyup", function (e) { keys[e.key.toLowerCase()] = false; });
  function stepKeys(dt) {
    var f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0), r = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
    if (!f && !r) return;
    var dir = new THREE.Vector3().subVectors(controls.target, camera.position); dir.y = 0; dir.normalize();
    var right = new THREE.Vector3(-dir.z, 0, dir.x), sp = (state.inside ? 3 : 12) * dt;
    var mv = dir.multiplyScalar(f * sp).add(right.multiplyScalar(r * sp));
    camera.position.add(mv); controls.target.add(mv);
  }

