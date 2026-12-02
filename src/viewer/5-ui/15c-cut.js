
  /* ---------------- разрез: срезать модель ползунком и заглянуть внутрь ----------------
     Кнопка «Разрез» внизу включает срез и открывает полоску с ползунком:
       «Сверху»  — убирается всё выше заданной высоты: этаж виден как план;
       «Спереди» — убирается всё, что ближе к улице, чем плоскость среза: здание видно в разрезе;
       «Сбоку»   — убирается западная часть до плоскости среза.
     Спереди и сбоку земля, тротуары и дороги остаются: убирается только то, что выше земли (в подвале — всё).
     Как сделано: у всех материалов модели общие плоскости отсечения three.js (clipIntersection — убирается
     только то, что по ту сторону всех плоскостей сразу). Чтобы срезанные стены не казались пустыми, у каждой
     непрозрачной сетки есть «изнанка»: та же геометрия, задние грани одним тёмным цветом; сквозь срез видна она,
     и стена выглядит сплошной. Убранное не выбирается и не закрывает подписи (cutAway в 14c и 14d). */
  renderer.localClippingEnabled = true;
  var CUT = {
      // v — число на ползунке: высота (м), глубина от главного фасада (м), расстояние от западной стены (м)
      top: { min: -2.6, max: 15.5, v: 2.2, view: "f1", txt: "Высота среза", sign: true },
      front: { min: -3, max: 30, v: 12, view: "front", txt: "Глубина от фасада" },
      side: { min: -2, max: 37.2, v: 18.6, view: "west", txt: "От западной стены" }
    },
    FACADE_Z = 29.45, // линия стекла главного фасада (метры модели)
    cut = { on: false, dir: "top" },
    cutPlanes = [],
    pMain = new THREE.Plane(),
    pGround = new THREE.Plane(new THREE.Vector3(0, -1, 0), -0.8),
    capMat = new THREE.MeshBasicMaterial({
      color: 0x3b4442,
      side: THREE.BackSide,
      clippingPlanes: cutPlanes,
      clipIntersection: true
    }),
    cutMeshes = null,
    caps = [];
  function cutAway(p) {
    // убрана ли эта точка срезом
    if (!cut.on || !cutPlanes.length) return false;
    for (var i = 0; i < cutPlanes.length; i++) if (cutPlanes[i].distanceToPoint(p) >= 0) return false;
    return true;
  }
  function prepareCut() {
    // один раз: собрать сетки модели и сделать им «изнанку»
    cutMeshes = [];
    var add = [];
    Object.keys(groups).forEach(function (k) {
      if (k === "plot") return;
      groups[k].traverse(function (o) {
        if (!o.isMesh || o.userData.cap) return;
        cutMeshes.push(o);
        var m = o.material;
        if (!m || m.transparent || m.side === THREE.DoubleSide || o.userData.unit) return;
        add.push(o);
      });
    });
    add.forEach(function (o) {
      var c = new THREE.Mesh(o.geometry, capMat);
      c.userData.cap = true; // выгрузка в GLB такие пропускает
      c.raycast = function () {}; // изнанку не выбираем
      c.visible = false;
      o.add(c);
      caps.push(c);
    });
  }
  function cutMats() {
    // всем материалам модели — общие плоскости; материалы проекта меняются на лету, поэтому проверяем каждый кадр
    cutMeshes.forEach(function (m) {
      var mat = m.material;
      if (mat && mat.clippingPlanes !== cutPlanes) {
        mat.clippingPlanes = cutPlanes;
        mat.clipIntersection = true;
        mat.clipShadows = true;
        mat.needsUpdate = true;
      }
    });
  }
  function cutPlace() {
    // плоскости по ползунку; плоскость оставляет то, где normal · p + constant ≥ 0 (координаты сцены)
    var c = CUT[cut.dir],
      n = cutPlanes.length;
    cutPlanes.length = 0;
    if (!cut.on) return;
    if (cut.dir === "top") pMain.set(new THREE.Vector3(0, -1, 0), c.v);
    else if (cut.dir === "front") pMain.set(new THREE.Vector3(0, 0, -1), FACADE_Z - c.v - OZ);
    else pMain.set(new THREE.Vector3(1, 0, 0), -(c.v - OX));
    cutPlanes.push(pMain);
    if (cut.dir !== "top" && state.floor !== "b") cutPlanes.push(pGround); // земля остаётся
    if (cutPlanes.length !== n) cutMats();
  }
  var num = function (v, d) {
    return v.toFixed(d).replace(".", ",").replace("-", "−");
  };
  function cutShow() {
    var c = CUT[cut.dir];
    $("cut-val").textContent = c.txt + ": " + (c.sign && c.v >= 0 ? "+" : "") + num(c.v, 2) + " м";
    $("cut-range").value = Math.round(((c.v - c.min) / (c.max - c.min)) * 1000);
    document.querySelectorAll("[data-cut]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.cut === cut.dir));
    });
  }
  function setCut(on, dir) {
    if (on && !cutMeshes) prepareCut();
    var turn = on && (!cut.on || (dir && dir !== cut.dir)); // включили или сменили направление — подлёт к виду
    cut.on = !!on;
    if (dir) cut.dir = dir;
    if (cutMeshes) cutMats();
    caps.forEach(function (c) {
      c.visible = cut.on;
    });
    cutPlace();
    $("cutbar").hidden = !cut.on;
    $("b-cut").setAttribute("aria-pressed", String(cut.on));
    if (cut.on) {
      $("layers").hidden = true;
      $("b-layers").setAttribute("aria-expanded", "false");
      cutShow();
      if (turn && !state.inside) flyTo(view(CUT[cut.dir].view));
    }
    occT = 0; // подписи пересчитать сразу
  }
  function cutFrame() {
    // каждый кадр, пока включён: новые материалы проекта и смена этажа (в подвале земля тоже режется)
    cutMats();
    cutPlace();
  }
  $("b-cut").onclick = function () {
    if (!cut.on) setCut(true);
    else if ($("cutbar").hidden) {
      $("cutbar").hidden = false; // полоску закрыли «Слоями» — открыть снова, срез не трогать
      $("layers").hidden = true;
      $("b-layers").setAttribute("aria-expanded", "false");
    } else setCut(false);
  };
  $("cut-off").onclick = function () {
    setCut(false);
  };
  document.querySelectorAll("[data-cut]").forEach(function (b) {
    b.onclick = function () {
      setCut(true, b.dataset.cut);
    };
  });
  $("cut-range").addEventListener("input", function () {
    var c = CUT[cut.dir];
    c.v = c.min + ((c.max - c.min) * this.value) / 1000;
    cutPlace();
    cutShow();
    occT = 0;
  });
