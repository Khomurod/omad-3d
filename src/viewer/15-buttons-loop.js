  /* ---------- buttons ---------- */
  document.querySelectorAll("[data-floor]").forEach(function (b) { b.onclick = function () { setFloor(b.dataset.floor); if (!state.inside) flyTo(view(b.dataset.floor === "all" ? "home" : b.dataset.floor)); }; });
  document.querySelectorAll("[data-view]").forEach(function (b) { b.onclick = function () { if (state.inside) setInside(false); flyTo(view(b.dataset.view)); }; });
  $("b-reset").onclick = function () { setInside(false); setFloor("all"); flyTo(view("home")); };
  $("b-out").onclick = function () { setInside(false); };
  $("b-in").onclick = function () { setInside(true); };
  $("b-labels").onclick = function () { state.labels = !state.labels; this.setAttribute("aria-pressed", String(state.labels)); buildLabels(); };
  $("b-signs").onclick = function () { state.signs = !state.signs; this.setAttribute("aria-pressed", String(state.signs)); groups.signs.visible = state.signs && state.floor === "all"; };
  $("b-trees").onclick = function () { state.trees = !state.trees; this.setAttribute("aria-pressed", String(state.trees)); groups.trees.visible = groups.site.visible && state.trees; };
  $("b-plot").onclick = function () { state.plot = !state.plot; this.setAttribute("aria-pressed", String(state.plot)); groups.plot.visible = groups.site.visible && state.plot; buildLabels(); };
  if (!M.site.boundaryLine) $("b-plot").hidden = true;
  $("b-layers").onclick = function () { var el = $("layers"), open = el.hidden; el.hidden = !open; this.setAttribute("aria-expanded", String(open)); };
  $("b-measure").onclick = function () {
    state.measure = !state.measure; this.setAttribute("aria-pressed", String(state.measure));
    $("measure-out").hidden = !state.measure; mPts = []; if (mLine) { scene.remove(mLine); mLine = null; }
    $("measure-out").textContent = "Рулетка: нажмите две точки на модели.";
  };
  $("info-close").onclick = function () { select(null); };
  $("b-panel").onclick = function () { var p = $("panel"); var open = p.classList.toggle("open"); this.setAttribute("aria-expanded", String(open)); };
  // «Что не проверено»
  $("unverified").innerHTML = M.unverified.map(function (t) { return "<li>" + t + "</li>"; }).join("");
  $("fp").textContent = fmt(footprint, 0) + " м² в модели · " + fmt(M.footprintCadastre) + " м² по кадастру";
  $("ver").textContent = M.version;

  /* ---------- compass ---------- */
  var needle = $("needle");
  function updateCompass() {
    var d = new THREE.Vector3().subVectors(controls.target, camera.position);
    var az = Math.atan2(d.x, -d.z); // 0 = смотрим на север
    needle.style.transform = "rotate(" + (-az * 180 / Math.PI).toFixed(1) + "deg)";
  }

  /* ---------- loop ---------- */
  function resize() {
    var w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    var shift = w > 820 ? Math.min(180, w * 0.12) : 0;
    if (shift) camera.setViewOffset(w, h, shift, 0, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (fly) {
      var k = Math.min(1, (now - fly.s) / fly.d), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      camera.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.t0, fly.t1, e);
      if (k >= 1) fly = null;
    }
    stepKeys(dt);
    controls.update();
    renderer.render(scene, camera);
    placeLabels(); updateCompass();
    requestAnimationFrame(frame);
  }

  resize();
  var h0 = view("home"); camera.position.copy(h0.p); controls.target.copy(h0.t);
  setFloor("all");
  $("loading").hidden = true;
  requestAnimationFrame(frame);

  // для сохранения модели в GLB (используется при сборке)
  window.OMAD_VIEW = { scene: scene, groups: groups, setFloor: setFloor, setInside: setInside, flyTo: flyTo, view: view, camera: camera, controls: controls, select: select, units: M.units, footprint: footprint,
    details: { els: DET.els, parts: DET.parts, byCode: detByCode, orphans: DET.orphans, select: function (code) { var d = detByCode[code]; select(null, true); if (d) revealDet(d); selectDetail(d || null, true); return !!d; }, current: function () { return selDet; } },
    jump: function (name) { var v = view(name); camera.position.copy(v.p); controls.target.copy(v.t); fly = null; controls.update(); } };
})();
