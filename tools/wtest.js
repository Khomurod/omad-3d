// Проверка ходьбы стрелками (6-controls/16e-walk-keys.js, 16f-walk-collide.js) и кнопки «Фото» (5-ui/15d-photo.js):
// снаружи ↑ летит вперёд, ← поворачивает на месте, Shift + ← сдвигает вбок, E и Q — выше и ниже (не ниже 0,8 м);
// внутри глаза на 1,65 м над полом, стены и стекло не пускают, двери пускают, по лестницам вверх и вниз сам;
// «Фото» кладёт картинку в буфер обмена, а где буфер закрыт — показывает её, чтобы скопировать вручную;
// на телефоне внутри кнопки ▲ ▼ ◀ ▶ не налезают на этажи и нижние кнопки.
// node tools/wtest.js [страница.html] — печатает результаты, код выхода 1, если что-то не так.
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
const r2 = (v) => Math.round(v * 100) / 100;

(async () => {
  const b = await chromium.launch({
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
  });
  // origin: http://localhost — «безопасный» адрес, там буфер обмена есть; http://local — нет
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
  // камера стоит (подлёт кончился): два одинаковых замера подряд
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
  // шаги по 0,05 с с зажатыми клавишами; place/look — в метрах модели (как на чертежах)
  // ответ: где были и где стали глаза (в метрах модели), куда смотрели (горизонталь), самая низкая и высокая точка
  const walk = (p, S) =>
    p.evaluate((S) => {
      const V = OMAD_VIEW,
        W = V.walk,
        c = V.camera.position,
        t = V.controls.target,
        OX = 18.6,
        OZ = 15.5;
      if (S.place) {
        c.set(S.place[0] - OX, S.place[1], S.place[2] - OZ);
        t.set(S.look[0] - OX, S.look[1], S.look[2] - OZ);
      }
      const dir = () => {
        const x = t.x - c.x,
          z = t.z - c.z,
          l = Math.hypot(x, z);
        return [x / l, z / l];
      };
      const at = () => [c.x + OX, c.y, c.z + OZ];
      const a = at(),
        d = dir();
      let lo = c.y,
        hi = c.y;
      W.stop();
      Object.assign(W.keys, S.keys);
      for (let i = 0; i < S.n; i++) {
        W.step(0.05);
        lo = Math.min(lo, c.y);
        hi = Math.max(hi, c.y);
      }
      W.stop();
      return { a, b: at(), d0: d, d1: dir(), lo, hi };
    }, S);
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
  const fmt = (w) => ({ from: w.a.map(r2), to: w.b.map(r2), lo: r2(w.lo), hi: r2(w.hi) });
  // сдвиг вдоль взгляда (fwd) и влево от него (left), поворот в градусах (+ влево)
  const moved = (w) => {
    const dx = w.b[0] - w.a[0],
      dz = w.b[2] - w.a[2],
      [x, z] = w.d0;
    const turn = (Math.atan2(x * w.d1[1] - z * w.d1[0], x * w.d1[0] + z * w.d1[1]) * 180) / Math.PI;
    return { fwd: dx * x + dz * z, left: dx * z - dz * x, dy: w.b[1] - w.a[1], turn: -turn };
  };
  const key = (p, type, k) =>
    p.evaluate(
      ([type, k]) => {
        const e = new KeyboardEvent(type, Object.assign({ bubbles: true, cancelable: true }, k));
        (k.on ? document.getElementById(k.on) : document.body).dispatchEvent(e);
        return Object.assign({}, OMAD_VIEW.walk.keys);
      },
      [type, k]
    );

  // ---------- компьютер ----------
  const ctx = await b.newContext({ viewport: { width: 1400, height: 860 } });
  await ctx.addInitScript(() => localStorage.setItem("omad3d-intro", "1"));
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: "http://localhost" });
  let { p, errs } = await open(ctx, "http://localhost");
  await still(p);
  ok("подсказка снаружи: про стрелки и Q/E", /Стрелки[\s\S]*Q и E/.test(await p.textContent("#hint")));

  // снаружи
  let w = await walk(p, { keys: { arrowup: true }, n: 40 }),
    m = moved(w);
  ok("снаружи ↑: летим вперёд, не поворачиваясь", m.fwd > 8 && Math.abs(m.left) < 0.05 && Math.abs(m.turn) < 0.5, m);
  w = await walk(p, { keys: { arrowdown: true }, n: 40 });
  m = moved(w);
  ok("снаружи ↓: назад", m.fwd < -8, m);
  w = await walk(p, { keys: { arrowleft: true }, n: 40 });
  m = moved(w);
  ok("снаружи ←: поворот влево на месте", m.turn > 40 && Math.hypot(m.fwd, m.left, m.dy) < 0.01, m);
  w = await walk(p, { keys: { arrowright: true }, n: 40 });
  m = moved(w);
  ok("снаружи →: поворот вправо", m.turn < -40, m);
  w = await walk(p, { keys: { arrowleft: true, shift: true }, n: 40 });
  m = moved(w);
  ok("снаружи Shift + ←: шаг влево, взгляд тот же", m.left > 8 && Math.abs(m.turn) < 0.5 && Math.abs(m.fwd) < 0.05, m);
  w = await walk(p, { keys: { e: true }, n: 40 });
  m = moved(w);
  ok("снаружи E: выше", m.dy > 2 && Math.abs(m.fwd) < 0.05, m);
  w = await walk(p, { keys: { q: true }, n: 600 });
  ok("снаружи Q: ниже, но не ниже 0,8 м", w.b[1] < w.a[1] - 2 && w.lo >= 0.8 - 1e-6, fmt(w));
  w = await walk(p, { keys: { arrowup: true, shift: true }, n: 40 });
  const run = moved(w);
  w = await walk(p, { keys: { arrowup: true }, n: 40 });
  ok("снаружи Shift + ↑: быстрее", run.fwd > moved(w).fwd * 1.6, [run.fwd, moved(w).fwd]);

  // клавиши: русская раскладка, поле поиска, потеря фокуса, настоящая клавиатура
  let k = await key(p, "keydown", { key: "ц", code: "KeyW" });
  ok("русская раскладка: «Ц» на месте W — вперёд", k.w === true, k);
  k = await key(p, "keyup", { key: "ц", code: "KeyW" });
  ok("отпустили — стоим", !k.w, k);
  k = await key(p, "keydown", { key: "ArrowUp", code: "ArrowUp", on: "dsearch" });
  ok("в поле поиска стрелки не двигают камеру", !k.arrowup, k);
  await key(p, "keydown", { key: "ArrowLeft", code: "ArrowLeft" });
  k = await p.evaluate(() => {
    window.dispatchEvent(new Event("blur"));
    return Object.assign({}, OMAD_VIEW.walk.keys);
  });
  ok("окно потеряло фокус — клавиши отпущены", !Object.values(k).some(Boolean), k);
  const c0 = await p.evaluate(() => OMAD_VIEW.camera.position.toArray());
  await p.keyboard.down("ArrowUp");
  await frames(p, 6);
  await p.keyboard.up("ArrowUp");
  await p.waitForTimeout(600);
  const c1 = await p.evaluate(() => OMAD_VIEW.camera.position.toArray());
  // кадр считается не длиннее 0,05 с: за 6 кадров не меньше 6 м/с × 0,3 с с разгоном
  ok(
    "настоящая клавиша ↑ двигает камеру",
    Math.hypot(c1[0] - c0[0], c1[2] - c0[2]) > 0.5,
    [c0, c1].map((q) => q.map(r2))
  );

  // внутри
  await p.click("#b-in", { timeout: 90000 });
  await still(p);
  ok(
    "подсказка внутри: ↑ ↓ идти, Shift + ← → вбок",
    /↑ ↓ — идти[\s\S]*Shift \+ ← → — шаг вбок/.test(await p.textContent("#hint"))
  );
  w = await walk(p, { place: [17.6, 1.65, 16], look: [17.6, 1.65, 26], keys: {}, n: 2 });
  ok("внутри глаза на 1,65 м над полом 1-го этажа", Math.abs(w.b[1] - 1.65) < 0.02, fmt(w));
  w = await walk(p, { place: [17.6, 1.65, 16], look: [17.6, 1.65, 0], keys: { arrowup: true }, n: 300 });
  ok("на север по залу: стеклянный зал не пускает", w.b[2] > 2.4 && w.b[2] < 16 - 5, fmt(w));
  w = await walk(p, { place: [5, 1.65, 15], look: [-10, 1.65, 15], keys: { arrowup: true }, n: 200 });
  ok("западная стена не пускает", w.b[0] > 0.2 && w.b[0] < 1, fmt(w));
  w = await walk(p, { place: [17.65, 1.65, 26], look: [17.65, 1.65, 30], keys: { arrowup: true }, n: 300 });
  ok("через главный вход наружу и вниз по ступеням", w.b[2] > 33 && w.b[1] < 1.6, fmt(w));
  // 1.19: вход — прямая стенка, внизу ниша 0,40 м (стекло у дверей на z = 29,83), по бокам двери с ручками
  w = await walk(p, { place: [15.15, 1.65, 26], look: [15.15, 1.65, 30], keys: { arrowup: true }, n: 200 });
  ok("через западную дверь с ручкой наружу", w.b[2] > 31.5, fmt(w));
  w = await walk(p, { place: [14, 1.65, 26], look: [14, 1.65, 30], keys: { arrowup: true }, n: 200 });
  ok("стекло ниши рядом с дверью не пускает", w.b[2] > 29 && w.b[2] < 29.83, fmt(w));
  w = await walk(p, { place: [14, 1.65, 31], look: [14, 1.65, 26], keys: { arrowup: true }, n: 120 });
  ok("снаружи: в нишу заходим, стекло у дверей не пускает", w.b[2] > 29.83 && w.b[2] < 30.4, fmt(w));
  w = await walk(p, { place: [42.5, 0.8, 9.2], look: [30, 0.8, 9.2], keys: { arrowup: true }, n: 200 });
  ok("с восточной террасы вверх по ступеням и в магазин", w.b[0] < 37 && Math.abs(w.b[1] - 1.65) < 0.05, fmt(w));
  w = await walk(p, { place: [17.6, 1.65, 16], look: [17.6, 1.65, 26], keys: {}, n: 1 });
  const n0 = await p.evaluate(() => {
    const c = OMAD_VIEW.camera.position.clone();
    OMAD_VIEW.walk.nudge(1, 0);
    return c.distanceTo(OMAD_VIEW.camera.position);
  });
  ok("кнопка ▲ с клавиатуры: шаг 1 м", Math.abs(n0 - 1) < 0.02, r2(n0));
  // 2-й этаж: к атриуму — ограждение держит, вниз не падаем
  await p.evaluate(() => OMAD_VIEW.setFloor("f2"));
  w = await walk(p, { place: [25.5, 5.85, 17], look: [10, 5.85, 17], keys: {}, n: 2 });
  ok("2-й этаж: глаза на 1,65 м над полом (+5,85)", Math.abs(w.b[1] - 5.85) < 0.05, fmt(w));
  w = await walk(p, { place: [25.5, 5.85, 17], look: [10, 5.85, 17], keys: { arrowup: true }, n: 200 });
  ok("2-й этаж: к атриуму — ограждение не пускает, не падаем", w.b[0] > 22.5 && w.lo > 5.7, fmt(w));
  // у башни (1.18): помещение № 2 — открытое место без стен; у проёма лестницы № 1 — ограждения
  w = await walk(p, { place: [30, 5.85, 24], look: [30, 5.85, 35], keys: { arrowup: true }, n: 100 });
  ok("2-й этаж у башни: стен № 2 нет — доходим до стекла фасада", w.b[2] > 28.5 && w.lo > 5.7, fmt(w));
  w = await walk(p, { place: [25, 5.85, 24], look: [25, 5.85, 35], keys: { arrowup: true }, n: 100 });
  ok("2-й этаж: к проёму лестницы № 1 — ограждение держит", w.b[2] < 26.85 && w.lo > 5.7, fmt(w));
  w = await walk(p, { place: [30.5, 5.85, 28.05], look: [20, 5.85, 28.05], keys: { arrowup: true }, n: 100 });
  ok("2-й этаж: над нижним концом лестницы № 1 — ограждение", w.b[0] > 28.1 && w.lo > 5.7, fmt(w));
  await p.evaluate(() => OMAD_VIEW.setFloor("all"));
  w = await walk(p, { place: [29.6, 1.65, 28.05], look: [20, 1.65, 28.05], keys: { arrowup: true }, n: 110 });
  ok("лестница № 1 у башни: с 1-го этажа на 2-й, к входу", w.b[1] > 5.7 && w.b[0] < 22, fmt(w));
  w = await walk(p, { place: [5, 1.65, 28.05], look: [20, 1.65, 28.05], keys: { arrowup: true }, n: 110 });
  ok("лестница № 6: с 1-го этажа на 2-й, к входу", w.b[1] > 5.7 && w.b[0] > 12.5, fmt(w));
  // винтовая лестница в стеклянном зале: идём по кругу вверх
  await p.evaluate(() => OMAD_VIEW.setFloor("all"));
  const sp = await p.evaluate(() => {
    const D = OMAD_VIEW.details,
      e = D.els.find((x) => /Винтовая/.test(x.name)),
      c = e.bb.getCenter(new THREE.Vector3()),
      s = D.parts.find((q) => q.el === e && /Ступень 1$/.test(q.name)).bb.getCenter(new THREE.Vector3());
    const rx = s.x - c.x,
      rz = s.z - c.z,
      l = Math.hypot(rx, rz),
      px = c.x + (rx / l) * 1.75,
      pz = c.z + (rz / l) * 1.75;
    // встаём у первой ступени, лицом по ходу подъёма
    return { at: [px + (rz / l) * 0.4 + 18.6, pz - (rx / l) * 0.4 + 15.5], dir: [-rz / l, rx / l] };
  });
  const look = [sp.at[0] + sp.dir[0] * 2, 1.65, sp.at[1] + sp.dir[1] * 2];
  w = await walk(p, {
    place: [sp.at[0], 1.65, sp.at[1]],
    look,
    keys: { arrowup: true, arrowright: true },
    n: 120
  });
  ok("винтовая лестница: по кругу вверх до 2-го этажа", w.hi > 5.6, fmt(w));
  // скорость: кадр с проверкой стен — быстрый
  const ms = await p.evaluate(() => {
    const W = OMAD_VIEW.walk,
      c = OMAD_VIEW.camera.position,
      t = OMAD_VIEW.controls.target;
    c.set(17.6 - 18.6, 1.65, 16 - 15.5);
    t.set(17.6 - 18.6, 1.65, 26 - 15.5);
    W.stop();
    W.keys.arrowup = true;
    const t0 = performance.now();
    for (let i = 0; i < 60; i++) W.step(0.05);
    W.stop();
    return (performance.now() - t0) / 60;
  });
  ok("шаг внутри считается быстро (меньше 8 мс на кадр)", ms < 8, r2(ms));

  // «Фото»
  await p.click("#b-photo", { timeout: 90000 });
  await p.waitForFunction(() => !document.getElementById("shot").hidden, null, { timeout: 30000 });
  const shot = await p.evaluate(async () => {
    let types = [];
    try {
      types = (await navigator.clipboard.read()).flatMap((i) => i.types);
    } catch (e) {
      types = ["ошибка " + e.message];
    }
    const blob = await window.OMAD_SHOT,
      bmp = await createImageBitmap(blob),
      cv = document.querySelector("#stage canvas");
    return {
      types,
      size: blob.size,
      wh: [bmp.width, bmp.height, cv.width, cv.height],
      fail: document.getElementById("shot").classList.contains("fail"),
      title: document.getElementById("shot-t").textContent
    };
  });
  ok("«Фото»: в буфере обмена картинка PNG", shot.types.includes("image/png"), shot);
  ok("«Фото»: снимок во весь вид, не пустой", shot.size > 20000 && shot.wh[0] === shot.wh[2], shot.wh);
  ok("«Фото»: карточка «Фото в буфере обмена»", !shot.fail && /в буфере обмена/.test(shot.title), shot.title);
  // удачная карточка через 6 с прячется сама
  await p.waitForFunction(() => document.getElementById("shot").hidden, null, { timeout: 20000 }).catch(() => {});
  ok("«Фото»: карточка прячется сама", await p.evaluate(() => document.getElementById("shot").hidden));
  ok("компьютер: без ошибок на странице", !errs.length, errs.join(" | "));
  await ctx.close();

  // ---------- буфер закрыт (адрес не https) ----------
  const nctx = await b.newContext({ viewport: { width: 1200, height: 800 } });
  await nctx.addInitScript(() => localStorage.setItem("omad3d-intro", "1"));
  ({ p, errs } = await open(nctx, "http://local"));
  await still(p);
  await p.click("#b-photo", { timeout: 90000 });
  await p.waitForFunction(() => !document.getElementById("shot").hidden, null, { timeout: 30000 });
  const nf = await p.evaluate(() => ({
    fail: document.getElementById("shot").classList.contains("fail"),
    title: document.getElementById("shot-t").textContent,
    img: /^blob:/.test(document.getElementById("shot-img").src)
  }));
  ok(
    "буфер закрыт: картинка показана, чтобы скопировать вручную",
    nf.fail && nf.img && /Не получилось/.test(nf.title),
    nf
  );
  await p.click("#shot-x", { timeout: 90000 });
  ok("буфер закрыт: крестик закрывает карточку", await p.evaluate(() => document.getElementById("shot").hidden));
  ok("буфер закрыт: без ошибок на странице", !errs.length, errs.join(" | "));
  await nctx.close();

  // ---------- телефон ----------
  const mctx = await b.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  await mctx.addInitScript(() => localStorage.setItem("omad3d-intro", "1"));
  ({ p, errs } = await open(mctx, "http://local"));
  const row = await p.evaluate(() =>
    [...document.querySelectorAll(".tools .btn")]
      .filter((b) => !b.hidden && getComputedStyle(b).display !== "none")
      .map((b) => [b.id || b.textContent.trim(), Math.round(b.getBoundingClientRect().top)])
  );
  ok(
    "телефон: кнопки сверху в один ряд, «Фото» среди них",
    row.every((q) => q[1] === row[0][1]) && row.some((q) => q[0] === "b-photo"),
    row
  );
  await still(p);
  await p.tap("#b-in", { timeout: 90000 });
  await still(p);
  const pad = await p.evaluate(() => {
    const box = (e) => {
        const r = e.getBoundingClientRect();
        return [r.left, r.top, r.right, r.bottom].map(Math.round);
      },
      cross = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    const btn = [...document.querySelectorAll("#walkpad .btn")].map(box),
      other = [...document.querySelectorAll(".rail .btn, .dock .btn")]
        .filter((e) => getComputedStyle(e).display !== "none")
        .map(box);
    return {
      n: btn.filter((q) => q[2] > q[0] && q[3] - q[1] >= 44).length,
      hit: btn.some((q) => other.some((o) => cross(q, o))),
      onScreen: btn.every((q) => q[0] >= 0 && q[2] <= innerWidth && q[3] <= innerHeight),
      btn
    };
  });
  ok("телефон внутри: 4 кнопки ▲ ▼ ◀ ▶, крупные, на экране", pad.n === 4 && pad.onScreen, pad.btn);
  ok("телефон: кнопки ходьбы не налезают на этажи и нижние кнопки", !pad.hit, pad.btn);
  const yaw = () =>
    p.evaluate(() => {
      const c = OMAD_VIEW.camera.position,
        t = OMAD_VIEW.controls.target;
      return (Math.atan2(t.x - c.x, t.z - c.z) * 180) / Math.PI;
    });
  const y0 = await yaw(),
    lb = await p.locator("#w-left").boundingBox();
  await p.mouse.move(lb.x + lb.width / 2, lb.y + lb.height / 2);
  await p.mouse.down();
  await frames(p, 6);
  await p.mouse.up();
  await p.waitForTimeout(800);
  let turned = Math.abs((await yaw()) - y0);
  if (turned > 180) turned = 360 - turned;
  ok("телефон: держим ◀ — поворачиваемся", turned > 10, r2(turned));
  ok("телефон: отпустили ◀ — кнопка отжата", !(await p.evaluate(() => OMAD_VIEW.walk.keys.arrowleft)));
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
