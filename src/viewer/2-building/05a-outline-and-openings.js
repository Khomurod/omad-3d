  /* ---------------- outline ---------------- */
  var op = octPts(),
    fb = M.frontBay;
  // главный вход: прямая стенка со скошенными углами (bayTop — выше ниши), внизу стекло на fb.niche глубже (bayLow)
  var zBay = fb.z + fb.out,
    zNiche = zBay - fb.niche,
    kNiche = (zNiche - fb.z) / fb.out; // какая доля скоса остаётся у ниши
  var bayTop = [
    [fb.x1, D],
    [fb.x1 - fb.cham, zBay],
    [fb.x0 + fb.cham, zBay],
    [fb.x0, D]
  ];
  var bayLow = [
    [fb.x1, D],
    [fb.x1 - fb.cham * kNiche, zNiche],
    [fb.x0 + fb.cham * kNiche, zNiche],
    [fb.x0, D]
  ];
  var northPts = [];
  M.north.forEach(function (s) {
    northPts.push([s[0], s[2]], [s[1], s[2]]);
  });
  var EW = M.eastWallEnd,
    WW = M.westWallEnd;
  var rNE = [op[1][0] + ((EW - op[1][1]) * (op[2][0] - op[1][0])) / (op[2][1] - op[1][1]), EW]; // точка на грани С-В
  // башня выступает за стекло фасада меньше своего скоса (с 1.20 — на 1,1 м по плану 2004 г.):
  // тогда юго-западная грань сама пересекает линию фасада, а западная грань целиком внутри здания
  var octClip = op[6][1] < D - 0.01;
  var octFront = octClip
    ? [op[5][0] + ((op[6][0] - op[5][0]) * (op[5][1] - D)) / (op[5][1] - op[6][1]), D]
    : [op[6][0], D];
  var octOut = [rNE, op[2], op[3], op[4], op[5]].concat(octClip ? [] : [op[6]]).concat([octFront]);
  var southWithBay = [[W, EW]]
    .concat(octOut)
    .concat(bayLow)
    .concat([[0, D]]);
  var southNoBay = [[W, EW]].concat(octOut).concat([[0, D]]);
  var OUTLINE = northPts.concat(southWithBay);
  var OUTLINE2 = northPts.concat(southNoBay);

  /* ---------------- edges ---------------- */
  var edges = [];
  var landing = -0.08; // пол ниш у задних дверей
  M.north.forEach(function (s, i) {
    edges.push(
      edgeOf([s[0], s[2]], [s[1], s[2]], { type: s[3], kind: s[4], top: LV.parapet, rear: true, id: "N" + (i + 1) })
    );
    var nx = M.north[i + 1];
    if (nx) {
      var hall = s[4] === "glassHall" || nx[4] === "glassHall",
        ret = s[4] === "niche" || nx[4] === "niche";
      edges.push(
        edgeOf([s[1], s[2]], [s[1], nx[2]], {
          type: hall ? "glass" : "stone",
          kind: hall ? "hallSide" : ret ? "return" : "step",
          top: LV.parapet,
          rear: true,
          id: "N" + (i + 1) + "|" + (i + 2)
        })
      );
    }
  });
  var lastN = M.north[M.north.length - 1];
  var eEast = edgeOf([W, lastN[2]], [W, EW], { type: "stone", kind: "east", top: LV.eastCornice, id: "east" });
  edges.push(eEast);
  var eEastRet = edgeOf([W, EW], rNE, { type: "stone", kind: "eastRet", top: LV.eastCornice, id: "eastRet" });
  edges.push(eEastRet);
  octOut.slice(1).forEach(function (q, k) {
    edges.push(edgeOf(octOut[k], q, { type: "oct", diag: k === 0 || k === 2 || k === 4, id: "oct" + k }));
  });
  edges.push(edgeOf(octFront, [fb.x1, D], { type: "front", id: "frontE" }));
  edges.push(edgeOf([fb.x0, D], [0, D], { type: "front", id: "frontW" }));
  edges.push(edgeOf([0, D], [0, WW], { type: "westGlass", id: "westGlass" }));
  var eWest = edgeOf([0, WW], [0, M.north[0][2]], { type: "stone", kind: "west", top: LV.parapet, id: "west" });
  edges.push(eWest);

  // проёмы по рёбрам (s отсчитывается от точки a ребра)
  function sOn(e, x, z) {
    return (x - e.a[0]) * e.ux + (z - e.a[1]) * e.uz;
  }
  function opsFor(e) {
    var ops = [];
    // задние окна
    (M.rearWindows || []).forEach(function (w) {
      var sa = sOn(e, w.a[0], w.a[1]),
        sb = sOn(e, w.b[0], w.b[1]);
      var onLine =
        Math.abs((w.a[0] - e.a[0]) * e.nx + (w.a[1] - e.a[1]) * e.nz) < 0.05 &&
        Math.abs((w.b[0] - e.a[0]) * e.nx + (w.b[1] - e.a[1]) * e.nz) < 0.05;
      if (!onLine || Math.min(sa, sb) < -0.01 || Math.max(sa, sb) > e.len + 0.01) return;
      var s0 = Math.min(sa, sb),
        s1 = Math.max(sa, sb);
      if (w.f1)
        ops.push({
          s0: s0,
          s1: s1,
          y0: w.f1[0],
          y1: w.f1[1],
          cols: w.cols,
          trans: w.t1,
          fill: fillWindow,
          sill: true,
          name: "Окно 1-го этажа"
        });
      if (w.f2)
        ops.push({
          s0: s0,
          s1: s1,
          y0: w.f2[0],
          y1: w.f2[1],
          cols: w.cols,
          trans: w.t2,
          fill: fillWindow,
          sill: true,
          name: "Окно 2-го этажа"
        });
    });
    // двери в боковых стенах ниш
    if (e.kind === "return")
      (M.nicheDoors || []).forEach(function (d) {
        if (Math.abs(e.a[0] - d.x) > 0.05) return;
        var sa = sOn(e, d.x, d.z0),
          sb = sOn(e, d.x, d.z1),
          s0 = Math.min(sa, sb),
          s1 = Math.max(sa, sb);
        ops.push({
          s0: s0,
          s1: s1,
          y0: landing - 0.07,
          y1: 2.3,
          name: d.kind === "mesh" ? "Решётчатая дверь в нише" : "Дверь в глубине ниши",
          fill: function (ee, o) {
            var off = d.kind === "mesh" ? T / 2 - 0.08 : -T / 2 + 0.05;
            nm("Полотно двери");
            boxE("f1", d.kind === "mesh" ? "meshDoor" : "mullion", ee, o.s0, o.s1, o.y0, o.y1, off, 0.05);
            if (d.kind === "recess") {
              nm("Левый откос");
              boxE("f1", "white", ee, o.s0, o.s0 + 0.05, o.y0, o.y1, 0, T);
              nm("Правый откос");
              boxE("f1", "white", ee, o.s1 - 0.05, o.s1, o.y0, o.y1, 0, T);
              nm("Верхний откос");
              boxE("f1", "white", ee, o.s0, o.s1, o.y1 - 0.05, o.y1, 0, T);
            } else
              for (var q = 0; q < 3; q++) {
                nm("Поперечина решётки " + (q + 1));
                boxE("f1", "steel", ee, o.s0 + 0.08, o.s1 - 0.08, 0.6 + q * 0.6, 0.63 + q * 0.6, off + 0.03, 0.02);
              }
          }
        });
      });
    // западный фасад: окна 2-го этажа и витрины
    if (e.kind === "west") {
      var Wd = M.west;
      Wd.windows.forEach(function (w) {
        var s0 = sOn(e, 0, w[1]),
          s1 = sOn(e, 0, w[0]),
          ww = s1 - s0;
        ops.push({
          s0: s0,
          s1: s1,
          y0: Wd.winY[0],
          y1: Wd.winY[1],
          cols: 3,
          colPos: [0, 0.27, 0.77, 1],
          trans: [5.0, 6.45],
          depth: 0.25,
          fill: fillWindow,
          z0: w[0],
          z1: w[1],
          name: "Окно 2-го этажа"
        });
      });
      Wd.shops.forEach(function (sp, k) {
        var s0 = sOn(e, 0, sp[1]),
          s1 = sOn(e, 0, sp[0]),
          mid = (s0 + s1) / 2,
          dc = null;
        Wd.stairs.forEach(function (st) {
          var zc = (st[0] + st[1]) / 2;
          if (zc > sp[0] + 0.5 && zc < sp[1] - 0.5) dc = sOn(e, 0, zc);
        }); // лестница ведёт прямо к двери
        if (dc === null && k !== 5 && k !== 7) dc = mid; // k=5 — второе окно аптеки, k=7 — роллета
        ops.push({
          s0: s0,
          s1: s1,
          y0: Wd.shopY[0],
          y1: Wd.shopY[1],
          glassTop: 2.65,
          fill: fillShop,
          door: dc === null ? null : [dc - 0.5, dc + 0.5],
          shutter: k === 7,
          name: k === 7 ? "Витрина с роллетой" : dc === null ? "Витрина" : "Витрина с дверью"
        });
      });
    }
    // восточный фасад: проёмы между пилястрами и магазины
    if (e.kind === "east") {
      var Ed = M.east;
      Ed.bays.forEach(function (zc) {
        var s0 = sOn(e, W, zc - Ed.bayW / 2),
          s1 = sOn(e, W, zc + Ed.bayW / 2);
        ops.push({
          s0: s0,
          s1: s1,
          y0: Ed.bayY[0],
          y1: Ed.bayY[1],
          cols: 3,
          colPos: [0, 0.27, 0.73, 1],
          trans: [5.0, 6.45],
          depth: 0.25,
          fill: fillWindow,
          zc: zc,
          name: "Окно 2-го этажа"
        });
      });
      Ed.shops.forEach(function (sp, k) {
        ops.push({
          s0: sOn(e, W, sp[0]),
          s1: sOn(e, W, sp[1]),
          y0: Ed.shopY[0],
          y1: Ed.shopY[1],
          kind: Ed.kinds[k],
          fill: fillEast,
          name:
            {
              glassDoor: "Стеклянная дверь",
              window: "Окно 1-го этажа",
              pvcDoor: "Дверь ПВХ с окном",
              pvcWindow: "Окно ПВХ",
              shopDoor: "Вход в магазин"
            }[Ed.kinds[k]] || "Проём 1-го этажа",
          info: {
            src: "photo",
            note: "Место, ширина и тип — по фото 1289/1290 (03.12.2026, прямо) и словам владельца 01.12.2026."
          }
        });
      });
    }
    if (e.kind === "eastRet")
      ops.push({
        s0: 0.45,
        s1: e.len,
        y0: 0,
        y1: 8.1,
        name: "Остекление угла у башни",
        fill: function (ee, o) {
          nm("Стекло");
          byLevels(o.y0, o.y1, function (g, a, b) {
            boxE(g, "winGlass", ee, o.s0, o.s1, a, b, -0.1, 0.04);
          });
        }
      });
    return ops;
  }

  // навесное остекление по линии
