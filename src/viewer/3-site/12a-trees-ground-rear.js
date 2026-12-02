  /* ---------------- территория ---------------- */
  // эльдарская сосна: форма — неровные тёмные «облака» хвои, построенные по высоте с фото H;
  // size = { h, w } — размер в модели: h — от земли до макушки, w — ширина кроны (наибольшая по x или z), м.
  // Форма сжимается к size от оси ствола; ползунки в карточке сосны (15-sizes.js) меняют те же h и w.
  function pine(x, z, y0, H, size) {
    var cx = x - OX,
      cz = z - OZ,
      n = 14,
      crown = [],
      bb = new THREE.Box3();
    var trunk = new THREE.CylinderGeometry(0.12, 0.3, H * 0.7, 8);
    trunk.translate(cx, y0 + H * 0.35, cz);
    for (var i = 0; i < n; i++) {
      var f = i / (n - 1),
        y = y0 + H * (0.32 + 0.62 * f),
        r = (1 - f * 0.75) * H * 0.26 + 0.6;
      var a = i * 2.39996 + x,
        d = (1 - f) * H * 0.1 * (0.6 + 0.4 * Math.abs(Math.sin(i * 12.9898 + z)));
      var g = new THREE.IcosahedronGeometry(r, 0);
      g.scale(1, 0.5 + 0.15 * Math.abs(Math.sin(i * 4.1 + x)), 1);
      g.translate(cx + d * Math.cos(a), y, cz + d * Math.sin(a));
      g.computeBoundingBox();
      bb.union(g.boundingBox);
      crown.push(g);
    }
    var h1 = bb.max.y - y0,
      w1 = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z);
    var sh = size ? size.h / h1 : 1,
      sw = size ? size.w / w1 : 1;
    function fit(g) {
      g.translate(-cx, -y0, -cz);
      g.scale(sw, sh, sw);
      g.translate(cx, y0, cz);
      return g;
    }
    var e = el(
      "У",
      "Эльдарская сосна",
      {
        src: "photo",
        note:
          "Место — по спутниковому снимку. Размер условный: по фото высота ≈ " +
          String(H).replace(".", ",") +
          " м" +
          (size ? ", в модели сосна уменьшена по просьбе владельца (30.11.2026)." : ".")
      },
      function () {
        nm("Ствол");
        put("trees", "trunk", fit(trunk));
        part("Хвоя (крона)");
        crown.forEach(function (g) {
          put("trees", "pine", fit(g));
        });
        endPart();
      }
    );
    e.resize = { kind: "pine", ax: cx, ay: y0, az: cz, h: h1 * sh, w: w1 * sw };
    e.resize.h0 = e.resize.h;
    e.resize.w0 = e.resize.w;
  }
  var nShrub = 0,
    atmEl = null;
  function shrub(x, z, y0, H) {
    var g = new THREE.IcosahedronGeometry(H * 0.7, 0);
    g.scale(1, 0.75, 1);
    g.translate(x - OX, y0 + H * 0.45, z - OZ);
    nm("Куст " + ++nShrub);
    put("trees", "shrub", g);
  }
  function tree(x, z, y0, H, R, info) {
    el(
      "У",
      H > 5 ? "Дерево" : "Молодое дерево",
      info || { src: "photo", note: "Место и размер — по спутниковому снимку, ±1 м." },
      function () {
        nm("Ствол");
        cyl("trees", "trunk", x, z, y0, y0 + H * 0.45, (0.22 * R) / 3, (0.15 * R) / 3, 8);
        var c = new THREE.IcosahedronGeometry(R, 1);
        c.scale(1, (H * 0.6) / (2 * R), 1);
        c.translate(x - OX, y0 + H * 0.68, z - OZ);
        nm("Крона");
        put("trees", "tree", c);
      }
    );
  }
  (function () {
    var G = LV.ground,
      WG = LV.westGround,
      ET = LV.eastTerrace,
      ZH = -3.1;
    // Участок: замер 20.11.2026 по спутниковому снимку Google (src/data: site), точность ≈ ±1 м
    var S = M.site,
      XW = S.westPassage,
      ZP = S.northZ;
    var PUB = -1.0,
      RD = -1.15,
      CW = 0.18; // тротуар, проезжая часть, бордюр
    var SOUTH = S.south.concat(S.seCorner); // южный край мощения с запада на восток и вверх по скруглённому углу
    function zSouth(x) {
      // z южного края мощения при данном x
      if (x < S.south[0][0])
        return (
          S.swCorner[1] + ((x - S.swCorner[0]) * (S.south[0][1] - S.swCorner[1])) / (S.south[0][0] - S.swCorner[0])
        );
      for (var i = 0; i < SOUTH.length - 1; i++)
        if (x <= SOUTH[i + 1][0])
          return SOUTH[i][1] + ((x - SOUTH[i][0]) * (SOUTH[i + 1][1] - SOUTH[i][1])) / (SOUTH[i + 1][0] - SOUTH[i][0]);
      return SOUTH[SOUTH.length - 1][1];
    }
    function xAtZ(z) {
      // x скруглённого угла на данной z
      for (var i = S.south.length - 1; i < SOUTH.length - 1; i++) {
        var a = SOUTH[i],
          b = SOUTH[i + 1];
        if ((z - a[1]) * (z - b[1]) <= 0) return a[0] + ((z - a[1]) * (b[0] - a[0])) / (b[1] - a[1]);
      }
      return S.eastX;
    }
    var g = new THREE.PlaneGeometry(600, 600);
    g.rotateX(-Math.PI / 2);
    g.translate(0, LP - 0.06, 0);
    el("У", "Земля вокруг (фон)", { note: "Условная плоскость под моделью.", pick: false }, function () {
      nm("Земля");
      put("site", "earth", g);
    });
    // пологий скат: верх идёт линейно от yA (у x0 или z0) к yB (у x1 или z1), низ — GB
    function ramp(group, mat, x0, x1, z0, z1, yA, yB, alongX) {
      var rg = new THREE.BoxGeometry(x1 - x0, 1, z1 - z0),
        p = rg.attributes.position;
      for (var i = 0; i < p.count; i++) {
        var lx = p.getX(i) + (x1 - x0) / 2,
          lz = p.getZ(i) + (z1 - z0) / 2,
          f = alongX ? lx / (x1 - x0) : lz / (z1 - z0);
        p.setY(i, p.getY(i) > 0 ? yA + (yB - yA) * f : GB);
        p.setX(i, x0 + lx - OX);
        p.setZ(i, z0 + lz - OZ);
      }
      rg.deleteAttribute("normal");
      rg.computeVertexNormals();
      put(group, mat, rg);
    }
    // северо-запад: проход у рынка (−1,0) плавно спускается к задней дорожке (−1,65) на 8 м — фото 1243
    var Zr0 = ZH - 8.0,
      RX0 = 29.5;
    function yNW(z) {
      return z <= Zr0 ? LP : z >= ZH ? PUB : LP + ((z - Zr0) / (ZH - Zr0)) * (PUB - LP);
    }
    // северо-восток: «зигзаг» (−0,85) заворачивает за угол и пологим скатом сходит к задней дорожке — фото 1225
    function yNE(x) {
      return x <= RX0 ? LP : x >= W ? ET : LP + ((x - RX0) / (W - RX0)) * (ET - LP);
    }
    // сзади: терраса −1,15, дорожка −1,65 до живой изгороди на границе, дальше газон, гравий, фонарь, деревья
    var SAT = { src: "photo", note: "Место и размер — по спутниковому снимку, ±1 м." };
    el("У", "Задняя терраса", { src: "photo", note: "Отметка −1,15 — по фото." }, function () {
      nm("Плитка террасы");
      B("site", "pave", 0, W, GB, LT, ZH, 3.0);
    });
    el("У", "Задняя дорожка", { src: "photo", note: "Отметка −1,65 — по фото." }, function () {
      nm("Плитка дорожки");
      B("site", "pave", 0, RX0, GB, LP, ZP, ZH);
    });
    el("У", "Скат «зигзаг» к задней дорожке", { src: "photo", note: "По фото 1225." }, function () {
      nm("Плитка «зигзаг»");
      ramp("site", "paveZig", RX0, W, ZP, ZH, LP, ET, true);
    });
    el("У", "Ступень с задней террасы на «зигзаг»", { src: "photo" }, function () {
      nm("Ступень");
      B("site", "pave", W - 0.35, W, GB, LT + 0.15, ZH, 1.2);
    }); // ступень с задней террасы на «зигзаг»
    el("У", "Газон за зданием", SAT, function () {
      nm("Газон");
      B("site", "lawn", 0, 37.0, GB, LP - 0.01, -60, ZP);
    });
    el("У", "Газон у прохода", SAT, function () {
      nm("Газон");
      B("site", "lawn", S.westX, 0, GB, LP - 0.01, -60, Zr0);
    });
    el("У", "Газон у ул. Қайқубод", SAT, function () {
      nm("Газон на скате");
      ramp("site", "lawn", 37.0, S.eastX, -60, ZP, LP - 0.01, PUB - 0.01, true);
    }); // газон поднимается к тротуару ул. Қайқубод
    el("У", "Проход со стороны рынка", { src: "photo", note: "Плавный спуск на 8 м — по фото 1243." }, function () {
      nm("Плитка прохода");
      B("site", "pave", XW, S.westX, GB, LP, -60, Zr0);
      nm("Скат прохода");
      ramp("site", "pave", XW, 0, Zr0, ZH, LP, PUB, false);
      nm("Бортик ската");
      ramp("site", "curb", -0.12, 0.08, Zr0, ZH, LP + 0.06, PUB + 0.06, false); // бортик ската
    });
    el("У", "Живая изгородь у прохода", SAT, function () {
      nm("Изгородь");
      B("site", "hedge", 0.1, 0.7, LP, PUB + 0.9, ZP - 0.35, ZH - 0.15);
    }); // изгородь отделяет проход от задней дорожки
    el("У", "Гравийная площадка", SAT, function () {
      nm("Гравий");
      B("site", "gravel", 14, 20, GB, LP - 0.005, -18, ZP);
    });
    [
      [3.6, 11.4],
      [14.7, 20.55],
      [23.3, W - 0.4]
    ].forEach(function (hx) {
      el("У", "Низкая изгородь с кустами у задней дорожки", SAT, function () {
        nShrub = 0;
        nm("Изгородь");
        B("site", "hedge", hx[0], hx[1], LP, 0.05, ZH - 0.15, ZH);
        for (var x = hx[0] + 0.5; x < hx[1] - 0.3; x += 1.6 + Math.abs(Math.sin(x * 7.1)) * 1.2)
          shrub(x, ZH - 0.55, yNE(x), 0.5 + Math.abs(Math.sin(x * 3.3)) * 0.35);
      });
    });
    [
      [0.4, 13.4, LP + 0.9],
      [20.6, 22.4, LP + 0.9],
      [31.0, 44.6, ET + 0.9]
    ].forEach(function (hx) {
      el("У", "Живая изгородь по северной границе", SAT, function () {
        nm("Изгородь");
        B("site", "hedge", hx[0], hx[1], LP, hx[2], ZP - 0.35, ZP + 0.1);
      });
    }); // изгородь по северной границе — спутник
    [
      [11.4, 14.7],
      [20.55, 23.3]
    ].forEach(function (sx) {
      el("У", "Широкие ступени к задней дорожке", { src: "photo" }, function () {
        // 3 широкие ступени из плитки вниз к дорожке
        var hh = (LT - LP) / 3;
        for (var r = 1; r < 3; r++) {
          nm("Ступень " + r);
          B("site", "pave", sx[0] - 0.6, sx[1] + 0.6, GB, LT - hh * r, ZH - 0.9 * r, ZH);
        }
      });
    });
    el("У", "Ограждение задней террасы", { src: "photo" }, function () {
      nm("Поручень");
      B("site", "rail", 0.05, 3.55, LT + 1.05, LT + 1.1, ZH + 0.05, ZH + 0.1);
      for (var xr = 0.1, q = 1; xr < 3.6; xr += 1.15, q++) {
        nm("Стойка " + q);
        B("site", "rail", xr, xr + 0.05, LT, LT + 1.1, ZH + 0.05, ZH + 0.1);
      }
    });
    el("У", "Фонарь у задней дорожки", SAT, function () {
      nm("Столб");
      cyl("site", "steel", 14.6, -18, LP, LP + 6.5, 0.07, 0.05, 8);
      nm("Кронштейн");
      B("site", "steel", 14.6, 16.1, LP + 6.4, LP + 6.46, -18.03, -17.97);
      nm("Корпус светильника");
      B("site", "darkStep", 15.6, 16.4, LP + 6.35, LP + 6.42, -18.2, -17.8);
      nm("Стекло светильника");
      B("site", "winGlass", 14.2, 15.0, LP + 6.6, LP + 6.63, -18.4, -17.6);
    });
    tree(32.0, -5.2, yNE(32.0), 9.5, 3.8);
    tree(27.6, -7.4, LP, 9.0, 4.0);
    [
      [6, -11],
      [10, -15],
      [24.5, -13],
      [29.5, -16.5]
    ].forEach(function (p) {
      tree(p[0], p[1], LP, 2.6, 0.8);
    });
    // кондиционеры и водостоки сзади
    el(
      "С",
      "Кондиционер на 2-м этаже",
      { src: "photo", note: "Наружный блок — по фото; марка не проверена." },
      function () {
        nm("Наружный блок");
        B("f2", "ac", 0.05, 0.85, 6.6, 7.1, M.north[0][2] - T / 2 - 0.3, M.north[0][2] - T / 2 - 0.02);
      }
    );
    el(
      "С",
      "Кондиционер на 1-м этаже",
      { src: "photo", note: "Наружный блок — по фото; марка не проверена." },
      function () {
        nm("Наружный блок");
        B("f1", "ac", 35.9, 36.9, 0.55, 1.05, M.north[8][2] - T / 2 - 0.3, M.north[8][2] - T / 2 - 0.02);
      }
    );
    [
      [36.9, M.north[8][2]],
      [32.45, M.north[7][2]]
    ].forEach(function (p) {
      el("С", "Водосточная труба", { src: "photo" }, function () {
        nm("Труба, 1-й этаж");
        cyl("f1", "ac", p[0], p[1] - T / 2 - 0.08, LT, LV.floor2, 0.055, 0.055, 8);
        nm("Труба, 2-й этаж");
        cyl("f2", "ac", p[0], p[1] - T / 2 - 0.08, LV.floor2, LV.roof, 0.055, 0.055, 8);
      });
    });
