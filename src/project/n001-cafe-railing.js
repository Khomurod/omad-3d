/* Н-001 — Стеклянное ограждение на белом карнизном поясе.
   Одно изменение проекта: что и где строится (h — помощники построения, см. 00-start.js). */
(function (K) {
  var rail = K.rail;
  OMAD_PROJECT.changes.push({
    id: "Н-001",
    title: "Стеклянное ограждение на белом карнизном поясе",
    action: "add",
    src: "approx",
    note:
      "Безрамное стекло на поясе и на бортиках свода, поручень из нержавейки; " +
      "верх везде +10,05 (как карниз портиков), над настилом 1,65 м. Сзади и " +
      "с запада стекло 0,35 м над поясом, с востока и у свода 0,75 м. Фасад портиков " +
      "(+10,05) уже закрывает край сам. Реальную высоту парапета изнутри — замерить.",
    build: function (h) {
      // контур крыши — из данных модели (задний фасад, восточная стена, башня), поэтому идёт за ними сам
      var M = OMAD_MODEL,
        N = M.north,
        W = M.width,
        EW = M.eastWallEnd,
        O = M.octagon,
        xW = M.vault.x0 - 0.18,
        xE = M.vault.x1 + 0.18,
        xNE = O.x1 - O.cut + (EW - O.z0); // где восточная стена встречает грань башни
      function line(pts, last) {
        var out = [];
        for (var i = 0; i < pts.length - 1; i++) {
          var a = pts[i],
            b = pts[i + 1];
          out.push([a[0], a[1], b[0], b[1], a[2], a[3]]);
        }
        return last ? out.concat(last) : out;
      }
      var hp = 9.7, // верх пояса сзади и с запада
        lo = -0.15;
      h.part("Ограждение западной террасы");
      var west = [[0, 29.1, hp, lo]];
      for (var i = 0; i < 3; i++) {
        west.push([N[i][0], N[i][2], hp, lo], [N[i][1], N[i][2], hp, lo]);
      }
      west.push([N[3][0], N[3][2], hp, -0.35]);
      line(west, [
        [N[3][0], N[3][2], xW, N[3][2], hp, -0.35],
        [xW, N[3][2], xW, 29.2, 9.3, 0]
      ]).forEach(function (s) {
        rail(h, s);
      });
      h.endPart();
      h.part("Ограждение восточной террасы");
      var east = [[N[5][1], N[5][2], hp, lo]];
      for (var j = 6; j < 9; j++) {
        east.push([N[j][0], N[j][2], hp, lo], [N[j][1], N[j][2], hp, lo]);
      }
      [
        [xE, 29.2, xE, N[5][2], 9.3, 0],
        [xE, N[5][2], N[5][1], N[5][2], hp, -0.35]
      ]
        .concat(line(east))
        .concat([
          [W, N[8][2], W, EW, 9.3, 0],
          [W, EW, xNE, EW, 9.3, 0]
        ])
        .forEach(function (s) {
          rail(h, s);
        });
      h.endPart();
    }
  });
})(OMAD_PROJECT.cafe);
