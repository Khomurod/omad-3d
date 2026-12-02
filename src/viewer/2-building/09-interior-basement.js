  /* ---------------- интерьер: колонны, ограждения, лестницы, перегородки ---------------- */
  var INOTE = { note: "Внутренние элементы — предварительно, по плану 2-го этажа 2004 г. и эскизу 1-го этажа." };
  M.interiorColumns.pts.forEach(function (p) {
    el("И", "Колонна интерьера", INOTE, function () {
      nm("Колонна, 1-й этаж");
      B("f1", "column", p[0] - 0.2, p[0] + 0.2, 0, LV.floor2 - 0.3, p[1] - 0.2, p[1] + 0.2);
      nm("Колонна, 2-й этаж");
      B("f2", "column", p[0] - 0.2, p[0] + 0.2, LV.floor2, LV.roof - 0.3, p[1] - 0.2, p[1] + 0.2);
    });
  });
  function railing(pts, name) {
    el("И", name, INOTE, function () {
      for (var i = 0; i < pts.length; i++) {
        var a = pts[i],
          b = pts[(i + 1) % pts.length];
        nm("Стекло ограждения, сторона " + (i + 1));
        seg("f2", "glassLight", a[0], a[1], b[0], b[1], LV.floor2, LV.floor2 + 1.0, 0.03, 0, 0);
        nm("Поручень, сторона " + (i + 1));
        seg("f2", "rail", a[0], a[1], b[0], b[1], LV.floor2 + 1.0, LV.floor2 + 1.06, 0.07, 0.07, 0);
      }
    });
  }
  railing(rect(av.x0, av.z0, av.x1, av.z1), "Ограждение атриума на 2-м этаже");
  railing(hallHole.slice(1).concat([hallHole[0]]), "Ограждение над стеклянным залом");
  if (stair6)
    el("И", "Лестница № 6 на 2-й этаж", INOTE, function () {
      var p6 = stair6.poly,
        x0 = p6[0][0] + 0.2,
        x1 = p6[1][0] - 0.2,
        z0 = p6[0][1],
        z1 = p6[2][1],
        n = 24,
        rise = LV.floor2 / n,
        run = (x1 - x0) / n;
      for (var s = 0; s < n; s++) {
        nm("Ступень " + (s + 1));
        B("f2", "stair", x0 + s * run, x0 + (s + 1) * run + 0.03, s * rise, (s + 1) * rise, z0 + 0.15, z1 - 0.15);
      }
      nm("Ограждение у лестницы");
      B("f2", "stone", p6[0][0], p6[1][0], LV.floor2, LV.floor2 + 1.0, z0 - 0.06, z0 + 0.06);
    });
  M.units.forEach(function (u) {
    if (u.floor === "f2" && u.status === "doc" && u.poly && u.kind === "service")
      el(
        "И",
        "Стены помещения № " + u.num + " (" + u.name.toLowerCase() + ")",
        { src: "doc", note: "Контур — по плану 2-го этажа 2004 г." },
        function () {
          var p = u.poly;
          for (var i = 0; i < p.length; i++) {
            var a = p[i],
              b = p[(i + 1) % p.length];
            nm("Стена " + (i + 1));
            seg("f2", "stone", a[0], a[1], b[0], b[1], LV.floor2, LV.roof - 0.3, 0.12, 0.12, 0);
          }
        }
      );
  });

  /* ---------------- подвал (условно) ---------------- */
  var bU = M.units.filter(function (u) {
    return u.floor === "b";
  })[0];
  if (bU) {
    var bp = bU.poly;
    el("П", "Подвал", { note: "Условно: площадь — по кадастру, контур и глубина — предварительно." }, function () {
      nm("Пол подвала");
      slab("b", "slab", bp, null, LV.basement - 0.2, LV.basement);
      for (var bi = 0; bi < bp.length; bi++) {
        var ba = bp[bi],
          bb = bp[(bi + 1) % bp.length];
        nm("Стена подвала " + (bi + 1));
        seg("b", "bsmt", ba[0], ba[1], bb[0], bb[1], LV.basement, LV.floor1 - 0.25, 0.25, 0.25, 0);
      }
    });
  }
  (function () {
    var lp = OUTLINE.map(function (p) {
      return new THREE.Vector3(p[0] - OX, LV.floor1, p[1] - OZ);
    });
    groups.b.add(
      new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(lp), new THREE.LineBasicMaterial({ color: 0x1f6f80 }))
    );
  })();
