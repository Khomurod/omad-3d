
  /* ---------- компьютер: мышь ----------
     Снаружи левая кнопка вращает вокруг точки под мышкой: эта точка стоит на месте, а модель поворачивается
     вокруг неё (во время вращения там видна красная точка). Колесо приближает к точке под мышкой,
     а не к центру экрана. Правая кнопка — сдвиг, как раньше. После рывка вращение плавно затухает.
     Внутри здания мышь работает как раньше (OrbitControls); пальцы — в 16a-touch.js.
     Обработчики стоят на #stage с захватом: они срабатывают раньше OrbitControls и решают, кто что делает. */
  var UP = new THREE.Vector3(0, 1, 0),
    qYaw = new THREE.Quaternion(),
    qAll = new THREE.Quaternion(),
    pAxis = new THREE.Vector3(),
    rot = null, // вращение мышью: { id, x, y, x0, y0, P, v }
    spin = null, // докрутка после отпускания: { yaw, pitch, P, t } (скорость — радиан в мс)
    wheelP = null; // точка приближения колесом: { P, x, y, t } — пока колесо крутят на месте, не ищем заново
  var pivotDot = new THREE.Mesh(
    new THREE.SphereGeometry(1, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xd2472c, depthTest: false, transparent: true, opacity: 0.85 })
  );
  pivotDot.renderOrder = 12;
  function orbitAround(P, yaw, pitch) {
    // поворот камеры и центра вращения вместе вокруг точки P: по горизонтали (yaw) и вверх-вниз (pitch);
    // наклон держим в тех же пределах, что и OrbitControls, камера не уходит под землю
    var C = camera.position,
      T = controls.target,
      o = new THREE.Vector3().subVectors(C, T),
      r = o.length();
    if (r < 1e-6) return;
    var phi = Math.acos(clamp(o.y / r, -1, 1)),
      phi2 = clamp(phi + pitch, 0.02, controls.maxPolarAngle);
    qYaw.setFromAxisAngle(UP, yaw);
    o.applyQuaternion(qYaw);
    pAxis.crossVectors(UP, o);
    if (pAxis.lengthSq() < 1e-12) pAxis.set(1, 0, 0).applyQuaternion(camera.quaternion);
    qAll.setFromAxisAngle(pAxis.normalize(), phi2 - phi).multiply(qYaw);
    var C2 = C.clone().sub(P).applyQuaternion(qAll).add(P);
    if (C2.y < Math.min(C.y, -0.4)) {
      qAll.copy(qYaw); // ниже земли — только поворот по горизонтали
      C2 = C.clone().sub(P).applyQuaternion(qAll).add(P);
    }
    T.sub(P).applyQuaternion(qAll).add(P);
    C.copy(C2);
  }
  function stopSpin() {
    spin = null;
  }
  function spinStep(now) {
    if (!spin || fly) {
      spin = null;
      return;
    }
    var dt = Math.min(50, now - spin.t),
      f = Math.exp(-dt / 170);
    spin.t = now;
    orbitAround(spin.P, spin.yaw * dt, spin.pitch * dt);
    spin.yaw *= f;
    spin.pitch *= f;
    if (Math.abs(spin.yaw) + Math.abs(spin.pitch) < 2e-5) spin = null;
    else requestAnimationFrame(spinStep);
  }
  function showPivot(P) {
    if (!pivotDot.parent) scene.add(pivotDot);
    pivotDot.position.copy(P);
    pivotDot.scale.setScalar(Math.max(0.03, camera.position.distanceTo(P) * 0.006));
  }
  function hidePivot() {
    if (pivotDot.parent) scene.remove(pivotDot); // вне сцены: не мешает выбору деталей и выгрузке
  }
  function pointUnder(e) {
    // что под мышкой: поверхность модели, иначе земля, иначе точка на луче на расстоянии центра вращения
    camera.updateMatrixWorld();
    var h = pick(e);
    if (h && h.distance < 400) return h.point.clone();
    var g = groundAt(e.clientX, e.clientY, Math.min(controls.target.y, 0));
    if (g) return g;
    var r = rayAt(e.clientX, e.clientY);
    return r.origin.clone().addScaledVector(r.direction, camera.position.distanceTo(controls.target));
  }
  stage.addEventListener(
    "pointerdown",
    function (e) {
      controls.mouseButtons.LEFT = state.inside ? THREE.MOUSE.ROTATE : -1; // снаружи левую кнопку берём себе
      controls.enableZoom = true; // средняя кнопка — приближение, как раньше
      stopSpin();
      if (e.pointerType === "touch" || state.inside || e.button !== 0 || e.target !== renderer.domElement) return;
      fly = null;
      stopInertia();
      var h = pick(e);
      rot = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        x0: e.clientX,
        y0: e.clientY,
        P: h && h.distance < 400 ? h.point.clone() : controls.target.clone(),
        v: []
      };
    },
    true
  );
  window.addEventListener("pointermove", function (e) {
    if (!rot || e.pointerId !== rot.id) return;
    var dx = e.clientX - rot.x,
      dy = e.clientY - rot.y,
      hgt = renderer.domElement.clientHeight || 1;
    rot.x = e.clientX;
    rot.y = e.clientY;
    if (!dx && !dy) return;
    var yaw = (-2 * Math.PI * dx) / hgt,
      pitch = (-2 * Math.PI * dy) / hgt;
    orbitAround(rot.P, yaw, pitch);
    if (Math.hypot(e.clientX - rot.x0, e.clientY - rot.y0) > 3) showPivot(rot.P);
    rot.v.push([e.timeStamp, yaw, pitch]);
    if (rot.v.length > 6) rot.v.shift();
  });
  function endRotate(e) {
    if (!rot || e.pointerId !== rot.id) return;
    hidePivot(); // до обработчика нажатий в 14d: точка не должна попасть под клик
    var now = e.timeStamp,
      v = rot.v.filter(function (q) {
        return now - q[0] < 90;
      });
    if (v.length >= 2) {
      var dt = Math.max(16, now - v[0][0]),
        sy = 0,
        sp = 0;
      v.forEach(function (q) {
        sy += q[1];
        sp += q[2];
      });
      spin = { yaw: sy / dt, pitch: sp / dt, P: rot.P, t: performance.now() };
      requestAnimationFrame(spinStep);
    }
    rot = null;
  }
  stage.addEventListener("pointerup", endRotate, true);
  stage.addEventListener("pointercancel", endRotate, true);
  stage.addEventListener(
    "wheel",
    function (e) {
      controls.enableZoom = state.inside; // внутри колесо — как раньше (OrbitControls)
      if (state.inside || e.target !== renderer.domElement) return;
      e.preventDefault();
      fly = null;
      stopSpin();
      var d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1);
      if (!d) return;
      var s = Math.exp(clamp(d, -250, 250) * 0.0011); // один щелчок колеса — около 11 %
      if (!wheelP || e.timeStamp - wheelP.t > 300 || Math.hypot(e.clientX - wheelP.x, e.clientY - wheelP.y) > 4)
        wheelP = { P: pointUnder(e), x: e.clientX, y: e.clientY };
      wheelP.t = e.timeStamp;
      var P = wheelP.P,
        C = camera.position,
        T = controls.target,
        dP = C.distanceTo(P),
        dT = C.distanceTo(T);
      if (s < 1)
        s = Math.max(s, Math.min(1, 0.6 / dP)); // не ближе 0,6 м к поверхности
      else s = Math.min(s, Math.max(1, controls.maxDistance / Math.max(dT, 1e-3))); // не дальше предела
      if (Math.abs(s - 1) < 1e-5) return;
      // гомотетия вокруг P: точка под мышкой остаётся под мышкой, направление взгляда то же
      C.sub(P).multiplyScalar(s).add(P);
      T.sub(P).multiplyScalar(s).add(P);
      keepInSite();
    },
    { capture: true, passive: false }
  );
