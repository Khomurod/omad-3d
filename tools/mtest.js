// Проверка управления с телефона (эмуляция 412×760, касания): окно карточки, жесты камеры, кнопки шага «Внутри».
// node tools/mtest.js — печатает результаты, код выхода 1, если что-то не так.
// Отрисовка в swiftshader медленная (кадр ~1 с), поэтому на время жестов цикл кадров ставится на паузу:
// жесты меняют камеру сразу в обработчиках событий, а кадр нужен только чтобы показать результат.
const { chromium } = require("playwright");
const fs = require("fs"),
  path = require("path");
const NM = path.join(__dirname, "..", "node_modules/three/");
const html =
  '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" ' +
  'content="width=device-width,initial-scale=1"></head><body>' +
  fs.readFileSync(path.join(__dirname, "..", "src", "omad-3d.html"), "utf8") +
  "</body></html>";
const checks = [],
  errs = [];
const ok = (name, cond, info) => checks.push({ name, ok: !!cond, info });
const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

(async () => {
  const b = await chromium.launch({
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
  });
  const ctx = await b.newContext({
    viewport: { width: 412, height: 760 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true
  });
  const p = await ctx.newPage();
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
  await p.goto("http://local/");
  await p.waitForFunction(() => window.OMAD_VIEW, null, { timeout: 60000 });
  await p.waitForTimeout(2000);
  const cdp = await ctx.newCDPSession(p);
  const T = (type, pts) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i + 1 })) });
  const pause = () =>
    p.evaluate(() => {
      if (window.__raf) return;
      window.__raf = window.requestAnimationFrame;
      window.requestAnimationFrame = (cb) => {
        window.__cb = cb;
        return 0;
      };
    });
  const resume = () =>
    p.evaluate(() => {
      if (!window.__raf) return;
      window.requestAnimationFrame = window.__raf;
      window.__raf = null;
      if (window.__cb) {
        const cb = window.__cb;
        window.__cb = null;
        requestAnimationFrame(cb);
      }
    });
  const frames = async (ms) => {
    await resume();
    await p.waitForTimeout(ms);
    await pause();
  };
  const S = () =>
    p.evaluate(() => {
      const V = OMAD_VIEW,
        pn = document.getElementById("panel"),
        r = (v) => v.toArray().map((x) => +x.toFixed(3));
      const box = (id) => {
        const e = document.getElementById(id),
          c = e.getBoundingClientRect();
        return getComputedStyle(e).display !== "none" && c.height > 0
          ? [Math.round(c.top), Math.round(c.bottom)]
          : null;
      };
      return {
        open: pn.classList.contains("open"),
        mode: pn.dataset.mode || null,
        full: pn.classList.contains("full"),
        info: box("info"),
        list: box("listcard"),
        x: box("info-close"),
        lx: box("list-close"),
        code: V.details.current() && V.details.current().code,
        cam: r(V.camera.position),
        tgt: r(V.controls.target),
        q: r(V.camera.quaternion)
      };
    });
  const hit = (x, y) =>
    p.evaluate(
      ([x, y]) => {
        const V = OMAD_VIEW,
          r = document.querySelector("#stage canvas").getBoundingClientRect();
        V.camera.updateMatrixWorld();
        const rc = new THREE.Raycaster();
        rc.setFromCamera(
          new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, (-(y - r.top) / r.height) * 2 + 1),
          V.camera
        );
        const objs = [];
        V.scene.traverseVisible((o) => {
          if (o.isMesh && !(o.material && o.material.transparent && !o.userData.unit)) objs.push(o);
        });
        const h = rc.intersectObjects(objs, false)[0];
        return h ? h.point.toArray() : null;
      },
      [x, y]
    );
  const scr = (pt) =>
    p.evaluate((pt) => {
      const V = OMAD_VIEW,
        r = document.querySelector("#stage canvas").getBoundingClientRect();
      V.camera.updateMatrixWorld();
      const v = new THREE.Vector3(...pt).project(V.camera);
      return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height];
    }, pt);
  const opened = () =>
    p
      .waitForFunction(() => document.getElementById("panel").classList.contains("open"), null, { timeout: 20000 })
      .catch(() => {});
  const settle = async () => {
    let last = "";
    for (let i = 0; i < 30; i++) {
      await p.waitForTimeout(300);
      const r = JSON.stringify(await S());
      if (r === last) return;
      last = r;
    }
  };
  const homeView = async () => {
    await p.evaluate(() => OMAD_VIEW.jump("home"));
    await frames(1200);
  };

  /* ---------- 1. окно карточки ---------- */
  await pause();
  await p.touchscreen.tap(206, 330);
  let s = await S();
  ok("касание: карточка не сразу (ждём, не двойное ли)", !s.open);
  await opened();
  s = await S();
  ok("касание детали: только карточка, без списка", s.open && s.mode === "info" && s.info && !s.list && s.code, s);
  ok(
    "карточка компактная (не выше ~45% экрана) и ✕ виден",
    s.info && s.info[1] - s.info[0] < 760 * 0.45 && s.x,
    s.info
  );
  await p.tap("#info-close");
  await p.waitForTimeout(300);
  s = await S();
  ok("✕ закрывает окно и снимает выбор", !s.open && !s.code, s);
  await p.touchscreen.tap(206, 140);
  await p.waitForTimeout(2500);
  s = await S();
  ok("касание неба: ничего не открывается", !s.open, s);
  const c0 = s.cam;
  for (let k = 0; k < 2; k++) {
    await T("touchStart", [[206, 520]]);
    await p.waitForTimeout(40);
    await T("touchEnd", []);
    await p.waitForTimeout(80);
  }
  await p.waitForTimeout(800);
  s = await S();
  ok("двойное касание: карточки нет", !s.open, s);
  await frames(5000);
  s = await S();
  ok("двойное касание: камера подлетает", d3(c0, s.cam) > 1, s.cam);
  await p.tap("#b-panel");
  await p.waitForTimeout(300);
  s = await S();
  ok("«Список»: только список, со своим ✕", s.open && s.mode === "list" && s.list && !s.info && s.lx, s);
  await p.tap("#list-close");
  await p.waitForTimeout(300);
  s = await S();
  ok("✕ списка закрывает окно", !s.open, s);
  await p.touchscreen.tap(206, 330);
  await opened();
  await settle();
  await p.tap("#info .grab");
  await settle();
  s = await S();
  ok("ручка: карточка разворачивается вверх", s.full && s.info && s.info[0] < 100, s.info);
  const swipe = async () => {
    const bb = await p.locator("#info .grab").boundingBox(),
      x = bb.x + bb.width / 2,
      y = bb.y + bb.height / 2;
    await T("touchStart", [[x, y]]);
    for (let k = 1; k <= 8; k++) await T("touchMove", [[x, y + k * 15]]);
    await T("touchEnd", []);
    await settle();
  };
  await swipe();
  s = await S();
  ok("смахивание вниз: развёрнутая сворачивается", s.open && !s.full, s);
  await swipe();
  s = await S();
  ok("смахивание вниз: свёрнутая закрывается", !s.open && !s.code, s);
  await p.evaluate(() => OMAD_VIEW.setFloor("f1"));
  await frames(3000);
  const lb = await p.evaluate(() => {
    const e = [...document.querySelectorAll("#labels button.lbl")].filter(
      (e) => e.style.display !== "none" && e.getBoundingClientRect().top > 120 && e.getBoundingClientRect().bottom < 600
    )[0];
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, pe: getComputedStyle(e).pointerEvents };
  });
  ok("подписи пропускают пальцы к сцене", lb && lb.pe === "none", lb);
  if (lb) {
    await p.touchscreen.tap(lb.x, lb.y);
    await opened();
    s = await S();
    ok("касание подписи помещения открывает его", s.open && s.mode === "info", s);
  }
  await p.tap("#info-close").catch(() => {});
  await p.evaluate(() => OMAD_VIEW.setFloor("all"));
  await frames(1500);

  /* ---------- 2. жесты камеры ---------- */
  await homeView();
  const pinch = async (q, a, b2, n) => {
    await T("touchStart", [
      [q[0] - a, q[1]],
      [q[0] + a, q[1]]
    ]);
    for (let k = 1; k <= n; k++) {
      const w = a + ((b2 - a) * k) / n;
      await T("touchMove", [
        [q[0] - w, q[1]],
        [q[0] + w, q[1]]
      ]);
    }
    await T("touchEnd", []);
  };
  const Q = [206, 470],
    P0 = await hit(...Q);
  let a = await S();
  await pinch(Q, 60, 120, 8);
  let bS = await S(),
    sp = P0 && (await scr(P0));
  ok("щипок: точка между пальцами остаётся под пальцами", P0 && Math.hypot(sp[0] - Q[0], sp[1] - Q[1]) < 2, sp);
  ok("щипок: камера вдвое ближе к этой точке", P0 && Math.abs(d3(bS.cam, P0) / d3(a.cam, P0) - 0.5) < 0.01, [
    d3(a.cam, P0),
    d3(bS.cam, P0)
  ]);
  ok("щипок: направление взгляда не меняется", JSON.stringify(a.q) === JSON.stringify(bS.q));
  const ds = [];
  for (let i = 0; i < 4; i++) {
    await pinch(Q, 60, 120, 6);
    ds.push(d3((await S()).cam, P0));
  }
  ok(
    "щипок: приближение не упирается",
    ds.every((v, i) => i === 0 || v < ds[i - 1] * 0.6),
    ds.map((v) => +v.toFixed(2))
  );
  await pinch(Q, 120, 60, 6);
  ok("щипок наружу: камера отходит", d3((await S()).cam, P0) > ds[ds.length - 1] * 1.8);
  a = await S();
  await frames(2500);
  bS = await S();
  ok("после щипка: ни карточки, ни подлёта", !bS.open && d3(a.cam, bS.cam) < 1e-3, bS);
  await homeView();
  const M0 = [206, 560],
    G0 = await hit(...M0);
  a = await S();
  await T("touchStart", [
    [M0[0] - 50, M0[1]],
    [M0[0] + 50, M0[1]]
  ]);
  for (let k = 1; k <= 10; k++)
    await T("touchMove", [
      [M0[0] - 50, M0[1] - k * 12],
      [M0[0] + 50, M0[1] - k * 12]
    ]);
  await T("touchEnd", []);
  bS = await S();
  sp = G0 && (await scr(G0));
  ok(
    "сдвиг двумя пальцами: земля остаётся под пальцами",
    G0 && Math.hypot(sp[0] - M0[0], sp[1] - (M0[1] - 120)) < 2,
    sp
  );
  ok(
    "сдвиг: высота камеры и направление взгляда те же",
    Math.abs(bS.cam[1] - a.cam[1]) < 1e-3 && JSON.stringify(a.q) === JSON.stringify(bS.q) && d3(a.cam, bS.cam) > 1,
    [a.cam, bS.cam]
  );
  a = await S();
  await T("touchStart", [
    [150, 500],
    [260, 500]
  ]);
  for (let k = 1; k <= 10; k++) {
    const j = k % 2 ? 4 : -4;
    await T("touchMove", [
      [150 + k * 8 - j, 500],
      [260 + k * 8 + j, 500]
    ]);
  }
  await T("touchEnd", []);
  bS = await S();
  ok(
    "сдвиг с дрожью пальцев не превращается в щипок",
    Math.abs(bS.cam[1] - a.cam[1]) < 1e-3 && JSON.stringify(a.q) === JSON.stringify(bS.q),
    [a.cam, bS.cam]
  );
  {
    const Pa = await hit(200, 450);
    a = await S();
    await T("touchStart", [
      [150, 450],
      [250, 450]
    ]);
    for (let k = 1; k <= 10; k++)
      await T("touchMove", [
        [150, 450],
        [250 + k * 15, 450]
      ]);
    await T("touchEnd", []);
    bS = await S();
    ok(
      "щипок одним пальцем (второй стоит) остаётся щипком",
      Pa && Math.abs(d3(bS.cam, Pa) / d3(a.cam, Pa) - 0.4) < 0.01 && JSON.stringify(a.q) === JSON.stringify(bS.q)
    );
  }
  {
    a = await S();
    await T("touchStart", [
      [150, 600],
      [260, 600]
    ]);
    for (let k = 1; k <= 6; k++)
      await T("touchMove", [
        [150, 600 - k * 15],
        [260, 600 - k * 15]
      ]);
    const m = await S();
    for (let k = 1; k <= 8; k++)
      await T("touchMove", [
        [150 - k * 10, 510],
        [260 + k * 10, 510]
      ]);
    await T("touchEnd", []);
    bS = await S();
    ok(
      "сдвиг, затем щипок тем же жестом",
      Math.abs(m.cam[1] - a.cam[1]) < 1e-3 && d3(a.cam, m.cam) > 1 && d3(bS.cam, bS.tgt) < d3(m.cam, m.tgt)
    );
  }
  await frames(800);
  a = await S();
  await T("touchStart", [[300, 300]]);
  await T("touchEnd", []);
  await frames(1500);
  bS = await S();
  ok(
    "один палец: центр вращения — то, что на линии взгляда, вид не прыгает",
    d3(a.cam, bS.cam) < 1e-3 && JSON.stringify(a.q) === JSON.stringify(bS.q),
    [a.tgt, bS.tgt]
  );
  a = bS;
  // короткое касание могло выбрать деталь: закрываем карточку, чтобы она не легла под следующие жесты
  if (await p.isVisible("#info-close")) {
    await p.tap("#info-close");
    await frames(300);
    a = await S();
  }
  await T("touchStart", [[200, 400]]);
  for (let k = 1; k <= 8; k++) await T("touchMove", [[200 + k * 10, 400]]);
  await T("touchEnd", []);
  await frames(2500);
  bS = await S();
  ok(
    "один палец вращает, расстояние то же, скорость 0,7",
    d3(a.cam, bS.cam) > 1 &&
      Math.abs(d3(a.cam, a.tgt) - d3(bS.cam, bS.tgt)) < 1e-3 &&
      (await p.evaluate(() => OMAD_VIEW.controls.rotateSpeed)) === 0.7
  );
  for (let i = 0; i < 12; i++) {
    await T("touchStart", [
      [150, 560],
      [260, 560]
    ]);
    for (let k = 1; k <= 6; k++)
      await T("touchMove", [
        [150, 560 - k * 70],
        [260, 560 - k * 70]
      ]);
    await T("touchEnd", []);
  }
  s = await S();
  ok(
    "центр вращения не уходит с участка",
    s.tgt[0] >= -43.61 && s.tgt[0] <= 46.41 && s.tgt[2] >= -40.51 && s.tgt[2] <= 44.51,
    s.tgt
  );
  await resume();

  /* ---------- 3. «Внутри»: кнопки шага ---------- */
  const pad = () => p.evaluate(() => getComputedStyle(document.getElementById("walkpad")).display !== "none");
  await p.evaluate(() => OMAD_VIEW.jump("home"));
  await p.waitForTimeout(1000);
  ok("снаружи кнопок шага нет", !(await pad()));
  await p.tap("#b-in");
  await p.waitForTimeout(6000);
  ok("внутри видны кнопки ▲▼", await pad());
  const w0 = (await S()).cam,
    bb = await p.locator("#w-fwd").boundingBox();
  await T("touchStart", [[bb.x + bb.width / 2, bb.y + bb.height / 2]]);
  await p.waitForTimeout(4000);
  await T("touchEnd", []);
  const w1 = (await S()).cam;
  // отпустили — шаг плавно затихает (с 1.17); кадры здесь редкие, поэтому ждём, пока камера встанет
  let w2 = w1,
    w3 = null;
  for (let i = 0; i < 25 && !(w3 && d3(w2, w3) < 1e-4); i++) {
    await p.waitForTimeout(1000);
    w3 = w2;
    w2 = (await S()).cam;
  }
  ok(
    "держите ▲ — идём вперёд по горизонтали, отпустили — плавно встаём",
    Math.hypot(w1[0] - w0[0], w1[2] - w0[2]) > 0.1 &&
      Math.abs(w1[1] - w0[1]) < 1e-3 &&
      d3(w1, w2) < 0.3 &&
      d3(w2, w3) < 1e-4,
    [w0, w1, w2]
  );
  await p.tap("#b-out");
  await p.waitForTimeout(500);
  ok("снаружи кнопки шага снова скрыты", !(await pad()));

  ok("без ошибок на странице", errs.length === 0, errs);
  const bad = checks.filter((c) => !c.ok);
  checks.forEach((c) =>
    console.log((c.ok ? "  ок  " : "НЕТ   ") + c.name + (c.ok ? "" : "  " + JSON.stringify(c.info)))
  );
  console.log(
    bad.length
      ? "телефон: не прошло " + bad.length + " из " + checks.length
      : "телефон: всё в порядке, проверок: " + checks.length
  );
  await b.close();
  process.exit(bad.length ? 1 : 0);
})();
