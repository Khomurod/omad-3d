  /* ---------------- geometry helpers ---------------- */
  var bins = {}; // group -> mat -> [geometry]
  var groups = {};
  ["site", "trees", "plot", "b", "f1", "f2", "roof", "signs"].forEach(function (k) {
    groups[k] = new THREE.Group();
    groups[k].name = k;
    scene.add(groups[k]);
  });
  /* ---------------- детали: у каждого куска геометрии есть элемент и часть с номером ----------------
     el(зона, название, сведения, fn) — элемент (окно, колонна, лестница…);
     всё, что построено внутри fn, принадлежит ему.
     part(название) … endPart() — несколько кусков подряд как одна часть (например, крона сосны).
     nm(название) — название для следующей части; без него часть называется по материалу.
     Кусок, построенный внутри byLevels(), — одна часть, даже если он разрезан по этажам. */
  var DET = { els: [], parts: [] },
    dCur = null,
    dPart = null,
    dSticky = false,
    dHold = false,
    dAuto = null,
    dName = null;
  var MATNAME = {
    stone: "Облицовка камнем",
    plinth: "Цоколь (бежевый камень)",
    marble: "Мрамор",
    beige: "Бежевый камень",
    white: "Белая панель",
    soffit: "Нижняя кромка (софит)",
    gold: "Золотая кромка",
    silver: "Серебристый профиль",
    glass: "Стекло",
    glassVault: "Стекло свода",
    lantern: "Стекло фонаря",
    glassLight: "Светлое стекло",
    winGlass: "Стекло окна",
    mullion: "Тёмный профиль",
    bronze: "Бронзовый профиль",
    annex: "Обшивка пристройки",
    bronzeFrame: "Рама",
    granite: "Гранитный постамент",
    darkStep: "Чёрная кромка",
    blackStone: "Чёрный камень",
    kiosk: "Корпус киоска",
    pvc: "Белая рама ПВХ",
    rubble: "Бутовая кладка",
    redGranite: "Красный гранит",
    fanGlass: "Тёмное стекло",
    fanArch: "Стекло веера",
    slat: "Ламель",
    cream: "Кремовый декор",
    floor: "Пол",
    slab: "Плита перекрытия",
    column: "Колонна",
    stair: "Ступень",
    rail: "Поручень",
    steel: "Нержавеющая сталь",
    meshDoor: "Решётчатая дверь",
    shutter: "Полотно роллеты",
    ac: "Белый блок",
    pave: "Плитка мощения",
    paveRed: "Красная брусчатка",
    paveZig: "Плитка «зигзаг»",
    tile: "Светлая плитка",
    asphalt: "Асфальт",
    lawn: "Газон",
    gravel: "Гравий",
    hedge: "Живая изгородь",
    curb: "Бордюр",
    earth: "Земля",
    trunk: "Ствол",
    pine: "Хвоя",
    shrub: "Куст",
    tree: "Крона",
    tactile: "Тактильная полоса",
    wood: "Деревянная кадка",
    liner: "Тёмный вкладыш",
    plot: "Линия границы",
    bsmt: "Стена подвала",
    sign: "Табличка"
  };
  function el(zone, name, info, fn) {
    var prev = [dCur, dPart, dSticky, dHold, dAuto, dName];
    dCur = { zone: zone, name: name, info: info || {}, parts: [], bb: new THREE.Box3() };
    DET.els.push(dCur);
    dPart = null;
    dSticky = false;
    dHold = false;
    dAuto = null;
    dName = null;
    var me = dCur;
    try {
      fn();
    } finally {
      dCur = prev[0];
      dPart = prev[1];
      dSticky = prev[2];
      dHold = prev[3];
      dAuto = prev[4];
      dName = prev[5];
    }
    return me;
  }
  function inEl(e, fn) {
    // дописать части в уже созданный элемент
    var prev = [dCur, dPart, dSticky, dHold, dAuto, dName];
    dCur = e;
    dPart = null;
    dSticky = false;
    dHold = false;
    dAuto = null;
    dName = null;
    try {
      fn();
    } finally {
      dCur = prev[0];
      dPart = prev[1];
      dSticky = prev[2];
      dHold = prev[3];
      dAuto = prev[4];
      dName = prev[5];
    }
  }
  function newPart(name, info) {
    var p = {
      id: DET.parts.length,
      el: dCur,
      name: name,
      info: info || {},
      bb: new THREE.Box3(),
      mats: {},
      groups: {}
    };
    DET.parts.push(p);
    if (dCur) dCur.parts.push(p);
    return p;
  }
  function part(name, info) {
    dPart = newPart(name, info);
    dSticky = true;
    dName = null;
    return dPart;
  }
  function endPart() {
    dPart = null;
    dSticky = false;
  }
  function nm(name) {
    dName = name;
  }
  function hy(y) {
    return Math.abs(y) < 0.005 ? "±0,00" : (y < 0 ? "−" : "+") + Math.abs(y).toFixed(2).replace(".", ",");
  }
  function compass(nx, nz) {
    // сторона света по наружной нормали (z — на юг)
    var a = ((Math.atan2(nx, -nz) * 180) / Math.PI + 360 + 22.5) % 360;
    return [
      "северная",
      "северо-восточная",
      "восточная",
      "юго-восточная",
      "южная",
      "юго-западная",
      "западная",
      "северо-западная"
    ][Math.floor(a / 45)];
  }
  function zoneNow() {
    return dCur ? dCur.zone : "У";
  }
  function partFor(mat) {
    if (dSticky && dPart) return dPart;
    if (dHold && dAuto) return dAuto;
    var p = newPart(dName || MATNAME[mat] || mat);
    dName = null;
    if (dHold) dAuto = p;
    return p;
  }
  function tagPid(g, p) {
    var n = g.attributes.position.count,
      a = new Float32Array(n);
    a.fill(p.id);
    g.setAttribute("pid", new THREE.BufferAttribute(a, 1));
  }
  function put(group, mat, g) {
    g = g.index ? g.toNonIndexed() : g;
    if (!g.attributes.normal) g.computeVertexNormals();
    var p = partFor(mat);
    tagPid(g, p);
    g.computeBoundingBox();
    p.bb.union(g.boundingBox);
    if (p.el) p.el.bb.union(g.boundingBox);
    p.mats[mat] = 1;
    p.groups[group] = 1;
    bins[group] = bins[group] || {};
    (bins[group][mat] = bins[group][mat] || []).push(g);
  }
  function tagMesh(m, name, mat) {
    // отдельный объект (буква, табличка) — одна часть
    var p = newPart(name);
    m.updateMatrixWorld(true);
    var bb = new THREE.Box3().setFromObject(m);
    p.bb.union(bb);
    if (p.el) p.el.bb.union(bb);
    p.mats[mat || "sign"] = 1;
    if (m.parent) p.groups[m.parent.name] = 1;
    m.userData.pid = p.id;
    return p;
  }
  function worldUV(g, s) {
    var p = g.attributes.position,
      n = g.attributes.normal,
      uv = new Float32Array(p.count * 2);
    for (var i = 0; i < p.count; i++) {
      var ax = Math.abs(n.getX(i)),
        ay = Math.abs(n.getY(i)),
        az = Math.abs(n.getZ(i)),
        u,
        v;
      if (ay >= ax && ay >= az) {
        u = p.getX(i);
        v = p.getZ(i);
      } else if (ax >= az) {
        u = p.getZ(i);
        v = p.getY(i);
      } else {
        u = p.getX(i);
        v = p.getY(i);
      }
      uv[2 * i] = u / s;
      uv[2 * i + 1] = v / s;
    }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  }
  function merge(list) {
    var total = 0;
    list.forEach(function (g) {
      total += g.attributes.position.count;
    });
    var pos = new Float32Array(total * 3),
      nor = new Float32Array(total * 3),
      uv = new Float32Array(total * 2),
      pid = new Float32Array(total),
      o = 0;
    list.forEach(function (g) {
      pos.set(g.attributes.position.array, o * 3);
      nor.set(g.attributes.normal.array, o * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
      if (g.attributes.pid) pid.set(g.attributes.pid.array, o);
      else pid.fill(-1, o, o + g.attributes.position.count);
      o += g.attributes.position.count;
    });
    var m = new THREE.BufferGeometry();
    m.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    m.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    m.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    m.setAttribute("pid", new THREE.BufferAttribute(pid, 1));
    m.computeBoundingSphere();
    return m;
  }
  // проект: куски нового (только в проекте) и убираемого (только в оригинале) собираются в отдельные объекты,
  // чтобы переключатель «Оригинал | Проект» просто показывал или прятал их; общее остаётся как было
  var projMeshes = [];
  function pmodeOf(g) {
    var a = g.attributes.pid,
      p = a && a.count ? DET.parts[a.array[0]] : null,
      e = p && p.el;
    return !e ? "" : e.proj ? "n" : e.projRemoved ? "r" : "";
  }
  function flush() {
    Object.keys(bins).forEach(function (gk) {
      Object.keys(bins[gk]).forEach(function (mk) {
        var all = bins[gk][mk],
          byMode = {};
        all.forEach(function (g) {
          var k = pmodeOf(g);
          (byMode[k] = byMode[k] || []).push(g);
        });
        ["", "r", "n"].forEach(function (pm) {
          var list = byMode[pm];
          if (!list) return;
          if (UVSCALE[mk])
            list.forEach(function (g) {
              worldUV(g, UVSCALE[mk]);
            });
          var mesh = new THREE.Mesh(merge(list), MAT[mk]);
          mesh.name = gk + ":" + mk + (pm ? ":" + (pm === "n" ? "проект" : "убирается") : "");
          var transparent = MAT[mk].transparent;
          mesh.castShadow = !transparent && gk !== "site" && gk !== "plot";
          mesh.receiveShadow = !transparent;
          // фасадное стекло рисуется последним
          if (transparent) mesh.renderOrder = { glass: 6, fanGlass: 6, fanArch: 6, glassVault: 5, lantern: 5 }[mk] || 2;
          if (pm) {
            mesh.userData.pmode = pm;
            projMeshes.push(mesh);
          }
          groups[gk].add(mesh);
        });
      });
    });
    bins = {};
  }
