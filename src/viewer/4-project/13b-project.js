
  /* ---------------- проект: то, чего сейчас нет (папка src/project/) ----------------
     Проект = оригинал + список изменений. Изменение добавляет новые детали (элемент зоны «Н» с номером изменения),
     убирает детали оригинала или делает и то и другое. take переносит детали оригинала в проект:
     в оригинале их больше нет (номера оригинала после них сдвигаются, как при любой правке оригинала),
     в проекте они — части элемента изменения.
     Убираемое ищется по названию и месту, а не по номеру: номера оригинала сдвигаются при правках,
     а название и место — нет. Новое и убираемое собираются в отдельные объекты (см. flush),
     и переключатель «Оригинал | Проект» только прячет или показывает их.
     Здесь только объявления функций: buildProject() вызывается из 13a-numbers-and-units.js перед flush(). */
  var PRJ; // { updated, list: [изменение…] } — заполняет buildProject()
  function f1(v) {
    return String(Math.round(v * 10) / 10).replace(".", ",");
  }
  function buildProject() {
    var P = window.OMAD_PROJECT || {};
    var H = {
      B: B,
      seg: seg,
      cyl: cyl,
      slab: slab,
      put: put,
      nm: nm,
      part: part,
      endPart: endPart,
      M: M,
      LV: LV,
      OX: OX,
      OZ: OZ
    };
    Object.keys(P.materials || {}).forEach(function (k) {
      // свои материалы проекта: { ключ: { color, roughness, …, name } }
      if (MAT[k]) return;
      var o = Object.assign({ envMapIntensity: 0.55 }, P.materials[k]),
        name = o.name;
      delete o.name; // отражения неба — как у материалов модели
      MAT[k] = new THREE.MeshStandardMaterial(o);
      if (name) MATNAME[k] = name;
    });
    PRJ = { updated: P.updated || "", list: [] };
    (P.changes || []).forEach(function (c, i) {
      var it = {
        id: c.id || "Н-" + String(i + 1).padStart(3, "0"),
        title: c.title || "Изменение без названия",
        note: c.note || "",
        action: c.action || (c.take ? "move" : c.build && c.remove ? "replace" : c.remove ? "remove" : "add"),
        el: null,
        removed: [],
        taken: [],
        problems: []
      };
      function findOrig(r) {
        // элемент оригинала по названию и месту (x, z — метры модели, r — допуск)
        var at = r.at || [0, 0],
          lim = r.r || 1.5;
        var cand = DET.els
          .filter(function (e) {
            return !e.proj && !e.projTaken && e.name === r.name && !e.bb.isEmpty();
          })
          .map(function (e) {
            var cc = e.bb.getCenter(new THREE.Vector3());
            return { e: e, d: Math.hypot(cc.x + OX - at[0], cc.z + OZ - at[1]) };
          })
          .filter(function (o) {
            return o.d <= lim;
          })
          .sort(function (a, b) {
            return a.d - b.d;
          });
        var where = "«" + r.name + "» у x " + f1(at[0]) + ", z " + f1(at[1]);
        if (!cand.length) it.problems.push("не найдена деталь " + where);
        else if (cand.length > 1 && cand[1].d - cand[0].d < 0.3)
          it.problems.push("несколько деталей " + where + ": уточните место");
        else if (cand[0].e.projRemoved)
          it.problems.push("деталь " + where + " уже убрана в " + cand[0].e.projRemoved.id);
        else return cand[0].e;
        return null;
      }
      (c.remove || []).forEach(function (r) {
        var e = findOrig(r);
        if (e) {
          e.projRemoved = it;
          it.removed.push(e);
        }
      }); // убрать из проекта
      (c.take || []).forEach(function (r) {
        var e = findOrig(r);
        if (e) {
          e.projTaken = it;
          it.taken.push(e);
        }
      }); // перенести из оригинала в проект
      if (c.build || it.taken.length) {
        // новые и перенесённые детали — один элемент зоны «Н», его номер — номер изменения
        var made = null;
        try {
          el(
            "Н",
            it.title,
            { src: c.src || (it.taken[0] && it.taken[0].info.src) || "approx", note: it.note },
            function () {
              made = dCur;
              dCur.proj = it;
              if (c.build) c.build(H);
            }
          );
        } catch (err) {
          it.problems.push("ошибка построения: " + err.message);
        }
        it.el = made;
        if (made)
          it.taken.forEach(function (e, k) {
            // части перенесённого переходят в элемент изменения; в оригинале элемент остаётся пустым и без номера
            e.parts.forEach(function (p) {
              p.el = made;
              if (it.taken.length > 1) p.name = k + 1 + ". " + p.name;
              made.parts.push(p);
              made.bb.union(p.bb);
            });
            e.takenParts = e.parts;
            e.parts = [];
          });
        if (made && !made.parts.length) it.problems.push("нет ни одной новой детали");
      }
      PRJ.list.push(it);
    });
  }
  function numberProject() {
    // после нумерации оригинала: номера проекта — номера изменений
    PRJ.list.forEach(function (it) {
      var e = it.el;
      if (!e || !e.parts.length) return;
      if (detByCode[it.id]) it.problems.push("номер " + it.id + " уже занят");
      e.code = it.id;
      detByCode[e.code] = e;
      var pw = Math.max(2, String(e.parts.length).length);
      e.parts.forEach(function (p, j) {
        p.code = e.code + "." + String(j + 1).padStart(pw, "0");
        detByCode[p.code] = p;
      });
    });
    scene.traverse(function (o) {
      // отдельные объекты (таблички, буквы) — так же, как куски в flush
      if (!o.isMesh || o.userData.pid == null || o.userData.pmode) return;
      var p = DET.parts[o.userData.pid],
        e = p && p.el,
        pm = !e ? "" : e.proj ? "n" : e.projRemoved ? "r" : "";
      if (pm) {
        o.userData.pmode = pm;
        projMeshes.push(o);
      }
    });
  }
  var GHOST = null,
    HIMAT = {},
    MAT0 = new WeakMap(); // родные материалы и тени — не в userData (её копирует clone)
  function ghostMat() {
    return (
      GHOST ||
      (GHOST = new THREE.MeshBasicMaterial({ color: 0xd2472c, transparent: true, opacity: 0.25, depthWrite: false }))
    );
  }
  function hiMat(m) {
    // новое в режиме «Что меняется» — с бирюзовым свечением
    if (HIMAT[m.uuid]) return HIMAT[m.uuid];
    var c = m.clone();
    if (c.emissive) {
      c.emissive = new THREE.Color(0x1f8a80);
      c.emissiveIntensity = 0.6;
    } else if (c.color) c.color.lerp(new THREE.Color(0x1f8a80), 0.5);
    return (HIMAT[m.uuid] = c);
  }
  function applyProjMode() {
    var proj = state.mode === "proj",
      ch = proj && state.changes;
    projMeshes.forEach(function (m) {
      var o = MAT0.get(m);
      if (!o) {
        o = { mat: m.material, cast: m.castShadow };
        MAT0.set(m, o);
      }
      if (m.userData.pmode === "n") {
        m.visible = proj;
        m.material = ch ? hiMat(o.mat) : o.mat;
      } else {
        m.visible = !proj || ch;
        m.material = ch ? ghostMat() : o.mat;
        m.castShadow = ch ? false : o.cast;
      }
    });
  }
  function detShown(d) {
    // видна ли деталь в нынешнем режиме
    var e = d && (d.parts ? d : d.el);
    if (!e) return true;
    if (e.proj) return state.mode === "proj";
    if (e.projRemoved) return state.mode !== "proj" || !!state.changes;
    return true;
  }
  function setMode(m, changes) {
    state.mode = m === "proj" ? "proj" : "orig";
    state.changes = state.mode === "proj" && (changes != null ? !!changes : !!state.changes);
    applyProjMode();
    $("b-orig").setAttribute("aria-pressed", String(state.mode === "orig"));
    $("b-proj").setAttribute("aria-pressed", String(state.mode === "proj"));
    $("b-changes").hidden = state.mode !== "proj";
    $("b-changes").setAttribute("aria-pressed", String(state.changes));
    document.body.classList.toggle("proj", state.mode === "proj");
    if (selDet && !detShown(selDet)) closeAll();
    try {
      history.replaceState(null, "", state.mode === "proj" ? "#проект" : location.pathname + location.search);
    } catch (err) {}
  }
  function placeModebar() {
    // переключатель — под карточкой названия (на телефоне и под кнопками видов), какой бы высоты они ни были
    var m = $("modebar").getBoundingClientRect(),
      top = 0;
    [".brand", ".tools"].forEach(function (s) {
      var r = document.querySelector(s).getBoundingClientRect();
      if (r.height && r.left < m.right && r.right > m.left) top = Math.max(top, r.bottom + 6);
    });
    if (top) $("modebar").style.top = Math.round(top) + "px";
  }
  var ACT = { add: "добавить", remove: "убрать", replace: "заменить", move: "только в проекте" };
  function buildChangeList() {
    var L = PRJ.list;
    $("proj-n").textContent = L.length;
    $("ccount").textContent = L.length
      ? "Изменений: " + L.length + (PRJ.updated ? " · обновлено " + PRJ.updated : "")
      : "";
    if (!L.length) {
      $("clist").innerHTML =
        '<p class="muted">Проект пока пуст. Напишите в чат, что добавить, убрать ' +
        "или заменить: изменение появится здесь с номером Н-001, а номера оригинала " +
        "не сдвинутся.</p>";
      return;
    }
    $("clist").innerHTML = L.map(function (it, i) {
      return (
        '<button class="chg" type="button" data-i="' +
        i +
        '"><span><span class="mono">' +
        esc(it.id) +
        "</span> " +
        esc(it.title) +
        ' <span class="pill s-proj">' +
        esc(ACT[it.action] || it.action) +
        "</span></span>" +
        (it.note ? '<span class="muted small">' + esc(it.note) + "</span>" : "") +
        (it.removed.length
          ? '<span class="muted small">Убирается: ' +
            it.removed
              .map(function (e) {
                return e.code + " «" + esc(e.name) + "»";
              })
              .join(", ") +
            "</span>"
          : "") +
        (it.taken.length
          ? '<span class="muted small">Перенесено из оригинала: ' +
            it.taken.length +
            " × «" +
            esc(it.taken[0].name) +
            "»" +
            (it.taken.some(function (e) {
              return e.name !== it.taken[0].name;
            })
              ? " и др."
              : "") +
            "</span>"
          : "") +
        it.problems
          .map(function (t) {
            return '<span class="chg-err">' + esc(t) + "</span>";
          })
          .join("") +
        "</button>"
      );
    }).join("");
    $("clist")
      .querySelectorAll(".chg")
      .forEach(function (b) {
        b.onclick = function () {
          showChange(PRJ.list[+b.dataset.i]);
        };
      });
  }
  function showChange(it) {
    // из списка «Изменения»: проект с подсветкой и подлёт к месту
    setMode("proj", true);
    $("panel").classList.remove("full");
    if (it.el && it.el.parts.length) {
      select(null, true);
      revealDet(it.el);
      selectDetail(it.el, true);
      return;
    }
    if (it.removed.length) {
      var bb = new THREE.Box3();
      it.removed.forEach(function (e) {
        bb.union(e.bb);
      });
      select(null, true);
      revealDet(it.removed[0]);
      selectDetail(it.removed[0]);
      flyToDet({ bb: bb, el: it.removed[0] });
    }
  }
