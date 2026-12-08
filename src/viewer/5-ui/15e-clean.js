  /* ---------------- «Чистый вид»: только здание, без кнопок, окон и подписей ----------------
     Кнопка с перечёркнутым глазом в верхней полосе или клавиша H (в русской раскладке — Р) плавно прячет всё:
     панели, кнопки, кубик, подсказку, подписи с м². Здание встаёт по центру экрана (правого окна больше нет).
     Вернуть — та же клавиша H, Esc или кнопка «Вернуть» в углу (#cleanbar). Она и «Фото» рядом с ней бледные
     и сами гаснут, если не двигать мышь (как кнопки видеоплеера); на телефоне видны всегда, только бледнее.
     Мышь, пальцы, стрелки и «Фото» работают как обычно; нажатие на деталь карточку не открывает.
     Не запоминается: при новом открытии страницы всё на месте. Стили — page/style-7-clean.css. */
  state.clean = false;
  (function () {
    var bar = $("cleanbar"),
      btn = $("b-clean"),
      body = document.body,
      sleepT = 0,
      fadeT = 0;
    function wake() {
      // мышь пошевелили — кнопки в углу снова видны, через 2,5 с покоя гаснут
      bar.classList.remove("sleep");
      clearTimeout(sleepT);
      if (state.clean)
        sleepT = setTimeout(function () {
          bar.classList.add("sleep");
        }, 2500);
    }
    function setClean(on) {
      if (state.clean === on) return;
      state.clean = on;
      if (on) select(null); // подсветка детали и карточка в чистом виде не нужны
      clearTimeout(fadeT);
      body.classList.add("clean-fade");
      body.classList.remove("clean-done");
      body.classList.toggle("clean", on);
      fadeT = setTimeout(function () {
        body.classList.remove("clean-fade");
        if (state.clean) body.classList.add("clean-done");
      }, 300);
      bar.hidden = !on;
      btn.setAttribute("aria-pressed", String(on));
      resize(); // без сдвига под правое окно — здание по центру
      wake();
      (on ? $("clean-x") : btn).focus({ preventScroll: true });
    }
    btn.addEventListener("click", function () {
      setClean(true);
    });
    $("clean-x").addEventListener("click", function () {
      setClean(false);
    });
    // «Фото» в углу делает то же, что и верхняя кнопка (буфер обмена разрешён, пока идёт нажатие)
    $("clean-photo").addEventListener("click", function () {
      $("b-photo").click();
      wake();
    });
    ["pointermove", "pointerdown"].forEach(function (t) {
      window.addEventListener(
        t,
        function () {
          if (state.clean) wake();
        },
        true
      );
    });
    window.addEventListener("keydown", function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey || !keyFree(e)) return;
      if (e.code === "KeyH") {
        setClean(!state.clean);
        e.preventDefault();
      } else if (e.key === "Escape" && state.clean) setClean(false);
    });
    window.OMAD_CLEAN = setClean; // для проверок
  })();
