
  /* ---------- подсказка при первом открытии ----------
     Один раз в этом браузере: короткая анимация, как управлять (на компьютере — мышь и стрелки, на телефоне —
     пальцы).
     Сквозь неё всё нажимается; исчезает при первом нажатии, колесе, клавише или через 15 с. */
  (function () {
    var KEY = "omad3d-intro",
      box = $("intro");
    try {
      if (localStorage.getItem(KEY)) return;
      localStorage.setItem(KEY, "1");
    } catch (err) {} // без памяти браузера подсказка просто покажется снова
    var mouse = '<rect class="ln" x="13" y="6" width="14" height="24" rx="7"/><path class="ln" d="M20 6v8"/>',
      left = '<path class="ac" d="M20 7v7h-6v-1a6 6 0 0 1 6-6z"/>',
      right = '<path class="ac" d="M20 7v7h6v-1a6 6 0 0 0-6-6z"/>',
      finger = function (cls, x, y) {
        return '<circle class="ac mv ' + cls + '" cx="' + x + '" cy="' + y + '" r="5" opacity=".85"/>';
      },
      cube =
        '<path class="ln" d="M20 8l10 5v12l-10 5-10-5V13z"/><path class="ln" d="M10 13l10 5 10-5M20 18v12"/>' +
        '<path class="ac" d="M20 18.6l9.4-4.7v10.8L20 29.4z" opacity=".55"/>',
      key = function (x, y) {
        return '<rect class="ln" x="' + x + '" y="' + y + '" width="10" height="10" rx="2.5"/>';
      },
      arrows =
        '<rect class="ac mv a-key" x="15" y="7.5" width="10" height="10" rx="2.5"/>' +
        key(15, 7.5) +
        key(3.5, 19.5) +
        key(15, 19.5) +
        key(26.5, 19.5),
      rows = matchMedia("(pointer: coarse)").matches
        ? [
            ['<path class="ln" d="M8 30q12 8 24 0" opacity=".4"/>' + finger("a-drag", 20, 20), "Один палец — вращать"],
            [finger("a-pinch1", 15, 25) + finger("a-pinch2", 25, 15), "Два пальца врозь или вместе — приблизить"],
            [finger("a-pan", 14, 20) + finger("a-pan", 26, 20), "Два пальца вместе — сдвинуть"],
            ['<circle class="ln mv a-tap" cx="20" cy="20" r="9"/>' + finger("", 20, 20), "Касание детали — карточка"],
            [cube, "Кубик справа — вид с нужной стороны"]
          ]
        : [
            ['<g class="mv a-drag">' + mouse + left + "</g>", "Тяните мышью — вращать вокруг точки под мышкой"],
            [
              mouse + '<rect class="ac mv a-wheel" x="18.5" y="9" width="3" height="6" rx="1.5"/>',
              "Колесо — приблизить к точке"
            ],
            ['<g class="mv a-pan">' + mouse + right + "</g>", "Правая кнопка — сдвинуть"],
            [
              '<circle class="ln mv a-tap" cx="15" cy="11" r="8"/>' +
                '<path class="ac" d="M15 11v18l4.5-4.5 3.5 6.5 2.5-1-3.5-6.5h6z"/>',
              "Нажмите на деталь — карточка с номером"
            ],
            [cube, "Кубик слева внизу — вид с нужной стороны"],
            [arrows, "Стрелки — идти и поворачиваться, Shift + ← → — шаг вбок"]
          ];
    box.innerHTML =
      "<h3>Как смотреть модель</h3>" +
      rows
        .map(function (r) {
          return (
            '<div class="intro-row"><svg viewBox="0 0 40 40" aria-hidden="true">' +
            r[0] +
            "</svg><span>" +
            r[1] +
            "</span></div>"
          );
        })
        .join("");
    box.hidden = false;
    var timer = setTimeout(hide, 15000),
      evs = ["pointerdown", "wheel", "keydown"];
    function hide() {
      clearTimeout(timer);
      evs.forEach(function (n) {
        window.removeEventListener(n, hide, true);
      });
      box.classList.add("out");
      setTimeout(function () {
        box.hidden = true;
      }, 400);
    }
    evs.forEach(function (n) {
      window.addEventListener(n, hide, true);
    });
  })();
