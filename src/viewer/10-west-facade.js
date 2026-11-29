  /* ---------------- западный фасад: навес, терраса, лестницы, кондиционеры (фото 1245–1252) ---------------- */
  (function () {
    var Wd = M.west, WG = LV.westGround;
    var zc0 = 1.95, zc1 = M.westWallEnd - 0.15;   // навес на всю длину фасада — фото 1248/1252
    var s = new THREE.Shape(); Wd.canopy.forEach(function (p, i) { var x = p[0] - T / 2; if (i === 0) s.moveTo(x - OX, p[1]); else s.lineTo(x - OX, p[1]); });
    var cg = new THREE.ExtrudeGeometry(s, { depth: zc1 - zc0, bevelEnabled: false, curveSegments: 1 }); cg.translate(0, 0, zc0 - OZ); put("f1", "white", cg);
    var c2 = Wd.canopy[2], c3 = Wd.canopy[3];
    seg("f1", "soffit", c2[0] - T / 2 + 0.05, zc0, c2[0] - T / 2 + 0.05, zc1, c2[1] - 0.02, c2[1] + 0.03, 0.12, 0, 0);
    for (var z = zc0 + 0.3; z < zc1; z += 2.9) {           // чёрные кронштейны под навесом
      var bg = new THREE.BoxGeometry(0.06, 0.06, Math.hypot(c2[0] - c3[0], c2[1] - c3[1]));
      bg.rotateY(Math.PI / 2); bg.rotateZ(Math.atan2(c2[1] - c3[1], c2[0] - c3[0]) - Math.PI);
      bg.translate((c2[0] + c3[0]) / 2 - T / 2 - OX, (c2[1] + c3[1]) / 2 - 0.08, z - OZ); put("f1", "mullion", bg);
    }
    // терраса: чёрный «мрамор» по фасаду, светлая плитка сверху, нержавеющие перила
    var t = Wd.terrace, x0 = t.x0, xs = -T / 2;
    B("site", "blackStone", x0, xs, LV.ground - 0.85, t.top - 0.03, t.z0, t.z1);
    B("site", "tile", x0, xs, t.top - 0.03, t.top, t.z0, t.z1);
    var cuts = [t.z0].concat([].concat.apply([], Wd.stairs)).concat([t.z1]);
    for (var i = 0; i < cuts.length; i += 2) {
      var za = cuts[i] + 0.05, zb = cuts[i + 1] - 0.05; if (zb - za < 0.3) continue;
      B("site", "steel", x0 + 0.03, x0 + 0.09, t.top + 0.9, t.top + 0.96, za, zb);
      B("site", "steel", x0 + 0.04, x0 + 0.08, t.top + 0.6, t.top + 0.64, za, zb);
      B("site", "steel", x0 + 0.04, x0 + 0.08, t.top + 0.3, t.top + 0.34, za, zb);
      for (var zp = za; zp <= zb + 1e-3; zp += Math.max(1.0, (zb - za) / Math.ceil((zb - za) / 1.6))) B("site", "steel", x0 + 0.03, x0 + 0.09, t.top, t.top + 0.94, zp - 0.03, zp + 0.03);
    }
    [t.z0 + 0.06, t.z1 - 0.06].forEach(function (zt) {                          // торцы террасы тоже закрыты перилами
      B("site", "steel", x0 + 0.03, xs - 0.05, t.top + 0.9, t.top + 0.96, zt - 0.03, zt + 0.03);
      B("site", "steel", x0 + 0.04, xs - 0.05, t.top + 0.6, t.top + 0.64, zt - 0.02, zt + 0.02);
      B("site", "steel", x0 + 0.04, xs - 0.05, t.top + 0.3, t.top + 0.34, zt - 0.02, zt + 0.02);
      B("site", "steel", xs - 0.11, xs - 0.05, t.top, t.top + 0.94, zt - 0.03, zt + 0.03);
    });
    // лестницы: 5 подступенков по 0,18 с черными подступенками и светлыми проступями
    var nR = 5, h = (t.top - WG) / nR, tr = 0.32;
    Wd.stairs.forEach(function (st, k) {
      for (var r = 1; r < nR; r++) {
        B("site", "blackStone", x0 - tr * r, x0, WG - 0.75, t.top - h * r, st[0], st[1]);                    // чёрный мрамор: ступени целиком
        B("site", "white", x0 - tr * r - 0.01, x0 - tr * r + 0.035, t.top - h * r - 0.035, t.top - h * r + 0.004, st[0], st[1]);   // светлая кромка проступи
      }
      [st[0] + 0.06, st[1] - 0.06].forEach(function (zr) {                       // перила из нержавейки с обеих сторон каждой лестницы — фото 1250/1252
        var rg = new THREE.CylinderGeometry(0.03, 0.03, Math.hypot(tr * (nR - 1), h * (nR - 1)) + 0.4, 6);
        rg.rotateZ(Math.atan2(h, tr) - Math.PI / 2); rg.translate(x0 - tr * (nR - 1) / 2 - OX, (t.top + WG) / 2 + 0.95, zr - OZ); put("site", "steel", rg);
        [x0 - tr * (nR - 1), x0].forEach(function (xp, j) { cyl("site", "steel", xp, zr, j ? t.top : WG + h, (j ? t.top : WG + h) + 0.95, 0.03, 0.03, 8); });
      });
    });
    // кондиционеры и водостоки
    [[7.3, 8.0], [16.5, 17.25], [22.4, 23.2], [25.5, 26.3]].forEach(function (z) { B("f2", "ac", -T / 2 - 0.3, -T / 2 - 0.02, 6.3, 6.85, z[0], z[1]); });
    [[7.3, 8.1], [13.6, 14.3], [16.4, 17.2], [22.6, 23.4]].forEach(function (z) { B("f1", "ac", -T / 2 - 0.3, -T / 2 - 0.02, 2.4 - 0.0, 2.95, z[0], z[1]); });
    [2.3, 14.05, 28.35].forEach(function (z) { cyl("f1", "ac", -T / 2 - 0.08, z, WG, LV.floor2, 0.06, 0.06, 8); cyl("f2", "ac", -T / 2 - 0.08, z, LV.floor2, LV.roof + 0.1, 0.06, 0.06, 8); });
    B("f1", "shutter", -T / 2 - 0.25, -T / 2 - 0.02, 0.3, 1.0, 1.9, 2.6);                 // шкафы счётчиков
  })();

