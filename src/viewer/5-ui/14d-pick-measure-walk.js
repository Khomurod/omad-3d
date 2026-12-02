  /* продолжение 14c: что под мышкой или пальцем, рулетка, нажатия, ходьба внутри */
  /* ---------- picking / measure / walking ---------- */
  var ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2(),
    downAt = null;
  // all = true: все попадания, включая стекло (для выбора деталей); иначе — первое непрозрачное (замер, ходьба)
  function pick(ev, all) {
    var r = renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    var objs = [];
    scene.traverseVisible(function (o) {
      if (!o.isMesh || o.parent === hl) return;
      var glass = o.material && o.material.transparent && !o.userData.unit;
      if (!glass || (all && (o.userData.pid != null || (o.geometry && o.geometry.attributes.pid)))) objs.push(o);
    });
    var hits = ray.intersectObjects(objs, false).filter(function (h) {
      return !cutAway(h.point); // убранное разрезом не выбирается (15c-cut.js)
    });
    return all ? hits : hits[0] || null;
  }
  var mPts = [],
    mLine = null,
    mLabel = $("mlabel");
  function measureClick(hit) {
    if (!hit) return;
    if (mPts.length >= 2) {
      mPts = [];
    }
    mPts.push(hit.point.clone());
    if (mLine) {
      scene.remove(mLine);
      mLine = null;
    }
    var g = new THREE.BufferGeometry().setFromPoints(
      mPts.length === 1 ? [mPts[0], mPts[0].clone().add(new THREE.Vector3(0, 0.01, 0))] : mPts
    );
    mLine = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xd2472c, depthTest: false }));
    mLine.renderOrder = 10;
    scene.add(mLine);
    var dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 12, 8),
      new THREE.MeshBasicMaterial({ color: 0xd2472c, depthTest: false })
    );
    dot.position.copy(hit.point);
    dot.renderOrder = 11;
    mLine.add(dot);
    if (mPts.length === 2) {
      var dot2 = dot.clone();
      dot2.position.copy(mPts[0]);
      mLine.add(dot2);
      dot.position.copy(mPts[1]);
      $("measure-out").textContent =
        "Расстояние: " + fmt(mPts[0].distanceTo(mPts[1])) + " м (по прямой). Точность — как у модели.";
    } else $("measure-out").textContent = "Нажмите вторую точку.";
  }
  // касание и клик. Карточка — только от чистого одиночного касания (один палец, без сдвига);
  // на телефоне выбор ждёт 0,3 с: если следует второе касание, это двойное касание — подлёт без карточки.
  var touchIds = {},
    nTouch = 0,
    multi = false,
    pendTap = null;
  function touchGone(e) {
    if (touchIds[e.pointerId]) {
      delete touchIds[e.pointerId];
      nTouch--;
    }
  }
  renderer.domElement.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "touch") {
      if (!nTouch) multi = false;
      if (!touchIds[e.pointerId]) {
        touchIds[e.pointerId] = 1;
        nTouch++;
      }
      if (nTouch > 1) multi = true;
    }
    downAt = [e.clientX, e.clientY, e.timeStamp]; // время события, а не обработки: на медленном телефоне кадры тормозят
  });
  renderer.domElement.addEventListener("pointercancel", touchGone);
  function chooseAt(e) {
    // что под точкой: помещение, деталь или пусто (фон и небо — пусто)
    var hits = pick(e, true),
      hit = hits[0] || null;
    // помещение за стеклом важнее стекла: при выбранном этаже клик по залу сквозь витрину открывает помещение
    var uh = hits.filter(function (h) {
      return h.object.userData.unit;
    })[0];
    if (
      uh &&
      (uh === hit ||
        hits.indexOf(uh) <=
          hits.findIndex(function (h) {
            return !(h.object.material && h.object.material.transparent);
          }) ||
        hits.every(function (h) {
          return h.object.material && h.object.material.transparent;
        }))
    )
      return { unit: uh.object.userData.unit };
    var pid = pidOfHit(hit),
      part = pid >= 0 ? DET.parts[pid] : null;
    if (part && part.code && !(part.el && part.el.info.pick === false)) return { part: part };
    return null;
  }
  function labelAt(x, y) {
    // на телефоне подписи пропускают пальцы к сцене — подпись под касанием ищем сами
    for (var i = labelItems.length - 1; i >= 0; i--) {
      var it = labelItems[i];
      if (!it.u || it.el.style.display === "none") continue;
      var r = it.el.getBoundingClientRect();
      if (x >= r.left - 4 && x <= r.right + 4 && y >= r.top - 4 && y <= r.bottom + 4) return it.u;
    }
    return null;
  }
  function applyChoice(c, add) {
    // add — Shift/Ctrl/⌘ или «Выбрать несколько»: деталь в группу (15-group.js)
    if (add && c && c.part) {
      groupToggle(c.part);
      return;
    }
    if (add && (group || selDet) && !(c && c.unit)) return; // пустое место при наборе группы ничего не снимает
    if (c && c.unit) {
      select(c.unit);
      return;
    }
    if (c && c.part) {
      select(null, true);
      selectDetail(c.part);
      return;
    }
    closeAll(); // пустое место: снять выбор, на телефоне — закрыть окно
  }
  renderer.domElement.addEventListener("pointerup", function (e) {
    var touch = e.pointerType === "touch",
      wasMulti = touch && multi;
    if (touch) touchGone(e);
    var follow = touch && pendTap && downAt && downAt[2] - pendTap.t < 320; // касание сразу после касания
    if (
      !downAt ||
      Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > (touch ? 10 : 6) ||
      e.timeStamp - downAt[2] > 450 ||
      wasMulti
    ) {
      if (follow) {
        clearTimeout(pendTap.timer);
        pendTap = null;
      } // касание и следом жест — карточку не открываем
      return; // сдвиг, долгое нажатие или конец жеста двумя пальцами — не касание
    }
    if (state.measure) {
      measureClick(pick(e));
      return;
    }
    if (!touch) {
      applyChoice(chooseAt(e), e.shiftKey || e.ctrlKey || e.metaKey || multiPick);
      return;
    }
    var pt = { clientX: e.clientX, clientY: e.clientY };
    if (follow && Math.hypot(pt.clientX - pendTap.x, pt.clientY - pendTap.y) < 40) {
      clearTimeout(pendTap.timer);
      pendTap = null;
      walkTo(pt);
      return;
    }
    if (pendTap) {
      clearTimeout(pendTap.timer);
      pendTap = null;
    }
    var lu = labelAt(pt.clientX, pt.clientY),
      choice = lu ? { unit: lu } : chooseAt(pt),
      tap = { t: e.timeStamp, x: pt.clientX, y: pt.clientY };
    tap.timer = setTimeout(function fire() {
      // палец уже снова на экране сразу после касания — ждём, чем это кончится (двойное касание или жест)
      if (nTouch > 0 && downAt && downAt[2] - tap.t < 320) {
        tap.timer = setTimeout(fire, 120);
        return;
      }
      if (pendTap === tap) pendTap = null;
      applyChoice(choice, multiPick);
    }, 300);
    pendTap = tap;
  });
  function walkTo(e) {
    var hit = pick(e);
    if (!hit) return;
    var p = hit.point,
      dir = new THREE.Vector3().subVectors(controls.target, camera.position);
    dir.y = 0;
    if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1);
    dir.normalize();
    if (state.inside) {
      var eye = new THREE.Vector3(p.x, p.y + 1.65, p.z);
      flyTo({ p: eye, t: eye.clone().add(dir.multiplyScalar(1.5)) }, 700);
    } else {
      var off = new THREE.Vector3().subVectors(camera.position, controls.target);
      flyTo({ p: p.clone().add(off.multiplyScalar(0.6)), t: p.clone() }, 700);
    }
  }
  renderer.domElement.addEventListener("dblclick", walkTo);
  var keys = {};
  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && (selDet || selected)) {
      select(null);
      return;
    }
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    keys[e.key.toLowerCase()] = true;
  });
  window.addEventListener("keyup", function (e) {
    keys[e.key.toLowerCase()] = false;
  });
  function stepKeys(dt) {
    var f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0),
      r = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
    if (!f && !r) return;
    var dir = new THREE.Vector3().subVectors(controls.target, camera.position);
    dir.y = 0;
    dir.normalize();
    var right = new THREE.Vector3(-dir.z, 0, dir.x),
      sp = (state.inside ? 3 : 12) * dt;
    var mv = dir.multiplyScalar(f * sp).add(right.multiplyScalar(r * sp));
    camera.position.add(mv);
    controls.target.add(mv);
  }
