    /* продолжение 12a (та же функция участка): общая земля, улицы, разметка, западная полоса, восточная терраса,
       граница, лестница и мощение главного входа, пристройка */
    // общественная земля одним контуром: проход со стороны рынка (запад),
    // тротуар вдоль ул. А. Яссавий (юг) и ул. Қайқубод (восток) до бордюра
    var ZW = 43.5; // тротуар к западу от прохода
    var pub = [[XW, ZH], [S.westX, ZH], S.swCorner]
      .concat(SOUTH)
      .concat([[S.eastX, -60]])
      .concat(S.curb)
      .concat([
        [-80, ZW],
        [XW, ZW]
      ]);
    el("У", "Тротуар и проход (общая земля)", SAT, function () {
      nm("Мощение тротуара");
      slab("site", "pave", pub, null, GB, PUB);
    });
    el("У", "Соседние участки (без деталей)", { note: "Условно, только чтобы показать уровень земли." }, function () {
      nm("Участок к западу от прохода");
      B("site", "curb", -80, XW, GB, LP - 0.03, -60, Zr0); // соседние участки к западу от прохода (без деталей)
      nm("Скат у соседнего участка");
      ramp("site", "curb", -80, XW, Zr0, ZH, LP - 0.03, PUB - 0.03, false);
      nm("Участок у тротуара");
      B("site", "curb", -80, XW, GB, PUB - 0.03, ZH, ZW);
    });
    // бордюр и проезжая часть: ул. Қайқубод (восток) и ул. А. Яссавий (юг), дорога расширяется к перекрёстку
    el("У", "Бордюр вдоль улиц", SAT, function () {
      for (var ci = 0; ci < S.curb.length - 1; ci++) {
        nm("Бордюр, отрезок " + (ci + 1));
        seg(
          "site",
          "curb",
          S.curb[ci][0],
          S.curb[ci][1],
          S.curb[ci + 1][0],
          S.curb[ci + 1][1],
          GB,
          PUB + 0.02,
          CW,
          0.08,
          CW / 2
        );
      }
    });
    el("У", "Проезжая часть ул. А. Яссавий и ул. Қайқубод", SAT, function () {
      nm("Асфальт");
      slab(
        "site",
        "asphalt",
        S.curb
          .slice()
          .reverse()
          .concat([
            [68, -60],
            [68, 70],
            [-80, 70]
          ]),
        null,
        GB,
        RD
      );
    });
    el("У", "Разметка ул. А. Яссавий", { note: "Условная разметка." }, function () {
      for (var xx = -78, q = 1; xx < 30; xx += 6, q++) {
        nm("Штрих " + q);
        B("site", "white", xx, xx + 3, RD, RD + 0.005, 60.4, 60.55);
      }
    });
    el("У", "Разметка ул. Қайқубод", { note: "Условная разметка." }, function () {
      for (var zz = -58, q = 1; zz < 22; zz += 6, q++) {
        nm("Штрих " + q);
        B("site", "white", 59.9, 60.05, RD, RD + 0.005, zz, zz + 3);
      }
    });
    el("У", "Тактильная полоса на тротуаре", { src: "photo", note: "Жёлтая полоса — по фото 1226." }, function () {
      nm("Жёлтая плитка");
      B("site", "tactile", S.eastX + 1.7, S.eastX + 2.0, PUB, PUB + 0.006, -40, 24);
    }); // жёлтая тактильная полоса — фото 1226
    // запад: полоса с террасой и лестницами
    el("З", "Мощёная полоса у западного фасада", SAT, function () {
      nm("Плитка");
      B("site", "pave", S.westX, -T / 2, GB, WG, ZH, 31.0);
    });
    // восток: мощёная терраса «зигзаг» (−0,85) до бортика
    var xe31 = xAtZ(31.0),
      eastPoly = [
        [W, ZP],
        [S.eastX, ZP]
      ]
        .concat(
          S.seCorner
            .filter(function (p) {
              return p[1] < 31.0;
            })
            .reverse()
        )
        .concat([
          [xe31, 31.0],
          [W, 31.0]
        ]);
    // бортик террасы: вдоль восточной границы и по скруглённому углу
    var eb = [[S.eastX, ZP]].concat(S.seCorner.slice().reverse());
    el(
      "В",
      "Терраса «зигзаг» у восточного фасада",
      { src: "photo", note: "Отметка −0,85 — по фото; контур — по спутнику, ±1 м." },
      function () {
        nm("Плитка «зигзаг»");
        // отверстие под приямок спуска в подвал (11-east-facade.js)
        var EC = M.east.cellar,
          ha = W + 0.02,
          hb = EC.x1 + 0.15,
          hc = EC.z0 - 0.15,
          hd = EC.z1 + 0.15;
        slab(
          "site",
          "paveZig",
          eastPoly,
          [
            [
              [ha, hc],
              [hb, hc],
              [hb, hd],
              [ha, hd]
            ]
          ],
          GB,
          ET
        );
        for (var ei = 0; ei < eb.length - 1; ei++) {
          nm("Бортик террасы, отрезок " + (ei + 1));
          seg("site", "curb", eb[ei][0], eb[ei][1], eb[ei + 1][0], eb[ei + 1][1], GB, ET + 0.02, CW, 0.06, -CW / 2);
        }
      }
    );
    tree(41.3, -4.5, ET, 4.0, 1.5);
    tree(50.7, -5.2, PUB, 4.6, 1.5);
    tree(50.7, -1.2, PUB, 4.2, 1.3); // деревья у бордюра ул. Қайқубод — спутник
    tree(12.5, 47.0, PUB, 9.5, 2.9);
    tree(24.5, 43.6, PUB, 8.5, 2.3);
    tree(31.3, 43.0, PUB, 8.5, 2.4); // деревья на тротуаре ул. А. Яссавий — спутник
    // линия границы участка (слой «Граница») — только если включена в данных (site.boundaryLine)
    // запад и север границы могут отличаться от края мощения (site.boundary — в закрытой части)
    var BW = S.boundary ? S.boundary.west : S.westX,
      BN = S.boundary ? S.boundary.north : ZP;
    var OWNP = [
      [BW, BN],
      [S.eastX, BN]
    ]
      .concat(S.seCorner.slice().reverse())
      .concat(S.south.slice().reverse())
      .concat([[BW, S.swCorner[1]]]);
    function yOwn(x, z, i) {
      if (x <= BW + 0.01) return z < ZH ? yNW(z) : PUB;
      if (i === 0) return x < 0 ? yNW(BN) : yNE(x);
      return x >= 36 && z < 31.0 ? ET : G;
    }
    if (S.boundaryLine)
      el(
        "У",
        "Граница участка",
        {
          src: S.boundary ? "approx" : "photo",
          note: S.boundaryNote || "Замер по спутниковому снимку, точность около 1 м."
        },
        function () {
          OWNP.forEach(function (a, i) {
            var b = OWNP[(i + 1) % OWNP.length],
              n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.0));
            part(
              "Сторона " +
                (i + 1) +
                " · " +
                Math.hypot(b[0] - a[0], b[1] - a[1])
                  .toFixed(1)
                  .replace(".", ",") +
                " м"
            );
            for (var j = 0; j < n; j++) {
              var p0 = [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n],
                p1 = [a[0] + ((b[0] - a[0]) * (j + 1)) / n, a[1] + ((b[1] - a[1]) * (j + 1)) / n];
              var lvl = yOwn((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, i);
              seg("plot", "plot", p0[0], p0[1], p1[0], p1[1], lvl, lvl + 0.04, 0.16, 0.02, 0);
            }
            endPart();
          });
        }
      );
    // фасад: площадка и лестница главного входа (6 подступенков × 0,15, две белые полосы), щёки, платформа справа;
    // площадка — fb.landing от стеклянной стенки входа (план 2004 г.), ширина — по фото
    var x0 = fb.stairs.x0,
      x1 = fb.stairs.x1,
      nS = 6,
      h = (0 - G) / nS,
      zs = fb.z + fb.out + fb.landing,
      run = 0.34;
    el(
      "Ф",
      "Лестница главного входа",
      {
        src: "photo",
        note:
          "6 подъёмов по ≈ 0,15 м, две белые полосы — по фото. Площадка ≈ 0,9 м от стеклянной стенки входа " +
          "(у дверей с нишей ≈ 1,3 м) — план 2004 г., владелец 08.12.2026."
      },
      function () {
        nm("Верхняя площадка");
        B("site", "plinth", x0, x1, GB, 0, D, zs);
        for (var k = 1; k < nS; k++) {
          nm("Ступень " + (nS - k));
          B("site", "darkStep", x0, x1, GB, -h * k, zs, zs + run * k);
          [x0 + (x1 - x0) / 3, x0 + (2 * (x1 - x0)) / 3].forEach(function (xm, i) {
            nm((i ? "Правая" : "Левая") + " белая полоса, ступень " + (nS - k));
            B("site", "white", xm - 0.125, xm + 0.125, -h * k, -h * k + 0.005, zs + run * (k - 1), zs + run * k);
          });
        }
      }
    );
    var zc0 = M.columns.z + 0.475,
      zc1 = zs + run * (nS - 1),
      an = M.annex,
      cx1 = M.columns.xs[3] + 0.5; // щёки: от постамента колонны до низа лестницы, одинаковые слева и справа
    [
      [an.x1, x0],
      [x1, cx1]
    ].forEach(function (c, i) {
      el("Ф", i ? "Восточная щека лестницы входа" : "Западная щека лестницы входа", { src: "photo" }, function () {
        nm("Бежевая щека");
        B("site", "beige", c[0], c[1], GB, 0.0, zc0, zc1);
        nm("Чёрная кромка");
        B("site", "darkStep", c[0] - 0.02, c[1] + 0.02, 0.0, 0.06, zc0, zc1 + 0.02);
      });
    });
    // мощение перед фасадом: красная брусчатка с серыми полосами,
    // светлая плитка по оси входа — старые фото 06/07 и спутник
    var frontPoly = [
      [0, D],
      [W, D],
      [W, 31.0],
      [xe31, 31.0]
    ]
      .concat(
        S.seCorner
          .filter(function (p) {
            return p[1] >= 31.0;
          })
          .reverse()
      )
      .concat(S.south.slice().reverse())
      .concat([S.swCorner, [S.westX, 31.0], [0, 31.0]]);
    var px0 = S.path[0],
      px1 = S.path[1];
    el(
      "У",
      "Мощение перед фасадом",
      {
        src: "photo",
        note: "Красная брусчатка с серыми полосами и светлая плитка по оси входа — по старым фото 06/07 и спутнику."
      },
      function () {
        nm("Красная брусчатка");
        slab("site", "paveRed", frontPoly, null, GB, G);
        nm("Светлая плитка по оси входа");
        slab(
          "site",
          "tile",
          [
            [px0, zs],
            [px1, zs],
            [px1, zSouth(px1)],
            [px0, zSouth(px0)]
          ],
          null,
          G,
          G + 0.006
        );
        for (var bi = 0; bi < SOUTH.length - 2; bi++) {
          nm("Серая полоса вдоль границы, отрезок " + (bi + 1));
          seg(
            "site",
            "tile",
            SOUTH[bi][0],
            SOUTH[bi][1],
            SOUTH[bi + 1][0],
            SOUTH[bi + 1][1],
            G,
            G + 0.005,
            0.4,
            0.1,
            0.2
          );
        } // серая полоса вдоль границы
        for (var xs2 = S.westX + 3.2, q = 0; xs2 < 40; xs2 += 4.5) {
          if (xs2 > px0 - 0.4 && xs2 < px1 + 0.4) continue;
          nm("Серая поперечная полоса " + ++q);
          B("site", "tile", xs2 - 0.15, xs2 + 0.15, G, G + 0.004, 31.0, zSouth(xs2) - 0.45);
        }
        [
          [S.westX + 0.9, px0],
          [px1, 40.4]
        ].forEach(function (r, i) {
          nm((i ? "Восточная" : "Западная") + " продольная полоса");
          B("site", "tile", r[0], r[1], G, G + 0.004, 35.6, 35.9);
        });
      }
    );
    el("Ф", "Мраморные плиты у лестницы входа", { src: "photo", note: "По фото 1214." }, function () {
      nm("Плиты справа от лестницы");
      // светлые мраморные плиты справа от лестницы (фото 1214)
      B("site", "marble", cx1, M.atm.x1 + 1.3, G, G + 0.012, D, 35.6);
      nm("Полоса перед нижней ступенью");
      B("site", "marble", an.x1, cx1, G, G + 0.012, zc1, zc1 + 1.15); // и полосой 1,15 м перед нижней ступенью
    });
    // пристройка (после 2009 г.): тёмный металл и тёмное стекло от входа
    // до юго-западного угла, за угол не заворачивает (владелец, 20.11.2026)
    el(
      "Ф",
      "Пристройка у юго-западного угла",
      {
        src: "photo",
        note: "Построена после 2009 г.; тёмный металл и тёмное стекло, за угол не заворачивает (владелец, 20.11.2026)."
      },
      function () {
        nm("Корпус пристройки");
        B("site", "annex", an.x0, an.x1, G, an.top, an.z0, an.z1);
        nm("Тёмное стекло");
        B("site", "winGlass", an.x0 + 0.3, an.x1 - 0.3, G + 0.15, an.top - 0.35, an.z1, an.z1 + 0.03);
        for (
          var ax = an.x0 + 0.3, q = 1;
          ax <= an.x1 - 0.29;
          ax += (an.x1 - an.x0 - 0.6) / Math.round((an.x1 - an.x0 - 0.6) / 1.45), q++
        ) {
          nm("Стойка " + q);
          B("site", "bronzeFrame", ax - 0.03, ax + 0.03, G + 0.15, an.top - 0.35, an.z1 + 0.01, an.z1 + 0.06);
        }
        nm("Верхняя обвязка");
        B("site", "bronzeFrame", an.x0 - 0.05, an.x1 + 0.05, an.top - 0.08, an.top, an.z0, an.z1 + 0.06);
      }
    );
