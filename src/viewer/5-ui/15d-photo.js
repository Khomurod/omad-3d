
  /* ---------------- «Фото»: снимок вида сразу в буфер обмена ----------------
     Кнопка «Фото» вверху справа. Снимок — то, что сейчас видно в 3D, по центру кадра, без панелей и подписей,
     с маленькой подписью в углу: «ТЦ OMAD · модель 1.17 · дата и время» (чтобы было понятно, откуда снимок).
     Картинка сразу кладётся в буфер обмена: вставить — Ctrl + V (на Mac ⌘ V), на телефоне — «Вставить».
     Если браузер не дал положить картинку в буфер, снимок остаётся на экране: его можно скопировать или
     сохранить правой кнопкой мыши (на телефоне — долгим нажатием). */
  (function () {
    var box = $("shot"),
      img = $("shot-img"),
      url = null,
      timer = 0,
      coarse = matchMedia("(pointer: coarse)").matches,
      mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || "");
    var two = function (n) {
      return (n < 10 ? "0" : "") + n;
    };
    function stamp(x, w, h) {
      var d = new Date(),
        k = renderer.getPixelRatio(),
        s =
          "ТЦ OMAD · модель " +
          String(M.version).split(" ")[0] +
          " · " +
          [two(d.getDate()), two(d.getMonth() + 1), d.getFullYear()].join(".") +
          " " +
          two(d.getHours()) +
          ":" +
          two(d.getMinutes());
      x.font = "500 " + 12 * k + "px 'Golos Text', system-ui, sans-serif";
      var pw = x.measureText(s).width + 18 * k,
        ph = 24 * k,
        px = w - pw - 12 * k,
        py = h - ph - 12 * k;
      x.fillStyle = "rgba(20, 28, 30, 0.55)";
      x.beginPath();
      if (x.roundRect) x.roundRect(px, py, pw, ph, 7 * k);
      else x.rect(px, py, pw, ph);
      x.fill();
      x.fillStyle = "#fff";
      x.textBaseline = "middle";
      x.fillText(s, px + 9 * k, py + ph / 2 + 0.5 * k);
    }
    function snap() {
      // кадр без сдвига под правую панель (модель по центру), потом всё как было
      var src = renderer.domElement,
        v = camera.view && camera.view.enabled ? Object.assign({}, camera.view) : null,
        c = document.createElement("canvas"),
        x = c.getContext("2d");
      if (v) camera.clearViewOffset();
      renderer.render(scene, camera);
      c.width = src.width;
      c.height = src.height;
      x.drawImage(src, 0, 0);
      if (v) camera.setViewOffset(v.fullWidth, v.fullHeight, v.offsetX, v.offsetY, v.width, v.height);
      renderer.render(scene, camera);
      stamp(x, c.width, c.height);
      return c;
    }
    function hide() {
      clearTimeout(timer);
      box.hidden = true;
      if (url) URL.revokeObjectURL(url);
      url = null;
    }
    function show(png, ok) {
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(png);
      img.src = url;
      box.classList.toggle("fail", !ok);
      $("shot-t").textContent = ok ? "Фото в буфере обмена" : "Не получилось положить в буфер";
      $("shot-s").textContent = ok
        ? coarse
          ? "Вставьте, где нужно: «Вставить»"
          : "Вставьте в чат или письмо: " + (mac ? "⌘ V" : "Ctrl + V")
        : coarse
          ? "Нажмите на снимок и держите → «Скопировать» или «Сохранить»"
          : "Нажмите на снимок правой кнопкой → «Копировать изображение»";
      box.hidden = false;
      clearTimeout(timer);
      if (ok) timer = setTimeout(hide, 6000);
    }
    function flash() {
      var f = $("flash");
      f.classList.remove("on");
      void f.offsetWidth; // перезапуск вспышки
      f.classList.add("on");
    }
    $("b-photo").onclick = function () {
      var c = snap(),
        png = new Promise(function (ok, no) {
          c.toBlob(function (b) {
            if (b) ok(b);
            else no(new Error("снимок не получился"));
          }, "image/png");
        }),
        put = function (data) {
          return navigator.clipboard.write([new ClipboardItem({ "image/png": data })]);
        },
        copied;
      flash();
      // буфер обмена — сразу, пока длится нажатие (так требует Safari); старые браузеры — готовой картинкой
      try {
        copied = put(png);
      } catch (err) {
        copied = Promise.reject(err);
      }
      copied = copied.catch(function () {
        return png.then(put);
      });
      png
        .then(function (b) {
          copied.then(
            function () {
              show(b, true);
            },
            function () {
              show(b, false);
            }
          );
        })
        .catch(function () {}); // снимок не получился — кнопку можно нажать ещё раз
      window.OMAD_SHOT = png; // для проверки (tools/wtest.js)
    };
    $("shot-x").onclick = hide;
  })();
