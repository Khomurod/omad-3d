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

  /* ---------------- главный вход: прямая стеклянная стенка со скосами, внизу ниша с дверями ----------------
     План 2-го этажа 2004 г. и слова владельца 08.12.2026 (размеры — M.frontBay). Контур — bayTop / bayLow из 05a. */
  (function () {
    var yN = fb.nicheTop,
      dr = fb.doors,
      TR = [4.65, 6.2, 7.75],
      DOC = { src: "doc", note: "План 2-го этажа 2004 г.; форму подтвердил владелец 08.12.2026." };
    // нижняя часть скоса (у ниши): стекло и две стойки; имена свои, чтобы не повторять части curtain
    function lowGlass(e, y0, y1) {
      nm("Стекло внизу");
      boxE("f1", "glass", e, 0, e.len, y0, y1, 0, 0.04);
      nm("Стойка внизу у фасада");
      boxE("f1", "bronzeFrame", e, -0.03, 0.03, y0, y1, 0, 0.12);
      nm("Стойка внизу у ниши");
      boxE("f1", "bronzeFrame", e, e.len - 0.03, e.len + 0.03, y0, y1, 0, 0.12);
    }
    // скосы: обходим контур с востока на запад, тогда нормаль смотрит наружу
    [
      ["Скос стеклянного входа (восток)", bayTop[0], bayTop[1], bayLow[0], bayLow[1]],
      ["Скос стеклянного входа (запад)", bayTop[2], bayTop[3], bayLow[2], bayLow[3]]
    ].forEach(function (c) {
      el("Ф", c[0], DOC, function () {
        nm("Цоколь");
        seg("f1", "plinth", c[3][0], c[3][1], c[4][0], c[4][1], LV.ground, 0, 0.3, 0.3, 0);
        lowGlass(edgeOf(c[3], c[4]), 0, yN);
        curtain(c[1], c[2], yN, LV.portalHub, { step: 0.8, transoms: TR });
      });
    });
    var eF = edgeOf(bayTop[1], bayTop[2]); // передняя стенка над нишей, с востока на запад
    el("Ф", "Передняя стенка стеклянного входа", DOC, function () {
      curtain(bayTop[1], bayTop[2], yN, LV.portalHub, { step: 0.8, transoms: TR });
      nm("Тёмная балка над нишей");
      boxE("f1", "mullion", eF, -0.05, eF.len + 0.05, yN - 0.05, yN + 0.2, 0.06, 0.12);
    });
    el("Ф", "Кровля стеклянного входа", DOC, function () {
      nm("Белая плита кровли");
      slab("roof", "white", bayTop, null, LV.portalHub - 0.1, LV.portalHub + 0.06);
    });
    // ниша: стекло на fb.niche глубже; проёмы дверей — s от восточного угла ниши
    var eN = edgeOf(bayLow[1], bayLow[2]),
      mid = eN.len / 2,
      dE = [mid - dr.sideAt - dr.side / 2, mid - dr.sideAt + dr.side / 2],
      dA = [mid - dr.auto / 2, mid + dr.auto / 2],
      dW = [mid + dr.sideAt - dr.side / 2, mid + dr.sideAt + dr.side / 2];
    el(
      "Ф",
      "Ниша входа",
      {
        src: "doc",
        note: "Внизу на всю ширину входа стекло на 0,40 м глубже; верх ниши чуть выше дверей (владелец, 08.12.2026)."
      },
      function () {
        nm("Потолок ниши");
        slab("f1", "soffit", [bayLow[1], bayTop[1], bayTop[2], bayLow[2]], null, yN - 0.12, yN);
        nm("Цоколь");
        seg("f1", "plinth", bayLow[1][0], bayLow[1][1], bayLow[2][0], bayLow[2][1], LV.ground, 0, 0.3, 0.3, 0);
        [
          [0, dE[0]],
          [dE[1], dA[0]],
          [dA[1], dW[0]],
          [dW[1], eN.len]
        ].forEach(function (g, i) {
          nm("Стекло между дверями " + (i + 1));
          boxE("f1", "glass", eN, g[0], g[1], 0, dr.h, 0, 0.04);
        });
        nm("Стекло над дверями");
        boxE("f1", "glass", eN, 0, eN.len, dr.h, yN - 0.12, 0, 0.04);
        [0, dE[0], dE[1], dA[0], dA[1], dW[0], dW[1], eN.len].forEach(function (s, i) {
          nm("Стойка " + (i + 1));
          boxE("f1", "bronzeFrame", eN, s - 0.035, s + 0.035, 0, yN - 0.12, 0, 0.12);
        });
        nm("Ригель над дверями");
        boxE("f1", "bronzeFrame", eN, 0, eN.len, dr.h - 0.03, dr.h + 0.03, 0, 0.11);
      }
    );
    // рамка створки: стойки и перекладины одной частью
    function leafFrame(name, s0, s1, y1) {
      part(name);
      boxE("f1", "bronzeFrame", eN, s0, s0 + 0.05, 0.03, y1, -0.02, 0.06);
      boxE("f1", "bronzeFrame", eN, s1 - 0.05, s1, 0.03, y1, -0.02, 0.06);
      boxE("f1", "bronzeFrame", eN, s0, s1, 0.03, 0.13, -0.02, 0.06);
      boxE("f1", "bronzeFrame", eN, s0, s1, y1 - 0.05, y1, -0.02, 0.06);
      endPart();
    }
    el(
      "Ф",
      "Раздвижная дверь главного входа",
      {
        src: "doc",
        note: "Автоматическая, открывается сама, ручек нет (владелец, 08.12.2026). Ширина ≈ 2,4 м — условно."
      },
      function () {
        var m = (dA[0] + dA[1]) / 2;
        [
          ["Восточная створка", dA[0] + 0.035, m],
          ["Западная створка", m, dA[1] - 0.035]
        ].forEach(function (c) {
          nm(c[0]);
          boxE("f1", "glass", eN, c[1] + 0.03, c[2] - 0.03, 0.08, dr.h - 0.08, -0.02, 0.02);
          leafFrame("Рама: " + c[0].toLowerCase(), c[1], c[2], dr.h - 0.03);
        });
        nm("Короб привода над дверью");
        boxE("f1", "mullion", eN, dA[0] - 0.05, dA[1] + 0.05, dr.h + 0.03, dr.h + 0.25, 0.1, 0.16);
        nm("Порог");
        boxE("f1", "bronzeFrame", eN, dA[0], dA[1], 0, 0.03, 0, 0.14);
      }
    );
    [
      ["Дверь с ручкой (восток)", dE],
      ["Дверь с ручкой (запад)", dW]
    ].forEach(function (c) {
      el(
        "Ф",
        c[0],
        { src: "doc", note: "Обычная распашная дверь с ручкой (владелец, 08.12.2026). Ширина ≈ 0,9 м — условно." },
        function () {
          var s0 = c[1][0] + 0.035,
            s1 = c[1][1] - 0.035,
            east = c[1] === dE,
            sh = east ? s0 + 0.12 : s1 - 0.12; // ручка у края, дальнего от раздвижной двери
          nm("Полотно двери");
          boxE("f1", "glass", eN, s0 + 0.03, s1 - 0.03, 0.08, dr.h - 0.08, -0.02, 0.02);
          leafFrame("Рама двери", s0, s1, dr.h - 0.03);
          nm("Ручка");
          boxE("f1", "steel", eN, sh - 0.016, sh + 0.016, 0.85, 1.4, 0.07, 0.03);
          nm("Порог");
          boxE("f1", "bronzeFrame", eN, c[1][0], c[1][1], 0, 0.03, 0, 0.14);
        }
      );
    });
    // буквы OMAD: крупные кремовые объёмные буквы ≈ 1 м на передней стенке над нишей (фото 1207, старое фото 08)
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
    el(
      "Ф",
      "Буквы OMAD над входом",
      { src: "photo", note: "Кремовые объёмные буквы ≈ 1 м на стекле над нишей, по фото 1207 (владелец, 08.12.2026)." },
      function () {
        var c = eF.len / 2;
        letter("D", eF, c - 1.65);
        letter("A", eF, c - 0.55);
        letter("M", eF, c + 0.55);
        letter("O", eF, c + 1.65);
      }
    );
  })();
