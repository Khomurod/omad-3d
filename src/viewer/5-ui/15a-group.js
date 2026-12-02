  /* ---------------- группа деталей ----------------
     Shift (или Ctrl, ⌘) + нажатие по детали добавляет её в группу или убирает из неё; на телефоне то же делает
     кнопка «Выбрать несколько» в карточке. Так же работает Shift + нажатие по строке на вкладке «Детали».
     Группа сама получает название из названий и номеров деталей, например «Подступенок × 5 · Лестница [В-012.03–07]».
     Его можно прислать в чат: по номерам в скобках понятно, о каких деталях речь (номера — этой версии модели). */
  var group = null,
    multiPick = false;
  function itemEl(d) {
    return d.parts ? d : d.el;
  }
  function groupIds(items) {
    var ids = [];
    items.forEach(function (d) {
      (d.parts || [d]).forEach(function (p) {
        ids.push(p.id);
      });
    });
    return ids;
  }
  function groupToggle(d) {
    if (!d || !d.code) return;
    var g = group ? group.slice() : selDet ? [selDet] : [],
      i = g.indexOf(d);
    if (i >= 0) g.splice(i, 1);
    else if (!d.parts && g.indexOf(d.el) >= 0) {
      /* часть уже входит в выбранный целиком элемент */
    } else {
      if (d.parts)
        g = g.filter(function (x) {
          return x.el !== d;
        });
      g.push(d);
    } // весь элемент вместо его отдельных частей
    if (!g.length) {
      closeAll();
      return;
    }
    if (g.length === 1) {
      selectDetail(g[0]);
      return;
    }
    showGroup(g);
  }
  function baseName(n) {
    return String(n)
      .replace(/^\d+\.\s+/, "")
      .replace(/\s+\d+$/, "");
  } // «Подступенок 3» → «Подступенок»
  function groupName(items) {
    var cnt = {},
      keys = [];
    items.forEach(function (d) {
      var b = baseName(d.name);
      if (!cnt[b]) {
        cnt[b] = 0;
        keys.push(b);
      }
      cnt[b]++;
    });
    keys.sort(function (a, b) {
      return cnt[b] - cnt[a];
    });
    var shown = keys.slice(0, 2),
      rest =
        items.length -
        shown.reduce(function (s, k) {
          return s + cnt[k];
        }, 0);
    var t =
      shown
        .map(function (k) {
          return k + (cnt[k] > 1 ? " × " + cnt[k] : "");
        })
        .join(", ") + (rest ? " и ещё " + rest : "");
    var els = items.map(itemEl).filter(function (e, i, a) {
      return a.indexOf(e) === i;
    });
    if (
      els.length === 1 &&
      items.every(function (d) {
        return !d.parts;
      }) &&
      baseName(els[0].name) !== shown[0]
    )
      t += " · " + els[0].name; // все — части одного элемента
    return t;
  }
  function groupCodes(items) {
    // «В-012.03–07; Ф-031»: части подряд — диапазоном, целый элемент — его номером
    var by = {},
      order = [];
    items.forEach(function (d) {
      var e = itemEl(d);
      if (!by[e.code]) {
        by[e.code] = { whole: false, nums: [], w: 2 };
        order.push(e.code);
      }
      if (d.parts) by[e.code].whole = true;
      else {
        var s = d.code.split(".");
        by[e.code].nums.push(+s[1]);
        by[e.code].w = s[1].length;
      }
    });
    order.sort(function (a, b) {
      return a < b ? -1 : 1;
    });
    return order
      .map(function (c) {
        var g = by[c];
        if (g.whole) return c;
        var n = g.nums.sort(function (a, b) {
            return a - b;
          }),
          pad = function (v) {
            return String(v).padStart(g.w, "0");
          },
          out = [],
          i = 0;
        while (i < n.length) {
          var j = i;
          while (j + 1 < n.length && n[j + 1] === n[j] + 1) j++;
          out.push(
            j - i >= 2
              ? pad(n[i]) + "–" + pad(n[j])
              : n
                  .slice(i, j + 1)
                  .map(pad)
                  .join(",")
          );
          i = j + 1;
        }
        return c + "." + out.join(",");
      })
      .join("; ");
  }
  function groupLabel(items) {
    return groupName(items) + " [" + groupCodes(items) + "]";
  }
  function showGroup(items) {
    group = items;
    selDet = items[items.length - 1];
    highlight(groupIds(items));
    var bb = new THREE.Box3();
    items.forEach(function (d) {
      bb.union(d.bb);
    });
    var b = detBox({ bb: bb }),
      n = items.length,
      label = groupLabel(items);
    var html =
      '<div class="eyebrow">Группа · ' +
      n +
      " " +
      (n % 10 === 1 && n % 100 !== 11
        ? "деталь"
        : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)
          ? "детали"
          : "деталей") +
      "</div>" +
      "<h2>" +
      esc(groupName(items)) +
      "</h2>" +
      '<p class="grp-code" id="grp-label">' +
      esc(label) +
      "</p>" +
      ('<p class="note">Это название можно прислать в чат: по номерам в скобках ' +
        "будет понятно, о каких деталях речь.</p>") +
      ('<div class="det-act"><button class="btn" id="grp-copy" type="button">Скопировать ' +
        'название</button><button class="btn" id="grp-fly" type="button">Показать</button>') +
      '<button class="btn" id="grp-clear" type="button">Снять выбор</button></div>' +
      '<textarea id="grp-text" class="sz-text" rows="3" readonly hidden></textarea>' +
      '<dl class="kv"><dt>Габарит</dt><dd>' +
      [b.x1 - b.x0, b.z1 - b.z0, b.y1 - b.y0]
        .map(function (v) {
          return v < 0.005 ? "0" : fmt(v);
        })
        .join(" × ") +
      " м</dd>" +
      "<dt>Высота</dt><dd>от " +
      fy(b.y0) +
      " до " +
      fy(b.y1) +
      "</dd>" +
      "<dt>Где</dt><dd>x " +
      fmt(b.x0, 1) +
      "…" +
      fmt(b.x1, 1) +
      " · z " +
      fmt(b.z0, 1) +
      "…" +
      fmt(b.z1, 1) +
      " м</dd></dl>" +
      '<div class="sect"><h3>В группе · ' +
      n +
      '</h3><div class="det-parts">' +
      items
        .map(function (d, i) {
          return (
            '<div class="grp-row"><button class="det-row" type="button" data-gi="' +
            i +
            '"><span class="mono">' +
            d.code +
            "</span> " +
            esc(d.name) +
            "</button>" +
            '<button class="grp-x" type="button" data-gx="' +
            i +
            '" aria-label="Убрать из группы" title="Убрать из группы">×</button></div>'
          );
        })
        .join("") +
      "</div></div>" +
      '<p class="muted small">' +
      (multiPick
        ? "Нажимайте детали: каждое нажатие добавляет деталь или убирает её. <button " +
          'class="lnk" id="grp-done" type="button">Готово</button>'
        : "Shift (или Ctrl, ⌘) + нажатие по детали добавляет её в группу или убирает. " +
          "На телефоне — кнопка «Выбрать несколько» в карточке детали.") +
      "</p>";
    $("info-body").innerHTML = html;
    $("info").hidden = false;
    openSheet("info");
    $("info-body")
      .querySelectorAll("[data-gi]")
      .forEach(function (bt) {
        bt.onclick = function () {
          var d = items[+bt.dataset.gi];
          revealDet(d);
          selectDetail(d, true);
        };
      });
    $("info-body")
      .querySelectorAll("[data-gx]")
      .forEach(function (bt) {
        bt.onclick = function () {
          groupToggle(items[+bt.dataset.gx]);
        };
      });
    $("grp-clear").onclick = closeAll;
    $("grp-fly").onclick = function () {
      $("panel").classList.remove("full");
      items.forEach(revealDet);
      flyToDet({ bb: bb, el: itemEl(items[0]) });
    };
    if ($("grp-done"))
      $("grp-done").onclick = function () {
        multiPick = false;
        showGroup(items);
      };
    $("grp-copy").onclick = function () {
      var t = label + " · модель " + M.version,
        ta = $("grp-text"),
        bt = this;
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
        bt.textContent = good ? "Скопировано" : "Выделите текст ниже и скопируйте";
        setTimeout(function () {
          bt.textContent = "Скопировать название";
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
    markDetRows();
  }
