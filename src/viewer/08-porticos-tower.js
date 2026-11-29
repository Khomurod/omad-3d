  /* ---------------- антаблементы и колонны портиков (фото 1207, 1209, 1211) ---------------- */
  (function () {
    var ft = LV.frontTop, eb = ft - 0.95, zb = 29.25, ze = 30.10;   // выступ карниза ≈ 0,6 м от стекла (фото 1207/1209)
    var rIn = Math.sqrt(Math.pow(vR + 0.12, 2) - Math.pow(ft - LV.portalHub, 2));        // внутренняя кромка кольца арки на уровне верха карниза
    [[-0.25, vcx - rIn], [vcx + rIn, oct.x0]].forEach(function (r) {
      B("roof", "white", r[0], r[1], eb, ft - 0.15, zb, ze);
      B("roof", "white", r[0], r[1], ft - 0.15, ft, zb, ze - 0.15);
      B("roof", "gold", r[0], r[1], ft - 0.15, ft, ze - 0.15, ze + 0.03);
    });
    function column(x, z) {
      B("f1", "granite", x - 0.475, x + 0.475, LV.ground, 0.2, z - 0.475, z + 0.475);
      cyl("f1", "cream", x, z, 0.2, 0.95, 0.45, 0.33, 24);
      cyl("f1", "cream", x, z, 0.95, 1.95, 0.35, 0.30, 24);
      for (var k = 0; k < 8; k++) {
        var a = k / 8 * Math.PI * 2, gp = new THREE.ConeGeometry(0.11, 0.9, 4); gp.translate(0, 0.45, 0);
        gp.rotateZ(-0.12); gp.translate(0.31, 0, 0); gp.rotateY(a); gp.translate(x - OX, 1.0, z - OZ); put("f1", "gold", gp);
      }
      cyl("f1", "column", x, z, 1.95, LV.floor2, 0.30, 0.285, 24);
      cyl("f2", "column", x, z, LV.floor2, LV.roof, 0.285, 0.235, 24);
      var c0 = ft - 1.80, c1 = ft - 0.95;
      cyl("roof", "cream", x, z, c0, c1 - 0.12, 0.235, 0.36, 24);
      for (var ring = 0; ring < 2; ring++) for (var k2 = 0; k2 < 8; k2++) {
        var a2 = (k2 + ring * 0.5) / 8 * Math.PI * 2, lf = new THREE.ConeGeometry(0.1, 0.36, 4); lf.scale(1, 1, 0.45); lf.translate(0, 0.18, 0);
        lf.rotateZ(-0.38); lf.translate(0.24 + ring * 0.06, 0, 0); lf.rotateY(a2); lf.translate(x - OX, c0 + 0.03 + ring * 0.26, z - OZ); put("roof", "cream", lf);
      }
      for (var v = 0; v < 4; v++) { var a3 = Math.PI / 4 + v * Math.PI / 2, vg = new THREE.SphereGeometry(0.075, 8, 6); vg.translate(x + 0.38 * Math.cos(a3) - OX, c1 - 0.2, z + 0.38 * Math.sin(a3) - OZ); put("roof", "cream", vg); }
      B("roof", "white", x - 0.46, x + 0.46, c1 - 0.12, c1, z - 0.46, z + 0.46);
    }
    M.columns.xs.forEach(function (x) { column(x, M.columns.z); });
    (M.bayColumns ? M.bayColumns.pts : []).forEach(function (p) { column(p[0], p[1]); });
  })();

  /* ---------------- восьмигранная башня: стекло над кровлей, карниз, две арки (фото 1209–1212, 1225) ---------------- */
  (function () {
    var top = LV.octagonTop, g0 = LV.octagonGlass;
    slab("roof", "white", octPts(-0.2), null, g0, top - 0.18);
    slab("roof", "gold", octPts(-0.22), null, top - 0.18, top);
    slab("roof", "soffit", octPts(-0.21), null, g0 - 0.04, g0);
    slab("f1", "floor", octPts(), null, -0.25, 0);
    [[op[0], op[1]], [op[7], op[0]], [op[1], rNE], [octFront, op[7]]].forEach(function (p, k) {
      curtain(p[0], p[1], LV.roof, g0, { cols: k === 1 ? 3 : (k === 2 ? 1 : 2), transoms: [9.0, 10.5], post: 0.14, postMat: "silver" });
      seg("f1", "stone", p[0][0], p[0][1], p[1][0], p[1][1], 0, LV.floor2 - 0.3, 0.15, 0.15, 0);
      seg("f2", "stone", p[0][0], p[0][1], p[1][0], p[1][1], LV.floor2, LV.roof - 0.3, 0.15, 0.15, 0);
    });
    var cx = (oct.x0 + oct.x1) / 2, cz = (oct.z0 + oct.z1) / 2, Rc = LV.octagonCrown - top;
    [Math.PI / 4, -Math.PI / 4].forEach(function (ang) {
      var s = new THREE.Shape(), n = 24; s.moveTo(Rc, 0);
      for (var i = 1; i <= n; i++) { var t = Math.PI * i / n; s.lineTo(Rc * Math.cos(t), Rc * Math.sin(t)); }
      for (var j = n; j >= 0; j--) { var t2 = Math.PI * j / n; s.lineTo((Rc - 0.28) * Math.cos(t2), (Rc - 0.28) * Math.sin(t2)); }
      var g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, -0.04 + (ang > 0 ? 0.0 : 0.0));
      g.rotateY(ang); g.translate(cx - OX, top, cz - OZ); put("roof", "silver", g);
    });
  })();

