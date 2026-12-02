  /* ---------------- стеклянный свод и портал над входом ---------------- */
  var vcx = (vault.x0 + vault.x1) / 2,
    vR = (vault.x1 - vault.x0) / 2;
  (function () {
    var rx = vR,
      ry = LV.vaultTop - LV.vaultSpring,
      ys = LV.vaultSpring,
      N = 32,
      zEnd = vault.z1 - 0.7;
    var pos = [],
      nor = [];
    for (var i = 0; i < N; i++) {
      var t0 = (Math.PI * i) / N,
        t1 = (Math.PI * (i + 1)) / N;
      var p0 = [vcx + rx * Math.cos(t0), ys + ry * Math.sin(t0)],
        p1 = [vcx + rx * Math.cos(t1), ys + ry * Math.sin(t1)];
      var n0 = [Math.cos(t0) / rx, Math.sin(t0) / ry],
        n1 = [Math.cos(t1) / rx, Math.sin(t1) / ry];
      var l0 = Math.hypot(n0[0], n0[1]),
        l1 = Math.hypot(n1[0], n1[1]);
      n0 = [n0[0] / l0, n0[1] / l0];
      n1 = [n1[0] / l1, n1[1] / l1];
      var za = vault.z0 - OZ,
        zb = zEnd - OZ;
      [
        [p0, n0, za],
        [p1, n1, za],
        [p1, n1, zb],
        [p0, n0, za],
        [p1, n1, zb],
        [p0, n0, zb]
      ].forEach(function (q) {
        pos.push(q[0][0] - OX, q[0][1], q[2]);
        nor.push(q[1][0], q[1][1], 0);
      });
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    el(
      "К",
      "Стеклянный свод над атриумом",
      { src: "photo", note: "Высота пяты и замка — по разрезу 2004 г. и фото; шаг арок — по фото." },
      function () {
        nm("Стекло свода");
        put("roof", "glassVault", g);
        for (var z = vault.z0, q = 1; z <= zEnd + 0.01; z += 1.25, q++) {
          nm("Арка свода " + q);
          arcTube("roof", "white", vcx, ys, z, rx + 0.02, 0.07, 24);
        }
        for (var j = 1; j < 8; j++) {
          var t = (Math.PI * j) / 8,
            x = vcx + rx * Math.cos(t),
            y = ys + ry * Math.sin(t);
          var gp = new THREE.BoxGeometry(0.08, 0.08, zEnd - vault.z0);
          gp.translate(x - OX, y, (vault.z0 + zEnd) / 2 - OZ);
          nm("Продольный прогон " + j);
          put("roof", "mullion", gp);
        }
      }
    );
    // задний торец свода: синий «веер» из 8 секторов и кольцо (фото 1241/1242)
    el("К", "Задний торец свода — синий веер", { src: "photo", note: "По фото 1241/1242." }, function () {
      var ge = new THREE.ShapeGeometry(halfDiscShape(rx, 32));
      ge.translate(vcx - OX, ys, vault.z0 - OZ);
      nm("Стекло веера");
      put("roof", "glassVault", ge);
      for (var k = 1; k < 8; k++) {
        nm("Луч веера " + k);
        rib("roof", "mullion", vcx, ys, vault.z0 - 0.04, (Math.PI * k) / 8, 0, rx, 0.08, 0.08);
      }
      nm("Внутреннее полукольцо");
      arcTube("roof", "mullion", vcx, ys, vault.z0 - 0.04, rx * 0.5, 0.05, 16);
      nm("Белая балка у пяты");
      chord("roof", "white", vcx, ys, vault.z0 - 0.04, [-rx - 0.3, 0], [rx + 0.3, 0], 0.15, 0.2);
    });
    // портал: гранёное кольцо (16 граней, грань в замке), золотая кромка, серый откос, синий веер (фото 1207/1208)
    var hub = LV.portalHub,
      Rg = rx,
      Ri = Rg + 0.12,
      Ro = Rg + 1.0,
      zr0 = vault.z1 - 0.9,
      // кольцо в толще антаблемента: ниже +10,05 его закрывает карниз,
      // выше — стоит на карнизе (фото 1207, старое фото 08)
      zr1 = vault.z1 - 0.1;
    var angs = [0];
    for (var a2 = 0; a2 < 16; a2++) angs.push(5.625 + 11.25 * a2);
    angs.push(180);
    function ringShape(r0, r1) {
      var s = new THREE.Shape(),
        pts = angs.map(function (d) {
          return (d * Math.PI) / 180;
        });
      s.moveTo(r1, 0);
      pts.forEach(function (t) {
        s.lineTo(r1 * Math.cos(t), r1 * Math.sin(t));
      });
      pts
        .slice()
        .reverse()
        .forEach(function (t) {
          s.lineTo(r0 * Math.cos(t), r0 * Math.sin(t));
        });
      return s;
    }
    el(
      "Ф",
      "Арка-портал над входом",
      { src: "photo", note: "Гранёное кольцо из 16 граней, синий веер из 12 секторов — по фото 1207/1208." },
      function () {
        var gr = new THREE.ExtrudeGeometry(ringShape(Ri, Ro), {
          depth: zr1 - zr0,
          bevelEnabled: false,
          curveSegments: 1
        });
        gr.translate(vcx - OX, hub, zr0 - OZ);
        nm("Гранёное белое кольцо");
        put("roof", "white", gr);
        var gg = new THREE.ExtrudeGeometry(ringShape(Ro - 0.25, Ro + 0.02), {
          depth: 0.04,
          bevelEnabled: false,
          curveSegments: 1
        });
        gg.translate(vcx - OX, hub, zr1 - OZ);
        nm("Золотая кромка кольца");
        put("roof", "gold", gg);
        var gs = new THREE.ExtrudeGeometry(ringShape(Rg - 0.02, Ri + 0.01), {
          depth: 0.6,
          bevelEnabled: false,
          curveSegments: 1
        });
        gs.translate(vcx - OX, hub, zr0 + 0.2 - OZ);
        nm("Серый откос арки");
        put("roof", "soffit", gs);
        var zf2 = zr0 + 0.5,
          fan = new THREE.ShapeGeometry(halfDiscShape(Rg, 48));
        fan.translate(vcx - OX, hub, zf2 - OZ);
        nm("Синее стекло веера");
        put("roof", "fanArch", fan);
        var NF = 12,
          ir = 0.48 * Rg,
          iv = [];
        for (var r = 1; r < NF; r++) {
          nm("Луч веера " + r);
          rib("roof", "silver", vcx, hub, zf2 + 0.03, (Math.PI * r) / NF, 0, Rg, 0.05, 0.05);
        }
        for (var q = 0; q <= NF; q++) iv.push([ir * Math.cos((Math.PI * q) / NF), ir * Math.sin((Math.PI * q) / NF)]);
        for (var q2 = 0; q2 < NF; q2++) {
          nm("Звено внутреннего кольца " + (q2 + 1));
          chord("roof", "silver", vcx, hub, zf2 + 0.03, iv[q2], iv[q2 + 1], 0.045, 0.05);
        }
        nm("Нижняя балка веера");
        chord("roof", "silver", vcx, hub, zf2 + 0.03, [-Rg, 0.04], [Rg, 0.04], 0.08, 0.06);
      }
    );
  })();

  /* ---------------- гранёный стеклянный вход ---------------- */
  var zf = fb.z + fb.depth + fb.bulge,
    bcx = (fb.x0 + fb.x1) / 2;
  (function () {
    var bayPts = [
      [fb.x1, D],
      [fb.x1, fb.z + fb.depth]
    ]
      .concat(bayArc)
      .concat([
        [fb.x0, fb.z + fb.depth],
        [fb.x0, D]
      ]);
    for (var i = 0; i < bayPts.length - 1; i++)
      (function (a, b, k) {
        el(
          "Ф",
          k === 0
            ? "Боковая грань стеклянного входа (восток)"
            : k === bayPts.length - 2
              ? "Боковая грань стеклянного входа (запад)"
              : "Грань стеклянного входа",
          { src: "photo" },
          function () {
            nm("Цоколь грани");
            seg("f1", "plinth", a[0], a[1], b[0], b[1], LV.ground, 0, 0.3, 0.3, 0);
            var e = curtain(a, b, 0, LV.portalHub, { step: 0.8, transoms: [2.2, 4.65, 6.2, 7.75] });
            nm("Тёмная полоса под буквами");
            boxE("f1", "mullion", e, -0.05, e.len + 0.05, 2.85, 3.05, 0.06, 0.1);
          }
        );
      })(bayPts[i], bayPts[i + 1], i);
    el("Ф", "Кровля стеклянного входа", { src: "photo" }, function () {
      nm("Белая плита кровли");
      slab("roof", "white", bayPts, null, LV.portalHub - 0.1, LV.portalHub + 0.06);
    });
    // стеклянные двери главного входа: две створки в тёмной раме на средней грани,
    // ручки из нержавейки (владелец, 20.11.2026: без арендаторов)
    var fc = bayArc.length / 2 - 1,
      fa = bayArc[fc],
      fbp = bayArc[fc + 1],
      ec = edgeOf(fa, fbp),
      mid = ec.len / 2;
    el(
      "Ф",
      "Двери главного входа",
      { src: "photo", note: "Две стеклянные створки в тёмной раме, ручки из нержавеющей стали." },
      function () {
        [mid - 0.92, mid, mid + 0.92].forEach(function (sd, i) {
          nm(["Левая стойка", "Средняя стойка", "Правая стойка"][i]);
          boxE("f1", "bronzeFrame", ec, sd - 0.035, sd + 0.035, 0, 2.26, 0.07, 0.1);
        });
        nm("Перемычка над дверями");
        boxE("f1", "bronzeFrame", ec, mid - 0.955, mid + 0.955, 2.2, 2.28, 0.07, 0.1);
        nm("Порог");
        boxE("f1", "bronzeFrame", ec, mid - 0.92, mid + 0.92, 0, 0.09, 0.07, 0.08);
        [mid - 0.13, mid + 0.13].forEach(function (sd, i) {
          nm(i ? "Ручка правой створки" : "Ручка левой створки");
          boxE("f1", "steel", ec, sd - 0.016, sd + 0.016, 0.85, 1.4, 0.15, 0.03);
        });
      }
    );
    // буквы OMAD: крупные кремовые объёмные буквы ≈ 0,95 м над входом,
    // по одной на грань и две на средней (фото 1207, старое фото 08)
    function letter(ch, e, sc) {
      var c = document.createElement("canvas");
      c.width = 256;
      c.height = 256;
      var g = c.getContext("2d");
      g.font = "700 236px Georgia, 'Times New Roman', serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      var grd = g.createLinearGradient(0, 30, 0, 230);
      grd.addColorStop(0, "#fbf1d2");
      grd.addColorStop(0.55, "#ecd9a4");
      grd.addColorStop(1, "#c8a55c");
      g.fillStyle = "#6b5326";
      g.fillText(ch, 133, 139);
      g.fillStyle = grd;
      g.fillText(ch, 128, 134);
      var tx = new THREE.CanvasTexture(c);
      tx.encoding = THREE.sRGBEncoding;
      tx.anisotropy = 4;
      var m = new THREE.Mesh(
        new THREE.PlaneGeometry(1.0, 1.0),
        new THREE.MeshStandardMaterial({
          map: tx,
          transparent: true,
          alphaTest: 0.45,
          metalness: 0.25,
          roughness: 0.45
        })
      );
      var p = ptE(e, sc, 0.09);
      m.rotation.y = e.ang + Math.PI;
      m.position.set(p[0] - OX, 3.86, p[1] - OZ);
      m.name = "sign:omad-" + ch;
      m.renderOrder = 7;
      groups.f1.add(m);
      tagMesh(m, "Буква " + ch, "cream");
    }
    var eE = edgeOf(bayArc[fc - 1], fa),
      eW = edgeOf(fbp, bayArc[fc + 2]);
    el(
      "Ф",
      "Буквы OMAD над входом",
      { src: "photo", note: "Кремовые объёмные буквы ≈ 1 м, по фото 1207." },
      function () {
        letter("O", eW, 0.52);
        letter("M", ec, mid + 0.47);
        letter("A", ec, mid - 0.47);
        letter("D", eE, eE.len - 0.52);
      }
    );
  })();
