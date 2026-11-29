  /* ---------------- территория ---------------- */
  function pine(x, z, y0, H) { el("У", "Эльдарская сосна", { src: "photo", note: "Место — по спутниковому снимку, высота ≈ " + String(H).replace(".", ",") + " м — по фото, условно." }, function () {   // эльдарская сосна: неровные тёмные «облака» хвои
    nm("Ствол"); cyl("trees", "trunk", x, z, y0, y0 + H * 0.7, 0.3, 0.12, 8);
    var n = 14; part("Хвоя (крона)");
    for (var i = 0; i < n; i++) {
      var f = i / (n - 1), y = y0 + H * (0.32 + 0.62 * f), r = (1 - f * 0.75) * H * 0.26 + 0.6;
      var a = i * 2.39996 + x, d = (1 - f) * H * 0.1 * (0.6 + 0.4 * Math.abs(Math.sin(i * 12.9898 + z)));
      var g = new THREE.IcosahedronGeometry(r, 0); g.scale(1, 0.5 + 0.15 * Math.abs(Math.sin(i * 4.1 + x)), 1);
      g.translate(x + d * Math.cos(a) - OX, y, z + d * Math.sin(a) - OZ); put("trees", "pine", g);
    }
    endPart();
  }); }
  var nShrub = 0, atmEl = null;
  function shrub(x, z, y0, H) { var g = new THREE.IcosahedronGeometry(H * 0.7, 0); g.scale(1, 0.75, 1); g.translate(x - OX, y0 + H * 0.45, z - OZ); nm("Куст " + (++nShrub)); put("trees", "shrub", g); }
  function tree(x, z, y0, H, R, info) { el("У", H > 5 ? "Дерево" : "Молодое дерево", info || { src: "photo", note: "Место и размер — по спутниковому снимку, ±1 м." }, function () {
    nm("Ствол"); cyl("trees", "trunk", x, z, y0, y0 + H * 0.45, 0.22 * R / 3, 0.15 * R / 3, 8);
    var c = new THREE.IcosahedronGeometry(R, 1); c.scale(1, (H * 0.6) / (2 * R), 1); c.translate(x - OX, y0 + H * 0.68, z - OZ); nm("Крона"); put("trees", "tree", c);
  }); }
  (function () {
    var G = LV.ground, WG = LV.westGround, ET = LV.eastTerrace, ZH = -3.1;
    // Участок: замер 20.11.2026 по спутниковому снимку Google (model-data: site), точность ≈ ±1 м
    var S = M.site, XW = S.westPassage, ZP = S.northZ;
    var PUB = -1.0, RD = -1.15, CW = 0.18;                    // тротуар, проезжая часть, бордюр
    var SOUTH = S.south.concat(S.seCorner);                   // южный край мощения с запада на восток и вверх по скруглённому углу
    function zSouth(x) {                                      // z южного края мощения при данном x
      if (x < S.south[0][0]) return S.swCorner[1] + (x - S.swCorner[0]) * (S.south[0][1] - S.swCorner[1]) / (S.south[0][0] - S.swCorner[0]);
      for (var i = 0; i < SOUTH.length - 1; i++) if (x <= SOUTH[i + 1][0]) return SOUTH[i][1] + (x - SOUTH[i][0]) * (SOUTH[i + 1][1] - SOUTH[i][1]) / (SOUTH[i + 1][0] - SOUTH[i][0]);
      return SOUTH[SOUTH.length - 1][1];
    }
    function xAtZ(z) {                                        // x скруглённого угла на данной z
      for (var i = S.south.length - 1; i < SOUTH.length - 1; i++) { var a = SOUTH[i], b = SOUTH[i + 1]; if ((z - a[1]) * (z - b[1]) <= 0) return a[0] + (z - a[1]) * (b[0] - a[0]) / (b[1] - a[1]); }
      return S.eastX;
    }
    var g = new THREE.PlaneGeometry(600, 600); g.rotateX(-Math.PI / 2); g.translate(0, LP - 0.06, 0); el("У", "Земля вокруг (фон)", { note: "Условная плоскость под моделью." }, function () { nm("Земля"); put("site", "earth", g); });
    // пологий скат: верх идёт линейно от yA (у x0 или z0) к yB (у x1 или z1), низ — GB
    function ramp(group, mat, x0, x1, z0, z1, yA, yB, alongX) {
      var rg = new THREE.BoxGeometry(x1 - x0, 1, z1 - z0), p = rg.attributes.position;
      for (var i = 0; i < p.count; i++) {
        var lx = p.getX(i) + (x1 - x0) / 2, lz = p.getZ(i) + (z1 - z0) / 2, f = alongX ? lx / (x1 - x0) : lz / (z1 - z0);
        p.setY(i, p.getY(i) > 0 ? yA + (yB - yA) * f : GB);
        p.setX(i, x0 + lx - OX); p.setZ(i, z0 + lz - OZ);
      }
      rg.deleteAttribute("normal"); rg.computeVertexNormals(); put(group, mat, rg);
    }
    // северо-запад: проход у рынка (−1,0) плавно спускается к задней дорожке (−1,65) на 8 м — фото 1243
    var Zr0 = ZH - 8.0, RX0 = 29.5;
    function yNW(z) { return z <= Zr0 ? LP : (z >= ZH ? PUB : LP + (z - Zr0) / (ZH - Zr0) * (PUB - LP)); }
    // северо-восток: «зигзаг» (−0,85) заворачивает за угол и пологим скатом сходит к задней дорожке — фото 1225
    function yNE(x) { return x <= RX0 ? LP : (x >= W ? ET : LP + (x - RX0) / (W - RX0) * (ET - LP)); }
    // сзади: терраса −1,15, дорожка −1,65 до живой изгороди на границе, дальше газон, гравий, фонарь, деревья
    var SAT = { src: "photo", note: "Место и размер — по спутниковому снимку, ±1 м." };
    el("У", "Задняя терраса", { src: "photo", note: "Отметка −1,15 — по фото." }, function () { nm("Плитка террасы"); B("site", "pave", 0, W, GB, LT, ZH, 3.0); });
    el("У", "Задняя дорожка", { src: "photo", note: "Отметка −1,65 — по фото." }, function () { nm("Плитка дорожки"); B("site", "pave", 0, RX0, GB, LP, ZP, ZH); });
    el("У", "Скат «зигзаг» к задней дорожке", { src: "photo", note: "По фото 1225." }, function () { nm("Плитка «зигзаг»"); ramp("site", "paveZig", RX0, W, ZP, ZH, LP, ET, true); });
    el("У", "Ступень с задней террасы на «зигзаг»", { src: "photo" }, function () { nm("Ступень"); B("site", "pave", W - 0.35, W, GB, LT + 0.15, ZH, 1.2); });                            // ступень с задней террасы на «зигзаг»
    el("У", "Газон за зданием", SAT, function () { nm("Газон"); B("site", "lawn", 0, 37.0, GB, LP - 0.01, -60, ZP); });
    el("У", "Газон у прохода", SAT, function () { nm("Газон"); B("site", "lawn", S.westX, 0, GB, LP - 0.01, -60, Zr0); });
    el("У", "Газон у ул. Қайқубод", SAT, function () { nm("Газон на скате"); ramp("site", "lawn", 37.0, S.eastX, -60, ZP, LP - 0.01, PUB - 0.01, true); });          // газон поднимается к тротуару ул. Қайқубод
    el("У", "Проход со стороны рынка", { src: "photo", note: "Плавный спуск на 8 м — по фото 1243." }, function () {
      nm("Плитка прохода"); B("site", "pave", XW, S.westX, GB, LP, -60, Zr0);
      nm("Скат прохода"); ramp("site", "pave", XW, 0, Zr0, ZH, LP, PUB, false);
      nm("Бортик ската"); ramp("site", "curb", -0.12, 0.08, Zr0, ZH, LP + 0.06, PUB + 0.06, false);          // бортик ската
    });
    el("У", "Живая изгородь у прохода", SAT, function () { nm("Изгородь"); B("site", "hedge", 0.1, 0.7, LP, PUB + 0.9, ZP - 0.35, ZH - 0.15); });                  // изгородь отделяет проход от задней дорожки
    el("У", "Гравийная площадка", SAT, function () { nm("Гравий"); B("site", "gravel", 14, 20, GB, LP - 0.005, -18, ZP); });
    [[3.6, 11.4], [14.7, 20.55], [23.3, W - 0.4]].forEach(function (hx) { el("У", "Низкая изгородь с кустами у задней дорожки", SAT, function () {
      nShrub = 0; nm("Изгородь"); B("site", "hedge", hx[0], hx[1], LP, 0.05, ZH - 0.15, ZH);
      for (var x = hx[0] + 0.5; x < hx[1] - 0.3; x += 1.6 + Math.abs(Math.sin(x * 7.1)) * 1.2) shrub(x, ZH - 0.55, yNE(x), 0.5 + Math.abs(Math.sin(x * 3.3)) * 0.35);
    }); });
    [[0.4, 13.4, LP + 0.9], [20.6, 22.4, LP + 0.9], [31.0, 44.6, ET + 0.9]].forEach(function (hx) { el("У", "Живая изгородь по северной границе", SAT, function () { nm("Изгородь"); B("site", "hedge", hx[0], hx[1], LP, hx[2], ZP - 0.35, ZP + 0.1); }); });   // изгородь по северной границе — спутник
    [[11.4, 14.7], [20.55, 23.3]].forEach(function (sx) { el("У", "Широкие ступени к задней дорожке", { src: "photo" }, function () {     // 3 широкие ступени из плитки вниз к дорожке
      var hh = (LT - LP) / 3;
      for (var r = 1; r < 3; r++) { nm("Ступень " + r); B("site", "pave", sx[0] - 0.6, sx[1] + 0.6, GB, LT - hh * r, ZH - 0.9 * r, ZH); }
    }); });
    el("У", "Ограждение задней террасы", { src: "photo" }, function () {
      nm("Поручень"); B("site", "rail", 0.05, 3.55, LT + 1.05, LT + 1.1, ZH + 0.05, ZH + 0.1);
      for (var xr = 0.1, q = 1; xr < 3.6; xr += 1.15, q++) { nm("Стойка " + q); B("site", "rail", xr, xr + 0.05, LT, LT + 1.1, ZH + 0.05, ZH + 0.1); }
    });
    el("У", "Фонарь у задней дорожки", SAT, function () {
      nm("Столб"); cyl("site", "steel", 14.6, -18, LP, LP + 6.5, 0.07, 0.05, 8);
      nm("Кронштейн"); B("site", "steel", 14.6, 16.1, LP + 6.4, LP + 6.46, -18.03, -17.97);
      nm("Корпус светильника"); B("site", "darkStep", 15.6, 16.4, LP + 6.35, LP + 6.42, -18.2, -17.8);
      nm("Стекло светильника"); B("site", "winGlass", 14.2, 15.0, LP + 6.6, LP + 6.63, -18.4, -17.6);
    });
    tree(32.0, -5.2, yNE(32.0), 9.5, 3.8); tree(27.6, -7.4, LP, 9.0, 4.0);
    [[6, -11], [10, -15], [24.5, -13], [29.5, -16.5]].forEach(function (p) { tree(p[0], p[1], LP, 2.6, 0.8); });
    // кондиционеры и водостоки сзади
    el("С", "Кондиционер на 2-м этаже", { src: "photo", note: "Наружный блок — по фото; марка не проверена." }, function () { nm("Наружный блок"); B("f2", "ac", 0.05, 0.85, 6.6, 7.1, M.north[0][2] - T / 2 - 0.3, M.north[0][2] - T / 2 - 0.02); });
    el("С", "Кондиционер на 1-м этаже", { src: "photo", note: "Наружный блок — по фото; марка не проверена." }, function () { nm("Наружный блок"); B("f1", "ac", 35.9, 36.9, 0.55, 1.05, M.north[8][2] - T / 2 - 0.3, M.north[8][2] - T / 2 - 0.02); });
    [[36.9, M.north[8][2]], [32.45, M.north[7][2]]].forEach(function (p) { el("С", "Водосточная труба", { src: "photo" }, function () { nm("Труба, 1-й этаж"); cyl("f1", "ac", p[0], p[1] - T / 2 - 0.08, LT, LV.floor2, 0.055, 0.055, 8); nm("Труба, 2-й этаж"); cyl("f2", "ac", p[0], p[1] - T / 2 - 0.08, LV.floor2, LV.roof, 0.055, 0.055, 8); }); });

    // общественная земля одним контуром: проход со стороны рынка (запад), тротуар вдоль ул. А. Яссавий (юг) и ул. Қайқубод (восток) до бордюра
    var ZW = 43.5;                                              // тротуар к западу от прохода
    var pub = [[XW, ZH], [S.westX, ZH], S.swCorner].concat(SOUTH).concat([[S.eastX, -60]]).concat(S.curb).concat([[-80, ZW], [XW, ZW]]);
    el("У", "Тротуар и проход (общая земля)", SAT, function () { nm("Мощение тротуара"); slab("site", "pave", pub, null, GB, PUB); });
    el("У", "Соседние участки (без деталей)", { note: "Условно, только чтобы показать уровень земли." }, function () {
      nm("Участок к западу от прохода"); B("site", "curb", -80, XW, GB, LP - 0.03, -60, Zr0);                             // соседние участки к западу от прохода (без деталей)
      nm("Скат у соседнего участка"); ramp("site", "curb", -80, XW, Zr0, ZH, LP - 0.03, PUB - 0.03, false);
      nm("Участок у тротуара"); B("site", "curb", -80, XW, GB, PUB - 0.03, ZH, ZW);
    });
    // бордюр и проезжая часть: ул. Қайқубод (восток) и ул. А. Яссавий (юг), дорога расширяется к перекрёстку
    el("У", "Бордюр вдоль улиц", SAT, function () { for (var ci = 0; ci < S.curb.length - 1; ci++) { nm("Бордюр, отрезок " + (ci + 1)); seg("site", "curb", S.curb[ci][0], S.curb[ci][1], S.curb[ci + 1][0], S.curb[ci + 1][1], GB, PUB + 0.02, CW, 0.08, CW / 2); } });
    el("У", "Проезжая часть ул. А. Яссавий и ул. Қайқубод", SAT, function () { nm("Асфальт"); slab("site", "asphalt", S.curb.slice().reverse().concat([[68, -60], [68, 70], [-80, 70]]), null, GB, RD); });
    el("У", "Разметка ул. А. Яссавий", { note: "Условная разметка." }, function () { for (var xx = -78, q = 1; xx < 30; xx += 6, q++) { nm("Штрих " + q); B("site", "white", xx, xx + 3, RD, RD + 0.005, 60.4, 60.55); } });
    el("У", "Разметка ул. Қайқубод", { note: "Условная разметка." }, function () { for (var zz = -58, q = 1; zz < 22; zz += 6, q++) { nm("Штрих " + q); B("site", "white", 59.9, 60.05, RD, RD + 0.005, zz, zz + 3); } });
    el("У", "Тактильная полоса на тротуаре", { src: "photo", note: "Жёлтая полоса — по фото 1226." }, function () { nm("Жёлтая плитка"); B("site", "tactile", S.eastX + 1.7, S.eastX + 2.0, PUB, PUB + 0.006, -40, 24); });    // жёлтая тактильная полоса — фото 1226
    // запад: полоса с террасой и лестницами
    el("З", "Мощёная полоса у западного фасада", SAT, function () { nm("Плитка"); B("site", "pave", S.westX, -T / 2, GB, WG, ZH, 31.0); });
    // восток: мощёная терраса «зигзаг» (−0,85) до бортика, столбики у северо-восточного угла
    var xe31 = xAtZ(31.0), eastPoly = [[W, ZP], [S.eastX, ZP]].concat(S.seCorner.filter(function (p) { return p[1] < 31.0; }).reverse()).concat([[xe31, 31.0], [W, 31.0]]);
    var eb = [[S.eastX, ZP]].concat(S.seCorner.slice().reverse());              // бортик террасы: вдоль восточной границы и по скруглённому углу
    el("В", "Терраса «зигзаг» у восточного фасада", { src: "photo", note: "Отметка −0,85 — по фото; контур — по спутнику, ±1 м." }, function () {
      nm("Плитка «зигзаг»"); slab("site", "paveZig", eastPoly, null, GB, ET);
      for (var ei = 0; ei < eb.length - 1; ei++) { nm("Бортик террасы, отрезок " + (ei + 1)); seg("site", "curb", eb[ei][0], eb[ei][1], eb[ei + 1][0], eb[ei + 1][1], GB, ET + 0.02, CW, 0.06, -CW / 2); }
    });
    el("В", "Столбики у северо-восточного угла", { src: "photo" }, function () { [-1.5, 1.0, 3.5, 6.0].forEach(function (zb, i) { nm("Столбик " + (i + 1)); cyl("site", "tactile", S.eastX - 0.5, zb, ET, ET + 0.95, 0.06, 0.06, 10); }); });
    tree(41.3, -4.5, ET, 4.0, 1.5);
    tree(50.7, -5.2, PUB, 4.6, 1.5); tree(50.7, -1.2, PUB, 4.2, 1.3);            // деревья у бордюра ул. Қайқубод — спутник
    tree(12.5, 47.0, PUB, 9.5, 2.9); tree(24.5, 43.6, PUB, 8.5, 2.3); tree(31.3, 43.0, PUB, 8.5, 2.4);   // деревья на тротуаре ул. А. Яссавий — спутник
    // линия границы участка (слой «Граница») — только если включена в данных (site.boundaryLine)
    var OWNP = [[S.westX, ZP], [S.eastX, ZP]].concat(S.seCorner.slice().reverse()).concat(S.south.slice().reverse()).concat([S.swCorner]);
    function yOwn(x, z, i) {
      if (x <= S.westX + 0.01) return z < ZH ? yNW(z) : PUB;
      if (i === 0) return x < 0 ? yNW(ZP) : yNE(x);
      return x >= 36 && z < 31.0 ? ET : G;
    }
    if (S.boundaryLine) el("У", "Граница участка", { src: "photo", note: "Замер по спутниковому снимку, точность около 1 м." }, function () { OWNP.forEach(function (a, i) {
      var b = OWNP[(i + 1) % OWNP.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.0));
      part("Сторона " + (i + 1) + " · " + Math.hypot(b[0] - a[0], b[1] - a[1]).toFixed(1).replace(".", ",") + " м");
      for (var j = 0; j < n; j++) {
        var p0 = [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n], p1 = [a[0] + (b[0] - a[0]) * (j + 1) / n, a[1] + (b[1] - a[1]) * (j + 1) / n];
        var lvl = yOwn((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, i);
        seg("plot", "plot", p0[0], p0[1], p1[0], p1[1], lvl, lvl + 0.04, 0.16, 0.02, 0);
      }
      endPart();
    }); });
    // фасад: площадка и лестница главного входа (6 подступенков × 0,15, две белые полосы), щёки, платформа справа
    var zf = fb.z + fb.depth + fb.bulge, x0 = fb.x0 - 0.9, x1 = fb.x1 + 0.9, nS = 6, h = (0 - G) / nS, zs = zf + 0.5, run = 0.34;
    el("Ф", "Лестница главного входа", { src: "photo", note: "6 подъёмов по ≈ 0,15 м, две белые полосы — по фото." }, function () {
      nm("Верхняя площадка"); B("site", "plinth", x0, x1, GB, 0, D, zs);
      for (var k = 1; k < nS; k++) {
        nm("Ступень " + (nS - k)); B("site", "darkStep", x0, x1, GB, -h * k, zs, zs + run * k);
        [x0 + (x1 - x0) / 3, x0 + 2 * (x1 - x0) / 3].forEach(function (xm, i) { nm((i ? "Правая" : "Левая") + " белая полоса, ступень " + (nS - k)); B("site", "white", xm - 0.125, xm + 0.125, -h * k, -h * k + 0.005, zs + run * (k - 1), zs + run * k); });
      }
    });
    var zc0 = M.columns.z + 0.475, zc1 = zs + run * (nS - 1), an = M.annex, cx1 = M.columns.xs[3] + 0.5;   // щёки: от постамента колонны до низа лестницы, одинаковые слева и справа
    [[an.x1, x0], [x1, cx1]].forEach(function (c, i) { el("Ф", i ? "Восточная щека лестницы входа" : "Западная щека лестницы входа", { src: "photo" }, function () {
      nm("Бежевая щека"); B("site", "beige", c[0], c[1], GB, 0.0, zc0, zc1);
      nm("Чёрная кромка"); B("site", "darkStep", c[0] - 0.02, c[1] + 0.02, 0.0, 0.06, zc0, zc1 + 0.02);
    }); });
    // мощение перед фасадом: красная брусчатка с серыми полосами, светлая плитка по оси входа — старые фото 06/07 и спутник
    var frontPoly = [[0, D], [W, D], [W, 31.0], [xe31, 31.0]].concat(S.seCorner.filter(function (p) { return p[1] >= 31.0; }).reverse()).concat(S.south.slice().reverse()).concat([S.swCorner, [S.westX, 31.0], [0, 31.0]]);
    var px0 = S.path[0], px1 = S.path[1];
    el("У", "Мощение перед фасадом", { src: "photo", note: "Красная брусчатка с серыми полосами и светлая плитка по оси входа — по старым фото 06/07 и спутнику." }, function () {
      nm("Красная брусчатка"); slab("site", "paveRed", frontPoly, null, GB, G);
      nm("Светлая плитка по оси входа"); slab("site", "tile", [[px0, zs], [px1, zs], [px1, zSouth(px1)], [px0, zSouth(px0)]], null, G, G + 0.006);
      for (var bi = 0; bi < SOUTH.length - 2; bi++) { nm("Серая полоса вдоль границы, отрезок " + (bi + 1)); seg("site", "tile", SOUTH[bi][0], SOUTH[bi][1], SOUTH[bi + 1][0], SOUTH[bi + 1][1], G, G + 0.005, 0.4, 0.1, 0.2); }   // серая полоса вдоль границы
      for (var xs2 = S.westX + 3.2, q = 0; xs2 < 40; xs2 += 4.5) { if (xs2 > px0 - 0.4 && xs2 < px1 + 0.4) continue; nm("Серая поперечная полоса " + (++q)); B("site", "tile", xs2 - 0.15, xs2 + 0.15, G, G + 0.004, 31.0, zSouth(xs2) - 0.45); }
      [[S.westX + 0.9, px0], [px1, 40.4]].forEach(function (r, i) { nm((i ? "Восточная" : "Западная") + " продольная полоса"); B("site", "tile", r[0], r[1], G, G + 0.004, 35.6, 35.9); });
    });
    el("Ф", "Мраморные плиты у лестницы входа", { src: "photo", note: "По фото 1214." }, function () {
      nm("Плиты справа от лестницы"); B("site", "marble", cx1, M.atm.x1 + 1.3, G, G + 0.012, D, 35.6);                     // светлые мраморные плиты справа от лестницы (фото 1214)
      nm("Полоса перед нижней ступенью"); B("site", "marble", an.x1, cx1, G, G + 0.012, zc1, 35.6);                            // и полосой перед нижней ступенью
    });
    // пристройка (после 2009 г.): тёмный металл и тёмное стекло от входа до юго-западного угла, за угол не заворачивает (владелец, 20.11.2026)
    el("Ф", "Пристройка у юго-западного угла", { src: "photo", note: "Построена после 2009 г.; тёмный металл и тёмное стекло, за угол не заворачивает (владелец, 20.11.2026)." }, function () {
      nm("Корпус пристройки"); B("site", "annex", an.x0, an.x1, G, an.top, an.z0, an.z1);
      nm("Тёмное стекло"); B("site", "winGlass", an.x0 + 0.3, an.x1 - 0.3, G + 0.15, an.top - 0.35, an.z1, an.z1 + 0.03);
      for (var ax = an.x0 + 0.3, q = 1; ax <= an.x1 - 0.29; ax += (an.x1 - an.x0 - 0.6) / Math.round((an.x1 - an.x0 - 0.6) / 1.45), q++) { nm("Стойка " + q); B("site", "bronzeFrame", ax - 0.03, ax + 0.03, G + 0.15, an.top - 0.35, an.z1 + 0.01, an.z1 + 0.06); }
      nm("Верхняя обвязка"); B("site", "bronzeFrame", an.x0 - 0.05, an.x1 + 0.05, an.top - 0.08, an.top, an.z0, an.z1 + 0.06);
    });
    // банкомат: стоит на земле во весь рост у стенки лестницы главного входа, справа (владелец, 20.11.2026) — слой «Банкомат и киоски»
    var am = M.atm, TMP = { note: "Временный объект, не часть здания." };
    atmEl = el("Т", "Банкомат у лестницы входа", { note: "Стоит на земле у стенки лестницы, справа (владелец, 20.11.2026). Временный объект." }, function () {
      nm("Корпус"); B("signs", "white", am.x0, am.x1, G, G + am.h, am.z0, am.z1);
      nm("Экран"); B("signs", "fanGlass", am.x0 + 0.25, am.x1 - 0.25, G + 1.05, G + 1.6, am.z1, am.z1 + 0.02);
      nm("Козырёк"); B("signs", "ac", am.x0 + 0.15, am.x1 - 0.15, G + am.h, G + am.h + 0.08, am.z0 + 0.1, am.z1 - 0.1);
    });
    // временные киоски: два белых банкомата и жёлтый киоск у северо-западного угла (фото 1243), киоск у башни (фото 1209)
    [[0.25, 1.25], [1.35, 2.35]].forEach(function (k) { el("Т", "Банкомат у северо-западного угла", TMP, function () { nm("Корпус"); B("signs", "white", k[0], k[1], LT, LT + 2.45, -1.2, -0.2); nm("Экран"); B("signs", "fanGlass", k[0] + 0.1, k[1] - 0.1, LT + 0.9, LT + 1.9, -1.22, -1.19); }); });
    el("Т", "Жёлтый киоск у северо-западного угла", TMP, function () { nm("Корпус"); B("signs", "gold", -1.7, -0.6, WG, WG + 2.3, -1.0, 0.1); });
    el("Т", "Белый киоск у башни", TMP, function () { nm("Корпус"); B("signs", "white", 37.2, 38.6, ET, ET + 2.45, 30.1, 31.5); });   // белый киоск у юго-восточного угла башни — фото 1209/1211
    el("Т", "Жёлтый киоск напротив второй колонны", TMP, function () { nm("Корпус"); B("signs", "kiosk", 26.8, 29.0, G, G + 2.55, 31.05, 33.0); nm("Окно"); B("signs", "fanGlass", 27.1, 28.7, G + 1.0, G + 1.9, 33.0, 33.02); });                  // жёлтый киоск напротив второй колонны — фото 1209
    // деревянные кадки справа и сосны (места — по спутнику)
    [[26.6, 29.4], [31.0, 33.8], [35.2, 38.0]].forEach(function (p) { el("У", "Деревянная кадка с зеленью", SAT, function () { nm("Кадка"); B("site", "wood", p[0], p[1], G, G + 0.95, 33.2, 34.3); nm("Зелень в кадке"); B("site", "hedge", p[0] + 0.1, p[1] - 0.1, G + 0.95, G + 1.5, 33.3, 34.2); }); });
    pine(1.6, 36.6, G, 11); pine(6.3, 36.2, G, 10); pine(31.2, 37.2, G, 9.5);
  })();

