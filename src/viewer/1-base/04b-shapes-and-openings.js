  /* продолжение 04a: коробки, стены по линии, плиты, восьмигранник, проёмы и их заполнение */
  function B(group, mat, x0, x1, y0, y1, z0, z1) {
    if (Math.abs(x1 - x0) < 1e-4 || Math.abs(y1 - y0) < 1e-4 || Math.abs(z1 - z0) < 1e-4) return;
    var g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
    g.translate((x0 + x1) / 2 - OX, (y0 + y1) / 2, (z0 + z1) / 2 - OZ);
    put(group, mat, g);
  }
  // стена/полоса по линии (x1,z1)-(x2,z2); off — смещение наружу от оси
  function seg(group, mat, x1, z1, x2, z2, y0, y1, t, ext, off) {
    var dx = x2 - x1,
      dz = z2 - z1,
      len = Math.hypot(dx, dz);
    if (len < 1e-3 || y1 <= y0) return;
    var g = new THREE.BoxGeometry(len + (ext || 0), y1 - y0, t);
    g.rotateY(-Math.atan2(dz, dx));
    var nx = dz / len,
      nz = -dx / len;
    off = off || 0;
    g.translate((x1 + x2) / 2 + nx * off - OX, (y0 + y1) / 2, (z1 + z2) / 2 + nz * off - OZ);
    put(group, mat, g);
  }
  function cyl(group, mat, x, z, y0, y1, r0, r1, n) {
    var g = new THREE.CylinderGeometry(r1, r0, y1 - y0, n || 20);
    g.translate(x - OX, (y0 + y1) / 2, z - OZ);
    put(group, mat, g);
  }
  function shapeOf(pts, holes) {
    var s = new THREE.Shape(
      pts.map(function (p) {
        return new THREE.Vector2(p[0] - OX, -(p[1] - OZ));
      })
    );
    (holes || []).forEach(function (h) {
      s.holes.push(
        new THREE.Path(
          h.map(function (p) {
            return new THREE.Vector2(p[0] - OX, -(p[1] - OZ));
          })
        )
      );
    });
    return s;
  }
  function slab(group, mat, pts, holes, y0, y1) {
    var g = new THREE.ExtrudeGeometry(shapeOf(pts, holes), { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, y0, 0);
    put(group, mat, g);
  }
  function rect(x0, z0, x1, z1) {
    return [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1]
    ];
  }
  var oct = M.octagon;
  // восьмигранник: 0 С-З, 1 С-В, 2 В-С, 3 В-Ю, 4 Ю-В, 5 Ю-З, 6 З-Ю, 7 З-С; inset > 0 — внутрь
  function octPts(inset) {
    var i = inset || 0,
      c = Math.max(0.1, oct.cut - i * (Math.SQRT2 - 1)),
      x0 = oct.x0 + i,
      x1 = oct.x1 - i,
      z0 = oct.z0 + i,
      z1 = oct.z1 - i;
    return [
      [x0 + c, z0],
      [x1 - c, z0],
      [x1, z0 + c],
      [x1, z1 - c],
      [x1 - c, z1],
      [x0 + c, z1],
      [x0, z1 - c],
      [x0, z0 + c]
    ];
  }
  function polyArea(p) {
    var s = 0;
    for (var i = 0; i < p.length; i++) {
      var q = p[(i + 1) % p.length];
      s += p[i][0] * q[1] - q[0] * p[i][1];
    }
    return Math.abs(s) / 2;
  }
  function centroid(p) {
    var x = 0,
      z = 0;
    p.forEach(function (q) {
      x += q[0];
      z += q[1];
    });
    return [x / p.length, z / p.length];
  }
  // уровни → группы (для скрытия этажей)
  function byLevels(y0, y1, fn) {
    // кусок, разрезанный по этажам, остаётся одной частью
    var own = !dSticky && !dHold;
    if (own) {
      dHold = true;
      dAuto = null;
    }
    [
      ["f1", -99, LV.floor2],
      ["f2", LV.floor2, LV.roof],
      ["roof", LV.roof, 99]
    ].forEach(function (L) {
      var a = Math.max(y0, L[1]),
        b = Math.min(y1, L[2]);
      if (b - a > 1e-3) fn(L[0], a, b);
    });
    if (own) {
      dHold = false;
      dAuto = null;
    }
  }
  function hold(name, fn) {
    // несколько кусков (на разных этажах) — одна часть
    var own = !dSticky && !dHold;
    nm(name);
    if (own) {
      dHold = true;
      dAuto = null;
    }
    fn();
    if (own) {
      dHold = false;
      dAuto = null;
    }
  }
  function grpAt(y) {
    return y < LV.floor2 ? "f1" : y < LV.roof ? "f2" : "roof";
  }

  // ребро стены с параметром s вдоль неё и наружной нормалью n
  function edgeOf(a, b, o) {
    var dx = b[0] - a[0],
      dz = b[1] - a[1],
      len = Math.hypot(dx, dz),
      e = o || {};
    e.a = a;
    e.b = b;
    e.len = len;
    e.ux = dx / len;
    e.uz = dz / len;
    e.nx = dz / len;
    e.nz = -dx / len;
    e.ang = -Math.atan2(dz, dx);
    return e;
  }
  function ptE(e, s, off) {
    return [e.a[0] + e.ux * s + e.nx * (off || 0), e.a[1] + e.uz * s + e.nz * (off || 0)];
  }
  function boxE(group, mat, e, sa, sb, y0, y1, off, t) {
    if (sb - sa < 1e-3 || y1 - y0 < 1e-3) return;
    var g = new THREE.BoxGeometry(sb - sa, y1 - y0, t);
    g.rotateY(e.ang);
    var p = ptE(e, (sa + sb) / 2, off);
    g.translate(p[0] - OX, (y0 + y1) / 2, p[1] - OZ);
    put(group, mat, g);
  }
  var T = 0.35; // толщина наружных стен (условно)

  // стена с проёмами: ops = [{s0,s1,y0,y1,fill(e,op)}]; стена режется на прямоугольники
  function wallOpen(e, mat, y0, y1, ops, extA, extB) {
    var cuts = [0, e.len];
    ops.forEach(function (o) {
      cuts.push(Math.max(0, o.s0), Math.min(e.len, o.s1));
    });
    cuts = cuts
      .filter(function (v, i, arr) {
        return arr.indexOf(v) === i;
      })
      .sort(function (p, q) {
        return p - q;
      });
    for (var i = 0; i < cuts.length - 1; i++) {
      var sa = cuts[i],
        sb = cuts[i + 1];
      if (sb - sa < 1e-3) continue;
      var cov = ops
        .filter(function (o) {
          return o.s0 <= sa + 1e-4 && o.s1 >= sb - 1e-4;
        })
        .map(function (o) {
          return [o.y0, o.y1];
        })
        .sort(function (p, q) {
          return p[0] - q[0];
        });
      var ya = y0,
        solids = [];
      cov.forEach(function (c) {
        if (c[0] > ya) solids.push([ya, Math.min(c[0], y1)]);
        ya = Math.max(ya, c[1]);
      });
      if (ya < y1) solids.push([ya, y1]);
      var ea = i === 0 ? (extA == null ? T / 2 : extA) : 0,
        eb = i === cuts.length - 2 ? (extB == null ? T / 2 : extB) : 0;
      solids.forEach(function (sy) {
        var up = sy[0] > y0 + 0.01,
          dn = sy[1] < y1 - 0.01;
        nm(
          !cov.length
            ? i > 0 && i < cuts.length - 2
              ? "Простенок"
              : "Участок стены"
            : up && dn
              ? "Стена между проёмами"
              : up
                ? "Стена над проёмом"
                : "Стена под проёмом"
        );
        byLevels(sy[0], sy[1], function (g, a, b) {
          boxE(g, mat, e, sa - ea, sb + eb, a, b, 0, T);
        });
      });
    }
    ops.forEach(function (o) {
      if (!o.fill) return;
      if (o.name)
        el(o.zone || zoneNow(), o.name, o.info || { src: dCur && dCur.info.src }, function () {
          o.fill(e, o);
        });
      else o.fill(e, o);
    });
  }
  // заполнение проёма: стекло в глубине и переплёт
  function fillWindow(e, o) {
    var off = T / 2 - (o.depth == null ? 0.2 : o.depth),
      w = o.s1 - o.s0;
    nm("Стекло");
    byLevels(o.y0, o.y1, function (g, a, b) {
      boxE(g, o.glassMat || "winGlass", e, o.s0, o.s1, a, b, off - 0.03, 0.04);
    });
    var cols = o.cols || 1,
      fr = o.frame || "bronzeFrame";
    for (var k = 0; k <= cols; k++) {
      var s = o.s0 + w * (o.colPos ? o.colPos[k] : k / cols),
        half = k === 0 || k === cols ? 0.04 : 0.022;
      nm(k === 0 ? "Левая стойка рамы" : k === cols ? "Правая стойка рамы" : "Импост " + k);
      byLevels(o.y0, o.y1, function (g, a, b) {
        boxE(g, fr, e, s - half, s + half, a, b, off, 0.09);
      });
    }
    [o.y0 + 0.03, o.y1 - 0.03].concat(o.trans || []).forEach(function (y, i) {
      nm(i === 0 ? "Нижняя планка рамы" : i === 1 ? "Верхняя планка рамы" : "Ригель на " + hy(y));
      boxE(grpAt(y), fr, e, o.s0, o.s1, y - 0.024, y + 0.024, off, 0.09);
    });
    if (o.sill) {
      nm("Белый отлив под окном");
      boxE(grpAt(o.y0), "white", e, o.s0 - 0.08, o.s1 + 0.08, o.y0 - 0.06, o.y0, T / 2 + 0.03, 0.12);
    }
  }
  // витрина: стекло, дверь, короб роллеты
  function fillShop(e, o) {
    var off = T / 2 - 0.12,
      head = o.glassTop || o.y1 - 0.4;
    nm("Стекло витрины");
    boxE("f1", "glass", e, o.s0, o.s1, o.y0, head, off - 0.02, 0.04);
    nm("Короб над витриной");
    boxE("f1", o.boxMat || "mullion", e, o.s0, o.s1, head, o.y1, T / 2 - 0.05, 0.3);
    [o.s0 + 0.03, o.s1 - 0.03].concat(o.mull || []).forEach(function (s, i) {
      nm(i === 0 ? "Левая стойка витрины" : i === 1 ? "Правая стойка витрины" : "Стойка витрины " + (i - 1));
      boxE("f1", "bronzeFrame", e, s - 0.028, s + 0.028, o.y0, head, off, 0.08);
    });
    nm("Ригель над стеклом");
    boxE("f1", "bronzeFrame", e, o.s0, o.s1, head - 0.06, head, off, 0.08);
    if (o.door) {
      nm("Перемычка над дверью");
      boxE("f1", "bronzeFrame", e, o.door[0], o.door[1], 2.15, 2.22, off + 0.01, 0.09);
      [o.door[0], o.door[1]].forEach(function (s, i) {
        nm(i ? "Правая стойка двери" : "Левая стойка двери");
        boxE("f1", "bronzeFrame", e, s - 0.04, s + 0.04, 0, 2.2, off + 0.01, 0.09);
      });
    }
    if (o.shutter) {
      // закрытая роллета во всю высоту (фото 1252)
      nm("Полотно роллеты");
      boxE("f1", "shutter", e, o.s0 + 0.05, o.s1 - 0.05, 0, head, off + 0.06, 0.05);
      for (var ys = 0.14, q = 1; ys < head - 0.05; ys += 0.14, q++) {
        nm("Ламель роллеты " + q);
        boxE("f1", "slat", e, o.s0 + 0.06, o.s1 - 0.06, ys - 0.007, ys + 0.007, off + 0.085, 0.012);
      }
      [o.s0 + 0.05, o.s1 - 0.05].forEach(function (sg, i) {
        nm(i ? "Правая направляющая роллеты" : "Левая направляющая роллеты");
        boxE("f1", "slat", e, sg - 0.035, sg + 0.035, 0, head, off + 0.07, 0.07);
      });
    }
  }

  // восточный 1-й этаж: проёмы в гранитных простенках — по типу
  // (фото 1289/1290): стеклянная дверь, окно с подоконной стенкой, белый ПВХ
  function fillEast(e, o) {
    var k = o.kind,
      pvc = k === "pvcDoor" || k === "pvcWindow",
      fr = pvc ? "pvc" : "bronzeFrame",
      fw = pvc ? 0.045 : 0.03;
    var off = T / 2 - 0.14,
      y1 = o.y1,
      s0 = o.s0,
      s1 = o.s1,
      w = s1 - s0,
      tr = 2.25;
    var nv = 0;
    function bar(sa, sb, ya, yb, d) {
      boxE("f1", fr, e, sa, sb, ya, yb, off + (d || 0), 0.08);
    }
    function vert(s, ya, yb) {
      nm("Стойка " + ++nv);
      bar(s - fw, s + fw, ya, yb);
    }
    function hor(y, sa, sb) {
      nm(y > y1 - 0.1 ? "Верхняя планка рамы" : "Ригель на " + hy(y));
      bar(sa, sb, y - fw, y + fw);
    }
    function sillWall(sa, sb, h) {
      nm("Гранитная стенка под окном");
      boxE("f1", "redGranite", e, sa, sb, 0, h, T / 2 - 0.07, 0.14);
      nm("Подоконник");
      boxE("f1", pvc ? "pvc" : "darkStep", e, sa - 0.02, sb + 0.02, h - 0.04, h, T / 2 + 0.01, 0.16);
    }
    nm("Стекло");
    boxE("f1", "winGlass", e, s0, s1, 0, y1, off - 0.03, 0.04);
    vert(s0 + fw, 0, y1);
    vert(s1 - fw, 0, y1);
    hor(y1 - fw, s0, s1);
    if (k === "window" || k === "pvcWindow") {
      // окно ПВХ (В-020, фото 1289): узкая — широкая — узкая створки; обычное окно — три равные
      var sill = o.sill || 0.9;
      sillWall(s0, s1, sill);
      hor(sill + fw, s0, s1);
      hor(tr, s0, s1);
      (pvc ? [0.23, 0.77] : [1 / 3, 2 / 3]).forEach(function (c) {
        vert(s0 + w * c, sill, y1);
      });
    } else if (k === "pvcDoor") {
      // белый блок ПВХ (В-010, фото 1289): с юга окно с подоконником, посередине двустворчатая дверь,
      // с севера узкое стекло до пола; s0 — северный край
      var d0 = s0 + w * 0.27,
        d1 = s0 + w * 0.73,
        dm = d1 - (d1 - d0) * 0.3; // узкая створка — с южной стороны
      sillWall(d1, s1, 0.9);
      hor(0.9 + fw, d1, s1);
      hor(tr, s0, s1);
      vert(d0, 0, y1);
      vert(d1, 0, y1);
      vert(dm, 0, tr);
      nm("Порог двери");
      bar(d0, d1, 0, 0.07);
      nm("Ручка двери");
      boxE("f1", "steel", e, dm - 0.16, dm - 0.13, 0.85, 1.3, off + 0.07, 0.03);
    } else {
      // glassDoor / shopDoor: витраж до пола, створка двери, фрамуга
      var dw = 0.95,
        da = k === "glassDoor" ? s1 - 0.25 - dw : (s0 + s1) / 2 - dw / 2,
        db = da + dw;
      hor(tr, s0, s1);
      vert(da, 0, tr);
      vert(db, 0, tr);
      nm("Порог двери");
      bar(da, db, 0, 0.07);
      nm("Ручка двери");
      boxE("f1", "steel", e, db - 0.15, db - 0.12, 0.8, 1.5, off + 0.08, 0.03);
    }
  }
