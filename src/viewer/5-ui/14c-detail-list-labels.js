  /* продолжение 14b: список деталей с поиском, подписи помещений */
  /* ---------- список деталей с поиском ---------- */
  function detMatch(d, q) {
    return d.code.toLowerCase().indexOf(q) === 0 || d.name.toLowerCase().indexOf(q) >= 0;
  }
  function buildDetList() {
    var q = ($("dsearch").value || "")
        .trim()
        .toLowerCase()
        .replace(/^([фзвскбипутн])(\d)/, "$1-$2"),
      zf = $("dzone").value,
      rows = [],
      max = 250,
      total = 0;
    ZORDER.forEach(function (z) {
      if (zf && zf !== z) return;
      var els = DET.els
        .filter(function (e) {
          return e.zone === z && e.code;
        })
        .sort(function (a, b) {
          return a.code < b.code ? -1 : 1;
        });
      var zr = [];
      els.forEach(function (e) {
        var hitEl = !q || detMatch(e, q),
          hitParts = q
            ? e.parts.filter(function (p) {
                return detMatch(p, q);
              })
            : [];
        if (!hitEl && !hitParts.length) return;
        total++;
        if (rows.length + zr.length > max) return;
        zr.push(
          '<tr data-code="' +
            e.code +
            '" tabindex="0"><td class="num">' +
            e.code +
            "</td><td>" +
            esc(e.name) +
            '</td><td class="n">' +
            e.parts.length +
            "</td></tr>"
        );
        if (q && !hitEl)
          hitParts.slice(0, 6).forEach(function (p) {
            zr.push(
              '<tr data-code="' +
                p.code +
                '" tabindex="0" class="sub"><td class="num">' +
                p.code +
                "</td><td>" +
                esc(p.name) +
                "</td><td></td></tr>"
            );
          });
      });
      if (zr.length)
        rows.push('<tr class="zh"><td colspan="3">' + z + " · " + esc(ZONES[z].name) + "</td></tr>" + zr.join(""));
    });
    $("dlist").innerHTML = rows.length
      ? '<table class="tbl sel"><thead><tr><th>№</th><th>Деталь</th><th class="n">частей</th></tr></thead><tbody>' +
        rows.join("") +
        "</tbody></table>" +
        (total > max ? '<p class="muted small">Показаны первые ' + max + " из " + total + ". Уточните поиск.</p>" : "")
      : '<p class="muted">Ничего не найдено.</p>';
    $("dlist")
      .querySelectorAll("tr[data-code]")
      .forEach(function (tr) {
        var go = function (ev) {
          var d = detByCode[tr.dataset.code];
          revealDet(d);
          if (ev && (ev.shiftKey || ev.ctrlKey || ev.metaKey)) {
            groupToggle(d);
            return;
          }
          select(null, true);
          selectDetail(d, true);
        };
        tr.onclick = go;
        tr.onkeydown = function (ev) {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            go(ev);
          }
        };
      });
    markDetRows();
  }
  function markDetRows() {
    var c = selDet && selDet.code;
    document.querySelectorAll("#dlist tr[data-code]").forEach(function (tr) {
      tr.classList.toggle("on", !!(c && (tr.dataset.code === c || (selDet.el && tr.dataset.code === selDet.el.code))));
    });
  }
  (function () {
    var sel = $("dzone");
    ZORDER.forEach(function (z) {
      if (
        DET.els.some(function (e) {
          return e.zone === z && e.code;
        })
      ) {
        var o = document.createElement("option");
        o.value = z;
        o.textContent = z + " · " + ZONES[z].name;
        sel.appendChild(o);
      }
    });
    var t = null;
    $("dsearch").oninput = function () {
      clearTimeout(t);
      t = setTimeout(buildDetList, 120);
    };
    sel.onchange = buildDetList;
    var nParts = DET.parts.filter(function (p) {
      return p.code;
    }).length;
    $("dcount").textContent =
      DET.els.filter(function (e) {
        return e.code;
      }).length +
      " элементов, " +
      nParts +
      " частей";
    document.querySelectorAll("[data-tab]").forEach(function (b) {
      b.onclick = function () {
        document.querySelectorAll("[data-tab]").forEach(function (x) {
          x.setAttribute("aria-pressed", String(x === b));
        });
        ["units", "details", "changes"].forEach(function (t) {
          $("pane-" + t).hidden = b.dataset.tab !== t;
        });
        if (b.dataset.tab === "details" && !$("dlist").firstChild) buildDetList();
        if (b.dataset.tab === "changes") buildChangeList();
      };
    });
  })();

  /* ---------- labels ---------- */
  var labelItems = [];
  function buildLabels() {
    labelsEl.innerHTML = "";
    labelItems = [];
    if (!state.labels) return;
    var add = function (txt, pos, cls, u) {
      var d = document.createElement(u ? "button" : "div");
      d.className = "lbl " + (cls || "");
      d.textContent = txt;
      labelsEl.appendChild(d);
      if (u) {
        d.type = "button";
        d.onclick = function () {
          select(u);
        };
      }
      labelItems.push({ el: d, p: pos, u: u });
    };
    if (state.floor === "all") {
      add("ул. Ахмада Яссавий", new THREE.Vector3(2 - OX, LV.ground, 57.5 - OZ), "street");
      add("ул. Қайқубод", new THREE.Vector3(57.5 - OX, LV.ground, 2 - OZ), "street");
      if (state.plot && M.site.boundaryLine)
        add(M.site.boundaryLabel || "Граница участка", new THREE.Vector3(26 - OX, LV.ground, 40.4 - OZ), "feat ap");
      add("Главный вход", new THREE.Vector3(17.65 - OX, 1.2, 33.3 - OZ), "feat");
      var gh = M.glassHall,
        oc = M.octagon;
      add("Стеклянный зал · +9,7, фонарь ≈ +12,1", new THREE.Vector3((gh.x0 + gh.x1) / 2 - OX, 12.6, 4 - OZ), "feat");
      var ocx = (oc.x0 + oc.x1) / 2,
        ocz = (oc.z0 + oc.z1) / 2;
      add("Восьмигранная башня · +12,4", new THREE.Vector3(ocx - OX, LV.octagonCrown + 0.4, ocz - OZ), "feat");
      add("Свод · +14,15", new THREE.Vector3(17.65 - OX, LV.vaultTop + 0.6, 19 - OZ), "feat");
      add("Пристройка (после 2009)", new THREE.Vector3(7.6 - OX, 3.2, 33.2 - OZ), "feat ap");
      return;
    }
    unitsOf(state.floor).forEach(function (u) {
      add(
        u.num + (u.area ? " · " + fmt(u.area, 1) + " м²" : ""),
        new THREE.Vector3(u._c[0] - OX, floorY[u.floor] + 0.3, u._c[1] - OZ),
        u.status === "approx" ? "ap" : "",
        u
      );
    });
  }
  var tmpV = new THREE.Vector3(),
    occT = 0,
    occRay = new THREE.Raycaster(),
    occObjs = [];
  function occlusion() {
    occObjs = [];
    scene.traverseVisible(function (o) {
      if (o.isMesh && !o.userData.unit && !(o.material && o.material.transparent)) occObjs.push(o);
    });
    labelItems.forEach(function (it) {
      var d = new THREE.Vector3().subVectors(it.p, camera.position),
        dist = d.length();
      occRay.set(camera.position, d.normalize());
      occRay.far = dist - 0.6;
      // подпись убранного разрезом не видна; убранное разрезом подписи не закрывает (15c-cut.js)
      it.hidden =
        cutAway(it.p) ||
        occRay.intersectObjects(occObjs, false).some(function (h) {
          return !cutAway(h.point);
        });
    });
  }
  function placeLabels() {
    if (performance.now() - occT > 250) {
      occT = performance.now();
      occlusion();
    }
    var w = renderer.domElement.clientWidth,
      h = renderer.domElement.clientHeight;
    labelItems.forEach(function (it) {
      tmpV.copy(it.p).project(camera);
      var vis = !it.hidden && tmpV.z < 1 && tmpV.z > -1 && Math.abs(tmpV.x) < 1.1 && Math.abs(tmpV.y) < 1.1;
      it.el.style.display = vis ? "" : "none";
      if (vis)
        it.el.style.transform =
          "translate(-50%,-50%) translate(" +
          (((tmpV.x + 1) / 2) * w).toFixed(1) +
          "px," +
          (((1 - tmpV.y) / 2) * h).toFixed(1) +
          "px)";
    });
  }
