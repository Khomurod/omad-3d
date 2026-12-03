  /* ---------------- восточный фасад: вывесочный пояс, площадка, лестницы, спуск в подвал ----------------
     По фото 1289/1290 (03.12.2026, прямо с ул. Қайқубод), 1225–1227 (19.11, с угла) и словам владельца 01.12.
     Площадка вдоль фасада прерывается у окна В-005: там приямок со спуском в подвал. Три лестницы:
     северная у двери В-002 (белый мрамор, бока — чёрная плитка), средняя у В-007 и В-010 (белый мрамор,
     пандус с чёрными перилами, южный край веером), южная у В-022 и В-026 (коричневый камень). */
  (function () {
    var Ed = M.east,
      ET = LV.eastTerrace,
      L = Ed.landing,
      C = Ed.cellar,
      X0 = W + T / 2; // наружная грань восточной стены
    var PH = { src: "photo", note: "По фото 1289/1290 (03.12.2026) и 1225–1227." };
    // труба между двумя точками [x, y, z] (поручни)
    function pipe(mat, a, b, r) {
      var va = new THREE.Vector3(a[0] - OX, a[1], a[2] - OZ),
        vb = new THREE.Vector3(b[0] - OX, b[1], b[2] - OZ),
        d = vb.clone().sub(va),
        g = new THREE.CylinderGeometry(r, r, d.length(), 8);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
      g.translate((va.x + vb.x) / 2, (va.y + vb.y) / 2, (va.z + vb.z) / 2);
      put("site", mat, g);
    }
    el("В", "Вывесочный пояс над 1-м этажом", PH, function () {
      nm("Белая панель пояса");
      boxE("f1", "white", eEast, -0.3, eEast.len + 0.1, Ed.band[0], Ed.band[1] - 0.12, 0.25, 0.2);
      nm("Золотая кромка пояса");
      boxE("f2", "gold", eEast, -0.3, eEast.len + 0.1, Ed.band[1] - 0.12, Ed.band[1], 0.27, 0.24);
    });
    // гранитная облицовка 1-го этажа: простенки между проёмами (у углов — до самого угла) и полоса над проёмами
    var sh = Ed.shops,
      cz0 = M.north[M.north.length - 1][2],
      cz1 = M.eastWallEnd,
      cx1 = X0 + 0.05;
    el("В", "Облицовка 1-го этажа красным гранитом", PH, function () {
      nm("Гранитная полоса над проёмами");
      B("f1", "redGranite", X0, cx1, Ed.shopY[1], Ed.band[0], cz0, cz1);
      nm("Гранитный простенок 1");
      B("f1", "redGranite", X0, cx1, -0.02, Ed.shopY[1], cz0, sh[0][0]);
      sh.forEach(function (sp, k) {
        nm("Гранитный простенок " + (k + 2));
        B("f1", "redGranite", X0, cx1, -0.02, Ed.shopY[1], sp[1], k < sh.length - 1 ? sh[k + 1][0] : cz1);
      });
    });
    // площадка: северная часть (у В-002) и основная (от приямка до башни); торцы у приямка
    el("В", "Площадка вдоль восточного фасада", PH, function () {
      [
        [L.z0, C.z0, "северная"],
        [C.z1, L.z1, "основная"]
      ].forEach(function (p) {
        nm("Основание площадки, " + p[2] + " часть");
        B("site", "plinth", X0, L.x1, -1.75, -0.06, p[0], p[1]);
        nm("Белая плитка площадки, " + p[2] + " часть");
        B("site", "marble", X0, L.x1 + 0.03, -0.06, 0.0, p[0], p[1]);
      });
      nm("Чёрная плитка, северный торец");
      B("site", "blackStone", X0, L.x1 + 0.03, ET, -0.02, L.z0 - 0.02, L.z0);
      nm("Чёрная плитка, торец у приямка");
      B("site", "blackStone", X0, L.x1 + 0.03, ET, -0.02, C.z0, C.z0 + 0.02);
      nm("Каменный торец у приямка");
      B("site", "rubble", X0, L.x1 + 0.03, ET, -0.02, C.z1 - 0.02, C.z1);
      Ed.front.forEach(function (f, i) {
        nm("Каменная стенка " + (i + 1));
        B("site", "rubble", L.x1, L.x1 + 0.06, -1.75, -0.06, f[0], f[1]);
      });
    });
    var nR = 5,
      h = (0 - ET) / nR,
      tr = 0.3;
    // ступени от края площадки вниз к террасе; flare — насколько каждая следующая ступень длиннее к югу
    function steps(st, z0, z1, flare) {
      for (var r = 1; r < nR; r++) {
        var xa = L.x1 + tr * (r - 1),
          xb = L.x1 + tr * r,
          yt = -h * r,
          rn = nR - r,
          zb = z1 + (flare || 0) * r;
        nm("Тело ступени " + rn);
        B("site", st.body, L.x1, xb, -1.75, yt - 0.02, z0, zb);
        nm("Проступь " + rn);
        B("site", st.tread, xa, xb + 0.02, yt - 0.03, yt, z0 + 0.03, zb - 0.03);
        nm("Подступенок " + rn);
        B("site", st.riser, xb, xb + 0.02, yt - h, yt, z0 + 0.03, zb - 0.03);
      }
      nm("Верхний подступенок");
      B("site", st.riser, L.x1, L.x1 + 0.02, -h, 0, z0 + 0.03, z1 - 0.03);
    }
    var xFoot = L.x1 + tr * (nR - 1); // низ лестниц и пандуса
    Ed.stairs.forEach(function (st) {
      el("В", st.name + " лестница на площадку", PH, function () {
        if (!st.ramp) return steps(st, st.z0, st.z1, st.flare);
        steps(st, st.z0, st.ramp[0]);
        steps(st, st.ramp[1], st.z1, st.flare);
      });
      if (st.ramp)
        el("В", "Пандус с перилами", PH, function () {
          var R = st.ramp,
            s = new THREE.Shape();
          [
            [L.x1, 0],
            [xFoot, ET],
            [xFoot, -1.75],
            [L.x1, -1.75]
          ].forEach(function (p, i) {
            s[i ? "lineTo" : "moveTo"](p[0] - OX, p[1]);
          });
          var g = new THREE.ExtrudeGeometry(s, { depth: R[1] - R[0], bevelEnabled: false });
          g.translate(0, 0, R[0] - OZ);
          nm("Пандус");
          put("site", "marble", g);
          // чёрные перила с северной стороны пандуса (фото 1289)
          var zr = R[0] + 0.05;
          nm("Верхняя стойка");
          cyl("site", "mullion", L.x1 + 0.08, zr, 0, 0.95, 0.022, 0.022, 6);
          nm("Нижняя стойка");
          cyl("site", "mullion", xFoot - 0.08, zr, ET, ET + 0.95, 0.022, 0.022, 6);
          nm("Поручень");
          pipe("mullion", [L.x1 + 0.08, 0.92, zr], [xFoot - 0.08, ET + 0.92, zr], 0.024);
        });
      if (st.flare)
        el("В", "Красный поручень у южного края средней лестницы", PH, function () {
          nm("Поручень");
          var zEnd = st.z1 + st.flare * (nR - 1) - 0.1;
          pipe("redRail", [L.x1 + 0.05, 0.25, st.z1 + 0.05], [xFoot - 0.1, ET + 0.4, zEnd], 0.03);
        });
    });
    // спуск в подвал: приямок (стенки — серый камень, как на фото 1289), ступени вдоль фасада вниз с севера на юг,
    // внизу дверь в стене (направление ступеней и дверь — условно)
    el(
      "В",
      "Спуск в подвал",
      {
        src: "approx",
        note:
          "Место и размер приямка — по фото 1289/1290 (под баннером MEBEL), ±0,5 м. Ступени и дверь внутри " +
          "на фото не видны: направление спуска и место двери условные."
      },
      function () {
        var yb = LV.basement,
          n = C.n,
          rh = (ET - yb) / n,
          wt = 0.15;
        nm("Пол приямка");
        B("site", "base", X0, C.x1, yb - 0.1, yb, C.z0, C.z1);
        nm("Стенка приямка у стены здания");
        B("site", "base", X0, X0 + 0.02, yb, -0.02, C.z0, C.z1);
        nm("Северная стенка приямка");
        B("site", "rubble", X0, C.x1 + wt, yb - 0.1, ET, C.z0 - wt, C.z0);
        nm("Южная стенка приямка");
        B("site", "rubble", X0, C.x1 + wt, yb - 0.1, ET, C.z1, C.z1 + wt);
        nm("Стенка приямка у улицы");
        B("site", "rubble", C.x1, C.x1 + wt, yb - 0.1, ET + 0.05, C.z0 - wt, C.z1 + wt);
        for (var k = 1; k < n; k++) {
          var za = C.z0 + C.tread * (k - 1);
          nm("Ступень " + k);
          B("site", "plinth", C.xs, C.x1, yb, ET - rh * k, za, za + C.tread);
        }
        nm("Дверь в подвал");
        B("site", "meshDoor", X0 + 0.02, X0 + 0.06, yb, yb + 2.05, C.door[0], C.door[1]);
        // перила вдоль улицы; у северного конца проход к верхней ступени
        var xr = C.x1 + wt / 2,
          zs = C.z0 + 0.9,
          top = ET + 1.0,
          nP = Math.max(2, Math.round((C.z1 - zs) / 1.2) + 1);
        for (var i = 0; i < nP; i++) {
          nm("Стойка перил " + (i + 1));
          cyl("site", "rail", xr, zs + ((C.z1 + wt / 2 - zs) * i) / (nP - 1), ET + 0.05, top, 0.025, 0.025, 6);
        }
        nm("Поручень");
        pipe("rail", [xr, top, zs], [xr, top, C.z1 + wt / 2], 0.025);
        nm("Средняя перекладина");
        pipe("rail", [xr, ET + 0.5, zs], [xr, ET + 0.5, C.z1 + wt / 2], 0.015);
      }
    );
    Ed.ac.forEach(function (a) {
      el(
        "В",
        a[2] === "f2" ? "Кондиционер на 2-м этаже" : "Кондиционер на 1-м этаже",
        { src: "photo", note: "Наружный блок — по фото 1289; марка не проверена." },
        function () {
          nm("Наружный блок");
          B(a[2], "ac", X0 + 0.02, X0 + 0.3, a[1] - 0.55, a[1], a[0] - 0.42, a[0] + 0.42);
        }
      );
    });
    el("В", "Водосточная труба", { src: "photo" }, function () {
      nm("Труба, 1-й этаж");
      cyl("f1", "ac", X0 + 0.08, 1.75, -1.75, LV.floor2, 0.06, 0.06, 8);
      nm("Труба, 2-й этаж");
      cyl("f2", "ac", X0 + 0.08, 1.75, LV.floor2, LV.roof, 0.06, 0.06, 8);
    });
  })();
