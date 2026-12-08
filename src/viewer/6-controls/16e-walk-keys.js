
  /* ---------------- клавиши: идти, поворачиваться, лететь ----------------
     ↑ ↓ (или W S) — вперёд и назад; ← → — повернуться; Shift + ← → (или A D) — шаг вбок; Shift + ↑ ↓ — бегом.
     Снаружи камера летает над участком: Q и E (или PageDown и PageUp) — ниже и выше.
     Внутри идём как человек: глаза на 1,65 м над полом, по ступеням и пандусам вверх и вниз, сквозь стены
     и стёкла не пройти (16f-walk-collide.js). Скорость нарастает и спадает плавно, без рывков.
     Клавиши узнаём по месту на клавиатуре (e.code), поэтому W A S D работают и в русской раскладке.
     На телефоне внутри — кнопки ▲ ▼ ◀ ▶ (17-buttons-loop.js). */
  var keys = {},
    walkV = { f: 0, r: 0, t: 0, u: 0 },
    WALK_UP = new THREE.Vector3(0, 1, 0),
    wDir = new THREE.Vector3(),
    wMove = new THREE.Vector3(),
    KEY_OF = {
      ArrowUp: "arrowup",
      ArrowDown: "arrowdown",
      ArrowLeft: "arrowleft",
      ArrowRight: "arrowright",
      KeyW: "w",
      KeyA: "a",
      KeyS: "s",
      KeyD: "d",
      KeyQ: "q",
      KeyE: "e",
      PageUp: "pageup",
      PageDown: "pagedown"
    };
  function keyFree(e) {
    // клавиша не для поля ввода (поиск деталей, ползунок разреза)
    var t = e.target;
    return !(t && t.tagName && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable));
  }
  window.addEventListener("keydown", function (e) {
    keys.shift = e.shiftKey;
    var k = KEY_OF[e.code];
    if (!k || e.ctrlKey || e.metaKey || e.altKey || !keyFree(e)) return;
    keys[k] = true;
    e.preventDefault(); // стрелки не листают страницу
  });
  window.addEventListener("keyup", function (e) {
    keys.shift = e.shiftKey;
    var k = KEY_OF[e.code];
    if (k) keys[k] = false;
  });
  // окно потеряло фокус — клавиши «отпускаем», иначе камера уедет сама
  window.addEventListener("blur", walkStop);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) walkStop();
  });
  function walkStop() {
    Object.keys(keys).forEach(function (k) {
      keys[k] = false;
    });
    walkV.f = walkV.r = walkV.t = walkV.u = 0;
  }
  function stepKeys(dt) {
    // каждый кадр: чего хотят клавиши -> плавная скорость -> движение
    var K = keys,
      sh = K.shift,
      lr = (K.arrowright ? 1 : 0) - (K.arrowleft ? 1 : 0),
      want = {
        f: (K.w || K.arrowup ? 1 : 0) - (K.s || K.arrowdown ? 1 : 0),
        r: Math.max(-1, Math.min(1, (K.d ? 1 : 0) - (K.a ? 1 : 0) + (sh ? lr : 0))),
        t: sh ? 0 : lr,
        u: state.inside ? 0 : (K.e || K.pageup ? 1 : 0) - (K.q || K.pagedown ? 1 : 0)
      },
      k = 1 - Math.exp(-dt * 9),
      any = false;
    if (sh && want.f) want.f *= state.inside ? 2.2 : 2;
    ["f", "r", "t", "u"].forEach(function (n) {
      walkV[n] += (want[n] - walkV[n]) * k;
      if (!want[n] && Math.abs(walkV[n]) < 0.004) walkV[n] = 0;
      if (walkV[n]) any = true;
    });
    if (!any) return;
    if (fly) fly = null; // клавиши важнее подлёта: камера остаётся, где была
    walkApply(walkV.f, walkV.r, walkV.t, walkV.u, dt, true);
  }
  function walkApply(f, r, t, u, dt, smooth) {
    // f вперёд, r вбок, t поворот (+ вправо), u вверх — в долях полной скорости; dt — секунды
    var c = camera.position,
      tg = controls.target,
      ins = state.inside;
    if (t) {
      // поворот: точка, куда смотрим, обходит вокруг глаз (≈ 77° в секунду внутри, 60° снаружи)
      wDir.subVectors(tg, c).applyAxisAngle(WALK_UP, -t * (ins ? 1.35 : 1.05) * dt);
      tg.copy(c).add(wDir);
    }
    if (!f && !r && !u) return;
    wDir.subVectors(tg, c);
    var dist = wDir.length();
    wDir.y = 0;
    if (wDir.lengthSq() < 1e-8) {
      camera.getWorldDirection(wDir);
      wDir.y = 0;
    }
    wDir.normalize();
    // скорость: внутри — шаг человека, снаружи — чем дальше смотрим, тем быстрее летим
    var sp = (ins ? 2.4 : Math.max(6, Math.min(40, dist * 0.5))) * dt;
    wMove.set((wDir.x * f - wDir.z * r) * sp, 0, (wDir.z * f + wDir.x * r) * sp);
    if (!ins) {
      var dy = u * sp * 0.4;
      if (dy < 0) dy = Math.max(dy, Math.min(0, 0.8 - c.y)); // не ниже 0,8 м над землёй
      wMove.y = dy;
      c.add(wMove);
      tg.add(wMove);
      return;
    }
    var res = walkMove(wMove); // стены и пол (16f-walk-collide.js); wMove сдвигается вдоль стены
    if (res.moved) {
      c.x += wMove.x;
      c.z += wMove.z;
      tg.x += wMove.x;
      tg.z += wMove.z;
    }
    if (res.feet !== null) {
      // глаза — на 1,65 м над полом; на ступенях высота догоняет плавно
      var up = (res.feet + WALK_EYE - c.y) * (smooth ? 1 - Math.exp(-dt * 10) : 1);
      c.y += up;
      tg.y += up;
    }
  }
  function walkNudge(f, t) {
    // кнопка на экране нажата с клавиатуры (Enter, пробел): один шаг на 1 м или поворот на 15°
    if (t) walkApply(0, 0, t, 0, Math.PI / 12 / 1.35, false);
    for (var i = 0; f && i < 10; i++) walkApply(f, 0, 0, 0, 0.1 / 2.4, false);
  }
