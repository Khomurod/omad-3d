// Проверка группы деталей (5-ui/15a-group.js): Shift + нажатие по сцене, название группы с номерами, копирование,
// убрать из группы, Shift + нажатие в списке «Детали», «Выбрать несколько» на телефоне.
// node tools/gtest.js [страница.html] — печатает результаты, код выхода 1, если что-то не так.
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
  async function page(opt) {
    const ctx = await b.newContext(opt),
      p = await ctx.newPage(),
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
    return { p, ctx, errs };
  }
  const G = (p) =>
    p.evaluate(() => {
      const $ = (id) => document.getElementById(id),
        g = OMAD_VIEW.details.group;
      return {
        items: g.items(),
        label: g.label(),
        open: !$("info").hidden,
        h2: ($("info-body").querySelector("h2") || {}).textContent || "",
        eyebrow: ($("info-body").querySelector(".eyebrow") || {}).textContent || "",
        code: ($("grp-label") || {}).textContent || "",
        ta: $("grp-text") && !$("grp-text").hidden ? $("grp-text").value : "",
        hl: !!OMAD_VIEW.scene.getObjectByName("highlight"),
        cur: OMAD_VIEW.details.current() && OMAD_VIEW.details.current().code
      };
    });
  // точка экрана, где видна деталь: ищем по сетке экрана лучом камеры
  // камера может ещё лететь (вступительный подлёт после загрузки): ждём, пока она не стоит дважды подряд.
  // Кадр в swiftshader бывает дольше секунды, поэтому сравниваем с промежутком 1,5 с
  const still = async (p) => {
    let last = "",
      same = 0;
    for (let i = 0; i < 40 && same < 2; i++) {
      await p.waitForTimeout(1500);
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
  const spot = (p, want) =>
    p.evaluate((w) => {
      const V = OMAD_VIEW,
        rc = new THREE.Raycaster(),
        cv = document.querySelector("canvas"),
        r = cv.getBoundingClientRect(),
        res = [];
      V.scene.updateMatrixWorld(true);
      V.camera.updateMatrixWorld(); // после jump кадр мог ещё не отрисоваться
      for (let y = 0.25; y < 0.8; y += 0.035)
        for (let x = 0.3; x < 0.7; x += 0.03) {
          rc.setFromCamera(new THREE.Vector2(x * 2 - 1, -(y * 2 - 1)), V.camera);
          const shown = (o) => {
            for (; o; o = o.parent) if (!o.visible || o.name === "highlight") return false;
            return true;
          };
          // первая видимая деталь на луче; стекло (прозрачное) перед ней — пропускаем точку: нажатие выберет стекло
          const h = rc
            .intersectObjects(V.scene.children, true)
            .find((h) => shown(h.object) && h.object.material && h.object.geometry.attributes.pid);
          if (!h || h.object.material.transparent) continue;
          const a = h.object.geometry.attributes.pid;
          const q = V.details.parts[a.getX(h.face.a)];
          if (q && q.code && (!w || w.indexOf(q.code) < 0))
            res.push({ x: r.left + x * r.width, y: r.top + y * r.height, code: q.code, name: q.name });
        }
      return res;
    }, want || null);

  // 1. компьютер: Shift + нажатие по сцене
  let { p, ctx, errs } = await page({ viewport: { width: 1400, height: 860 } });
  await p.evaluate(() => OMAD_VIEW.jump("front")).catch(() => {});
  await still(p);
  let S = await spot(p);
  const first = S[0],
    second =
      S.find((s) => s.code !== first.code && s.code.split(".")[0] !== first.code.split(".")[0]) ||
      S.find((s) => s.code !== first.code);
  ok("на экране есть детали для нажатия", first && second, S.length);
  await p.mouse.click(first.x, first.y);
  await p.waitForTimeout(400);
  let g = await G(p);
  ok("простое нажатие: одна деталь, без группы", g.cur === first.code && !g.items.length, { first, second, g });
  await p.keyboard.down("Shift");
  await p.mouse.click(second.x, second.y);
  await p.keyboard.up("Shift");
  await p.waitForTimeout(400);
  g = await G(p);
  ok(
    "Shift + нажатие: группа из двух деталей",
    g.items.length === 2 &&
      g.items.includes(first.code) &&
      g.items.includes(second.code) &&
      /Группа · 2 детали/.test(g.eyebrow) &&
      g.hl,
    g
  );
  ok(
    "у группы есть название с номерами в скобках",
    /\[.+\]$/.test(g.code) && g.code.includes(first.code.split(".")[0]),
    g.code
  );
  await p.keyboard.down("Shift");
  await p.mouse.click(second.x, second.y);
  await p.keyboard.up("Shift");
  await p.waitForTimeout(400);
  g = await G(p);
  ok(
    "Shift + нажатие по той же детали убирает её; осталась одна — обычная карточка",
    !g.items.length && g.cur === first.code,
    g
  );
  await p.mouse.click(second.x, second.y);
  await p.waitForTimeout(300);
  g = await G(p);
  ok("простое нажатие после этого выбирает одну новую деталь", g.cur === second.code && !g.items.length, g);

  // 2. подступенки одной лестницы: название «Подступенок × n · …» и номера диапазоном
  const R = await p.evaluate(() => {
    const e = OMAD_VIEW.details.els.find((e) => e.parts.filter((q) => /^Подступенок \d+$/.test(q.name)).length >= 3);
    return (
      e && {
        el: e.code,
        name: e.name,
        parts: e.parts.filter((q) => /^Подступенок \d+$/.test(q.name)).map((q) => q.code)
      }
    );
  });
  ok("в модели есть лестница с подступенками", R, R);
  await p.evaluate((c) => OMAD_VIEW.details.select(c), R.parts[0]);
  await p.waitForTimeout(200);
  for (const c of R.parts.slice(1)) await p.evaluate((c) => OMAD_VIEW.details.group.toggle(c), c);
  await p.waitForTimeout(300);
  g = await G(p);
  const nums = R.parts.map((c) => +c.split(".")[1]),
    w = R.parts[0].split(".")[1].length,
    pad = (v) => String(v).padStart(w, "0");
  const run = nums.every((v, i) => !i || v === nums[i - 1] + 1),
    want =
      "Подступенок × " +
      R.parts.length +
      " · " +
      R.name +
      " [" +
      R.el +
      "." +
      (run ? pad(nums[0]) + "–" + pad(nums[nums.length - 1]) : nums.map(pad).join(",")) +
      "]";
  ok(
    "название группы подступенков: «Подступенок × n · лестница [номера]»",
    g.label === want && g.code === want,
    g.label + " / ожидалось " + want
  );
  await p.click("#grp-copy");
  await p.waitForTimeout(300);
  g = await G(p);
  ok("«Скопировать название»: название и версия модели", g.ta.startsWith(want) && /модель \d/.test(g.ta), g.ta);
  await p.click('.grp-x[data-gx="0"]');
  await p.waitForTimeout(300);
  g = await G(p);
  ok("× убирает деталь из группы", g.items.length === R.parts.length - 1 && !g.items.includes(R.parts[0]), g.items);
  // целый элемент вместо его частей
  await p.evaluate((c) => OMAD_VIEW.details.group.toggle(c), R.el);
  await p.waitForTimeout(300);
  g = await G(p);
  ok(
    "добавить весь элемент: его отдельные части заменяются элементом",
    !g.items.length ? g.cur === R.el : g.items.includes(R.el) && !g.items.some((c) => c.startsWith(R.el + ".")),
    g.items.concat([g.cur])
  );
  await p.click("#info-close").catch(() => {});
  await p.waitForTimeout(200);

  // 3. Shift + нажатие в списке «Детали»
  await p.evaluate(() => {
    document.querySelector("[data-tab=details]").click();
    document.getElementById("panel").classList.add("open");
  });
  await p.waitForTimeout(300);
  await p.fill("#dsearch", R.el + ".");
  // по «В-012.» список показывает части элемента (поиск срабатывает с задержкой; кадры здесь медленные)
  await p
    .waitForFunction((c) => document.querySelector('#dlist tr[data-code^="' + c + '."]'), R.el, { timeout: 20000 })
    .catch(() => {});
  const rows = await p.$$eval("#dlist tr[data-code]", (t) => t.map((x) => x.dataset.code));
  const two = rows.filter((c) => c.startsWith(R.el + ".")).slice(0, 2);
  await p.click('#dlist tr[data-code="' + two[0] + '"]');
  await p.waitForTimeout(300);
  await p.click('#dlist tr[data-code="' + two[1] + '"]', { modifiers: ["Shift"] });
  await p.waitForTimeout(300);
  g = await G(p);
  ok(
    "Shift + нажатие по строке списка добавляет в группу",
    g.items.length === 2 && two.every((c) => g.items.includes(c)),
    { two, items: g.items }
  );
  await p.click("#grp-clear");
  await p.waitForTimeout(300);
  g = await G(p);
  ok("«Снять выбор» закрывает группу", !g.items.length && !g.open && !g.hl, g);
  ok("компьютер: без ошибок на странице", !errs.length, errs.join(" | "));
  await ctx.close();

  // 4. телефон: «Выбрать несколько» и касания
  ({ p, ctx, errs } = await page({
    viewport: { width: 390, height: 760 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true
  }));
  await p.evaluate(() => OMAD_VIEW.jump("front")).catch(() => {});
  await still(p);
  S = await spot(p);
  const a1 = S[0],
    a2 = S.find((s) => s.code.split(".")[0] !== a1.code.split(".")[0]);
  const tapOpen = async (x, y, test) => {
    for (let k = 0; k < 3; k++) {
      await p.touchscreen.tap(x, y);
      if (
        await p.waitForFunction(test, null, { timeout: 4000 }).then(
          () => true,
          () => false
        )
      )
        return;
      await p.waitForTimeout(500);
    }
  };
  await tapOpen(a1.x, a1.y, () => !document.getElementById("info").hidden && !!document.getElementById("det-multi"));
  g = await G(p);
  ok("телефон: касание открывает карточку детали", g.cur === a1.code && g.open, g);
  await p.evaluate(() => document.getElementById("panel").classList.remove("full"));
  await p.click("#det-multi");
  await p.waitForTimeout(300);
  const pressed = await p.getAttribute("#det-multi", "aria-pressed");
  ok("телефон: «Выбрать несколько» включается", pressed === "true", pressed);
  // карточка на телефоне закрывает низ экрана: деталь ищем заново в открытой части
  S = await spot(p, [a1.code]);
  const vis = await p.evaluate(() => document.getElementById("panel").getBoundingClientRect().top);
  const t2 =
    S.find((s) => s.y < vis - 10 && s.code.split(".")[0] !== a1.code.split(".")[0]) || S.find((s) => s.y < vis - 10);
  if (t2) await tapOpen(t2.x, t2.y, () => OMAD_VIEW.details.group.items().length === 2);
  g = await G(p);
  ok("телефон: касание второй детали добавляет её в группу", t2 && g.items.length === 2 && g.items.includes(t2.code), {
    t2,
    g
  });
  ok("телефон: без ошибок на странице", !errs.length, errs.join(" | "));
  await ctx.close();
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
