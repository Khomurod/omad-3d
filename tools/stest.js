// Проверка ползунков размера сосен (5-ui/15b-sizes.js): размер в модели, ползунки в карточке, «все вместе»,
// копирование, запоминание в браузере и сброс, нажатие по изменённой сосне, телефон.
// node tools/stest.js [страница.html] — печатает результаты, код выхода 1, если что-то не так.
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
const near = (a, b, t) => Math.abs(a - b) <= (t || 0.06);

(async () => {
  const b = await chromium.launch({
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
  });
  async function page(ctx) {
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
  // сосны: код, размер сейчас и в модели, габарит по сетке (bb элемента) и по самим вершинам
  const PINES = (p) =>
    p.evaluate(() =>
      OMAD_VIEW.details.els
        .filter((e) => e.resize)
        .map((e) => {
          const R = e.resize,
            b = e.bb,
            ids = {};
          e.parts.forEach((q) => {
            ids[q.id] = 1;
          });
          let y1 = -1e9,
            x0 = 1e9,
            x1 = -1e9,
            z0 = 1e9,
            z1 = -1e9,
            y0 = 1e9;
          OMAD_VIEW.groups.trees.traverse((o) => {
            const a = o.isMesh && o.geometry.attributes.pid;
            if (!a) return;
            const P = o.geometry.attributes.position.array,
              c = e.parts.find((q) => q.name !== "Ствол");
            for (let i = 0; i < a.count; i++)
              if (ids[a.array[i]]) {
                y1 = Math.max(y1, P[i * 3 + 1]);
                y0 = Math.min(y0, P[i * 3 + 1]);
                if (c && a.array[i] === c.id) {
                  x0 = Math.min(x0, P[i * 3]);
                  x1 = Math.max(x1, P[i * 3]);
                  z0 = Math.min(z0, P[i * 3 + 2]);
                  z1 = Math.max(z1, P[i * 3 + 2]);
                }
              }
          });
          return {
            code: e.code,
            name: e.name,
            h: R.h,
            w: R.w,
            h0: R.h0,
            w0: R.w0,
            bbH: b.max.y - b.min.y,
            vH: y1 - y0,
            vW: Math.max(x1 - x0, z1 - z0)
          };
        })
    );
  const CARD = (p) =>
    p.evaluate(() => {
      const $ = (id) => document.getElementById(id),
        body = $("info-body"),
        r = $("sz-h") && $("sz-h").getBoundingClientRect();
      return {
        open: !$("info").hidden,
        text: body.textContent,
        box: !!body.querySelector(".size-box"),
        h: $("sz-h") && +$("sz-h").value,
        w: $("sz-w") && +$("sz-w").value,
        state: $("sz-state") && $("sz-state").textContent,
        all: $("sz-all") && $("sz-all").checked,
        ta: $("sz-text") && !$("sz-text").hidden ? $("sz-text").value : "",
        slider: r && { x: r.x, y: r.y, w: r.width, h: r.height, vw: innerWidth, vh: innerHeight }
      };
    });
  const setRange = async (p, id, v) => {
    await p.locator("#" + id).fill(String(v));
    await p.waitForTimeout(250);
  };

  // 1. компьютер
  const ctx = await b.newContext({ viewport: { width: 1400, height: 860 } });
  let { p, errs } = await page(ctx);
  let P = await PINES(p);
  ok(
    "в модели три сосны с ползунками",
    P.length === 3 && P.every((x) => x.name === "Эльдарская сосна"),
    P.map((x) => x.code).join(" ")
  );
  const want = [
    [9.4, 6.3],
    [8.5, 5.9],
    [8.1, 5.2]
  ];
  ok(
    "размер сосен в модели: 9,4 / 8,5 / 8,1 м, кроны 6,3 / 5,9 / 5,2 м",
    want.every(([h, w]) => P.some((x) => near(x.vH, h) && near(x.vW, w) && near(x.h0, h) && near(x.w0, w))),
    P.map((x) => x.code + " " + x.vH.toFixed(2) + "×" + x.vW.toFixed(2)).join(", ")
  );
  const big = P.slice().sort((a, c) => c.h0 - a.h0)[0],
    others = P.filter((x) => x !== big);
  await p.evaluate((c) => OMAD_VIEW.details.select(c), big.code);
  await p.waitForTimeout(400);
  let c = await CARD(p);
  ok("карточка сосны: есть «Размер сосны» с ползунками", c.open && c.box && near(c.h, big.h0) && near(c.w, big.w0), c);
  ok("сначала написано «Как в модели»", /Как в модели/.test(c.state), c.state);
  await p.evaluate((c) => OMAD_VIEW.details.select(c), big.code.replace(/$/, ".01"));
  await p.waitForTimeout(300);
  c = await CARD(p);
  ok("у части сосны (ствол) тоже есть ползунки", c.box, c.text.slice(0, 80));
  await p.evaluate((c) => OMAD_VIEW.details.select(c), big.code);
  await p.waitForTimeout(300);

  // высота: все вместе, в той же доле
  await setRange(p, "sz-h", 7);
  P = await PINES(p);
  c = await CARD(p);
  const B1 = P.find((x) => x.code === big.code);
  ok(
    "высота 7 м: выбранная сосна 7 м по вершинам и по габариту",
    near(B1.vH, 7) && near(B1.bbH, 7) && near(B1.h, 7),
    B1
  );
  ok("ширина при этом не меняется", near(B1.vW, big.w0), B1.vW);
  ok(
    "остальные сосны уменьшены в той же доле",
    others.every((o) => {
      const n = P.find((x) => x.code === o.code);
      return near(n.vH, (o.h0 * 7) / big.h0);
    }),
    P.map((x) => x.code + " " + x.vH.toFixed(2)).join(", ")
  );
  ok(
    "после изменения: «Ваш размер…» и габарит в карточке 7,00 м",
    /Ваш размер/.test(c.state) && /× 7,00 м/.test(c.text),
    c.state
  );
  // ширина
  await setRange(p, "sz-w", 4);
  P = await PINES(p);
  const B2 = P.find((x) => x.code === big.code);
  ok("ширина кроны 4 м: по вершинам 4 м, высота осталась 7 м", near(B2.vW, 4) && near(B2.vH, 7), B2);
  // нажатие по сосне после изменения: луч сверху по оси попадает в сосну на новой высоте
  const hit = await p.evaluate((code) => {
    const V = OMAD_VIEW,
      e = V.details.byCode[code],
      R = e.resize,
      rc = new THREE.Raycaster(new THREE.Vector3(R.ax, 40, R.az), new THREE.Vector3(0, -1, 0));
    const h = rc.intersectObjects(V.groups.trees.children, true)[0];
    return h
      ? { y: h.point.y - R.ay, pid: h.object.geometry.attributes.pid.getX(h.face.a), ids: e.parts.map((q) => q.id) }
      : null;
  }, big.code);
  ok(
    "луч сверху попадает в изменённую сосну у её новой макушки",
    hit && hit.ids.includes(hit.pid) && hit.y < 7.05 && hit.y > 5.5,
    hit
  );
  // только эта сосна
  await p.locator("#sz-all").uncheck();
  await setRange(p, "sz-h", 6);
  P = await PINES(p);
  ok(
    "без «все вместе» меняется только выбранная",
    near(P.find((x) => x.code === big.code).vH, 6) &&
      others.every((o) => near(P.find((x) => x.code === o.code).vH, (o.h0 * 7) / big.h0)),
    P.map((x) => x.code + " " + x.vH.toFixed(2)).join(", ")
  );
  // копирование
  await p.click("#sz-copy");
  await p.waitForTimeout(300);
  c = await CARD(p);
  ok(
    "«Скопировать размеры»: текст со всеми соснами",
    c.ta.includes(big.code) &&
      /высота 6,0 м, ширина кроны 4,0 м/.test(c.ta) &&
      others.every((o) => c.ta.includes(o.code)),
    c.ta
  );
  // запоминание в браузере
  await p.reload({ waitUntil: "domcontentloaded", timeout: 90000 });
  await p.waitForFunction(() => window.OMAD_VIEW, null, { timeout: 60000 });
  await p.waitForTimeout(600);
  P = await PINES(p);
  ok(
    "после перезагрузки размер тот же",
    near(P.find((x) => x.code === big.code).vH, 6) && near(P.find((x) => x.code === big.code).vW, 4),
    P.map((x) => x.code + " " + x.vH.toFixed(2) + "×" + x.vW.toFixed(2)).join(", ")
  );
  await p.evaluate((c) => OMAD_VIEW.details.select(c), big.code);
  await p.waitForTimeout(300);
  c = await CARD(p);
  ok(
    "после перезагрузки ползунки показывают ваш размер",
    near(c.h, 6) && near(c.w, 4) && /Ваш размер/.test(c.state),
    c
  );
  // сброс
  await p.click("#sz-reset");
  await p.waitForTimeout(300);
  P = await PINES(p);
  c = await CARD(p);
  ok(
    "«Как в модели» возвращает все сосны",
    P.every((x) => near(x.vH, x.h0) && near(x.vW, x.w0)) && /Как в модели/.test(c.state),
    P.map((x) => x.code + " " + x.vH.toFixed(2) + "×" + x.vW.toFixed(2)).join(", ")
  );
  const ls = await p.evaluate(() => localStorage.getItem("omad3d-sizes"));
  ok("после сброса в браузере ничего не хранится", ls === null, ls);
  // клавиши-стрелки на ползунке не двигают камеру
  const cam0 = await p.evaluate(() => OMAD_VIEW.camera.position.toArray());
  await p.focus("#sz-h");
  await p.keyboard.down("ArrowLeft");
  await p.waitForTimeout(300);
  await p.keyboard.up("ArrowLeft");
  await p.waitForTimeout(200);
  const cam1 = await p.evaluate(() => OMAD_VIEW.camera.position.toArray());
  c = await CARD(p);
  ok(
    "стрелка на ползунке меняет размер, а не двигает камеру",
    cam0.every((v, i) => near(v, cam1[i], 1e-3)) && c.h < big.h0,
    { cam0, cam1, h: c.h }
  );
  await p.click("#sz-reset");
  await p.waitForTimeout(200);
  ok("компьютер: без ошибок на странице", !errs.length, errs.join(" | "));
  await ctx.close();

  // 2. телефон: ползунок виден в окне карточки и двигается пальцем
  const ph = await b.newContext({
    viewport: { width: 390, height: 760 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true
  });
  ({ p, errs } = await page(ph));
  P = await PINES(p);
  await p.evaluate((c) => OMAD_VIEW.details.select(c), P[0].code);
  await p.waitForTimeout(500);
  await p.evaluate(() => {
    const r = document.getElementById("sz-h");
    r.scrollIntoView({ block: "center" });
  });
  await p.waitForTimeout(300);
  c = await CARD(p);
  ok(
    "телефон: ползунок в карточке на всю ширину и в пределах экрана",
    c.slider &&
      c.slider.w > 250 &&
      c.slider.x >= 0 &&
      c.slider.x + c.slider.w <= c.slider.vw &&
      c.slider.y > 0 &&
      c.slider.y + c.slider.h <= c.slider.vh,
    c.slider
  );
  const cdp = await ph.newCDPSession(p),
    s = c.slider,
    y = s.y + s.h / 2;
  const T = (type, pts) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, yy], i) => ({ x, y: yy, id: i + 1 })) });
  await T("touchStart", [[s.x + s.w * 0.95, y]]);
  for (let i = 1; i <= 8; i++) {
    await T("touchMove", [[s.x + s.w * (0.95 - 0.07 * i), y]]);
    await p.waitForTimeout(30);
  }
  await T("touchEnd", []);
  await p.waitForTimeout(500);
  const P2 = await PINES(p),
    c2 = await CARD(p);
  ok("телефон: палец по ползунку уменьшает сосну", P2[0].vH < P[0].h0 - 1 && near(P2[0].vH, c2.h, 0.06), {
    before: P[0].h0,
    after: P2[0].vH,
    slider: c2.h
  });
  ok("телефон: без ошибок на странице", !errs.length, errs.join(" | "));
  await ph.close();
  await b.close();

  const bad = checks.filter((x) => !x.ok);
  checks.forEach((x) =>
    console.log((x.ok ? "ok   " : "FAIL ") + x.name + (x.ok ? "" : "  → " + JSON.stringify(x.info)))
  );
  console.log(
    bad.length
      ? bad.length + " из " + checks.length + " не прошли"
      : "Всё в порядке: " + checks.length + " из " + checks.length
  );
  process.exit(bad.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
