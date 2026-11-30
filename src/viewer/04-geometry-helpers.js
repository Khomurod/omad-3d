  /* ---------------- geometry helpers ---------------- */
  var bins = {};                          // group -> mat -> [geometry]
  var groups = {};
  ["site", "trees", "plot", "b", "f1", "f2", "roof", "signs"].forEach(function (k) { groups[k] = new THREE.Group(); groups[k].name = k; scene.add(groups[k]); });
  /* ---------------- детали: у каждого куска геометрии есть элемент и часть с номером ----------------
     el(зона, название, сведения, fn) — элемент (окно, колонна, лестница…); всё, что построено внутри fn, принадлежит ему.
     part(название) … endPart() — несколько кусков подряд как одна часть (например, крона сосны).
     nm(название) — название для следующей части; без него часть называется по материалу.
     Кусок, построенный внутри byLevels(), — одна часть, даже если он разрезан по этажам. */
  var DET = { els: [], parts: [] }, dCur = null, dPart = null, dSticky = false, dHold = false, dAuto = null, dName = null;
  var MATNAME = {
    stone: "Облицовка камнем", plinth: "Цоколь (бежевый камень)", marble: "Мрамор", beige: "Бежевый камень", white: "Белая панель", soffit: "Нижняя кромка (софит)",
    gold: "Золотая кромка", silver: "Серебристый профиль", glass: "Стекло", glassVault: "Стекло свода", lantern: "Стекло фонаря", glassLight: "Светлое стекло",
    winGlass: "Стекло окна", mullion: "Тёмный профиль", bronze: "Бронзовый профиль", annex: "Обшивка пристройки", bronzeFrame: "Рама", granite: "Гранитный постамент",
    darkStep: "Чёрная кромка", blackStone: "Чёрный камень", kiosk: "Корпус киоска", pvc: "Белая рама ПВХ", rubble: "Бутовая кладка", redGranite: "Красный гранит",
    fanGlass: "Тёмное стекло", fanArch: "Стекло веера", slat: "Ламель", cream: "Кремовый декор", floor: "Пол", slab: "Плита перекрытия", column: "Колонна", stair: "Ступень",
    rail: "Поручень", steel: "Нержавеющая сталь", meshDoor: "Решётчатая дверь", shutter: "Полотно роллеты", ac: "Белый блок", pave: "Плитка мощения",
    paveRed: "Красная брусчатка", paveZig: "Плитка «зигзаг»", tile: "Светлая плитка", asphalt: "Асфальт", lawn: "Газон", gravel: "Гравий", hedge: "Живая изгородь",
    curb: "Бордюр", earth: "Земля", trunk: "Ствол", pine: "Хвоя", shrub: "Куст", tree: "Крона", tactile: "Тактильная полоса", wood: "Деревянная кадка", liner: "Тёмный вкладыш", plot: "Линия границы",
    bsmt: "Стена подвала", sign: "Табличка"
  };
  function el(zone, name, info, fn) {
    var prev = [dCur, dPart, dSticky, dHold, dAuto, dName];
    dCur = { zone: zone, name: name, info: info || {}, parts: [], bb: new THREE.Box3() }; DET.els.push(dCur);
    dPart = null; dSticky = false; dHold = false; dAuto = null; dName = null;
    var me = dCur;
    try { fn(); } finally { dCur = prev[0]; dPart = prev[1]; dSticky = prev[2]; dHold = prev[3]; dAuto = prev[4]; dName = prev[5]; }
    return me;
  }
  function inEl(e, fn) {                         // дописать части в уже созданный элемент
    var prev = [dCur, dPart, dSticky, dHold, dAuto, dName];
    dCur = e; dPart = null; dSticky = false; dHold = false; dAuto = null; dName = null;
    try { fn(); } finally { dCur = prev[0]; dPart = prev[1]; dSticky = prev[2]; dHold = prev[3]; dAuto = prev[4]; dName = prev[5]; }
  }
  function newPart(name, info) {
    var p = { id: DET.parts.length, el: dCur, name: name, info: info || {}, bb: new THREE.Box3(), mats: {}, groups: {} };
    DET.parts.push(p); if (dCur) dCur.parts.push(p); return p;
  }
  function part(name, info) { dPart = newPart(name, info); dSticky = true; dName = null; return dPart; }
  function endPart() { dPart = null; dSticky = false; }
  function nm(name) { dName = name; }
  function hy(y) { return Math.abs(y) < 0.005 ? "±0,00" : (y < 0 ? "−" : "+") + Math.abs(y).toFixed(2).replace(".", ","); }
  function compass(nx, nz) {                      // сторона света по наружной нормали (z — на юг)
    var a = (Math.atan2(nx, -nz) * 180 / Math.PI + 360 + 22.5) % 360;
    return ["северная", "северо-восточная", "восточная", "юго-восточная", "южная", "юго-западная", "западная", "северо-западная"][Math.floor(a / 45)];
  }
  function zoneNow() { return dCur ? dCur.zone : "У"; }
  function partFor(mat) {
    if (dSticky && dPart) return dPart;
    if (dHold && dAuto) return dAuto;
    var p = newPart(dName || MATNAME[mat] || mat); dName = null;
    if (dHold) dAuto = p;
    return p;
  }
  function tagPid(g, p) {
    var n = g.attributes.position.count, a = new Float32Array(n); a.fill(p.id);
    g.setAttribute("pid", new THREE.BufferAttribute(a, 1));
  }
  function put(group, mat, g) {
    g = g.index ? g.toNonIndexed() : g;
    if (!g.attributes.normal) g.computeVertexNormals();
    var p = partFor(mat); tagPid(g, p);
    g.computeBoundingBox(); p.bb.union(g.boundingBox); if (p.el) p.el.bb.union(g.boundingBox);
    p.mats[mat] = 1; p.groups[group] = 1;
    (bins[group] = bins[group] || {});
    (bins[group][mat] = bins[group][mat] || []).push(g);
  }
  function tagMesh(m, name, mat) {                 // отдельный объект (буква, табличка) — одна часть
    var p = newPart(name); m.updateMatrixWorld(true); var bb = new THREE.Box3().setFromObject(m);
    p.bb.union(bb); if (p.el) p.el.bb.union(bb); p.mats[mat || "sign"] = 1; if (m.parent) p.groups[m.parent.name] = 1; m.userData.pid = p.id; return p;
  }
  function worldUV(g, s) {
    var p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
    for (var i = 0; i < p.count; i++) {
      var ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), u, v;
      if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); } else if (ax >= az) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getY(i); }
      uv[2 * i] = u / s; uv[2 * i + 1] = v / s;
    }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  }
  function merge(list) {
    var total = 0; list.forEach(function (g) { total += g.attributes.position.count; });
    var pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2), pid = new Float32Array(total), o = 0;
    list.forEach(function (g) {
      pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
      if (g.attributes.pid) pid.set(g.attributes.pid.array, o); else pid.fill(-1, o, o + g.attributes.position.count);
      o += g.attributes.position.count;
    });
    var m = new THREE.BufferGeometry();
    m.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    m.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    m.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    m.setAttribute("pid", new THREE.BufferAttribute(pid, 1));
    m.computeBoundingSphere();
    return m;
  }
  // проект: куски нового (только в проекте) и убираемого (только в оригинале) собираются в отдельные объекты,
  // чтобы переключатель «Оригинал | Проект» просто показывал или прятал их; общее остаётся как было
  var projMeshes = [];
  function pmodeOf(g) {
    var a = g.attributes.pid, p = a && a.count ? DET.parts[a.array[0]] : null, e = p && p.el;
    return !e ? "" : (e.proj ? "n" : (e.projRemoved ? "r" : ""));
  }
  function flush() {
    Object.keys(bins).forEach(function (gk) {
      Object.keys(bins[gk]).forEach(function (mk) {
        var all = bins[gk][mk], byMode = {};
        all.forEach(function (g) { var k = pmodeOf(g); (byMode[k] = byMode[k] || []).push(g); });
        ["", "r", "n"].forEach(function (pm) {
          var list = byMode[pm]; if (!list) return;
          if (UVSCALE[mk]) list.forEach(function (g) { worldUV(g, UVSCALE[mk]); });
          var mesh = new THREE.Mesh(merge(list), MAT[mk]);
          mesh.name = gk + ":" + mk + (pm ? ":" + (pm === "n" ? "проект" : "убирается") : "");
          var transparent = MAT[mk].transparent;
          mesh.castShadow = !transparent && gk !== "site" && gk !== "plot";
          mesh.receiveShadow = !transparent;
          if (transparent) mesh.renderOrder = ({ glass: 6, fanGlass: 6, fanArch: 6, glassVault: 5, lantern: 5 })[mk] || 2;   // фасадное стекло рисуется последним
          if (pm) { mesh.userData.pmode = pm; projMeshes.push(mesh); }
          groups[gk].add(mesh);
        });
      });
    });
    bins = {};
  }
  function B(group, mat, x0, x1, y0, y1, z0, z1) {
    if (Math.abs(x1 - x0) < 1e-4 || Math.abs(y1 - y0) < 1e-4 || Math.abs(z1 - z0) < 1e-4) return;
    var g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
    g.translate((x0 + x1) / 2 - OX, (y0 + y1) / 2, (z0 + z1) / 2 - OZ);
    put(group, mat, g);
  }
  // стена/полоса по линии (x1,z1)-(x2,z2); off — смещение наружу от оси
  function seg(group, mat, x1, z1, x2, z2, y0, y1, t, ext, off) {
    var dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz); if (len < 1e-3 || y1 <= y0) return;
    var g = new THREE.BoxGeometry(len + (ext || 0), y1 - y0, t);
    g.rotateY(-Math.atan2(dz, dx));
    var nx = dz / len, nz = -dx / len; off = off || 0;
    g.translate((x1 + x2) / 2 + nx * off - OX, (y0 + y1) / 2, (z1 + z2) / 2 + nz * off - OZ);
    put(group, mat, g);
  }
  function cyl(group, mat, x, z, y0, y1, r0, r1, n) {
    var g = new THREE.CylinderGeometry(r1, r0, y1 - y0, n || 20); g.translate(x - OX, (y0 + y1) / 2, z - OZ); put(group, mat, g);
  }
  function shapeOf(pts, holes) {
    var s = new THREE.Shape(pts.map(function (p) { return new THREE.Vector2(p[0] - OX, -(p[1] - OZ)); }));
    (holes || []).forEach(function (h) { s.holes.push(new THREE.Path(h.map(function (p) { return new THREE.Vector2(p[0] - OX, -(p[1] - OZ)); }))); });
    return s;
  }
  function slab(group, mat, pts, holes, y0, y1) {
    var g = new THREE.ExtrudeGeometry(shapeOf(pts, holes), { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); put(group, mat, g);
  }
  function rect(x0, z0, x1, z1) { return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; }
  var oct = M.octagon;
  // восьмигранник: 0 С-З, 1 С-В, 2 В-С, 3 В-Ю, 4 Ю-В, 5 Ю-З, 6 З-Ю, 7 З-С; inset > 0 — внутрь
  function octPts(inset) {
    var i = inset || 0, c = Math.max(0.1, oct.cut - i * (Math.SQRT2 - 1)), x0 = oct.x0 + i, x1 = oct.x1 - i, z0 = oct.z0 + i, z1 = oct.z1 - i;
    return [[x0 + c, z0], [x1 - c, z0], [x1, z0 + c], [x1, z1 - c], [x1 - c, z1], [x0 + c, z1], [x0, z1 - c], [x0, z0 + c]];
  }
  function polyArea(p) { var s = 0; for (var i = 0; i < p.length; i++) { var q = p[(i + 1) % p.length]; s += p[i][0] * q[1] - q[0] * p[i][1]; } return Math.abs(s) / 2; }
  function centroid(p) { var x = 0, z = 0; p.forEach(function (q) { x += q[0]; z += q[1]; }); return [x / p.length, z / p.length]; }
  // уровни → группы (для скрытия этажей)
  function byLevels(y0, y1, fn) {                 // кусок, разрезанный по этажам, остаётся одной частью
    var own = !dSticky && !dHold; if (own) { dHold = true; dAuto = null; }
    [["f1", -99, LV.floor2], ["f2", LV.floor2, LV.roof], ["roof", LV.roof, 99]].forEach(function (L) {
      var a = Math.max(y0, L[1]), b = Math.min(y1, L[2]); if (b - a > 1e-3) fn(L[0], a, b);
    });
    if (own) { dHold = false; dAuto = null; }
  }
  function hold(name, fn) {                       // несколько кусков (на разных этажах) — одна часть
    var own = !dSticky && !dHold; nm(name); if (own) { dHold = true; dAuto = null; }
    fn(); if (own) { dHold = false; dAuto = null; }
  }
  function grpAt(y) { return y < LV.floor2 ? "f1" : (y < LV.roof ? "f2" : "roof"); }

  // ребро стены с параметром s вдоль неё и наружной нормалью n
  function edgeOf(a, b, o) {
    var dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), e = o || {};
    e.a = a; e.b = b; e.len = len; e.ux = dx / len; e.uz = dz / len; e.nx = dz / len; e.nz = -dx / len; e.ang = -Math.atan2(dz, dx);
    return e;
  }
  function ptE(e, s, off) { return [e.a[0] + e.ux * s + e.nx * (off || 0), e.a[1] + e.uz * s + e.nz * (off || 0)]; }
  function boxE(group, mat, e, sa, sb, y0, y1, off, t) {
    if (sb - sa < 1e-3 || y1 - y0 < 1e-3) return;
    var g = new THREE.BoxGeometry(sb - sa, y1 - y0, t); g.rotateY(e.ang);
    var p = ptE(e, (sa + sb) / 2, off); g.translate(p[0] - OX, (y0 + y1) / 2, p[1] - OZ); put(group, mat, g);
  }
  var T = 0.35;                              // толщина наружных стен (условно)

  // стена с проёмами: ops = [{s0,s1,y0,y1,fill(e,op)}]; стена режется на прямоугольники
  function wallOpen(e, mat, y0, y1, ops, extA, extB) {
    var cuts = [0, e.len];
    ops.forEach(function (o) { cuts.push(Math.max(0, o.s0), Math.min(e.len, o.s1)); });
    cuts = cuts.filter(function (v, i, arr) { return arr.indexOf(v) === i; }).sort(function (p, q) { return p - q; });
    for (var i = 0; i < cuts.length - 1; i++) {
      var sa = cuts[i], sb = cuts[i + 1]; if (sb - sa < 1e-3) continue;
      var cov = ops.filter(function (o) { return o.s0 <= sa + 1e-4 && o.s1 >= sb - 1e-4; }).map(function (o) { return [o.y0, o.y1]; }).sort(function (p, q) { return p[0] - q[0]; });
      var ya = y0, solids = [];
      cov.forEach(function (c) { if (c[0] > ya) solids.push([ya, Math.min(c[0], y1)]); ya = Math.max(ya, c[1]); });
      if (ya < y1) solids.push([ya, y1]);
      var ea = (i === 0 ? (extA == null ? T / 2 : extA) : 0), eb = (i === cuts.length - 2 ? (extB == null ? T / 2 : extB) : 0);
      solids.forEach(function (sy) {
        var up = sy[0] > y0 + 0.01, dn = sy[1] < y1 - 0.01;
        nm(!cov.length ? (i > 0 && i < cuts.length - 2 ? "Простенок" : "Участок стены") : (up && dn ? "Стена между проёмами" : (up ? "Стена над проёмом" : "Стена под проёмом")));
        byLevels(sy[0], sy[1], function (g, a, b) { boxE(g, mat, e, sa - ea, sb + eb, a, b, 0, T); });
      });
    }
    ops.forEach(function (o) {
      if (!o.fill) return;
      if (o.name) el(o.zone || zoneNow(), o.name, o.info || { src: dCur && dCur.info.src }, function () { o.fill(e, o); });
      else o.fill(e, o);
    });
  }
  // заполнение проёма: стекло в глубине и переплёт
  function fillWindow(e, o) {
    var off = T / 2 - (o.depth == null ? 0.2 : o.depth), w = o.s1 - o.s0;
    nm("Стекло"); byLevels(o.y0, o.y1, function (g, a, b) { boxE(g, o.glassMat || "winGlass", e, o.s0, o.s1, a, b, off - 0.03, 0.04); });
    var cols = o.cols || 1, fr = o.frame || "bronzeFrame";
    for (var k = 0; k <= cols; k++) {
      var s = o.s0 + w * (o.colPos ? o.colPos[k] : k / cols), half = (k === 0 || k === cols) ? 0.04 : 0.022;
      nm(k === 0 ? "Левая стойка рамы" : (k === cols ? "Правая стойка рамы" : "Импост " + k)); byLevels(o.y0, o.y1, function (g, a, b) { boxE(g, fr, e, s - half, s + half, a, b, off, 0.09); });
    }
    [o.y0 + 0.03, o.y1 - 0.03].concat(o.trans || []).forEach(function (y, i) { nm(i === 0 ? "Нижняя планка рамы" : (i === 1 ? "Верхняя планка рамы" : "Ригель на " + hy(y))); boxE(grpAt(y), fr, e, o.s0, o.s1, y - 0.024, y + 0.024, off, 0.09); });
    if (o.sill) { nm("Белый отлив под окном"); boxE(grpAt(o.y0), "white", e, o.s0 - 0.08, o.s1 + 0.08, o.y0 - 0.06, o.y0, T / 2 + 0.03, 0.12); }
  }
  // витрина: стекло, дверь, короб роллеты
  function fillShop(e, o) {
    var off = T / 2 - 0.12, head = o.glassTop || (o.y1 - 0.4);
    nm("Стекло витрины"); boxE("f1", "glass", e, o.s0, o.s1, o.y0, head, off - 0.02, 0.04);
    nm("Короб над витриной"); boxE("f1", o.boxMat || "mullion", e, o.s0, o.s1, head, o.y1, T / 2 - 0.05, 0.3);
    [o.s0 + 0.03, o.s1 - 0.03].concat(o.mull || []).forEach(function (s, i) { nm(i === 0 ? "Левая стойка витрины" : (i === 1 ? "Правая стойка витрины" : "Стойка витрины " + (i - 1))); boxE("f1", "bronzeFrame", e, s - 0.028, s + 0.028, o.y0, head, off, 0.08); });
    nm("Ригель над стеклом"); boxE("f1", "bronzeFrame", e, o.s0, o.s1, head - 0.06, head, off, 0.08);
    if (o.door) { nm("Перемычка над дверью"); boxE("f1", "bronzeFrame", e, o.door[0], o.door[1], 2.15, 2.22, off + 0.01, 0.09); [o.door[0], o.door[1]].forEach(function (s, i) { nm(i ? "Правая стойка двери" : "Левая стойка двери"); boxE("f1", "bronzeFrame", e, s - 0.04, s + 0.04, 0, 2.2, off + 0.01, 0.09); }); }
    if (o.shutter) {                                                            // закрытая роллета во всю высоту (фото 1252)
      nm("Полотно роллеты"); boxE("f1", "shutter", e, o.s0 + 0.05, o.s1 - 0.05, 0, head, off + 0.06, 0.05);
      for (var ys = 0.14, q = 1; ys < head - 0.05; ys += 0.14, q++) { nm("Ламель роллеты " + q); boxE("f1", "slat", e, o.s0 + 0.06, o.s1 - 0.06, ys - 0.007, ys + 0.007, off + 0.085, 0.012); }
      [o.s0 + 0.05, o.s1 - 0.05].forEach(function (sg, i) { nm(i ? "Правая направляющая роллеты" : "Левая направляющая роллеты"); boxE("f1", "slat", e, sg - 0.035, sg + 0.035, 0, head, off + 0.07, 0.07); });
    }
  }

  // восточный 1-й этаж: проёмы в гранитных простенках — по типу (фото 1225–1227): стеклянная дверь, окно с подоконной стенкой, белый ПВХ
  function fillEast(e, o) {
    var k = o.kind, pvc = k === "pvcDoor" || k === "pvcWindow", fr = pvc ? "pvc" : "bronzeFrame", fw = pvc ? 0.045 : 0.03;
    var off = T / 2 - 0.14, y1 = o.y1, s0 = o.s0, s1 = o.s1, w = s1 - s0, tr = 2.25;
    var nv = 0;
    function bar(sa, sb, ya, yb, d) { boxE("f1", fr, e, sa, sb, ya, yb, off + (d || 0), 0.08); }
    function vert(s, ya, yb) { nm("Стойка " + (++nv)); bar(s - fw, s + fw, ya, yb); }
    function hor(y, sa, sb) { nm(y > y1 - 0.1 ? "Верхняя планка рамы" : "Ригель на " + hy(y)); bar(sa, sb, y - fw, y + fw); }
    function sillWall(sa, sb, h) {
      nm("Гранитная стенка под окном"); boxE("f1", "redGranite", e, sa, sb, 0, h, T / 2 - 0.07, 0.14);
      nm("Подоконник"); boxE("f1", pvc ? "pvc" : "darkStep", e, sa - 0.02, sb + 0.02, h - 0.04, h, T / 2 + 0.01, 0.16);
    }
    nm("Стекло"); boxE("f1", "winGlass", e, s0, s1, 0, y1, off - 0.03, 0.04);
    vert(s0 + fw, 0, y1); vert(s1 - fw, 0, y1); hor(y1 - fw, s0, s1);
    if (k === "window" || k === "pvcWindow") {
      var sill = o.sill || 0.9, n = pvc ? 2 : 3;
      sillWall(s0, s1, sill); hor(sill + fw, s0, s1); hor(tr, s0, s1);
      for (var i = 1; i < n; i++) vert(s0 + w * i / n, sill, y1);
    } else if (k === "pvcDoor") {              // дверь с северной стороны проёма, рядом окно с подоконником
      var d1 = s0 + 1.0;
      sillWall(d1, s1, 0.9); hor(0.9 + fw, d1, s1); hor(tr, s0, s1); vert(d1, 0, y1);
      nm("Глухой низ двери"); bar(s0 + 0.09, d1 - 0.045, 0.02, 0.85, 0.005);                 // глухой низ дверного полотна
      nm("Ручка двери"); boxE("f1", "steel", e, d1 - 0.2, d1 - 0.17, 0.95, 1.2, off + 0.07, 0.03);
    } else {                                   // glassDoor / shopDoor: витраж до пола, створка двери, фрамуга
      var dw = 0.95, da = k === "glassDoor" ? s1 - 0.25 - dw : (s0 + s1) / 2 - dw / 2, db = da + dw;
      hor(tr, s0, s1); vert(da, 0, tr); vert(db, 0, tr); nm("Порог двери"); bar(da, db, 0, 0.07);
      nm("Ручка двери"); boxE("f1", "steel", e, db - 0.15, db - 0.12, 0.8, 1.5, off + 0.08, 0.03);
    }
  }

