// Проверка разреза (5-ui/15c-cut.js) и кнопок (style-5-cut-phone.css): срез сверху, спереди и сбоку убирает
// нужное, ползунок двигает срез, убранное не выбирается и не подписано, «Убрать разрез», «Сброс», «Слои»;
// кнопки внизу в одном порядке на компьютере и телефоне, на телефоне все кнопки под палец.
// node tools/ctest.js [страница.html] — печатает результаты, код выхода 1, если что-то не так.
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
  async function open(ctx) {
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
    await p.route("http://local/", (r) => r.fulfill({ body: html, contentType: "text/html" }));
    await p.goto("http://local/", { waitUntil: "domcontentloaded", timeout: 90000 });
    await p.waitForFunction(() => window.OMAD_VIEW, null, { timeout: 60000 });
    await p.waitForTimeout(800);
    return { p, errs };
  }
  // камера стоит (подлёт и докрутка кончились): два одинаковых замера подряд
  const still = async (p) => {
    let last = "",
      same = 0;
    for (let i = 0; i < 30 && same < 2; i++) {
      await p.waitForTimeout(900);
      // замер — после двух настоящих кадров: при медленной отрисовке начало подлёта не примем за «стоит»
      const c = await p.evaluate(
        () =>
          new Promise((res) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() =>
                res(
                  OMAD_VIEW.camera.position
                    .toArray()
                    .concat(OMAD_VIEW.controls.target.toArray())
                    .map((v) => v.toFixed(3))
                    .join()
                )
              )
            )
          )
      );
      same = c === last ? same + 1 : 0;
      last = c;
    }
  };
  const cam = (p) =>
    p.evaluate(() => ({
      c: OMAD_VIEW.camera.position.toArray(),
      t: OMAD_VIEW.controls.target.toArray()
    }));
  // где точка сцены на экране
  const screenOf = (p, P) =>
    p.evaluate((P) => {
      const V = OMAD_VIEW,
        r = document.querySelector("#stage canvas").getBoundingClientRect();
      V.camera.updateMatrixWorld();
      const v = new THREE.Vector3(P[0], P[1], P[2]).project(V.camera);
      return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height];
    }, P);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] || 0) - (b[2] || 0));

  const at = (p, xy) => p.evaluate(([x, y]) => OMAD_VIEW.pointAt(x, y), xy);
  const range = (p, v) =>
    p.evaluate((v) => {
      const r = document.getElementById("cut-range");
      r.value = v;
      r.dispatchEvent(new Event("input", { bubbles: true }));
    }, v);
  const caps = (p) =>
    p.evaluate(() => {
      let n = 0,
        on = 0;
      OMAD_VIEW.scene.traverse((o) => {
        if (o.userData.cap) {
          n++;
          if (o.visible) on++;
        }
      });
      return [n, on];
    });
  const label = (p, t) =>
    p.evaluate((t) => {
      const e = [...document.querySelectorAll("#labels > *")].find((x) => x.textContent.includes(t));
      return e ? e.style.display !== "none" : null;
    }, t);
  const order = (p) =>
    p.evaluate(() =>
      [...document.querySelectorAll(".dock .btn")]
        .filter((b) => getComputedStyle(b).display !== "none")
        .map((b) => {
          const r = b.getBoundingClientRect();
          return { id: b.id, x: Math.round(r.left), y: Math.round(r.top), h: Math.round(r.height) };
        })
    );
  const ORDER = ["b-out", "b-in", "b-layers", "b-cut", "b-measure", "b-panel"];

  // ---------- компьютер ----------
  const ctx = await b.newContext({ viewport: { width: 1400, height: 860 } });
  await ctx.addInitScript(() => localStorage.setItem("omad3d-intro", "1"));
  let { p, errs } = await open(ctx);
  const d = await order(p);
  ok(
    "компьютер: кнопки внизу по порядку слева направо",
    d.map((q) => q.id).join() === ORDER.slice(0, 5).join() && d.every((q, i) => !i || q.x > d[i - 1].x),
    d
  );
  // западная часть здания сверху (x 8, z 15 в метрах модели): до разреза там кровля
  await p.evaluate(() => OMAD_VIEW.jump("top"));
  await still(p);
  const mid = (await screenOf(p, [8 - 18.6, 8.3, 15 - 15.5])).map(Math.round);
  const roof = await at(p, mid);
  ok("сверху посередине — кровля", roof && roof[1] > 7, roof);
  await p.click("#b-cut");
  await still(p);
  ok(
    "«Разрез» включает срез и полоску",
    (await p.isVisible("#cutbar")) && (await p.getAttribute("#b-cut", "aria-pressed")) === "true"
  );
  let c = await caps(p);
  ok("срезанные стены закрашены: изнанка видна", c[0] > 20 && c[0] === c[1], c);
  ok("подпись свода (+14,15) срезом скрыта", (await label(p, "Свод")) === false);
  await p.evaluate(() => OMAD_VIEW.jump("top"));
  await still(p);
  let h = await at(p, mid);
  ok("срез сверху на +2,20: под той же точкой уже не кровля, а 1-й этаж", h && h[1] < 2.3, h);
  await range(p, 1000);
  await p.waitForTimeout(800);
  h = await at(p, mid);
  ok("ползунок вверх до конца: кровля снова на месте", h && h[1] > 7, h);
  ok("текст ползунка: высота", /Высота среза: \+15,50 м/.test(await p.textContent("#cut-val")));
  // спереди: фасад убран, видно глубже
  await p.click('[data-cut="front"]');
  await still(p);
  let cm = await cam(p);
  ok("«Спереди»: вид на фасад", cm.c[2] > cm.t[2] + 20, cm.c);
  const fxy = (await screenOf(p, [0, 4, 13.9])).map(Math.round);
  h = await at(p, fxy);
  ok("спереди на 12 м: фасад убран, видно в глубине", h && h[2] < 29.45 - 12 - 15.5 + 0.05, h);
  await range(p, 0);
  await p.waitForTimeout(800);
  h = await at(p, fxy);
  ok("спереди на −3 м: фасад на месте", h && h[2] > 13, h);
  // сбоку
  await p.click('[data-cut="side"]');
  await still(p);
  cm = await cam(p);
  ok("«Сбоку»: вид с запада", cm.c[0] < cm.t[0] - 30, cm.c);
  ok("текст ползунка: от западной стены", /От западной стены/.test(await p.textContent("#cut-val")));
  // «Слои» прячут полоску, срез остаётся; «Разрез» снова её показывает
  await p.click("#b-layers");
  ok("«Слои» прячут полоску разреза", !(await p.isVisible("#cutbar")) && (await p.isVisible("#layers")));
  ok("срез при этом остаётся", (await caps(p))[1] > 0);
  await p.click("#b-cut");
  ok("«Разрез» снова открывает полоску", (await p.isVisible("#cutbar")) && !(await p.isVisible("#layers")));
  await p.click("#cut-off");
  await p.waitForTimeout(500);
  c = await caps(p);
  ok("«Убрать разрез»: полоски и изнанки нет", !(await p.isVisible("#cutbar")) && c[1] === 0, c);
  await p.evaluate(() => OMAD_VIEW.jump("top"));
  await still(p);
  h = await at(p, mid);
  ok("после «Убрать разрез» кровля на месте", h && h[1] > 7, h);
  await p.click("#b-cut");
  await p.click("#b-reset");
  await p.waitForTimeout(500);
  ok("«Сброс» убирает разрез", !(await p.isVisible("#cutbar")) && (await caps(p))[1] === 0);
  ok("компьютер: без ошибок на странице", !errs.length, errs.join(" | "));
  await ctx.close();

  // ---------- телефон ----------
  const mctx = await b.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  await mctx.addInitScript(() => localStorage.setItem("omad3d-intro", "1"));
  ({ p, errs } = await open(mctx));
  const m = await order(p);
  ok(
    "телефон: кнопки внизу в том же порядке, в один ряд, крупные",
    m.map((q) => q.id).join() === ORDER.join() && m.every((q) => q.y === m[0].y && q.h >= 50),
    m
  );
  const small = await p.evaluate(() =>
    [...document.querySelectorAll(".tools .btn, #modebar .btn, .rail .btn, .dock .btn")]
      .filter((b) => !b.hidden && getComputedStyle(b).display !== "none")
      .map((b) => [b.id || b.textContent.trim(), Math.round(b.getBoundingClientRect().height)])
      .filter((q) => q[1] < 44)
  );
  ok("телефон: все кнопки не ниже 44 px", !small.length, small);
  await p.tap("#b-cut");
  await still(p);
  const lay = await p.evaluate(() => {
    const r = (s) => document.querySelector(s).getBoundingClientRect(),
      c = r("#cutbar"),
      rl = r(".rail");
    return { c: [c.left, c.top, c.right, c.bottom].map(Math.round), railTop: Math.round(rl.top), w: innerWidth };
  });
  ok(
    "телефон: полоска разреза на экране и над этажами",
    lay.c[0] >= 0 && lay.c[2] <= lay.w && lay.c[3] <= lay.railTop,
    lay
  );
  ok("телефон: разрез включён касанием", (await caps(p))[1] > 0);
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
