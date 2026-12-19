/* Н-006 — Лифт в башне: с улицы прямо на крышу.
   Одно изменение проекта: что и где строится (h — помощники построения, см. 00-start.js). */
(function (K) {
  var DY = K.DY;
  OMAD_PROJECT.changes.push({
    id: "Н-006",
    title: "Лифт в башне: с улицы прямо на крышу",
    action: "replace",
    src: "approx",
    note:
      "Панорамный лифт внутри стеклянной башни: вход с ул. Яссавий через южную " +
      "грань (остановка на уровне тротуара −0,90), выход на крыше в стеклянный " +
      "холл башни и через новую дверь в северо-западной грани — к бару. Гости " +
      "кафе поднимаются, не заходя в ТЦ, кафе может работать вечером. Шахта 1,9 " +
      "× 1,9 м занимает часть служебных помещений башни на 1-м и 2-м этажах.",
    // башня — из данных модели (OMAD_MODEL.octagon): с 1.20 она стоит по плану 2004 г.
    remove: [
      {
        name: "Грань башни над кровлей: северо-западная",
        at: [OMAD_MODEL.octagon.x0 + 0.9, OMAD_MODEL.octagon.z0 + 0.9],
        r: 1
      }
    ],
    build: function (h) {
      var O = OMAD_MODEL.octagon,
        cx = (O.x0 + O.x1) / 2,
        cz = (O.z0 + O.z1) / 2,
        a = [O.x0, O.z0 + O.cut],
        b = [O.x0 + O.cut, O.z0],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        ux = (b[0] - a[0]) / L,
        uz = (b[1] - a[1]) / L;
      function P(s) {
        return [a[0] + ux * s, a[1] + uz * s];
      }
      function sg(mat, s0, s1, y0, y1, t, off) {
        var p = P(s0),
          q = P(s1);
        h.seg("roof", mat, p[0], p[1], q[0], q[1], y0, y1, t, 0, off || 0);
      }
      var d0 = 0.45,
        d1 = L - 0.45,
        yd = DY + 2.25;
      h.part("Грань башни над кровлей с дверью на террасу");
      sg("glass", 0, d0, 8.25, 11.3, 0.03);
      sg("glass", d1, L, 8.25, 11.3, 0.03);
      sg("glass", d0, d1, yd, 11.3, 0.03); // тонированное стекло, как у башни
      [0, d0, d1, L].forEach(function (s) {
        sg("silver", Math.max(0, s - 0.07), Math.min(L, s + 0.07), 8.25, 11.3, 0.14);
      });
      sg("silver", 0, L, 10.46, 10.54, 0.14);
      sg("silver", d0, d1, yd - 0.04, yd + 0.04, 0.16);
      sg("railGlass", d0 + 0.05, (d0 + d1) / 2 - 0.02, DY, yd - 0.04, 0.03);
      sg("railGlass", (d0 + d1) / 2 + 0.02, d1 - 0.05, DY, yd - 0.04, 0.03); // створки двери
      sg("silver", (d0 + d1) / 2 - 0.03, (d0 + d1) / 2 + 0.03, DY, yd, 0.08);
      sg("steel", (d0 + d1) / 2 - 0.15, (d0 + d1) / 2 - 0.11, DY + 0.9, DY + 1.3, 0.04, -0.06);
      sg("steel", (d0 + d1) / 2 + 0.11, (d0 + d1) / 2 + 0.15, DY + 0.9, DY + 1.3, 0.04, -0.06);
      h.endPart();
      h.nm("Стена 1-го этажа");
      h.seg("f1", "stone", a[0], a[1], b[0], b[1], 0, 4.2 - 0.3, 0.15, 0.15, 0);
      h.nm("Стена 2-го этажа");
      h.seg("f2", "stone", a[0], a[1], b[0], b[1], 4.2, 8.25 - 0.3, 0.15, 0.15, 0);
      var X0 = cx - 0.95,
        X1 = cx + 0.95,
        Z0 = cz - 0.95,
        Z1 = cz + 0.95;
      h.part("Шахта лифта (стекло)");
      [
        ["f1", -0.9, 4.2],
        ["f2", 4.2, 8.25],
        ["roof", 8.25, 11.2]
      ].forEach(function (L2) {
        var g = L2[0],
          y0 = L2[1],
          y1 = L2[2];
        h.B(g, "glassLight", X0, X1, y0, y1, Z0, Z0 + 0.02);
        h.B(g, "glassLight", X0, X1, y0, y1, Z1 - 0.02, Z1);
        h.B(g, "glassLight", X0, X0 + 0.02, y0, y1, Z0, Z1);
        h.B(g, "glassLight", X1 - 0.02, X1, y0, y1, Z0, Z1);
        [
          [X0, Z0],
          [X1, Z0],
          [X0, Z1],
          [X1, Z1]
        ].forEach(function (c) {
          h.B(g, "silver", c[0] - 0.05, c[0] + 0.05, y0, y1, c[1] - 0.05, c[1] + 0.05);
        });
      });
      [-0.9, 0, 4.2, DY, 11.2].forEach(function (y) {
        h.B(y < 4.2 ? "f1" : y < 8.25 ? "f2" : "roof", "silver", X0, X1, y - 0.06, y, Z0 - 0.03, Z0 + 0.03);
        h.B(y < 4.2 ? "f1" : y < 8.25 ? "f2" : "roof", "silver", X0, X1, y - 0.06, y, Z1 - 0.03, Z1 + 0.03);
      });
      h.B("roof", "silver", X0 - 0.05, X1 + 0.05, 11.2, 11.26, Z0 - 0.05, Z1 + 0.05);
      h.endPart();
      h.part("Кабина лифта (на крыше)");
      h.B("roof", "silver", X0 + 0.2, X1 - 0.2, DY, DY + 0.08, Z0 + 0.2, Z1 - 0.2);
      h.B("roof", "silver", X0 + 0.2, X1 - 0.2, DY + 2.3, DY + 2.4, Z0 + 0.2, Z1 - 0.2);
      h.B("roof", "railGlass", X0 + 0.2, X1 - 0.2, DY + 0.08, DY + 2.3, Z1 - 0.24, Z1 - 0.2);
      h.B("roof", "railGlass", X1 - 0.24, X1 - 0.2, DY + 0.08, DY + 2.3, Z0 + 0.2, Z1 - 0.2);
      h.B("roof", "steel", X0 + 0.2, X1 - 0.2, DY + 0.95, DY + 1.0, Z1 - 0.3, Z1 - 0.24);
      h.endPart();
      h.nm("Пол холла на крыше");
      h.slab(
        "roof",
        "floor",
        [
          [O.x0 + O.cut, O.z0 + 0.15],
          [O.x1 - O.cut, O.z0 + 0.15],
          [O.x1 - 0.15, O.z0 + O.cut],
          [O.x1 - 0.15, O.z1 - O.cut],
          [O.x1 - O.cut, O.z1 - 0.15],
          [O.x0 + O.cut, O.z1 - 0.15],
          [O.x0 + 0.15, O.z1 - O.cut],
          [O.x0 + 0.15, O.z0 + O.cut]
        ],
        [
          [
            [X0, Z0],
            [X1, Z0],
            [X1, Z1],
            [X0, Z1]
          ]
        ],
        8.25,
        DY
      );
      h.part("Вход в лифт с улицы (южная грань)");
      var zf = O.z1; // южная грань
      h.B("f1", "bronzeFrame", cx - 0.55, cx - 0.47, -0.9, 1.4, zf - 0.04, zf + 0.1);
      h.B("f1", "bronzeFrame", cx + 0.47, cx + 0.55, -0.9, 1.4, zf - 0.04, zf + 0.1);
      h.B("f1", "bronzeFrame", cx - 0.55, cx + 0.55, 1.32, 1.4, zf - 0.04, zf + 0.1);
      h.B("f1", "railGlass", cx - 0.47, cx + 0.47, -0.9, 1.32, zf, zf + 0.03);
      h.B("f1", "white", cx - 1.0, cx + 1.0, 1.55, 1.68, zf, zf + 1.0);
      h.B("f1", "gold", cx - 1.0, cx + 1.0, 1.55, 1.68, zf + 0.98, zf + 1.02); // козырёк
      h.endPart();
    }
  });
})(OMAD_PROJECT.cafe);
