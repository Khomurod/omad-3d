  /* ---------------- размер деревьев: ползунки в карточке сосны ----------------
     У сосны (3-site/12c) есть e.resize = { ax, ay, az, h, w, h0, w0 }: ось ствола в координатах сцены,
     высота h и ширина кроны w сейчас, h0 и w0 — как в модели. Ползунок двигает вершины этой сосны прямо
     в общих сетках слоя: высоту — от земли, ширину — от оси ствола.
     Подобранный размер запоминается только в этом браузере и только до следующей версии модели.
     Чтобы он стал размером модели, его копируют кнопкой и присылают: он вписывается в вызов
     pine(…, { h, w }) в 3-site/12c-atm-kiosks-planters-pines.js. */
  var SIZE_KEY = "omad3d-sizes",
    sizeAll = true;
  function sizeEls() {
    return DET.els.filter(function (e) {
      return e.resize;
    });
  }
  function sizeKey(e) {
    return Math.round((e.resize.ax + OX) * 10) + "," + Math.round((e.resize.az + OZ) * 10);
  }
  function r1(v) {
    return Math.round(v * 10) / 10;
  }
  function m1(v) {
    return fmt(v, 1) + " м";
  }
  function sizeChanged(e) {
    var R = e.resize;
    return r1(R.h) !== r1(R.h0) || r1(R.w) !== r1(R.w0);
  }
  function vertsOf(e) {
    // где вершины элемента в общих сетках: [{ mesh, idx }]
    if (e._verts) return e._verts;
    var ids = {},
      gk = {},
      out = [];
    e.parts.forEach(function (p) {
      ids[p.id] = 1;
      Object.keys(p.groups).forEach(function (k) {
        gk[k] = 1;
      });
    });
    Object.keys(gk).forEach(function (k) {
      groups[k].traverse(function (o) {
        var a = o.isMesh && o.geometry && o.geometry.attributes.pid;
        if (!a) return;
        var idx = [];
        for (var i = 0; i < a.count; i++) if (ids[a.array[i]]) idx.push(i);
        if (idx.length) out.push({ mesh: o, idx: idx });
      });
    });
    return (e._verts = out);
  }
  function scaleBox(bb, R, sh, sw) {
    bb.min.set(R.ax + (bb.min.x - R.ax) * sw, R.ay + (bb.min.y - R.ay) * sh, R.az + (bb.min.z - R.az) * sw);
    bb.max.set(R.ax + (bb.max.x - R.ax) * sw, R.ay + (bb.max.y - R.ay) * sh, R.az + (bb.max.z - R.az) * sw);
  }
  function resizeEl(e, h, w) {
    var R = e.resize,
      sh = h / R.h,
      sw = w / R.w;
    if (Math.abs(sh - 1) < 1e-9 && Math.abs(sw - 1) < 1e-9) return;
    vertsOf(e).forEach(function (v) {
      var G = v.mesh.geometry,
        a = G.attributes.position.array,
        n = G.attributes.normal.array;
      v.idx.forEach(function (i) {
        var j = i * 3;
        a[j] = R.ax + (a[j] - R.ax) * sw;
        a[j + 1] = R.ay + (a[j + 1] - R.ay) * sh;
        a[j + 2] = R.az + (a[j + 2] - R.az) * sw;
        var nx = n[j] / sw,
          ny = n[j + 1] / sh,
          nz = n[j + 2] / sw,
          l = Math.hypot(nx, ny, nz) || 1;
        n[j] = nx / l;
        n[j + 1] = ny / l;
        n[j + 2] = nz / l;
      });
      G.attributes.position.needsUpdate = true;
      G.attributes.normal.needsUpdate = true;
      G.computeBoundingSphere();
      if (G.boundingBox) G.computeBoundingBox();
    });
    e.parts.forEach(function (p) {
      scaleBox(p.bb, R, sh, sw);
    });
    e.bb.makeEmpty();
    e.parts.forEach(function (p) {
      e.bb.union(p.bb);
    });
    R.h = h;
    R.w = w;
  }
  function sizeSave() {
    try {
      var s = {};
      sizeEls().forEach(function (e) {
        if (sizeChanged(e)) s[sizeKey(e)] = [r1(e.resize.h), r1(e.resize.w)];
      });
      if (Object.keys(s).length) localStorage.setItem(SIZE_KEY, JSON.stringify({ v: M.version, s: s }));
      else localStorage.removeItem(SIZE_KEY);
    } catch (er) {
      /* хранилище недоступно: размер просто не запомнится */
    }
  }
  (function sizeLoad() {
    var o = null;
    try {
      o = JSON.parse(localStorage.getItem(SIZE_KEY) || "null");
    } catch (er) {
      o = null;
    }
    if (!o || o.v !== M.version || !o.s) return;
    sizeEls().forEach(function (e) {
      var s = o.s[sizeKey(e)];
      if (s && s[0] > 0 && s[1] > 0) resizeEl(e, s[0], s[1]);
    });
  })();
  // один ползунок двигает выбранную сосну; с «все вместе» остальные меняются в той же доле от своего размера в модели
  function sizeSet(e, h, w) {
    var R = e.resize,
      kh = h / R.h0,
      kw = w / R.w0;
    (sizeAll ? sizeEls() : [e]).forEach(function (x) {
      resizeEl(x, x === e ? h : x.resize.h0 * kh, x === e ? w : x.resize.w0 * kw);
    });
  }
  function sizeText() {
    var d = new Date(),
      day =
        String(d.getDate()).padStart(2, "0") + "." + String(d.getMonth() + 1).padStart(2, "0") + "." + d.getFullYear();
    return (
      "Размер сосен, подобранный " +
      day +
      " (модель " +
      M.version +
      "):\n" +
      sizeEls()
        .map(function (e) {
          var R = e.resize;
          return (
            e.code +
            " " +
            e.name +
            ": высота " +
            m1(R.h) +
            ", ширина кроны " +
            m1(R.w) +
            " (в модели " +
            m1(R.h0) +
            " и " +
            m1(R.w0) +
            ")"
          );
        })
        .join("\n")
    );
  }
  function sizeState() {
    var ch = sizeEls().filter(sizeChanged).length;
    return ch ? "Ваш размер. Он запомнен только в этом браузере, в модель пока не вписан." : "Как в модели.";
  }
  function sizeBox(e) {
    var R = e.resize,
      n = sizeEls().length;
    return (
      '<div class="sect size-box"><h3>Размер сосны</h3>' +
      ('<p class="note">Двигайте ползунки: сосна меняется сразу. Когда подберёте ' +
        "размер, нажмите «Скопировать размеры» и пришлите текст в чат: размер впишут " +
        "в модель.</p>") +
      '<label class="sz-row" for="sz-h"><span>Высота</span><output id="sz-h-v">' +
      m1(R.h) +
      "</output></label>" +
      '<input type="range" id="sz-h" min="3" max="14" step="0.1" value="' +
      r1(R.h) +
      '">' +
      '<label class="sz-row" for="sz-w"><span>Ширина кроны</span><output id="sz-w-v">' +
      m1(R.w) +
      "</output></label>" +
      '<input type="range" id="sz-w" min="1.5" max="10" step="0.1" value="' +
      r1(R.w) +
      '">' +
      (n > 1
        ? '<label class="sz-all"><input type="checkbox" id="sz-all"' +
          (sizeAll ? " checked" : "") +
          "> Все " +
          n +
          " сосны вместе, в той же доле</label>"
        : "") +
      '<p class="note" id="sz-state">' +
      sizeState() +
      "</p>" +
      '<p class="muted small" id="sz-model">В модели: высота ' +
      m1(R.h0) +
      ", ширина кроны " +
      m1(R.w0) +
      ".</p>" +
      ('<div class="det-act"><button class="btn" id="sz-reset" type="button">Как ' +
        'в модели</button><button class="btn" id="sz-copy" type="button">Скопировать ' +
        "размеры</button></div>") +
      '<textarea id="sz-text" class="sz-text" rows="4" readonly hidden></textarea></div>'
    );
  }
  function wireSize(e) {
    var h = $("sz-h"),
      w = $("sz-w");
    if (!h || !w) return;
    function live() {
      sizeSet(e, +h.value, +w.value);
      clearHL();
      $("sz-h-v").textContent = m1(+h.value);
      $("sz-w-v").textContent = m1(+w.value);
      $("sz-state").textContent = sizeState();
    }
    function done(id) {
      // отпустили ползунок: запомнить и обновить карточку (габарит, подсветку), не теряя места
      sizeSave();
      var body = $("info-body"),
        st = body.scrollTop;
      selectDetail(selDet);
      body.scrollTop = st;
      if (id && $(id)) $(id).focus({ preventScroll: true });
    }
    h.oninput = live;
    w.oninput = live;
    h.onchange = function () {
      done("sz-h");
    };
    w.onchange = function () {
      done("sz-w");
    };
    if ($("sz-all"))
      $("sz-all").onchange = function () {
        sizeAll = this.checked;
      };
    $("sz-reset").onclick = function () {
      (sizeAll ? sizeEls() : [e]).forEach(function (x) {
        resizeEl(x, x.resize.h0, x.resize.w0);
      });
      done("sz-reset");
    };
    $("sz-copy").onclick = function () {
      var t = sizeText(),
        ta = $("sz-text"),
        b = this;
      ta.value = t;
      ta.hidden = false;
      ta.focus();
      ta.select();
      var ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (er) {
        ok = false;
      }
      function said(good) {
        b.textContent = good ? "Скопировано" : "Выделите текст ниже и скопируйте";
        setTimeout(function () {
          b.textContent = "Скопировать размеры";
        }, 2500);
      }
      if (navigator.clipboard && navigator.clipboard.writeText)
        navigator.clipboard.writeText(t).then(
          function () {
            said(true);
          },
          function () {
            said(ok);
          }
        );
      else said(ok);
    };
  }
