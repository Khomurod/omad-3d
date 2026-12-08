// Проверка управления видом (6-controls/16b-mouse.js, 16c-view-cube.js, 16d-intro.js): колесо приближает
// к точке под мышкой, левая кнопка вращает вокруг неё, клик по детали после этого работает, кубик видов
// и буквы кольца, внутри здания мышь как раньше, подсказка при первом открытии, телефон.
// node tools/vtest.js [страница.html] — печатает результаты, код выхода 1, если что-то не так.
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

  // ---------- компьютер ----------
  const ctx = await b.newContext({ viewport: { width: 1400, height: 860 } });
  let { p, errs } = await open(ctx);
  ok("подсказка показана при первом открытии", await p.isVisible("#intro"));
  ok("подсказка для мыши", /мыш/i.test(await p.textContent("#intro")));
  await still(p);
  // точка на здании: главный вход (x 18,6, z 29,5 в метрах модели → сцена 0; 14)
  const xy = (await screenOf(p, [0, 3, 14])).map(Math.round);
  const P = await p.evaluate(([x, y]) => OMAD_VIEW.pointAt(x, y), xy);
  ok("под мышкой есть точка модели", P, xy);
  await p.mouse.move(xy[0], xy[1]);
  await p.mouse.down();
  await p.mouse.up();
  // прячется через 0,4 с; на медленной машине (программная графика) кадр бывает по нескольку секунд — ждём до 20 с
  await p.waitForFunction(() => document.getElementById("intro").hidden, null, { timeout: 20000 }).catch(() => {});
  ok("подсказка исчезает после первого нажатия", !(await p.isVisible("#intro")));
  await p.keyboard.press("Escape");

  // колесо: приближает к точке под мышкой, точка остаётся под мышкой
  let c0 = await cam(p);
  for (let i = 0; i < 3; i++) {
    await p.mouse.wheel(0, -100);
    await p.waitForTimeout(150);
  }
  await p.waitForTimeout(600);
  let c1 = await cam(p),
    s1 = await screenOf(p, P);
  ok("колесо приближает к точке под мышкой", dist(c1.c, P) < dist(c0.c, P) * 0.8 && dist(s1, xy) < 3, {
    было: dist(c0.c, P).toFixed(1),
    стало: dist(c1.c, P).toFixed(1),
    экран: s1.map(Math.round),
    xy
  });
  for (let i = 0; i < 3; i++) {
    await p.mouse.wheel(0, 100);
    await p.waitForTimeout(150);
  }
  await p.waitForTimeout(600);
  let c2 = await cam(p);
  ok("колесо назад отдаляет", dist(c2.c, P) > dist(c1.c, P) * 1.2, dist(c2.c, P).toFixed(1));

  // левая кнопка: вращение вокруг точки под мышкой; точка остаётся на месте экрана, видна красная точка
  c0 = await cam(p);
  await p.mouse.move(xy[0], xy[1]);
  await p.mouse.down();
  await p.mouse.move(xy[0] + 80, xy[1] + 20, { steps: 6 });
  const dot = await p.evaluate(() => OMAD_VIEW.scene.children.some((o) => o.isMesh && o.renderOrder === 12));
  await p.mouse.move(xy[0] + 160, xy[1] + 40, { steps: 6 });
  await p.mouse.up();
  await still(p);
  c1 = await cam(p);
  s1 = await screenOf(p, P);
  ok("вращение мышью поворачивает вид", dist(c1.c, c0.c) > 2, dist(c1.c, c0.c).toFixed(1));
  ok("при вращении точка под мышкой стоит на месте", dist(s1, xy) < 4, { экран: s1.map(Math.round), xy });
  ok(
    "во время вращения видна точка вращения, после — нет",
    dot && !(await p.evaluate(() => OMAD_VIEW.scene.children.some((o) => o.isMesh && o.renderOrder === 12)))
  );
  const polar = await p.evaluate(() => {
    const o = OMAD_VIEW.camera.position.clone().sub(OMAD_VIEW.controls.target);
    return Math.acos(o.y / o.length());
  });
  ok("камера не опускается ниже допустимого наклона", polar <= Math.PI * 0.495 + 1e-3, polar);

  // клик без сдвига по-прежнему открывает карточку детали
  await p.mouse.click(xy[0], xy[1]);
  await p.waitForTimeout(500);
  ok("клик после вращения открывает карточку", await p.isVisible("#info"));
  await p.keyboard.press("Escape");

  // кубик видов
  await p.click("#b-reset");
  await still(p);
  const cubeBefore = await p.evaluate(() => document.getElementById("cube-in").style.transform);
  await p.click(".cf-t");
  await still(p);
  c1 = await cam(p);
  ok("кубик «Сверху»: вид сверху", c1.c[1] > 60 && Math.abs(c1.c[0] - c1.t[0]) < 1, c1.c.map(Math.round));
  const top = await p.evaluate(() => {
    const r = document.querySelector(".cf-t").getBoundingClientRect();
    return [r.width, r.height, document.getElementById("cube-in").style.transform];
  });
  ok("кубик повернулся вместе с камерой", top[0] > 50 && top[1] > 50 && top[2] !== cubeBefore, top.slice(0, 2));
  await p.click(".cube-ring .rw");
  await still(p);
  c1 = await cam(p);
  ok("буква «З» на кольце: вид с запада", c1.c[0] < c1.t[0] - 30, c1.c.map(Math.round));
  await p.click("#b-reset");
  await still(p);
  await p.click(".cf-s");
  await still(p);
  c1 = await cam(p);
  ok("кубик «Фасад»: вид с юга на фасад", c1.c[2] > c1.t[2] + 20 && Math.abs(c1.c[0] - c1.t[0]) < 1, c1.c);

  // внутри здания мышь работает как раньше
  await p.click("#b-in");
  await still(p);
  c0 = await cam(p);
  await p.mouse.move(700, 430);
  await p.mouse.down();
  await p.mouse.move(820, 430, { steps: 8 });
  await p.mouse.up();
  await still(p);
  c1 = await cam(p);
  ok("внутри: тянуть мышью — осмотреться", dist(c1.t, c0.t) > 0.05 || dist(c1.c, c0.c) > 0.05);
  ok("внутри: высота глаз та же", Math.abs(c1.c[1] - c0.c[1]) < 0.3, [c0.c[1], c1.c[1]]);
  await p.click("#b-out");
  await still(p);
  ok("компьютер: без ошибок на странице", !errs.length, errs.join(" | "));
  await p.close();

  // второе открытие в том же браузере: подсказки нет
  ({ p, errs } = await open(ctx));
  ok("второе открытие: подсказки нет", !(await p.isVisible("#intro")));
  await ctx.close();

  // ---------- телефон ----------
  const mctx = await b.newContext({ viewport: { width: 412, height: 760 }, isMobile: true, hasTouch: true });
  ({ p, errs } = await open(mctx));
  ok("телефон: подсказка для пальцев", /палец/i.test((await p.textContent("#intro")) || ""));
  const lay = await p.evaluate(() => {
    const c = document.getElementById("cube").getBoundingClientRect(),
      f = document.querySelector(".cf-s").getBoundingClientRect(),
      bad = [];
    document.querySelectorAll(".ui.card").forEach((e) => {
      if (e.hidden || e.id === "intro" || getComputedStyle(e).display === "none") return;
      const r = e.getBoundingClientRect();
      if (r.width && r.left < f.right && r.right > f.left && r.top < c.bottom - 14 && r.bottom > c.top + 14)
        bad.push((e.id || e.className) + " " + [r.left, r.top, r.right, r.bottom].map(Math.round));
    });
    return { c: [c.left, c.top, c.right, c.bottom].map(Math.round), bad, inView: c.right <= innerWidth };
  });
  ok("телефон: кубик на экране и ни на что не налезает", !lay.bad.length && lay.inView, JSON.stringify(lay));
  await still(p);
  await p.tap(".cf-t");
  await still(p);
  c1 = await cam(p);
  ok("телефон: касание «Сверху» на кубике — вид сверху", c1.c[1] > 60, c1.c.map(Math.round));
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
