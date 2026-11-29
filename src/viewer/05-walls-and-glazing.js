  /* ---------------- outline ---------------- */
  var op = octPts(), fb = M.frontBay;
  var bayArc = [];
  var NF = fb.facets || 16; for (var i = 1; i < NF; i++) { var t = Math.PI * i / NF; bayArc.push([(fb.x0 + fb.x1) / 2 + (fb.x1 - fb.x0) / 2 * Math.cos(t), fb.z + fb.depth + fb.bulge * Math.sin(t)]); }
  var northPts = [];
  M.north.forEach(function (s) { northPts.push([s[0], s[2]], [s[1], s[2]]); });
  var EW = M.eastWallEnd, WW = M.westWallEnd;
  var rNE = [op[1][0] + (EW - op[1][1]) * (op[2][0] - op[1][0]) / (op[2][1] - op[1][1]), EW]; // точка на грани С-В
  var octFront = [op[6][0], D];
  var southWithBay = [[W, EW], rNE, op[2], op[3], op[4], op[5], op[6], octFront, [fb.x1, D], [fb.x1, fb.z + fb.depth]].concat(bayArc).concat([[fb.x0, fb.z + fb.depth], [fb.x0, D], [0, D]]);
  var southNoBay = [[W, EW], rNE, op[2], op[3], op[4], op[5], op[6], octFront, [0, D]];
  var OUTLINE = northPts.concat(southWithBay);
  var OUTLINE2 = northPts.concat(southNoBay);

  /* ---------------- edges ---------------- */
  var edges = [];
  var landing = -0.08;                                  // пол ниш у задних дверей
  M.north.forEach(function (s, i) {
    edges.push(edgeOf([s[0], s[2]], [s[1], s[2]], { type: s[3], kind: s[4], top: LV.parapet, rear: true, id: "N" + (i + 1) }));
    var nx = M.north[i + 1];
    if (nx) {
      var hall = s[4] === "glassHall" || nx[4] === "glassHall", ret = s[4] === "niche" || nx[4] === "niche";
      edges.push(edgeOf([s[1], s[2]], [s[1], nx[2]], { type: hall ? "glass" : "stone", kind: hall ? "hallSide" : (ret ? "return" : "step"), top: LV.parapet, rear: true, id: "N" + (i + 1) + "|" + (i + 2) }));
    }
  });
  var lastN = M.north[M.north.length - 1];
  var eEast = edgeOf([W, lastN[2]], [W, EW], { type: "stone", kind: "east", top: LV.eastCornice, id: "east" }); edges.push(eEast);
  var eEastRet = edgeOf([W, EW], rNE, { type: "stone", kind: "eastRet", top: LV.eastCornice, id: "eastRet" }); edges.push(eEastRet);
  [[rNE, op[2]], [op[2], op[3]], [op[3], op[4]], [op[4], op[5]], [op[5], op[6]], [op[6], octFront]].forEach(function (p, k) { edges.push(edgeOf(p[0], p[1], { type: "oct", diag: k === 0 || k === 2 || k === 4, id: "oct" + k })); });
  edges.push(edgeOf(octFront, [fb.x1, D], { type: "front", id: "frontE" }));
  edges.push(edgeOf([fb.x0, D], [0, D], { type: "front", id: "frontW" }));
  edges.push(edgeOf([0, D], [0, WW], { type: "westGlass", id: "westGlass" }));
  var eWest = edgeOf([0, WW], [0, M.north[0][2]], { type: "stone", kind: "west", top: LV.parapet, id: "west" }); edges.push(eWest);

  // проёмы по рёбрам (s отсчитывается от точки a ребра)
  function sOn(e, x, z) { return (x - e.a[0]) * e.ux + (z - e.a[1]) * e.uz; }
  function opsFor(e) {
    var ops = [];
    // задние окна
    (M.rearWindows || []).forEach(function (w) {
      var sa = sOn(e, w.a[0], w.a[1]), sb = sOn(e, w.b[0], w.b[1]);
      var onLine = Math.abs((w.a[0] - e.a[0]) * e.nx + (w.a[1] - e.a[1]) * e.nz) < 0.05 && Math.abs((w.b[0] - e.a[0]) * e.nx + (w.b[1] - e.a[1]) * e.nz) < 0.05;
      if (!onLine || Math.min(sa, sb) < -0.01 || Math.max(sa, sb) > e.len + 0.01) return;
      var s0 = Math.min(sa, sb), s1 = Math.max(sa, sb);
      if (w.f1) ops.push({ s0: s0, s1: s1, y0: w.f1[0], y1: w.f1[1], cols: w.cols, trans: w.t1, fill: fillWindow, sill: true, name: "Окно 1-го этажа" });
      if (w.f2) ops.push({ s0: s0, s1: s1, y0: w.f2[0], y1: w.f2[1], cols: w.cols, trans: w.t2, fill: fillWindow, sill: true, name: "Окно 2-го этажа" });
    });
    // двери в боковых стенах ниш
    if (e.kind === "return") (M.nicheDoors || []).forEach(function (d) {
      if (Math.abs(e.a[0] - d.x) > 0.05) return;
      var sa = sOn(e, d.x, d.z0), sb = sOn(e, d.x, d.z1), s0 = Math.min(sa, sb), s1 = Math.max(sa, sb);
      ops.push({ s0: s0, s1: s1, y0: landing - 0.07, y1: 2.30, name: d.kind === "mesh" ? "Решётчатая дверь в нише" : "Дверь в глубине ниши", fill: function (ee, o) {
        var off = d.kind === "mesh" ? T / 2 - 0.08 : -T / 2 + 0.05;
        nm("Полотно двери"); boxE("f1", d.kind === "mesh" ? "meshDoor" : "mullion", ee, o.s0, o.s1, o.y0, o.y1, off, 0.05);
        if (d.kind === "recess") { nm("Левый откос"); boxE("f1", "white", ee, o.s0, o.s0 + 0.05, o.y0, o.y1, 0, T); nm("Правый откос"); boxE("f1", "white", ee, o.s1 - 0.05, o.s1, o.y0, o.y1, 0, T); nm("Верхний откос"); boxE("f1", "white", ee, o.s0, o.s1, o.y1 - 0.05, o.y1, 0, T); }
        else for (var q = 0; q < 3; q++) { nm("Поперечина решётки " + (q + 1)); boxE("f1", "steel", ee, o.s0 + 0.08, o.s1 - 0.08, 0.6 + q * 0.6, 0.63 + q * 0.6, off + 0.03, 0.02); }
      } });
    });
    // западный фасад: окна 2-го этажа и витрины
    if (e.kind === "west") {
      var Wd = M.west;
      Wd.windows.forEach(function (w) {
        var s0 = sOn(e, 0, w[1]), s1 = sOn(e, 0, w[0]), ww = s1 - s0;
        ops.push({ s0: s0, s1: s1, y0: Wd.winY[0], y1: Wd.winY[1], cols: 3, colPos: [0, 0.27, 0.77, 1], trans: [5.0, 6.45], depth: 0.25, fill: fillWindow, z0: w[0], z1: w[1], name: "Окно 2-го этажа" });
      });
      Wd.shops.forEach(function (sp, k) {
        var s0 = sOn(e, 0, sp[1]), s1 = sOn(e, 0, sp[0]), mid = (s0 + s1) / 2, dc = null;
        Wd.stairs.forEach(function (st) { var zc = (st[0] + st[1]) / 2; if (zc > sp[0] + 0.5 && zc < sp[1] - 0.5) dc = sOn(e, 0, zc); });   // лестница ведёт прямо к двери
        if (dc === null && k !== 5 && k !== 7) dc = mid;                                                     // k=5 — второе окно аптеки, k=7 — роллета
        ops.push({ s0: s0, s1: s1, y0: Wd.shopY[0], y1: Wd.shopY[1], glassTop: 2.65, fill: fillShop, door: dc === null ? null : [dc - 0.5, dc + 0.5], shutter: k === 7,
          name: k === 7 ? "Витрина с роллетой" : (dc === null ? "Витрина" : "Витрина с дверью") });
      });
    }
    // восточный фасад: проёмы между пилястрами и магазины
    if (e.kind === "east") {
      var Ed = M.east;
      Ed.bays.forEach(function (zc) {
        var s0 = sOn(e, W, zc - Ed.bayW / 2), s1 = sOn(e, W, zc + Ed.bayW / 2);
        ops.push({ s0: s0, s1: s1, y0: Ed.bayY[0], y1: Ed.bayY[1], cols: 3, colPos: [0, 0.27, 0.73, 1], trans: [5.0, 6.45], depth: 0.25, fill: fillWindow, zc: zc, name: "Окно 2-го этажа" });
      });
      Ed.shops.forEach(function (sp, k) {
        ops.push({ s0: sOn(e, W, sp[0]), s1: sOn(e, W, sp[1]), y0: Ed.shopY[0], y1: Ed.shopY[1], kind: Ed.kinds[k], fill: fillEast,
          name: { glassDoor: "Стеклянная дверь", window: "Окно 1-го этажа", pvcDoor: "Дверь ПВХ с окном", pvcWindow: "Окно ПВХ", shopDoor: "Вход в магазин" }[Ed.kinds[k]] || "Проём 1-го этажа",
          info: { src: "photo", note: "Тип проёма — по фото 1225–1227; точное место дверей и окон ещё уточняется." } });
      });
    }
    if (e.kind === "eastRet") ops.push({ s0: 0.45, s1: e.len, y0: 0, y1: 8.10, name: "Остекление угла у башни", fill: function (ee, o) { nm("Стекло"); byLevels(o.y0, o.y1, function (g, a, b) { boxE(g, "winGlass", ee, o.s0, o.s1, a, b, -0.1, 0.04); }); } });
    return ops;
  }

  // навесное остекление по линии
  function curtain(a, b, y0, y1, opts) {
    opts = opts || {};
    var e = edgeOf(a, b), len = e.len, off = opts.off || 0;
    nm("Стекло"); byLevels(y0, y1, function (g, ya, yb) { boxE(g, opts.mat || "glass", e, 0, len, ya, yb, off, 0.04); });
    var n = opts.cols || Math.max(1, Math.round(len / (opts.step || 1.25))), fr = opts.frame || "bronzeFrame";
    for (var j = 0; j <= n; j++) {
      var s = len * j / n, post = (j === 0 || j === n) ? (opts.post || 0.06) : 0.042, pm = (j === 0 || j === n) && opts.postMat ? opts.postMat : fr;
      nm(j === 0 || j === n ? "Крайняя стойка" : "Стойка " + j); byLevels(y0, y1, function (g, ya, yb) { boxE(g, pm, e, s - post / 2, s + post / 2, ya, yb, off, 0.12); });
    }
    (opts.transoms || []).concat([y0 + 0.04, y1 - 0.04]).forEach(function (h) { if (h > y0 - 0.01 && h < y1 + 0.01) { nm(h < y0 + 0.05 ? "Нижний ригель" : (h > y1 - 0.05 ? "Верхний ригель" : "Ригель на " + hy(h))); boxE(grpAt(h), fr, e, 0, len, h - 0.024, h + 0.024, off, 0.11); } });
    return e;
  }
  var HALL_T = [1.53, 3.10, 4.64, 6.17, 7.72];

  var REARNAME = { N1: "Стена N1 у западного угла", N2: "Угловой блок N2", N3: "Крыло N3", N4: "Западная стеклянная ниша", N5: "Стеклянный зал", N6: "Восточная стеклянная ниша", N7: "Крыло N7", N8: "Угловой блок N8", N9: "Стена N9 у восточного угла" };
  function edgeEl(e) {
    if (e.rear) {
      var ids = e.id.split("|"), base = REARNAME[ids[0]] || e.id;
      if (ids.length === 1) return ["С", base];
      return ["С", e.kind === "hallSide" ? "Боковое остекление зала, " + compass(e.nx, e.nz).replace(/ая$/, "ое") : (e.kind === "return" ? "Боковая стена ниши" : "Уступ стены") + " " + ids[0] + "–N" + ids[1]];
    }
    if (e.id === "east") return ["В", "Восточная стена"];
    if (e.id === "eastRet") return ["В", "Восточный угол у башни"];
    if (e.type === "oct") return ["Б", "Грань башни: " + compass(e.nx, e.nz) + ", стекло"];
    if (e.id === "frontE") return ["Ф", "Витраж за восточным портиком"];
    if (e.id === "frontW") return ["Ф", "Витраж за западным портиком"];
    if (e.id === "westGlass") return ["З", "Угловое остекление у фасада"];
    if (e.id === "west") return ["З", "Западная стена"];
    return ["У", e.id];
  }
  edges.forEach(function (e) {
    var a = e.a, b = e.b, len = e.len; if (len < 0.01) return;
    var ze = edgeEl(e); el(ze[0], ze[1], { src: "photo" }, function () { edgeBody(e, a, b, len); });
  });
  function edgeBody(e, a, b, len) {
    if (e.type === "stone") {
      var bandH = e.kind === "east" || e.kind === "eastRet" ? 1.2 : (LV.parapet - LV.roof + 0.01), yTop = e.top - bandH;
      var gnd = e.kind === "return" ? landing : -1.75;
      if (gnd < -0.15) {
        nm("Цоколь"); boxE("f1", "plinth", e, -T / 2, len + T / 2, gnd, e.rear ? -0.40 : -0.15, 0.03, T + 0.06);
        if (e.rear) { nm("Чёрная полоса над цоколем"); boxE("f1", "darkStep", e, -T / 2, len + T / 2, -0.40, -0.15, 0.05, T + 0.1); }
      }
      wallOpen(e, "stone", e.kind === "return" ? landing : -0.15, yTop, opsFor(e));
      // карниз-пояс: белые панели (сзади и с запада 1,46 м), восток — 1,2 м с золотой кромкой
      if (e.kind === "east" || e.kind === "eastRet") {
        nm("Белый карнизный пояс"); boxE("roof", "white", e, -0.45, len + 0.45, yTop, e.top - 0.15, 0.25, T + 0.5);
        nm("Золотая кромка карниза"); boxE("roof", "gold", e, -0.45, len + 0.45, e.top - 0.15, e.top, 0.25, T + 0.5);
      } else {
        nm("Белый карнизный пояс"); boxE("roof", "white", e, -0.43, len + 0.43, yTop, e.top, 0.12, T + 0.5);
        nm("Софит карниза"); boxE("roof", "soffit", e, -0.43, len + 0.43, yTop - 0.02, yTop, 0.24, 0.26);
      }
    } else if (e.type === "glass" && e.kind === "niche") {
      var nb = (M.nicheBacks || []).filter(function (q) { return Math.abs(q.z - a[1]) < 0.05; })[0] || { x0: a[0], x1: b[0], door: null };
      var y0 = landing, gt = LV.hallGlass;
      nm("Порог ниши"); boxE("f1", "darkStep", e, 0, len, y0, 0.0, 0, 0.3);
      var xs = [nb.x0], xEnd = nb.pier ? nb.pier[0] : nb.x1;
      if (nb.door && Math.abs(nb.door[0] - nb.x0) < 0.05) { xs.push(nb.door[1]); for (var k = 1; k <= 3; k++) xs.push(nb.door[1] + (xEnd - nb.door[1]) * k / 3); }
      else if (nb.door) { for (var k2 = 1; k2 <= 3; k2++) xs.push(nb.x0 + (nb.door[0] - nb.x0) * k2 / 3); xs.push(nb.door[1]); }
      nm("Стекло"); byLevels(0.0, gt, function (g, ya, yb) { boxE(g, "glass", e, 0, sOn(e, xEnd, a[1]), ya, yb, 0, 0.04); });
      xs.forEach(function (x, j) { var s = sOn(e, x, a[1]), hw = (j === 0 || j === xs.length - 1) ? 0.06 : 0.04; nm(j === 0 || j === xs.length - 1 ? "Крайняя стойка" : "Стойка " + j); byLevels(0, gt, function (g, ya, yb) { boxE(g, "bronzeFrame", e, s - hw, s + hw, ya, yb, 0, 0.12); }); });
      HALL_T.concat([gt - 0.04]).forEach(function (h) { nm(h > gt - 0.05 ? "Верхний ригель" : "Ригель на " + hy(h)); boxE(grpAt(h), "bronzeFrame", e, 0, sOn(e, xEnd, a[1]), h - 0.04, h + 0.04, 0, 0.11); });
      if (nb.pier) { nm("Каменный пилон"); byLevels(y0, gt, function (g, ya, yb) { boxE(g, "stone", e, sOn(e, nb.pier[0], a[1]), len + T / 2, ya, yb, 0, T); }); }
      if (nb.door) el("С", "Дверь в стеклянной нише", { src: "photo" }, function () {   // дверь: полотно 0,85 × 2,0 + фрамуга
        var ds0 = sOn(e, nb.door[0], a[1]) + 0.05, ds1 = sOn(e, nb.door[1], a[1]) - 0.05, east = nb.pier != null;
        nm("Полотно двери"); boxE("f1", east ? "meshDoor" : "bronzeFrame", e, ds0, ds1, 0, 2.05, 0.03, east ? 0.05 : 0.02);
        if (east) for (var gb = ds0 + 0.1, q = 1; gb < ds1 - 0.05; gb += 0.14, q++) { nm("Прут решётки " + q); boxE("f1", "bronzeFrame", e, gb - 0.015, gb + 0.015, 0, 2.0, 0.07, 0.03); }
        else { nm("Стекло двери"); boxE("f1", "glass", e, ds0 + 0.1, ds1 - 0.1, 0.75, 1.95, 0.05, 0.02); nm("Ручка двери"); boxE("f1", "steel", e, ds1 - 0.16, ds1 - 0.12, 0.9, 1.2, 0.09, 0.04); }
        nm("Перемычка над дверью"); boxE("f1", "bronzeFrame", e, ds0 - 0.05, ds1 + 0.05, 2.03, 2.1, 0.03, 0.12);
      });
      nm("Белая панель над нишей"); boxE("roof", "white", e, -0.1, len + 0.1, gt, LV.parapet, -0.2, 0.9);           // белая панель над нишей
      nm("Софит"); boxE("roof", "soffit", e, 0, len, gt - 0.02, gt, 0.15, 0.5);
    } else if (e.type === "glass") {                                             // стеклянный зал: фасад и бока
      var north = e.kind === "glassHall";
      nm("Порог"); boxE("f1", "darkStep", e, 0, len, -0.12, 0.0, 0, 0.35);
      curtain(a, b, 0.0, LV.hallGlass, { cols: north ? (M.glassHall.bays || 9) : Math.max(1, Math.round(len / 0.65)), transoms: HALL_T, post: 0.12, mat: "winGlass" });
      var gh0 = M.glassHall;
      nm("Белая панель над остеклением");
      if (north) { boxE("roof", "white", e, -0.38, len + 0.38, LV.hallGlass + 0.14, LV.glassHall, 0.0, 0.6); nm("Софит"); boxE("roof", "soffit", e, -0.38, len + 0.38, LV.hallGlass + 0.12, LV.hallGlass + 0.14, 0.15, 0.3); }
      else boxE("roof", "white", e, 0, len + 0.3, LV.hallGlass + 0.14, LV.glassHall, 0.0, 0.6);
      nm("Обвязка над стеклом"); byLevels(LV.hallGlass, LV.hallGlass + 0.14, function (g, ya, yb) { boxE(g, "bronzeFrame", e, 0, len, ya, yb, -0.05, 0.25); });
    } else if (e.type === "oct") {
      var nP = e.diag ? 3 : 2; if (e.id === "oct0") nP = 2; if (e.id === "oct5") nP = 1;
      curtain(a, b, 0, LV.octagonGlass, { cols: nP, transoms: [1.5, 3.0, 4.5, 6.0, 7.5, 9.0, 10.5], post: 0.14, postMat: "silver" });
      nm("Цоколь грани"); boxE("site", "beige", e, -0.05, len + 0.05, -1.75, -0.04, -0.05, 0.3);
      nm("Чёрная кромка"); boxE("site", "darkStep", e, -0.05, len + 0.05, -0.04, 0.04, 0.0, 0.36);
    } else if (e.type === "front") {
      // фасадное остекление за портиками: ровная сетка, шаг ≈ 0,87 м, ярусы ≈ 1,47 м, стекло до низа антаблемента (фото 1207/1209)
      nm("Цоколь"); seg("f1", "plinth", a[0], a[1], b[0], b[1], LV.ground - 0.85, 0, T + 0.1, T, 0);
      var gtop = LV.frontTop - 0.95;
      curtain(a, b, 0, gtop, { step: 0.87, transoms: [1.77, 3.24, 4.70, 6.17, 7.64] });
    } else if (e.type === "westGlass") {
      nm("Стекло"); byLevels(0, LV.frontTop - 0.95, function (g, ya, yb) { boxE(g, "glassLight", e, 0, len, ya, yb, 0, 0.03); });
      nm("Угловая стойка"); byLevels(LV.ground, LV.frontTop - 0.95, function (g, ya, yb) { boxE(g, "bronzeFrame", e, len - 0.18, len, ya, yb, 0, 0.2); });
      nm("Цоколь"); seg("f1", "plinth", a[0], a[1], b[0], b[1], LV.westGround - 0.75, 0, T + 0.1, 0, 0);
    }
  }

