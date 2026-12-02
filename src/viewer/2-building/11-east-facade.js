  /* ---------------- восточный фасад: вывесочный пояс, площадка, лестницы (фото 1225–1227) ---------------- */
  (function () {
    var Ed = M.east,
      ET = LV.eastTerrace,
      L = Ed.landing;
    var PH = { src: "photo", note: "По фото 1225–1227." };
    el("В", "Вывесочный пояс над 1-м этажом", PH, function () {
      nm("Белая панель пояса");
      boxE("f1", "white", eEast, -0.3, eEast.len + 0.1, Ed.band[0], Ed.band[1] - 0.12, 0.25, 0.2);
      nm("Золотая кромка пояса");
      boxE("f2", "gold", eEast, -0.3, eEast.len + 0.1, Ed.band[1] - 0.12, Ed.band[1], 0.27, 0.24);
    });
    // гранитная облицовка 1-го этажа: простенки между проёмами и перемычка под вывесочным поясом
    var sh = Ed.shops,
      cz0 = sh[0][0] - 0.35,
      cz1 = sh[sh.length - 1][1] + 0.3,
      cx0 = W + T / 2,
      cx1 = W + T / 2 + 0.05;
    el("В", "Облицовка 1-го этажа красным гранитом", PH, function () {
      nm("Гранитная полоса над проёмами");
      B("f1", "redGranite", cx0, cx1, Ed.shopY[1], Ed.band[0], cz0, cz1);
      nm("Гранитный простенок 1");
      B("f1", "redGranite", cx0, cx1, -0.02, Ed.shopY[1], cz0, sh[0][0]);
      sh.forEach(function (sp, k) {
        nm("Гранитный простенок " + (k + 2));
        B("f1", "redGranite", cx0, cx1, -0.02, Ed.shopY[1], sp[1], k < sh.length - 1 ? sh[k + 1][0] : cz1);
      });
    });
    // площадка вдоль фасада: белая плитка сверху, спереди
    // — чёрная плитка у северной лестницы и бутовая стенка между лестницами
    el("В", "Площадка вдоль восточного фасада", PH, function () {
      nm("Основание площадки");
      B("site", "plinth", W + T / 2, L.x1, -1.75, -0.06, L.z0, L.z1);
      nm("Белая плитка площадки");
      B("site", "marble", W + T / 2, L.x1 + 0.03, -0.06, 0.0, L.z0, L.z1);
      Ed.front.forEach(function (f, i) {
        nm((f[2] === "rubble" ? "Бутовая стенка" : "Облицовка торца") + " " + (i + 1));
        B("site", f[2], L.x1, L.x1 + 0.06, -1.75, -0.06, f[0], f[1]);
      });
    });
    var nR = 5,
      h = (0 - ET) / nR,
      tr = 0.3;
    Ed.stairs.forEach(function (st, si) {
      el("В", ["Северная", "Средняя", "Южная"][si] + " лестница на площадку", PH, function () {
        var body = si === 0 ? "blackStone" : si === 1 ? "marble" : "plinth",
          tread = si === 2 ? "plinth" : "marble";
        for (var r = 1; r < nR; r++) {
          var xa = L.x1 + tr * (r - 1),
            xb = L.x1 + tr * r,
            yt = -h * r,
            rn = nR - r;
          nm("Тело ступени " + rn);
          B("site", body, L.x1, xb, -1.75, yt - 0.02, st[0], st[1]);
          nm("Проступь " + rn);
          B("site", tread, xa, xb + 0.02, yt - 0.03, yt, st[0] + 0.03, st[1] - 0.03); // проступь
          nm("Подступенок " + rn);
          B("site", tread, xb, xb + 0.02, yt - h, yt, st[0] + 0.03, st[1] - 0.03); // подступенок
        }
        nm("Верхний подступенок");
        B("site", tread, L.x1, L.x1 + 0.02, -h, 0, st[0] + 0.03, st[1] - 0.03);
      });
    });
    // чёрные перила у средней лестницы, с южной стороны (фото 1225)
    el("В", "Перила средней лестницы", { src: "photo", note: "По фото 1225." }, function () {
      var zr = Ed.stairs[1][1] - 0.09,
        xe = L.x1 + tr * (nR - 1);
      [L.x1 + 0.05, xe - 0.05].forEach(function (x, i) {
        nm(i ? "Нижняя стойка" : "Верхняя стойка");
        cyl("site", "mullion", x, zr, i ? ET : 0, (i ? ET : 0) + 0.9, 0.02, 0.02, 6);
      });
      var gq = new THREE.CylinderGeometry(0.022, 0.022, Math.hypot(xe - L.x1 - 0.1, ET), 6);
      gq.rotateZ(Math.atan2(-(xe - L.x1 - 0.1), ET));
      gq.translate((L.x1 + xe) / 2 - OX, 0.9 + ET / 2, zr - OZ);
      nm("Поручень");
      put("site", "mullion", gq);
    });
    [
      [9.0, 7.6],
      [14.2, 7.6],
      [20.6, 7.65]
    ].forEach(function (a) {
      el(
        "В",
        "Кондиционер на 2-м этаже",
        { src: "photo", note: "Наружный блок — по фото; марка не проверена." },
        function () {
          nm("Наружный блок");
          B("f2", "ac", W + T / 2 + 0.02, W + T / 2 + 0.3, a[1] - 0.55, a[1], a[0], a[0] + 0.8);
        }
      );
    });
    el("В", "Водосточная труба", { src: "photo" }, function () {
      nm("Труба, 1-й этаж");
      cyl("f1", "ac", W + T / 2 + 0.08, 1.75, -1.75, LV.floor2, 0.06, 0.06, 8);
      nm("Труба, 2-й этаж");
      cyl("f2", "ac", W + T / 2 + 0.08, 1.75, LV.floor2, LV.roof, 0.06, 0.06, 8);
    });
  })();
