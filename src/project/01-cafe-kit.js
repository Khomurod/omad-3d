/* Помощники кафе на крыше (Н-001…Н-006): высоты настила и ограждения, стекло на поясе, кресла, зонты, кадки,
   дорожки, павильоны выхода. Изменения берут их из OMAD_PROJECT.cafe. */
window.OMAD_PROJECT.cafe = (function () {
  var DY = 8.4; // верх настила: плита кровли +8,25 + доски на опорах 0,15
  var TOP = 10.05; // верх ограждения = верх карниза портиков; над настилом 1,65 м

  // ---------- помощники кафе ----------
  // стекло на поясе: [x1, z1, x2, z2, низ стекла (верх пояса), сдвиг от линии стены внутрь (−) или наружу (+)]
  function rail(h, s) {
    h.seg("roof", "silver", s[0], s[1], s[2], s[3], s[4], s[4] + 0.08, 0.09, 0, s[5]);
    h.seg("roof", "railGlass", s[0], s[1], s[2], s[3], s[4] + 0.08, TOP - 0.05, 0.025, 0, s[5]);
    h.seg("roof", "steel", s[0], s[1], s[2], s[3], TOP - 0.05, TOP, 0.06, 0.06, s[5]);
  }
  function chair(h, x, z, dir) {
    // dir: куда смотрит спинка от стола — "n", "s", "e", "w"
    var w = 0.21,
      y = DY;
    h.B("roof", "rattan", x - w, x + w, y + 0.42, y + 0.47, z - w, z + w); // сиденье
    if (dir === "n" || dir === "s") {
      var zb = dir === "n" ? z - w : z + w - 0.05;
      h.B("roof", "rattan", x - w, x + w, y + 0.47, y + 0.88, zb, zb + 0.05); // спинка
      h.B("roof", "bronze", x - w, x - w + 0.03, y, y + 0.42, z - w, z + w); // боковины-полозья
      h.B("roof", "bronze", x + w - 0.03, x + w, y, y + 0.42, z - w, z + w);
    } else {
      var xb = dir === "w" ? x - w : x + w - 0.05;
      h.B("roof", "rattan", xb, xb + 0.05, y + 0.47, y + 0.88, z - w, z + w);
      h.B("roof", "bronze", x - w, x + w, y, y + 0.42, z - w, z - w + 0.03);
      h.B("roof", "bronze", x - w, x + w, y, y + 0.42, z + w - 0.03, z + w);
    }
  }
  function umbrellaSet(h, x, z, i) {
    // квадратный зонт 2,7 × 2,7 м на центральной стойке, круглый стол, 4 кресла
    var S = 2.7,
      y = DY;
    h.part("Зонт со столиком " + i);
    h.cyl("roof", "darkStep", x, z, y, y + 0.06, 0.33, 0.33, 16); // утяжелённое основание
    h.cyl("roof", "bronze", x, z, y + 0.06, y + 2.95, 0.03, 0.03, 8); // стойка
    h.cyl("roof", "gold", x, z, y + 2.95, y + 3.05, 0.05, 0.02, 8); // навершие
    var g = new THREE.ConeGeometry(S / Math.SQRT2, 0.6, 4, 1);
    g.rotateY(Math.PI / 4);
    g.translate(x - h.OX, y + 2.35 + 0.3, z - h.OZ);
    h.put("roof", "canvas", g); // купол зонта
    var a = S / 2; // золотая кайма по краю купола
    h.B("roof", "canvasGold", x - a, x + a, y + 2.17, y + 2.35, z - a, z - a + 0.01);
    h.B("roof", "canvasGold", x - a, x + a, y + 2.17, y + 2.35, z + a - 0.01, z + a);
    h.B("roof", "canvasGold", x - a, x - a + 0.01, y + 2.17, y + 2.35, z - a, z + a);
    h.B("roof", "canvasGold", x + a - 0.01, x + a, y + 2.17, y + 2.35, z - a, z + a);
    h.cyl("roof", "marble", x, z, y + 0.72, y + 0.76, 0.5, 0.5, 24); // столешница
    h.cyl("roof", "bronze", x, z, y + 0.06, y + 0.72, 0.07, 0.07, 8); // ножка стола
    chair(h, x, z - 0.82, "n");
    chair(h, x, z + 0.82, "s");
    chair(h, x - 0.82, z, "w");
    chair(h, x + 0.82, z, "e");
    h.endPart();
  }
  function planter(h, x0, x1, z0, z1, i) {
    // кадка с зеленью у ограждения
    h.part("Кадка с зеленью " + i);
    h.B("roof", "wood", x0, x1, DY, DY + 0.55, z0, z1);
    h.B("roof", "liner", x0 + 0.04, x1 - 0.04, DY + 0.55, DY + 0.58, z0 + 0.04, z1 - 0.04);
    var cx = (x0 + x1) / 2,
      cz = (z0 + z1) / 2,
      n = Math.max(2, Math.round(Math.max(x1 - x0, z1 - z0) / 0.45));
    for (var k = 0; k < n; k++) {
      var t = (k + 0.5) / n,
        px = x1 - x0 > z1 - z0 ? x0 + (x1 - x0) * t : cx,
        pz = x1 - x0 > z1 - z0 ? cz : z0 + (z1 - z0) * t;
      var s = new THREE.IcosahedronGeometry(0.26 + 0.05 * (k % 2), 0);
      s.translate(px - h.OX, DY + 0.78 + 0.04 * (k % 3), pz - h.OZ);
      h.put("roof", "shrub", s);
    }
    h.endPart();
  }
  function path(h, pts) {
    h.slab("roof", "deckPath", pts, null, DY, DY + 0.015);
  } // светлая дорожка по настилу
  function pavilion(h, x0, x1, z0, z1, door) {
    // стеклянный выход на крышу над лестницей; door = [x0, x1] на северной стороне
    var y0 = DY,
      y1 = DY + 2.5;
    h.nm("Стекло павильона");
    h.B("roof", "railGlass", x0, x1, y0, y1, z0, z0 + 0.02);
    h.B("roof", "railGlass", x0, x1, y0, y1, z1 - 0.02, z1);
    h.B("roof", "railGlass", x0, x0 + 0.02, y0, y1, z0, z1);
    h.B("roof", "railGlass", x1 - 0.02, x1, y0, y1, z0, z1);
    h.part("Стойки и ригели павильона");
    [
      [x0, z0],
      [x1, z0],
      [x0, z1],
      [x1, z1]
    ].forEach(function (p) {
      h.B("roof", "bronzeFrame", p[0] - 0.06, p[0] + 0.06, y0, y1, p[1] - 0.06, p[1] + 0.06);
    });
    for (var x = x0 + 1.5; x < x1 - 0.5; x += 1.5) {
      h.B("roof", "bronzeFrame", x - 0.03, x + 0.03, y0, y1, z0 - 0.03, z0 + 0.03);
      h.B("roof", "bronzeFrame", x - 0.03, x + 0.03, y0, y1, z1 - 0.03, z1 + 0.03);
    }
    h.B("roof", "bronzeFrame", x0, x1, y0, y0 + 0.1, z0 - 0.04, z0 + 0.04);
    h.B("roof", "bronzeFrame", x0, x1, y0, y0 + 0.1, z1 - 0.04, z1 + 0.04);
    h.endPart();
    h.part("Дверь павильона");
    h.B("roof", "bronzeFrame", door[0] - 0.06, door[0], y0, y0 + 2.25, z0 - 0.05, z0 + 0.05);
    h.B("roof", "bronzeFrame", door[1], door[1] + 0.06, y0, y0 + 2.25, z0 - 0.05, z0 + 0.05);
    h.B("roof", "bronzeFrame", door[0] - 0.06, door[1] + 0.06, y0 + 2.2, y0 + 2.28, z0 - 0.05, z0 + 0.05);
    h.B(
      "roof",
      "bronzeFrame",
      (door[0] + door[1]) / 2 - 0.02,
      (door[0] + door[1]) / 2 + 0.02,
      y0,
      y0 + 2.2,
      z0 - 0.05,
      z0 + 0.05
    );
    h.B(
      "roof",
      "steel",
      (door[0] + door[1]) / 2 - 0.12,
      (door[0] + door[1]) / 2 - 0.09,
      y0 + 0.9,
      y0 + 1.3,
      z0 - 0.09,
      z0 - 0.05
    );
    h.B(
      "roof",
      "steel",
      (door[0] + door[1]) / 2 + 0.09,
      (door[0] + door[1]) / 2 + 0.12,
      y0 + 0.9,
      y0 + 1.3,
      z0 - 0.09,
      z0 - 0.05
    );
    h.endPart();
    h.nm("Крыша павильона");
    h.B("roof", "white", x0 - 0.3, x1 + 0.3, y1, y1 + 0.18, z0 - 0.4, Math.min(z1 + 0.05, 29.2));
    h.nm("Золотая кромка крыши");
    h.B("roof", "gold", x0 - 0.31, x1 + 0.31, y1 + 0.13, y1 + 0.18, z0 - 0.41, z0 - 0.39);
    h.nm("Проём лестницы вниз");
    h.B("roof", "darkStep", x0 + 0.35, x1 - 1.6, y0, y0 + 0.012, z0 + 0.4, z1 - 0.25);
    h.part("Ограждение проёма");
    var ox0 = x0 + 0.3,
      ox1 = x1 - 1.55,
      oz0 = z0 + 0.35,
      oz1 = z1 - 0.2;
    h.B("roof", "steel", ox0, ox1, y0 + 0.95, y0 + 1.0, oz0 - 0.02, oz0 + 0.02);
    h.B("roof", "steel", ox0, ox1, y0 + 0.95, y0 + 1.0, oz1 - 0.02, oz1 + 0.02);
    h.B("roof", "steel", ox0 - 0.02, ox0 + 0.02, y0 + 0.95, y0 + 1.0, oz0, oz1);
    [ox0, (ox0 + ox1) / 2, ox1].forEach(function (x) {
      [oz0, oz1].forEach(function (z) {
        h.B("roof", "steel", x - 0.02, x + 0.02, y0, y0 + 0.95, z - 0.02, z + 0.02);
      });
    });
    h.endPart();
  }
  return {
    DY: DY,
    TOP: TOP,
    rail: rail,
    chair: chair,
    umbrellaSet: umbrellaSet,
    planter: planter,
    path: path,
    pavilion: pavilion
  };
})();
