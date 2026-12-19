// Проверка «Чистого вида» (5-ui/15e-clean.js, page/style-7-clean.css): кнопка с глазом и клавиша H прячут
// панели, кнопки, кубик и подписи; здание по центру; нажатие на деталь карточку не открывает; «Вернуть»
// и «Фото» в углу гаснут без движения мыши; H, Esc и «Вернуть» возвращают всё; на телефоне кнопки в один ряд.
// node tools/htest.js [страница.html] — печатает результаты, код выхода 1, если что-то не так.
const { chromium } = require("playwright");
const fs = require("fs"),
  path = require("path");
const FILE = path.resolve(process.argv[2] || path.join(__dirname, "..", "src", "omad-3d.html"));
const NM = path.join(__dirname, "..", "node_modules/three/");
const html =
  '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" ' +
  'content="width=device-width,initial-scale=1"></head><body>' +
  fs.readFileSync(FILE, "utf8") +
  "</body></html>";
const checks = [];
const ok = (name, cond, info) => checks.push({ name, ok: !!cond, info });

(async () => {
  const b = await chromium.launch({
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
  });
  async function open(ctx, origin) {
    const p = await ctx.newPage(),
      errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errs.push(m.text().slice(0, 300));
    });
    await p.route("https://cdn.jsdelivr.net/npm/three@0.147.0/**", (r) =>
      r.fulfill({
        body: fs.readFileSync(NM + r.request().url().split("three@0.147.0/")[1]),
        contentType: "application/javascript"
      })
    );
    await p.route("https://fonts.**", (r) => r.abort());
    await p.route(origin + "/", (r) => r.fulfill({ body: html, contentType: "text/html" }));
    await p.goto(origin + "/", { waitUntil: "domcontentloaded", timeout: 120000 });
    await p.waitForFunction(() => window.OMAD_VIEW, null, { timeout: 90000 });
    await p.waitForTimeout(800);
    return { p, errs };
  }
  // ждём n настоящих кадров: в тестовом браузере кадр бывает дольше секунды
  const frames = (p, n) =>
    p.evaluate(
      (n) =>
        new Promise((res) => {
          const f = () => (--n > 0 ? requestAnimationFrame(f) : res());
          requestAnimationFrame(f);
        }),
      n
    );
  // ждём конца перехода (класс clean-fade снят) и два настоящих кадра: на медленной машине таймер в 0,3 с
  // и плавность срабатывают позже, и через 0,7 с панели бывают ещё прозрачными
  const settle = async (p) => {
    await p
      .waitForFunction(() => !document.body.classList.contains("clean-fade"), null, { timeout: 20000 })
      .catch(() => {});
    await frames(p, 2);
  };
  // ждём, пока условие про кнопки в углу выполнится (или 20 с), потом проверяем как раньше
  const barUntil = (p, sleep, op) =>
    p
      .waitForFunction(
        ([sleep, op]) => {
          const b = document.getElementById("cleanbar"),
            o = +getComputedStyle(b).opacity;
          return b.classList.contains("sleep") === sleep && (sleep ? o < op : o > op);
        },
        [sleep, op],
        { timeout: 20000 }
      )
      .catch(() => {});
  // что видно: панели и кнопки (.ui), подписи, кнопки в углу
  const seen = (p) =>
    p.evaluate(() => {
      const vis = (e) => {
        const s = getComputedStyle(e);
        return !e.hidden && s.display !== "none" && s.visibility !== "hidden" && +s.opacity > 0.05;
      };
      const ui = [...document.querySelectorAll(".ui")].filter((e) => !/^(cleanbar|shot)$/.test(e.id));
      return {
        clean: document.body.classList.contains("clean"),
        shown: ui.filter(vis).map((e) => e.id || e.className),
        labels: vis(document.getElementById("labels")),
        bar: vis(document.getElementById("cleanbar")),
        barOpacity: +getComputedStyle(document.getElementById("cleanbar")).opacity,
        sleep: document.getElementById("cleanbar").classList.contains("sleep"),
        offset: !!(OMAD_VIEW.camera.view && OMAD_VIEW.camera.view.enabled),
        pressed: document.getElementById("b-clean").getAttribute("aria-pressed")
      };
    });

  // ---------- компьютер ----------
  const ctx = await b.newContext({ viewport: { width: 1400, height: 860 } });
  await ctx.addInitScript(() => localStorage.setItem("omad3d-intro", "1"));
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: "http://localhost" });
  let { p, errs } = await open(ctx, "http://localhost");
  let s = await seen(p);
  ok(
    "сначала всё на месте, справа сдвиг под окно",
    !s.clean && s.shown.length > 6 && s.labels && s.offset && !s.bar,
    s
  );
  ok("кнопка «Чистый вид» в верхней полосе", await p.isVisible("#b-clean"));
  await p.click("#b-clean", { timeout: 90000 });
  await settle(p);
  s = await seen(p);
  ok("«Чистый вид»: панели, кнопки, кубик и подписи спрятаны", s.clean && !s.shown.length && !s.labels, s.shown);
  ok("«Чистый вид»: здание по центру (без сдвига под окно)", !s.offset);
  ok("«Чистый вид»: в углу «Вернуть» и «Фото»", s.bar && (await p.isVisible("#clean-x")), s);
  // нажатие на здание в середине экрана карточку не открывает
  await p.mouse.click(700, 430);
  await p.waitForTimeout(700);
  ok(
    "«Чистый вид»: нажатие на деталь карточку не открывает",
    await p.evaluate(() => document.getElementById("info").hidden && !document.querySelector("#info-body *"))
  );
  // без движения мыши кнопки в углу гаснут, от движения — снова видны
  await p.waitForTimeout(3000);
  await barUntil(p, true, 0.05);
  s = await seen(p);
  ok("без движения мыши кнопки в углу гаснут", s.sleep && s.barOpacity < 0.05, s);
  await p.mouse.move(300, 300);
  await p.mouse.move(320, 320);
  await barUntil(p, false, 0.5);
  s = await seen(p);
  ok("мышь пошевелили — кнопки в углу видны", !s.sleep && s.barOpacity > 0.5, s);
  // стрелки работают и в чистом виде
  const c0 = await p.evaluate(() => OMAD_VIEW.camera.position.toArray());
  await p.keyboard.down("ArrowUp");
  await frames(p, 6);
  await p.keyboard.up("ArrowUp");
  const c1 = await p.evaluate(() => OMAD_VIEW.camera.position.toArray());
  ok("в чистом виде стрелки двигают камеру", Math.hypot(c1[0] - c0[0], c1[2] - c0[2]) > 0.5, [c0, c1]);
  // «Фото» из угла — в буфер обмена, карточка снимка видна
  await p.click("#clean-photo", { timeout: 90000 });
  await p.waitForFunction(() => !document.getElementById("shot").hidden, null, { timeout: 30000 });
  const types = await p.evaluate(async () => {
    try {
      return (await navigator.clipboard.read()).flatMap((i) => i.types);
    } catch (e) {
      return ["ошибка " + e.message];
    }
  });
  ok("«Фото» из угла: картинка в буфере обмена", types.includes("image/png"), types);
  ok("карточка снимка видна и в чистом виде", await p.isVisible("#shot"));
  // H возвращает
  await p.keyboard.press("h");
  await settle(p);
  s = await seen(p);
  ok("H: всё вернулось, сдвиг под окно тоже", !s.clean && s.shown.length > 6 && s.labels && s.offset && !s.bar, s);
  ok("кнопка снова «не нажата»", s.pressed === "false", s.pressed);
  // H включает, Esc выключает; русская раскладка (Р на месте H)
  await p.evaluate(() =>
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "р", code: "KeyH", bubbles: true }))
  );
  await settle(p);
  ok("русская раскладка: «Р» на месте H включает", (await seen(p)).clean);
  await p.keyboard.press("Escape");
  await settle(p);
  ok("Esc возвращает всё", !(await seen(p)).clean);
  // «Вернуть» в углу
  await p.click("#b-clean", { timeout: 90000 });
  await settle(p);
  await p.click("#clean-x", { timeout: 90000 });
  await settle(p);
  s = await seen(p);
  ok("«Вернуть» в углу возвращает всё", !s.clean && s.shown.length > 6 && !s.bar, s);
  // в поле поиска H — просто буква
  await p.click('[data-tab="details"]', { timeout: 90000 });
  await p.click("#dsearch", { timeout: 90000 });
  await p.keyboard.type("h");
  ok("в поле поиска H не прячет кнопки", !(await seen(p)).clean && (await p.inputValue("#dsearch")) === "h");
  ok("компьютер: без ошибок на странице", !errs.length, errs.join(" | "));
  await ctx.close();

  // ---------- телефон ----------
  const mctx = await b.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  await mctx.addInitScript(() => localStorage.setItem("omad3d-intro", "1"));
  ({ p, errs } = await open(mctx, "http://local"));
  const row = await p.evaluate(() =>
    [...document.querySelectorAll(".tools .btn")].map((b) => {
      const r = b.getBoundingClientRect();
      return [b.id || b.textContent.trim(), Math.round(r.top), Math.round(r.height)];
    })
  );
  ok(
    "телефон: кнопки сверху в один ряд, глаз среди них, все не ниже 44 px",
    row.every((q) => q[1] === row[0][1] && q[2] >= 44) && row.some((q) => q[0] === "b-clean"),
    row
  );
  await p.tap("#b-clean", { timeout: 90000 });
  await settle(p);
  await p.waitForTimeout(3000);
  await barUntil(p, true, 1); // на телефоне «гаснут» = только бледнеют: ждём класс sleep и конец плавности
  await p.waitForTimeout(600);
  s = await seen(p);
  ok("телефон: всё спрятано, в углу кнопки", s.clean && !s.shown.length && s.bar, s);
  ok("телефон: кнопки в углу не гаснут совсем, только бледнеют", s.sleep && s.barOpacity > 0.4, s);
  const big = await p.evaluate(() =>
    [...document.querySelectorAll("#cleanbar .btn")].every((b) => b.getBoundingClientRect().height >= 44)
  );
  ok("телефон: кнопки в углу под палец (не ниже 44 px)", big);
  await p.tap("#clean-x", { timeout: 90000 });
  await settle(p);
  s = await seen(p);
  ok("телефон: «Вернуть» возвращает всё", !s.clean && s.shown.length > 4 && !s.bar, s);
  ok("телефон: без ошибок на странице", !errs.length, errs.join(" | "));
  await mctx.close();

  await b.close();
  let bad = 0;
  for (const c of checks) {
    if (!c.ok) bad++;
    console.log((c.ok ? "ok   " : "FAIL ") + c.name + (c.ok || c.info == null ? "" : "  → " + JSON.stringify(c.info)));
  }
  console.log(
    bad ? "Не прошло: " + bad + " из " + checks.length : "Всё в порядке: " + checks.length + " из " + checks.length
  );
  process.exit(bad ? 1 : 0);
})();
