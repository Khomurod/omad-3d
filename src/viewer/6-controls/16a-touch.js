
  /* ---------- телефон: камера пальцами ---------- */
  // Один палец — вращение вокруг того, что сейчас в центре взгляда (чуть медленнее, чем мышью).
  // Два пальца — свои жесты вместо OrbitControls: щипок приближает к точке между пальцами и не упирается
  // в старый центр вращения; сдвиг тащит землю под пальцами и не уводит камеру в небо. Щипок и сдвиг
  // не смешиваются: жест определяется по первым ~10 px и меняется, только если другое движение стало явным.
  // Мышь, колесо и клавиши работают как раньше.
  controls.touches.TWO = -1; // OrbitControls не обрабатывает два пальца
  var clamp = THREE.MathUtils.clamp;
  // где может быть центр вращения: участок с запасом (метры модели x −25…65, z −25…60 → сцена)
  var SITE = { x0: -25 - OX, x1: 65 - OX, z0: -25 - OZ, z1: 60 - OZ, y0: -5, y1: 25 };
  var tp = {},
    tn = 0,
    g2 = null,
    tRay = new THREE.Raycaster(),
    tNdc = new THREE.Vector2();
  function inSite(p) {
    return p.x >= SITE.x0 && p.x <= SITE.x1 && p.z >= SITE.z0 && p.z <= SITE.z1 && p.y >= SITE.y0 && p.y <= SITE.y1;
  }
  function keepInSite() {
    // центр вращения не уходит с участка; камера сдвигается вместе с ним
    var t = controls.target,
      d = new THREE.Vector3(
        clamp(t.x, SITE.x0, SITE.x1),
        clamp(t.y, SITE.y0, SITE.y1),
        clamp(t.z, SITE.z0, SITE.z1)
      ).sub(t);
    if (d.lengthSq() > 0) {
      t.add(d);
      camera.position.add(d);
    }
  }
  function rayAt(x, y) {
    // матрицы камеры обновляем сами: между двумя движениями пальцев кадра могло не быть
    var r = renderer.domElement.getBoundingClientRect();
    camera.updateMatrixWorld();
    tNdc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    tRay.setFromCamera(tNdc, camera);
    return tRay.ray;
  }
  function screenOf(p) {
    // где точка сцены на экране
    camera.updateMatrixWorld();
    var r = renderer.domElement.getBoundingClientRect(),
      v = p.clone().project(camera);
    return { clientX: r.left + ((v.x + 1) / 2) * r.width, clientY: r.top + ((1 - v.y) / 2) * r.height };
  }
  function viewPivot() {
    // вращать вокруг того, что на линии взгляда (вид при этом не прыгает)
    var h = pick(screenOf(controls.target));
    if (h && inSite(h.point) && h.distance > 1 && h.distance < 200) controls.target.copy(h.point);
  }
  function fingers() {
    var a = [],
      k;
    for (k in tp) a.push(tp[k]);
    return {
      x: (a[0].x + a[1].x) / 2,
      y: (a[0].y + a[1].y) / 2,
      d: Math.max(1, Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y))
    };
  }
  function groundAt(x, y, h) {
    // точка на горизонтальной плоскости y = h под пальцами
    var r = rayAt(x, y);
    if (r.direction.y > -0.03) return null;
    var t = (h - r.origin.y) / r.direction.y;
    return t > 0 && t < Math.max(60, 3 * camera.position.distanceTo(controls.target))
      ? r.origin.clone().addScaledVector(r.direction, t)
      : null;
  }
  function startZoom(m) {
    // щипок: приближаем к тому, что между пальцами (небо — к центру вращения)
    camera.updateMatrixWorld();
    var h = pick({ clientX: m.x, clientY: m.y });
    g2.mode = "zoom";
    g2.P = h ? h.point.clone() : controls.target.clone();
  }
  function startPan(m) {
    // сдвиг: держим точку земли под пальцами
    camera.updateMatrixWorld();
    var h = pick({ clientX: m.x, clientY: m.y });
    g2.mode = "pan";
    g2.h = state.inside ? camera.position.y - 1.65 : h ? h.point.y : controls.target.y;
    g2.G0 = groundAt(m.x, m.y, g2.h);
  }
  function zoomStep(m) {
    var s = clamp(g2.last.d / m.d, 0.5, 2),
      C = camera.position,
      T = controls.target,
      P = g2.P;
    if (state.inside) {
      // внутри — шаг к точке по горизонтали, высота глаз та же
      var hv = new THREE.Vector3(C.x - P.x, 0, C.z - P.z),
        hd = hv.length();
      if (hd < 1e-3) return;
      var mv = hv.multiplyScalar(clamp(hd * s, 0.6, hd + 3) / hd - 1);
      C.add(mv);
      T.add(mv);
      return;
    }
    var dir = new THREE.Vector3().subVectors(T, C).normalize(),
      dist = C.distanceTo(P);
    if (dist < 1e-3) return;
    var k = clamp(dist * s, 0.8, 260) / dist; // гомотетия вокруг P: точка остаётся под пальцами
    var C2 = P.clone().add(C.clone().sub(P).multiplyScalar(k));
    var r2 = clamp(new THREE.Vector3().subVectors(P, C2).dot(dir), 0.5, controls.maxDistance);
    C.copy(C2);
    T.copy(C2).addScaledVector(dir, r2); // направление взгляда не меняется
    keepInSite();
  }
  function panStep(m) {
    var C = camera.position,
      T = controls.target,
      G = groundAt(m.x, m.y, g2.h),
      d;
    if (G && g2.G0) d = g2.G0.clone().sub(G);
    else if (G) {
      g2.G0 = G;
      return;
    } // снова видим землю — берём её за новую опору
    else {
      // взгляд почти вдоль земли: сдвиг по экрану, но только по горизонтали
      g2.G0 = null;
      var k =
        (2 * Math.tan((camera.fov * Math.PI) / 360) * Math.max(4, C.distanceTo(T))) / renderer.domElement.clientHeight;
      var fwd = new THREE.Vector3().subVectors(T, C);
      fwd.y = 0;
      if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1);
      fwd.normalize();
      d = new THREE.Vector3(-fwd.z, 0, fwd.x)
        .multiplyScalar(-(m.x - g2.last.x) * k)
        .addScaledVector(fwd, (m.y - g2.last.y) * k);
    }
    if (d.length() > 30) d.setLength(30);
    C.add(d);
    T.add(d);
    keepInSite();
  }
  var cv = renderer.domElement;
  cv.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "touch") {
      controls.rotateSpeed = 1;
      return;
    }
    controls.rotateSpeed = 0.7;
    fly = null; // касание прерывает подлёт
    tp[e.pointerId] = { x: e.clientX, y: e.clientY };
    tn = Object.keys(tp).length;
    if (tn === 1 && !state.inside) viewPivot();
    g2 = tn === 2 ? { m0: fingers(), mode: null } : null;
    if (g2) g2.last = g2.m0;
  });
  cv.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "touch" || !tp[e.pointerId]) return;
    tp[e.pointerId].x = e.clientX;
    tp[e.pointerId].y = e.clientY;
    // браузер присылает движение каждого пальца отдельным событием — считаем жест один раз, когда пришли оба
    if (tn === 2 && g2 && !g2.wait) {
      g2.wait = true;
      setTimeout(twoStep, 0);
    }
  });
  function twoStep() {
    if (!g2) return;
    g2.wait = false;
    if (tn !== 2) return;
    var m = fingers();
    if (!g2.mode) {
      // жест ещё не ясен: первые ~10 px
      var dd = Math.abs(m.d - g2.m0.d),
        dm = Math.hypot(m.x - g2.m0.x, m.y - g2.m0.y);
      if (dd < 10 && dm < 10) return;
      if (dd > dm) startZoom(g2.m0);
      else startPan(g2.m0);
      g2.ref = g2.m0;
    } else if (g2.mode === "zoom") {
      // щипок → сдвиг, только если пальцы долго едут вместе, не меняя расстояния
      if (Math.abs(m.d - g2.ref.d) > 8) g2.ref = m;
      else if (Math.hypot(m.x - g2.ref.x, m.y - g2.ref.y) > 70) {
        startPan(m);
        g2.ref = g2.last = m;
        return;
      }
    } else {
      // сдвиг → щипок, только если пальцы стоят на месте и расходятся или сходятся
      if (Math.hypot(m.x - g2.ref.x, m.y - g2.ref.y) > 15) g2.ref = m;
      else if (Math.abs(m.d - g2.ref.d) > 50) {
        startZoom(m);
        g2.ref = g2.last = m;
        return;
      }
    }
    if (g2.mode === "zoom") zoomStep(m);
    else panStep(m);
    g2.last = m;
  }
  function fingerGone(e) {
    if (!tp[e.pointerId]) return;
    if (g2 && g2.wait) twoStep(); // последнее движение пальцев ещё не учтено — учесть до отпускания
    delete tp[e.pointerId];
    tn = Object.keys(tp).length;
    g2 = null; // оставшийся палец ничего не делает до отпускания
  }
  cv.addEventListener("pointerup", fingerGone);
  cv.addEventListener("pointercancel", fingerGone);
