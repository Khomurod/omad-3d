  /* продолжение 05a: навесные стёкла, элементы стен по рёбрам контура */
  function curtain(a, b, y0, y1, opts) {
    opts = opts || {};
    var e = edgeOf(a, b),
      len = e.len,
      off = opts.off || 0;
    nm("Стекло");
    byLevels(y0, y1, function (g, ya, yb) {
      boxE(g, opts.mat || "glass", e, 0, len, ya, yb, off, 0.04);
    });
    var n = opts.cols || Math.max(1, Math.round(len / (opts.step || 1.25))),
      fr = opts.frame || "bronzeFrame";
    for (var j = 0; j <= n; j++) {
      var s = (len * j) / n,
        post = j === 0 || j === n ? opts.post || 0.06 : 0.042,
        pm = (j === 0 || j === n) && opts.postMat ? opts.postMat : fr;
      nm(j === 0 || j === n ? "Крайняя стойка" : "Стойка " + j);
      byLevels(y0, y1, function (g, ya, yb) {
        boxE(g, pm, e, s - post / 2, s + post / 2, ya, yb, off, 0.12);
      });
    }
    (opts.transoms || []).concat([y0 + 0.04, y1 - 0.04]).forEach(function (h) {
      if (h > y0 - 0.01 && h < y1 + 0.01) {
        nm(h < y0 + 0.05 ? "Нижний ригель" : h > y1 - 0.05 ? "Верхний ригель" : "Ригель на " + hy(h));
        boxE(grpAt(h), fr, e, 0, len, h - 0.024, h + 0.024, off, 0.11);
      }
    });
    return e;
  }
  var HALL_T = [1.53, 3.1, 4.64, 6.17, 7.72];

  var REARNAME = {
    N1: "Стена N1 у западного угла",
    N2: "Угловой блок N2",
    N3: "Крыло N3",
    N4: "Западная стеклянная ниша",
    N5: "Стеклянный зал",
    N6: "Восточная стеклянная ниша",
    N7: "Крыло N7",
    N8: "Угловой блок N8",
    N9: "Стена N9 у восточного угла"
  };
  function edgeEl(e) {
    if (e.rear) {
      var ids = e.id.split("|"),
        base = REARNAME[ids[0]] || e.id;
      if (ids.length === 1) return ["С", base];
      return [
        "С",
        e.kind === "hallSide"
          ? "Боковое остекление зала, " + compass(e.nx, e.nz).replace(/ая$/, "ое")
          : (e.kind === "return" ? "Боковая стена ниши" : "Уступ стены") + " " + ids[0] + "–N" + ids[1]
      ];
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
    var a = e.a,
      b = e.b,
      len = e.len;
    if (len < 0.01) return;
    var ze = edgeEl(e);
    el(ze[0], ze[1], { src: "photo" }, function () {
      edgeBody(e, a, b, len);
    });
  });
  function edgeBody(e, a, b, len) {
    if (e.type === "stone") {
      var bandH = e.kind === "east" || e.kind === "eastRet" ? 1.2 : LV.parapet - LV.roof + 0.01,
        yTop = e.top - bandH;
      var gnd = e.kind === "return" ? landing : -1.75;
      if (gnd < -0.15) {
        nm("Цоколь");
        boxE("f1", "plinth", e, -T / 2, len + T / 2, gnd, e.rear ? -0.4 : -0.15, 0.03, T + 0.06);
        if (e.rear) {
          nm("Чёрная полоса над цоколем");
          boxE("f1", "darkStep", e, -T / 2, len + T / 2, -0.4, -0.15, 0.05, T + 0.1);
        }
      }
      wallOpen(e, "stone", e.kind === "return" ? landing : -0.15, yTop, opsFor(e));
      // карниз-пояс: белые панели (сзади и с запада 1,46 м), восток — 1,2 м с золотой кромкой
      if (e.kind === "east" || e.kind === "eastRet") {
        nm("Белый карнизный пояс");
        boxE("roof", "white", e, -0.45, len + 0.45, yTop, e.top - 0.15, 0.25, T + 0.5);
        nm("Золотая кромка карниза");
        boxE("roof", "gold", e, -0.45, len + 0.45, e.top - 0.15, e.top, 0.25, T + 0.5);
      } else {
        nm("Белый карнизный пояс");
        boxE("roof", "white", e, -0.43, len + 0.43, yTop, e.top, 0.12, T + 0.5);
        nm("Софит карниза");
        boxE("roof", "soffit", e, -0.43, len + 0.43, yTop - 0.02, yTop, 0.24, 0.26);
      }
    } else if (e.type === "glass" && e.kind === "niche") {
      var nb = (M.nicheBacks || []).filter(function (q) {
        return Math.abs(q.z - a[1]) < 0.05;
      })[0] || { x0: a[0], x1: b[0], door: null };
      var y0 = landing,
        gt = LV.hallGlass;
      nm("Порог ниши");
      boxE("f1", "darkStep", e, 0, len, y0, 0.0, 0, 0.3);
      var xs = [nb.x0],
        xEnd = nb.pier ? nb.pier[0] : nb.x1;
      if (nb.door && Math.abs(nb.door[0] - nb.x0) < 0.05) {
        xs.push(nb.door[1]);
        for (var k = 1; k <= 3; k++) xs.push(nb.door[1] + ((xEnd - nb.door[1]) * k) / 3);
      } else if (nb.door) {
        for (var k2 = 1; k2 <= 3; k2++) xs.push(nb.x0 + ((nb.door[0] - nb.x0) * k2) / 3);
        xs.push(nb.door[1]);
      }
      nm("Стекло");
      byLevels(0.0, gt, function (g, ya, yb) {
        boxE(g, "glass", e, 0, sOn(e, xEnd, a[1]), ya, yb, 0, 0.04);
      });
      xs.forEach(function (x, j) {
        var s = sOn(e, x, a[1]),
          hw = j === 0 || j === xs.length - 1 ? 0.06 : 0.04;
        nm(j === 0 || j === xs.length - 1 ? "Крайняя стойка" : "Стойка " + j);
        byLevels(0, gt, function (g, ya, yb) {
          boxE(g, "bronzeFrame", e, s - hw, s + hw, ya, yb, 0, 0.12);
        });
      });
      HALL_T.concat([gt - 0.04]).forEach(function (h) {
        nm(h > gt - 0.05 ? "Верхний ригель" : "Ригель на " + hy(h));
        boxE(grpAt(h), "bronzeFrame", e, 0, sOn(e, xEnd, a[1]), h - 0.04, h + 0.04, 0, 0.11);
      });
      if (nb.pier) {
        nm("Каменный пилон");
        byLevels(y0, gt, function (g, ya, yb) {
          boxE(g, "stone", e, sOn(e, nb.pier[0], a[1]), len + T / 2, ya, yb, 0, T);
        });
      }
      if (nb.door)
        el("С", "Дверь в стеклянной нише", { src: "photo" }, function () {
          // дверь: полотно 0,85 × 2,0 + фрамуга
          var ds0 = sOn(e, nb.door[0], a[1]) + 0.05,
            ds1 = sOn(e, nb.door[1], a[1]) - 0.05,
            east = nb.pier != null;
          nm("Полотно двери");
          boxE("f1", east ? "meshDoor" : "bronzeFrame", e, ds0, ds1, 0, 2.05, 0.03, east ? 0.05 : 0.02);
          if (east)
            for (var gb = ds0 + 0.1, q = 1; gb < ds1 - 0.05; gb += 0.14, q++) {
              nm("Прут решётки " + q);
              boxE("f1", "bronzeFrame", e, gb - 0.015, gb + 0.015, 0, 2.0, 0.07, 0.03);
            }
          else {
            nm("Стекло двери");
            boxE("f1", "glass", e, ds0 + 0.1, ds1 - 0.1, 0.75, 1.95, 0.05, 0.02);
            nm("Ручка двери");
            boxE("f1", "steel", e, ds1 - 0.16, ds1 - 0.12, 0.9, 1.2, 0.09, 0.04);
          }
          nm("Перемычка над дверью");
          boxE("f1", "bronzeFrame", e, ds0 - 0.05, ds1 + 0.05, 2.03, 2.1, 0.03, 0.12);
        });
      nm("Белая панель над нишей");
      boxE("roof", "white", e, -0.1, len + 0.1, gt, LV.parapet, -0.2, 0.9); // белая панель над нишей
      nm("Софит");
      boxE("roof", "soffit", e, 0, len, gt - 0.02, gt, 0.15, 0.5);
    } else if (e.type === "glass") {
      // стеклянный зал: фасад и бока
      var north = e.kind === "glassHall";
      nm("Порог");
      boxE("f1", "darkStep", e, 0, len, -0.12, 0.0, 0, 0.35);
      curtain(a, b, 0.0, LV.hallGlass, {
        cols: north ? M.glassHall.bays || 9 : Math.max(1, Math.round(len / 0.65)),
        transoms: HALL_T,
        post: 0.12,
        mat: "winGlass"
      });
      var gh0 = M.glassHall;
      nm("Белая панель над остеклением");
      if (north) {
        boxE("roof", "white", e, -0.38, len + 0.38, LV.hallGlass + 0.14, LV.glassHall, 0.0, 0.6);
        nm("Софит");
        boxE("roof", "soffit", e, -0.38, len + 0.38, LV.hallGlass + 0.12, LV.hallGlass + 0.14, 0.15, 0.3);
      } else boxE("roof", "white", e, 0, len + 0.3, LV.hallGlass + 0.14, LV.glassHall, 0.0, 0.6);
      nm("Обвязка над стеклом");
      byLevels(LV.hallGlass, LV.hallGlass + 0.14, function (g, ya, yb) {
        boxE(g, "bronzeFrame", e, 0, len, ya, yb, -0.05, 0.25);
      });
    } else if (e.type === "oct") {
      var nP = e.diag ? 3 : 2;
      if (e.id === "oct0") nP = 2;
      if (e.id === "oct5") nP = 1;
      curtain(a, b, 0, LV.octagonGlass, {
        cols: nP,
        transoms: [1.5, 3.0, 4.5, 6.0, 7.5, 9.0, 10.5],
        post: 0.14,
        postMat: "silver"
      });
      nm("Цоколь грани");
      boxE("site", "beige", e, -0.05, len + 0.05, -1.75, -0.04, -0.05, 0.3);
      nm("Чёрная кромка");
      boxE("site", "darkStep", e, -0.05, len + 0.05, -0.04, 0.04, 0.0, 0.36);
    } else if (e.type === "front") {
      // фасадное остекление за портиками: ровная сетка, шаг ≈ 0,87 м,
      // ярусы ≈ 1,47 м, стекло до низа антаблемента (фото 1207/1209)
      nm("Цоколь");
      seg("f1", "plinth", a[0], a[1], b[0], b[1], LV.ground - 0.85, 0, T + 0.1, T, 0);
      var gtop = LV.frontTop - 0.95;
      curtain(a, b, 0, gtop, { step: 0.87, transoms: [1.77, 3.24, 4.7, 6.17, 7.64] });
    } else if (e.type === "westGlass") {
      nm("Стекло");
      byLevels(0, LV.frontTop - 0.95, function (g, ya, yb) {
        boxE(g, "glassLight", e, 0, len, ya, yb, 0, 0.03);
      });
      nm("Угловая стойка");
      byLevels(LV.ground, LV.frontTop - 0.95, function (g, ya, yb) {
        boxE(g, "bronzeFrame", e, len - 0.18, len, ya, yb, 0, 0.2);
      });
      nm("Цоколь");
      seg("f1", "plinth", a[0], a[1], b[0], b[1], LV.westGround - 0.75, 0, T + 0.1, 0, 0);
    }
  }
