    /* продолжение 12b (та же функция участка): банкомат, киоски, кадки с самшитом, сосны */
    // банкомат: стоит на земле во весь рост у стенки лестницы главного входа,
    // справа (владелец, 20.11.2026) — слой «Банкомат и киоски»
    var am = M.atm,
      TMP = { note: "Временный объект, не часть здания." };
    atmEl = el(
      "Т",
      "Банкомат у лестницы входа",
      { note: "Стоит на земле у стенки лестницы, справа (владелец, 20.11.2026). Временный объект." },
      function () {
        nm("Корпус");
        B("signs", "white", am.x0, am.x1, G, G + am.h, am.z0, am.z1);
        nm("Экран");
        B("signs", "fanGlass", am.x0 + 0.25, am.x1 - 0.25, G + 1.05, G + 1.6, am.z1, am.z1 + 0.02);
        nm("Козырёк");
        B("signs", "ac", am.x0 + 0.15, am.x1 - 0.15, G + am.h, G + am.h + 0.08, am.z0 + 0.1, am.z1 - 0.1);
      }
    );
    // временные киоски: два белых банкомата и жёлтый киоск у
    // северо-западного угла (фото 1243), киоск у башни (фото 1209)
    [
      [0.25, 1.25],
      [1.35, 2.35]
    ].forEach(function (k) {
      el("Т", "Банкомат у северо-западного угла", TMP, function () {
        nm("Корпус");
        B("signs", "white", k[0], k[1], LT, LT + 2.45, -1.2, -0.2);
        nm("Экран");
        B("signs", "fanGlass", k[0] + 0.1, k[1] - 0.1, LT + 0.9, LT + 1.9, -1.22, -1.19);
      });
    });
    el("Т", "Жёлтый киоск у северо-западного угла", TMP, function () {
      nm("Корпус");
      B("signs", "gold", -1.7, -0.6, WG, WG + 2.3, -1.0, 0.1);
    });
    el("Т", "Белый киоск у башни", TMP, function () {
      nm("Корпус");
      B("signs", "white", 37.2, 38.6, ET, ET + 2.45, 30.1, 31.5);
    }); // белый киоск у юго-восточного угла башни — фото 1209/1211
    el("Т", "Жёлтый киоск напротив второй колонны", TMP, function () {
      nm("Корпус");
      B("signs", "kiosk", 26.8, 29.0, G, G + 2.55, 31.05, 33.0);
      nm("Окно");
      B("signs", "fanGlass", 27.1, 28.7, G + 1.0, G + 1.9, 33.0, 33.02);
    }); // жёлтый киоск напротив второй колонны — фото 1209
    // деревянные кадки с самшитом по внешнему краю красной брусчатки — фото 1210 и спутник (v1.7):
    // ось ряда — в axisInset от края (за серой полосой),
    // разрыв на светлой плитке входа, ряд кончается у «зигзага» (z = 31)
    var PL = S.planters,
      PH = PL.depth / 2;
    (function () {
      var E = [S.swCorner]
        .concat(S.south)
        .concat(
          S.seCorner.filter(function (p) {
            return p[1] >= 31.0;
          })
        )
        .concat([[xe31, 31.0]]);
      function nrm(a, b) {
        var dx = b[0] - a[0],
          dz = b[1] - a[1],
          l = Math.hypot(dx, dz);
        return [dz / l, -dx / l];
      } // внутрь площадки
      var A = E.map(function (p, i) {
        // ось: край, сдвинутый внутрь, стыки — по биссектрисе
        var n0 = i > 0 ? nrm(E[i - 1], p) : null,
          n1 = i < E.length - 1 ? nrm(p, E[i + 1]) : null,
          d = PL.axisInset;
        if (!n0 || !n1) {
          var q = n0 || n1;
          return [p[0] + q[0] * d, p[1] + q[1] * d];
        }
        var k = d / (1 + n0[0] * n1[0] + n0[1] * n1[1]);
        return [p[0] + (n0[0] + n1[0]) * k, p[1] + (n0[1] + n1[1]) * k];
      });
      function turn(i) {
        var a = nrm(E[i - 1], E[i]),
          b = nrm(E[i], E[i + 1]);
        return (Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) * 180) / Math.PI;
      }
      function path(P) {
        var c = [0];
        for (var i = 1; i < P.length; i++) c.push(c[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
        return { P: P, c: c, L: c[c.length - 1] };
      }
      function at(R, s) {
        // точка оси на длине s (за концами — по продолжению крайнего отрезка)
        var P = R.P,
          c = R.c,
          i = 0;
        while (i < P.length - 2 && s > c[i + 1]) i++;
        var f = (s - c[i]) / (c[i + 1] - c[i]);
        return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f];
      }
      function cross(R, k, v) {
        // длина s, где координата k (0 — x, 1 — z) оси впервые равна v
        for (var i = 0; i < R.P.length - 1; i++) {
          var a = R.P[i][k],
            b = R.P[i + 1][k];
          if ((v - a) * (v - b) <= 0 && a !== b) return R.c[i] + ((R.c[i + 1] - R.c[i]) * (v - a)) / (b - a);
        }
        return null;
      }
      function chord(R, s, p0, len) {
        var lo = s,
          hi = s + len * 1.6;
        for (var it = 0; it < 40; it++) {
          var m = (lo + hi) / 2,
            q = at(R, m);
          if (Math.hypot(q[0] - p0[0], q[1] - p0[1]) < len) lo = m;
          else hi = m;
        }
        return hi;
      }
      function rect(p0, p1) {
        var dx = p1[0] - p0[0],
          dz = p1[1] - p0[1],
          l = Math.hypot(dx, dz),
          nx = (dz / l) * PH,
          nz = (-dx / l) * PH;
        return [
          [p0[0] + nx, p0[1] + nz],
          [p1[0] + nx, p1[1] + nz],
          [p1[0] - nx, p1[1] - nz],
          [p0[0] - nx, p0[1] - nz]
        ];
      }
      function apart(a, b, cl) {
        // прямоугольники разведены не меньше чем на cl (по осям граней)
        for (var r = 0; r < 2; r++)
          for (var e = 0; e < 2; e++) {
            var R = r ? b : a,
              ax = R[e + 1][1] - R[e][1],
              az = R[e][0] - R[e + 1][0],
              l = Math.hypot(ax, az),
              a0 = 1e9,
              a1 = -1e9,
              b0 = 1e9,
              b1 = -1e9;
            a.forEach(function (v) {
              var d = (v[0] * ax + v[1] * az) / l;
              a0 = Math.min(a0, d);
              a1 = Math.max(a1, d);
            });
            b.forEach(function (v) {
              var d = (v[0] * ax + v[1] * az) / l;
              b0 = Math.min(b0, d);
              b1 = Math.max(b1, d);
            });
            if (b0 - a1 >= cl || a0 - b1 >= cl) return true;
          }
        return false;
      }
      function lay(R, len, n, prev) {
        // n кадок длиной len подряд; первая отодвигается от последней кадки предыдущего ряда
        var out = [],
          s = R.s0,
          pr = prev;
        for (var k = 0; k < n; k++) {
          var p0,
            s1,
            rc,
            g = 0;
          do {
            if (g) s += 0.005;
            p0 = at(R, s);
            s1 = chord(R, s, p0, len);
            rc = rect(p0, at(R, s1));
          } while (pr && !apart(rc, pr, PL.gap * 0.999) && ++g < 600);
          out.push({ p0: p0, p1: at(R, s1), rc: rc, s1: s1 });
          pr = rc;
          s = s1 + PL.gap;
        }
        return out;
      }
      function fill(R, prev) {
        // равная длина в ряду (1,4–1,7 м), ряд заполняется точно до конца
        var n = Math.max(1, Math.round((R.s1 - R.s0 + PL.gap) / (PL.length + PL.gap))),
          len,
          res;
        for (var tries = 0; tries < 4; tries++) {
          var lo = 0.8,
            hi = 2.4;
          for (var it = 0; it < 40; it++) {
            len = (lo + hi) / 2;
            res = lay(R, len, n, prev);
            if (res[n - 1].s1 > R.s1) hi = len;
            else lo = len;
          }
          len = lo;
          res = lay(R, len, n, prev);
          if (len > 1.7) n++;
          else if (len < 1.4 && n > 1) n--;
          else break;
        }
        res.len = len;
        return res;
      }
      // ряды: края делятся на острых углах (> 35°), разрыв — на светлой плитке входа
      var runs = [],
        st = 0;
      for (var i = 1; i < E.length; i++)
        if (i === E.length - 1 || turn(i) > 35) {
          var R = path(A.slice(st, i + 1)),
            ext = 0;
          if (i < E.length - 1) {
            // на остром углу ряд заходит за стык осей, но угол кадки не ближе к краю, чем у соседнего ряда
            var nA = nrm(E[i - 1], E[i]),
              nB = nrm(E[i], E[i + 1]),
              uB = Math.abs(nA[1] * nB[0] - nA[0] * nB[1]);
            ext = Math.min(PH, (PH * (1 - Math.abs(nA[0] * nB[0] + nA[1] * nB[1]))) / Math.max(uB, 0.1));
          }
          R.s0 = 0;
          R.s1 = R.L + ext;
          R.afterCorner = st > 0;
          runs.push(R);
          st = i;
        }
      var last = runs[runs.length - 1],
        nzE = Math.abs(nrm(E[E.length - 2], E[E.length - 1])[1]);
      last.s1 = cross(last, 1, 31.05 + PH * nzE + 0.02); // восточный конец: все углы кадки южнее z = 31,05
      runs = runs.reduce(function (acc, R) {
        var a = cross(R, 0, S.path[0] - 0.15),
          b = cross(R, 0, S.path[1] + 0.15);
        if (a === null || b === null) {
          acc.push(R);
          return acc;
        }
        var R1 = path(R.P),
          R2 = path(R.P);
        R1.s0 = R.s0;
        R1.s1 = a;
        R1.afterCorner = R.afterCorner;
        R2.s0 = b;
        R2.s1 = R.s1;
        acc.push(R1, R2);
        return acc;
      }, []);
      var prev = null,
        nP = 0;
      runs.forEach(function (R) {
        var row = fill(R, R.afterCorner ? prev : null);
        row.forEach(function (c) {
          var p0 = c.p0,
            p1 = c.p1,
            L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]),
            ux = (p1[0] - p0[0]) / L,
            uz = (p1[1] - p0[1]) / L,
            nx = uz,
            nz = -ux;
          var mx = (p0[0] + p1[0]) / 2,
            mz = (p0[1] + p1[1]) / 2,
            tb = 0.025,
            bh = (PL.height - 0.025 - (PL.boards - 1) * 0.025) / PL.boards;
          function box(cu, cn, hu, hn, y0, y1, mat) {
            var cxp = mx + ux * cu + nx * cn,
              czp = mz + uz * cu + nz * cn;
            seg("site", mat, cxp - ux * hu, czp - uz * hu, cxp + ux * hu, czp + uz * hu, y0, y1, 2 * hn, 0, 0);
          }
          nP++;
          el(
            "У",
            "Деревянная кадка с самшитом",
            {
              src: "photo",
              note:
                "Ряд кадок по краю красной брусчатки — по фото 1210 и спутнику, ±1 м. Кадка " +
                L.toFixed(2).replace(".", ",") +
                " × " +
                String(PL.depth).replace(".", ",") +
                " м, высота " +
                String(PL.height).replace(".", ",") +
                " м."
            },
            function () {
              part("Доски и стойки");
              for (var b = 0; b < PL.boards; b++) {
                var y0 = G + 0.025 + b * (bh + 0.025),
                  y1 = y0 + bh;
                box(0, PH - tb / 2, L / 2, tb / 2, y0, y1, "wood");
                box(0, -PH + tb / 2, L / 2, tb / 2, y0, y1, "wood");
                box(L / 2 - tb / 2, 0, tb / 2, PH - tb, y0, y1, "wood");
                box(-L / 2 + tb / 2, 0, tb / 2, PH - tb, y0, y1, "wood");
              }
              [
                [1, 1],
                [1, -1],
                [-1, 1],
                [-1, -1]
              ].forEach(function (q) {
                box(q[0] * (L / 2 - tb - 0.03), q[1] * (PH - tb - 0.03), 0.03, 0.03, G, G + PL.height, "wood");
              });
              endPart();
              part("Тёмный вкладыш");
              box(0, 0, L / 2 - tb - 0.005, PH - tb - 0.005, G + 0.02, G + PL.height - 0.05, "liner");
              endPart();
              part("Самшит");
              var m = Math.max(2, Math.round(L / 0.5)); // круглые кусты самшита вплотную друг к другу
              for (var j = 0; j < m; j++) {
                var cu = -L / 2 + tb + ((L - 2 * tb) * (j + 0.5)) / m,
                  r = ((L - 2 * tb) / m) * 0.6,
                  h = (PL.greenH + 0.1) * (1 + 0.12 * Math.sin(nP * 3.1 + j * 1.7));
                var gb = new THREE.IcosahedronGeometry(1, 1);
                gb.scale(r, h / 1.7, PH - tb - 0.02);
                gb.rotateY(-Math.atan2(uz, ux) + 0.3 * Math.sin(nP + j * 2.3));
                gb.translate(mx + ux * cu - OX, G + PL.height + PL.greenH - h / 2, mz + uz * cu - OZ);
                put("trees", "shrub", gb);
              }
              endPart();
            }
          );
        });
        if (row.length) prev = row[row.length - 1].rc;
      });
    })();
    // сосны: места — по спутнику, высота формы — по фото; размер в модели (h — высота, w — ширина кроны, м) —
    // 30.11.2026 на 15 % меньше, по просьбе владельца
    pine(1.6, 36.6, G, 11, { h: 9.4, w: 6.3 });
    pine(6.3, 36.2, G, 10, { h: 8.5, w: 5.9 });
    pine(31.2, 37.2, G, 9.5, { h: 8.1, w: 5.2 });
  })();
