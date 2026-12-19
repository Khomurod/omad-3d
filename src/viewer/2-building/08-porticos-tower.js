  /* ---------------- антаблементы и колонны портиков (фото 1207, 1209, 1211) ---------------- */
  (function () {
    var ft = LV.frontTop,
      eb = ft - 0.95,
      zb = 29.25,
      ze = 30.1; // выступ карниза ≈ 0,6 м от стекла (фото 1207/1209)
    // внутренняя кромка кольца арки на уровне верха карниза
    var rIn = Math.sqrt(Math.pow(vR + 0.12, 2) - Math.pow(ft - LV.portalHub, 2));
    [
      [-0.25, vcx - rIn],
      [vcx + rIn, oct.x0]
    ].forEach(function (r, i) {
      el(
        "Ф",
        i ? "Антаблемент восточного портика" : "Антаблемент западного портика",
        { src: "photo", note: "Выступ карниза ≈ 0,6 м от стекла — по фото 1207/1209." },
        function () {
          nm("Белый фриз");
          B("roof", "white", r[0], r[1], eb, ft - 0.15, zb, ze);
          nm("Верхний пояс карниза");
          B("roof", "white", r[0], r[1], ft - 0.15, ft, zb, ze - 0.15);
          nm("Золотая кромка карниза");
          B("roof", "gold", r[0], r[1], ft - 0.15, ft, ze - 0.15, ze + 0.03);
        }
      );
    });
    function column(x, z) {
      el(
        "Ф",
        "Колонна портика",
        {
          src: "photo",
          note: "Колонна с лотосовой базой и капителью — по фото 1207, 1209, 1211; диаметр ствола ≈ 0,6 м."
        },
        function () {
          nm("Гранитный постамент");
          B("f1", "granite", x - 0.475, x + 0.475, LV.ground, 0.2, z - 0.475, z + 0.475);
          nm("База колонны");
          cyl("f1", "cream", x, z, 0.2, 0.95, 0.45, 0.33, 24);
          nm("Нижний барабан");
          cyl("f1", "cream", x, z, 0.95, 1.95, 0.35, 0.3, 24);
          for (var k = 0; k < 8; k++) {
            var a = (k / 8) * Math.PI * 2,
              gp = new THREE.ConeGeometry(0.11, 0.9, 4);
            gp.translate(0, 0.45, 0);
            gp.rotateZ(-0.12);
            gp.translate(0.31, 0, 0);
            gp.rotateY(a);
            gp.translate(x - OX, 1.0, z - OZ);
            nm("Золотой лепесток базы " + (k + 1));
            put("f1", "gold", gp);
          }
          hold("Ствол колонны", function () {
            cyl("f1", "column", x, z, 1.95, LV.floor2, 0.3, 0.285, 24);
            cyl("f2", "column", x, z, LV.floor2, LV.roof, 0.285, 0.235, 24);
          });
          var c0 = ft - 1.8,
            c1 = ft - 0.95;
          nm("Чаша капители");
          cyl("roof", "cream", x, z, c0, c1 - 0.12, 0.235, 0.36, 24);
          for (var ring = 0; ring < 2; ring++)
            for (var k2 = 0; k2 < 8; k2++) {
              var a2 = ((k2 + ring * 0.5) / 8) * Math.PI * 2,
                lf = new THREE.ConeGeometry(0.1, 0.36, 4);
              lf.scale(1, 1, 0.45);
              lf.translate(0, 0.18, 0);
              lf.rotateZ(-0.38);
              lf.translate(0.24 + ring * 0.06, 0, 0);
              lf.rotateY(a2);
              lf.translate(x - OX, c0 + 0.03 + ring * 0.26, z - OZ);
              nm("Лист капители " + (ring ? "верхнего" : "нижнего") + " ряда " + (k2 + 1));
              put("roof", "cream", lf);
            }
          for (var v = 0; v < 4; v++) {
            var a3 = Math.PI / 4 + (v * Math.PI) / 2,
              vg = new THREE.SphereGeometry(0.075, 8, 6);
            vg.translate(x + 0.38 * Math.cos(a3) - OX, c1 - 0.2, z + 0.38 * Math.sin(a3) - OZ);
            nm("Волюта " + (v + 1));
            put("roof", "cream", vg);
          }
          nm("Плита над капителью (абака)");
          B("roof", "white", x - 0.46, x + 0.46, c1 - 0.12, c1, z - 0.46, z + 0.46);
        }
      );
    }
    M.columns.xs.forEach(function (x) {
      column(x, M.columns.z);
    });
    (M.bayColumns ? M.bayColumns.pts : []).forEach(function (p) {
      column(p[0], p[1]);
    });
  })();

  /* ---------------- восьмигранная башня: стекло над кровлей, карниз, три арки (фото 1209–1212, 1225) ----------------
   */
  (function () {
    var top = LV.octagonTop,
      g0 = LV.octagonGlass;
    el(
      "Б",
      "Венец башни",
      { src: "photo", note: "Белый фриз с золотым карнизом над стеклом — по фото 1209–1212." },
      function () {
        nm("Белый фриз");
        slab("roof", "white", octPts(-0.2), null, g0, top - 0.18);
        nm("Золотой карниз");
        slab("roof", "gold", octPts(-0.22), null, top - 0.18, top);
        nm("Софит под фризом");
        slab("roof", "soffit", octPts(-0.21), null, g0 - 0.04, g0);
      }
    );
    el("Б", "Пол башни", { src: "doc" }, function () {
      nm("Плита пола");
      slab("f1", "floor", octPts(), null, -0.25, 0);
    });
    // грани башни со стороны здания: [начало, конец, число стёкол]; очень короткие (< 0,2 м) не строим
    [
      [op[0], op[1], 2],
      [op[7], op[0], 3],
      [op[1], rNE, 1]
    ]
      .concat(
        octClip
          ? [
              [octFront, op[6], 1],
              [op[6], op[7], 2]
            ]
          : [[octFront, op[7], 2]]
      )
      .filter(function (p) {
        return Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) > 0.2;
      })
      .forEach(function (p) {
        var ee = edgeOf(p[0], p[1]);
        el(
          "Б",
          "Грань башни над кровлей: " + compass(ee.nx, ee.nz),
          { src: "approx", note: "Грань со стороны здания: ниже кровли — внутренняя стена, выше кровли — остекление." },
          function () {
            curtain(p[0], p[1], LV.roof, g0, {
              cols: p[2],
              transoms: [9.0, 10.5],
              post: 0.14,
              postMat: "silver"
            });
            nm("Стена 1-го этажа");
            seg("f1", "stone", p[0][0], p[0][1], p[1][0], p[1][1], 0, LV.floor2 - 0.3, 0.15, 0.15, 0);
            nm("Стена 2-го этажа");
            seg("f2", "stone", p[0][0], p[0][1], p[1][0], p[1][1], LV.floor2, LV.roof - 0.3, 0.15, 0.15, 0);
          }
        );
      });
    var cx = (oct.x0 + oct.x1) / 2,
      cz = (oct.z0 + oct.z1) / 2,
      Rc = LV.octagonCrown - top;
    // три белые арки: 6 опор через 60° на золотом карнизе,
    // вершины сходятся над центром на +14,50 (фото 1209/1210/1212/1225)
    var ARC = M.octagonArches,
      ARN = ["Арка 1 · север–юг", "Арка 2 · с северо-востока на юго-запад", "Арка 3 · с юго-востока на северо-запад"];
    el(
      "Б",
      "Три арки над башней",
      {
        src: "photo",
        note:
          "Три белые арки на шести опорах по золотому карнизу, верх +14,50 — по фото " +
          "1209, 1210, 1212, 1225; размеры — по фото, ±0,2 м."
      },
      function () {
        ARC.azimuths.forEach(function (az, ai) {
          var a = ARC.halfSpan,
            b = Rc,
            d = ARC.depth,
            s = new THREE.Shape(),
            n = 32,
            t,
            k; // полуэллипс: снаружи a × b, внутри (a − d) × (b − d)
          s.moveTo(a, 0);
          for (k = 1; k <= n; k++) {
            t = (Math.PI * k) / n;
            s.lineTo(a * Math.cos(t), b * Math.sin(t));
          }
          for (k = n; k >= 0; k--) {
            t = (Math.PI * k) / n;
            s.lineTo((a - d) * Math.cos(t), (b - d) * Math.sin(t));
          }
          var g = new THREE.ExtrudeGeometry(s, { depth: ARC.width, bevelEnabled: false, curveSegments: 1 });
          g.translate(0, 0, -ARC.width / 2);
          g.rotateY((az * Math.PI) / 180);
          g.translate(cx - OX, top, cz - OZ);
          nm(ARN[ai]);
          put("roof", "white", g);
        });
      }
    );
  })();
