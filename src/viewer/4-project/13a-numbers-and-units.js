  /* ---------------- слой «Банкомат и киоски» (раньше «Вывески») ---------------- */
  function drawText(g, txt, x, y, maxW, px, font, col, weight) {
    var size = px;
    g.font = (weight || "700") + " " + size + "px " + (font || "Arial, Helvetica, sans-serif");
    while (g.measureText(txt).width > maxW && size > 8) {
      size -= 2;
      g.font = (weight || "700") + " " + size + "px " + (font || "Arial, Helvetica, sans-serif");
    }
    g.fillStyle = col;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(txt, x, y);
  }
  function sign(w, h, draw, opts) {
    opts = opts || {};
    var ppm = opts.ppm || 96,
      c = document.createElement("canvas");
    c.width = Math.min(2048, Math.round(w * ppm));
    c.height = Math.min(2048, Math.round(h * ppm));
    draw(c.getContext("2d"), c.width, c.height);
    var tx = new THREE.CanvasTexture(c);
    tx.encoding = THREE.sRGBEncoding;
    tx.anisotropy = 4;
    var m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({
        map: tx,
        roughness: opts.rough || 0.7,
        transparent: !!opts.cut,
        alphaTest: opts.cut ? 0.35 : 0,
        side: THREE.FrontSide
      })
    );
    m.name = "sign:" + (opts.name || "");
    m.renderOrder = 7;
    groups.signs.add(m);
    return m;
  }
  function onEdge(m, e, s, y, off) {
    var p = ptE(e, s, off);
    m.rotation.y = e.ang + Math.PI;
    m.position.set(p[0] - OX, y, p[1] - OZ);
  }
  function at(m, x, y, z, ry) {
    m.position.set(x - OX, y, z - OZ);
    m.rotation.y = ry || 0;
  }
  function banner(txt, sub) {
    return function (g, w, h) {
      g.fillStyle = "#1f8a80";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#ffffff";
      g.fillRect(0, h * 0.7, w, h * 0.16);
      g.fillStyle = "#f2c94c";
      g.beginPath();
      g.arc(w * 0.5, h * 0.18, h * 0.07, 0, 7);
      g.fill();
      drawText(g, txt, w / 2, h * 0.42, w * 0.9, h * 0.16, null, "#ffffff", "800");
      drawText(g, sub || "Nurli Kelajak", w / 2, h * 0.78, w * 0.85, h * 0.09, null, "#1f8a80", "700");
    };
  }
  (function () {
    // владелец, 20.11.2026: чистое здание — без баннеров и вывесок арендаторов; в слое остаются банкомат и киоски
    var am = M.atm,
      atm = sign(
        am.x1 - am.x0 - 0.1,
        0.36,
        function (g, w, h) {
          g.fillStyle = "#0d47a1";
          g.fillRect(0, 0, w, h);
          drawText(g, "BANKOMAT", w / 2, h / 2, w * 0.9, h * 0.7, null, "#ffffff", "800");
        },
        { name: "bankomat" }
      );
    at(atm, (am.x0 + am.x1) / 2, LV.ground + am.h - 0.25, am.z1 + 0.012);
    inEl(atmEl, function () {
      tagMesh(atm, "Табличка BANKOMAT");
    });
  })();

  buildProject(); // проект (папка src/project/): новое и убираемое — до сборки объектов
  flush();

  /* ---------------- номера деталей: зона-элемент.часть; элементы — по порядку вдоль фасада, части — в порядке
     постройки (снизу вверх, слева направо) ---------------- */
  var ZONES = {
    "Ф": { name: "Главный фасад", axis: "x" },
    "З": { name: "Западный фасад", axis: "z" },
    "В": { name: "Восточный фасад", axis: "z" },
    "С": { name: "Задний фасад", axis: "x" },
    "К": { name: "Кровля и свод", axis: "x" },
    "Б": { name: "Восьмигранная башня", axis: "y" },
    "И": { name: "Интерьер", axis: "x" },
    "П": { name: "Подвал", axis: "x" },
    "У": { name: "Участок", axis: "z" },
    "Т": { name: "Банкомат и киоски", axis: "x" },
    "Н": { name: "Проект", axis: "x" }
  };
  var ZORDER = ["Ф", "З", "В", "С", "К", "Б", "И", "П", "У", "Т", "Н"];
  var detByCode = {};
  (function numberDetails() {
    function key(bb, ax) {
      var c = bb.getCenter(new THREE.Vector3()),
        r = function (v) {
          return Math.round(v * 20);
        };
      var main = ax === "x" ? c.x : ax === "z" ? c.z : c.y;
      return [r(main), r(c.y), r(c.x), r(c.z)];
    }
    function cmp(a, b) {
      for (var i = 0; i < 4; i++) if (a._k[i] !== b._k[i]) return a._k[i] - b._k[i];
      return a._i - b._i;
    }
    // страховка: кусок, не попавший ни в один элемент, всё равно получает номер — в элементе «Прочие детали» своей зоны
    var GZ = { f1: "И", f2: "И", roof: "К", site: "У", trees: "У", plot: "У", signs: "Т", b: "П" },
      spare = {};
    DET.orphans = DET.parts.filter(function (p) {
      return !p.el;
    });
    DET.orphans.forEach(function (p) {
      var z = GZ[Object.keys(p.groups)[0]] || "У";
      var e = spare[z] || (spare[z] = { zone: z, name: "Прочие детали", info: {}, parts: [], bb: new THREE.Box3() });
      if (!e.parts.length) DET.els.push(e);
      p.el = e;
      e.parts.push(p);
      e.bb.union(p.bb);
    });
    var byZone = {};
    DET.els.forEach(function (e, i) {
      e._i = i;
      if (e.parts.length) (byZone[e.zone] = byZone[e.zone] || []).push(e);
    });
    Object.keys(byZone).forEach(function (z) {
      if (z === "Н") return; // проект нумеруется своими номерами изменений (numberProject)
      var ax = (ZONES[z] || { axis: "x" }).axis,
        list = byZone[z];
      list.forEach(function (e) {
        e._k = key(e.bb, ax);
      });
      list.sort(cmp);
      var w = Math.max(3, String(list.length).length);
      list.forEach(function (e, n) {
        e.code = z + "-" + String(n + 1).padStart(w, "0");
        detByCode[e.code] = e;
        var pw = Math.max(2, String(e.parts.length).length);
        e.parts.forEach(function (p, j) {
          p.code = e.code + "." + String(j + 1).padStart(pw, "0");
          detByCode[p.code] = p;
        });
      });
    });
  })();
  numberProject();

  /* ---------------- units (помещения) ---------------- */
  var KIND = { trade: 0x3f9c8f, service: 0xa58f6c, stair: 0x7a6fb0, office: 0xc5803e, free: 0x9aa0a6 };
  var unitMeshes = [],
    selected = null;
  var floorY = { b: LV.basement, f1: LV.floor1, f2: LV.floor2 };
  M.units.forEach(function (u, idx) {
    var y = floorY[u.floor] + 0.025,
      geom,
      pts;
    if (u.slab) {
      pts = OUTLINE2;
      geom = new THREE.ExtrudeGeometry(
        shapeOf(
          OUTLINE2,
          holes2.concat(
            M.units
              .filter(function (v) {
                return v.floor === "f2" && v.poly && v !== u && !v.flight; // лестницы уже в holes2
              })
              .map(function (v) {
                return v.poly;
              })
          )
        ),
        { depth: 0.02, bevelEnabled: false }
      );
    } else if (u.oct) {
      pts = octPts(0.2);
      geom = new THREE.ExtrudeGeometry(shapeOf(pts), { depth: 0.02, bevelEnabled: false });
    } else {
      pts = u.poly;
      geom = new THREE.ExtrudeGeometry(shapeOf(pts), { depth: 0.02, bevelEnabled: false });
    }
    geom.rotateX(-Math.PI / 2);
    geom.translate(0, y, 0);
    var approx = u.status === "approx";
    var mat = new THREE.MeshStandardMaterial({
      color: KIND[u.kind] || 0x999999,
      map: approx ? texHatch : null,
      transparent: true,
      opacity: u.slab ? 0.0 : 0.55,
      roughness: 0.8,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2
    });
    if (approx) {
      texHatch.repeat.set(0.6, 0.6);
    }
    var m = new THREE.Mesh(geom, mat);
    m.renderOrder = 3;
    m.userData.unit = u;
    m.userData.baseOpacity = u.slab ? 0.0 : 0.55;
    // контур
    var lp = pts.map(function (p) {
      return new THREE.Vector3(p[0] - OX, y + 0.03, p[1] - OZ);
    });
    var line = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(lp),
      approx
        ? new THREE.LineDashedMaterial({ color: 0x5b3a12, dashSize: 0.5, gapSize: 0.35 })
        : new THREE.LineBasicMaterial({ color: 0x1d2b2f })
    );
    if (approx) line.computeLineDistances();
    line.visible = !u.slab;
    m.add(line);
    m.userData.line = line;
    u._pts = pts;
    u._modelArea = u.slab ? null : polyArea(pts);
    u._c = centroid(pts);
    u._id = idx;
    if (u.slab) u._c = [6.5, 16];
    groups[u.floor].add(m);
    unitMeshes.push(m);
    m.visible = false;
  });
  function worldWithUVHatch() {
    unitMeshes.forEach(function (m) {
      if (m.material.map) worldUV(m.geometry, 2.0);
    });
  }
  worldWithUVHatch();

  /* ---------------- area check ---------------- */
  var footprint = polyArea(OUTLINE);
