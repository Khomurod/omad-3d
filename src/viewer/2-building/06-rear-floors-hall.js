  /* ---------------- задний фасад: пол ниш, лестницы, постамент, щёки ---------------- */
  var LT = LV.rearTerrace,
    LP = LV.rearPath,
    GB = -1.75;
  (function () {
    var nR = 6,
      tr = 0.33;
    M.rearStairs.forEach(function (st, k) {
      var zBack = M.nicheBacks[k].z,
        h = (landing - LT) / nR;
      el("С", k ? "Лестница к восточной нише" : "Лестница к западной нише", { src: "photo" }, function () {
        nm("Верхняя площадка");
        B("site", "marble", st.x0, st.x1, GB, landing, st.zTop, zBack);
        for (var r = 1; r < nR; r++) {
          nm("Ступень " + (nR - r));
          B("site", "marble", st.x0, st.x1, GB, landing - h * r, st.zTop - tr * r, st.zTop - tr * (r - 1));
        }
      });
    });
    var rp = M.rearPodium;
    el("С", "Постамент у заднего фасада", { src: "photo" }, function () {
      nm("Тело постамента");
      B("site", "plinth", rp.x0, rp.x1, GB, rp.top - 0.2, rp.z0, rp.z1);
      nm("Чёрная кромка");
      B("site", "darkStep", rp.x0 - 0.03, rp.x1 + 0.03, rp.top - 0.2, rp.top, rp.z0 - 0.03, rp.z1);
    });
    // щёки лестниц: запад — серый мрамор в бежевой раме, восток — чёрный гранит
    var w0 = M.rearStairs[0].x0,
      e1 = M.rearStairs[1].x1;
    el("С", "Щека западной лестницы", { src: "photo" }, function () {
      nm("Бежевая рама щеки");
      B("site", "plinth", w0 - 0.5, w0, GB, -0.1, 0.0, M.north[2][2]);
      nm("Чёрная кромка");
      B("site", "darkStep", w0 - 0.53, w0 + 0.03, -0.1, 0.05, -0.03, M.north[2][2]);
    });
    el("С", "Щека восточной лестницы", { src: "photo" }, function () {
      nm("Бежевая рама щеки");
      B("site", "plinth", e1, e1 + 0.5, GB, -0.1, 0.0, M.north[6][2]);
      nm("Чёрная кромка");
      B("site", "darkStep", e1 - 0.03, e1 + 0.53, -0.1, 0.05, -0.03, M.north[6][2]);
    });
  })();

  /* ---------------- перекрытия и кровля ---------------- */
  var vault = M.vault,
    gh = M.glassHall,
    av = M.atriumVoid;
  el("И", "Пол 1-го этажа", { src: "doc", note: "Отметка ±0,00 — по разрезу 2004 г." }, function () {
    nm("Плита пола");
    slab("f1", "floor", OUTLINE, null, LV.floor1 - 0.25, LV.floor1);
  });
  // лестницы на 2-й этаж одним маршем вдоль фасада (№ 6 и № 1): у них в перекрытии вырез
  var stairs2 = M.units.filter(function (u) {
    return u.floor === "f2" && u.flight;
  });
  var hallHole = rect(gh.x0 + 0.15, gh.z0 + 0.2, gh.x1 - 0.15, gh.z1 - 0.15);
  var holes2 = [rect(av.x0, av.z0, av.x1, av.z1), hallHole];
  stairs2.forEach(function (u) {
    holes2.push(u.poly);
  });
  el(
    "И",
    "Перекрытие 2-го этажа",
    { src: "doc", note: "Отметка +4,20 — по разрезу 2004 г. Вырезы: атриум, стеклянный зал, лестницы № 6 и № 1." },
    function () {
      nm("Плита перекрытия");
      slab("f2", "floor", OUTLINE2, holes2, LV.floor2 - 0.3, LV.floor2);
    }
  );
  var zVS = Math.max(vault.z0, 7.3); // торец свода стоит над залом; плита кровли начинается за нишами
  var roofHole = [
    [gh.x0, gh.z0 + 0.15],
    [gh.x1, gh.z0 + 0.15],
    [gh.x1, zVS],
    [vault.x1, zVS],
    [vault.x1, D - 0.3],
    [vault.x0, D - 0.3],
    [vault.x0, zVS],
    [gh.x0, zVS]
  ];
  el(
    "К",
    "Плита кровли",
    { src: "doc", note: "Отметка кровли — по разрезу 2004 г.; вырез под свод и стеклянный зал." },
    function () {
      nm("Плита кровли");
      slab("roof", "slab", OUTLINE2, [roofHole], LV.roof - 0.3, LV.roof);
    }
  );
  // бортики вдоль свода (до пяты)
  el("К", "Бортики вдоль свода", { src: "photo" }, function () {
    nm("Западный бортик");
    B("roof", "white", vault.x0 - 0.35, vault.x0, LV.roof, LV.vaultSpring, zVS, D);
    nm("Восточный бортик");
    B("roof", "white", vault.x1, vault.x1 + 0.35, LV.roof, LV.vaultSpring, zVS, D);
  });

  /* ---------------- стеклянный зал: кровля, зелёный фонарь, винтовая лестница ---------------- */
  function halfDiscShape(R, n) {
    var s = new THREE.Shape();
    s.moveTo(R, 0);
    for (var i = 1; i <= n; i++) {
      var t = (Math.PI * i) / n;
      s.lineTo(R * Math.cos(t), R * Math.sin(t));
    }
    s.lineTo(R, 0);
    return s;
  }
  function rib(group, mat, cx, cy, z, ang, r0, r1, w, d) {
    // радиальное ребро в плоскости XY
    var g = new THREE.BoxGeometry(w, r1 - r0, d);
    g.translate(0, (r0 + r1) / 2, 0);
    g.rotateZ(ang - Math.PI / 2);
    g.translate(cx - OX, cy, z - OZ);
    put(group, mat, g);
  }
  function chord(group, mat, cx, cy, z, p, q, w, d) {
    var dx = q[0] - p[0],
      dy = q[1] - p[1],
      L = Math.hypot(dx, dy),
      g = new THREE.BoxGeometry(L, w, d);
    g.rotateZ(Math.atan2(dy, dx));
    g.translate(cx + (p[0] + q[0]) / 2 - OX, cy + (p[1] + q[1]) / 2, z - OZ);
    put(group, mat, g);
  }
  function arcTube(group, mat, cx, cy, z, R, r, n) {
    var pts = [];
    for (var i = 0; i <= (n || 24); i++) {
      var t = (Math.PI * i) / (n || 24);
      pts.push(new THREE.Vector3(cx + R * Math.cos(t) - OX, cy + R * Math.sin(t), z - OZ));
    }
    put(group, mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 2 * (n || 24), r, 6, false));
  }
  var hcx = (gh.x0 + gh.x1) / 2;
  (function () {
    var R = LV.hallRoofR,
      yc = LV.hallRoofC,
      z0 = gh.z0 + 0.5,
      z1 = Math.min(gh.z1, vault.z0 + 0.2);
    el("К", "Кровля стеклянного зала с зелёным фонарём", { src: "photo" }, function () {
      nm("Плита кровли зала");
      B(
        "roof",
        "white",
        gh.x0 - 0.05,
        gh.x1 + 0.05,
        LV.hallRoofC - 0.15,
        LV.hallRoofC,
        gh.z0 - 0.25,
        Math.min(gh.z1, vault.z0 + 0.3)
      );
      var cg = new THREE.CylinderGeometry(R, R, z1 - z0, 24, 1, true, Math.PI / 2, Math.PI);
      cg.rotateX(Math.PI / 2);
      cg.translate(hcx - OX, yc, (z0 + z1) / 2 - OZ);
      nm("Зелёное стекло фонаря");
      put("roof", "lantern", cg);
      var ef = new THREE.ShapeGeometry(halfDiscShape(R, 24));
      ef.translate(hcx - OX, yc, z0 - OZ);
      nm("Стекло торца фонаря");
      put("roof", "lantern", ef);
      nm("Дуга торца");
      arcTube("roof", "bronzeFrame", hcx, yc, z0 - 0.02, R, 0.05, 24);
      [Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4].forEach(function (a, i) {
        nm("Луч торца " + (i + 1));
        rib("roof", "bronzeFrame", hcx, yc, z0 - 0.03, a, 0, R, 0.07, 0.06);
      });
      var ri = 0.65 * R,
        vv = [0, 45, 90, 135, 180].map(function (d) {
          var t = (d * Math.PI) / 180;
          return [ri * Math.cos(t), ri * Math.sin(t)];
        });
      for (var i = 0; i < 4; i++) {
        nm("Внутреннее звено торца " + (i + 1));
        chord("roof", "bronzeFrame", hcx, yc, z0 - 0.03, vv[i], vv[i + 1], 0.06, 0.06);
      }
      nm("Нижняя балка торца");
      chord("roof", "bronzeFrame", hcx, yc, z0 - 0.03, [-R, 0.03], [R, 0.03], 0.08, 0.08);
      for (var z = z0 + 1.2, q = 1; z < z1 - 0.2; z += 1.2, q++) {
        nm("Дуга фонаря " + q);
        arcTube("roof", "bronzeFrame", hcx, yc, z, R + 0.02, 0.035, 20);
      }
    });
    // винтовая лестница внутри (0 → +4,20)
    var cx = hcx,
      cz = (gh.z0 + gh.z1) / 2 + 0.2,
      n = 22,
      rise = (LV.floor2 - LV.floor1) / n;
    el("И", "Винтовая лестница в стеклянном зале", { note: "Положение и шаг ступеней — предварительно." }, function () {
      nm("Центральная стойка");
      cyl("f1", "rail", cx, cz, 0, LV.floor2 + 1.0, 0.12, 0.12, 12);
      for (var s = 0; s < n; s++) {
        var a = (s / n) * Math.PI * 1.75 + Math.PI * 0.6;
        var g = new THREE.BoxGeometry(2.0, 0.06, 0.55);
        g.translate(1.1, 0, 0);
        g.rotateY(-a);
        g.translate(cx - OX, (s + 1) * rise, cz - OZ);
        nm("Ступень " + (s + 1));
        put("f1", "stair", g);
      }
    });
  })();
