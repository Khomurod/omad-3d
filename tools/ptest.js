// Проверка «Оригинал | Проект»: собирает страницу с настоящим проектом (папка src/project/)
// и с примером tools/project-example.js
// и проверяет, что номера оригинала не сдвигаются, изменения находят свои детали, кнопки и список «Изменения» работают.
// node tools/ptest.js [папка-src] — печатает результаты, код выхода 1, если что-то не так.
const { chromium } = require("playwright");
const fs = require("fs"),
  path = require("path"),
  os = require("os"),
  cp = require("child_process");
const SRC = path.resolve(process.argv[2] || path.join(__dirname, "..", "src"));
const NM = path.join(__dirname, "..", "node_modules/three/");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "omad-ptest-"));
const build = (out, proj) => {
  cp.execFileSync("python3", [path.join(SRC, "build.py"), out].concat(proj ? ["--project", proj] : []), {
    stdio: "pipe"
  });
  return out;
};
const BASE = build(path.join(tmp, "base.html")),
  EX = build(path.join(tmp, "example.html"), path.join(__dirname, "project-example.js"));
fs.writeFileSync(path.join(tmp, "empty-project.js"), "window.OMAD_PROJECT = { changes: [] };");
// оригинал без проекта — для сравнения номеров
const EMPTY = build(path.join(tmp, "empty.html"), path.join(tmp, "empty-project.js"));
const wrap = (f) =>
  '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" ' +
  'content="width=device-width,initial-scale=1"></head><body>' +
  fs.readFileSync(f, "utf8") +
  "</body></html>";
const checks = [];
const ok = (name, cond, info) => checks.push({ name, ok: !!cond, info });

(async () => {
  const b = await chromium.launch({
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
  });
  async function open(file, opt, hash) {
    const ctx = await b.newContext(Object.assign({ viewport: { width: 1400, height: 860 } }, opt || {})),
      p = await ctx.newPage(),
      errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errs.push(m.text().slice(0, 300));
    });
    const html = wrap(file);
    await p.route("https://cdn.jsdelivr.net/npm/three@0.147.0/**", (r) =>
      r.fulfill({
        body: fs.readFileSync(NM + r.request().url().split("three@0.147.0/")[1]),
        contentType: "application/javascript"
      })
    );
    await p.route("https://fonts.**", (r) => r.abort());
    await p.route("http://local/", (r) => r.fulfill({ body: html, contentType: "text/html" }));
    await p.goto("http://local/" + (hash || ""));
    await p.waitForFunction(() => window.OMAD_VIEW, null, { timeout: 60000 });
    await p.waitForTimeout(1500);
    return { p, ctx, errs };
  }
  const codes = (p) =>
    p.evaluate(() => {
      const D = OMAD_VIEW.details,
        m = {};
      D.els.concat(D.parts).forEach((d) => {
        if (!/^Н/.test(d.code || "")) m[d.code] = d.name;
      });
      return m;
    });
  const ST = (p) =>
    p.evaluate(() => {
      const V = OMAD_VIEW,
        P = V.project,
        $ = (id) => document.getElementById(id),
        n = [],
        r = [];
      P.meshes.forEach((m) => (m.userData.pmode === "n" ? n : r).push(m));
      return {
        mode: P.mode(),
        changes: P.changes(),
        orig: $("b-orig").getAttribute("aria-pressed"),
        proj: $("b-proj").getAttribute("aria-pressed"),
        chBtn: !$("b-changes").hidden,
        chPressed: $("b-changes").getAttribute("aria-pressed"),
        body: document.body.classList.contains("proj"),
        hash: decodeURIComponent(location.hash),
        nVis: n.filter((m) => m.visible).length,
        n: n.length,
        rVis: r.filter((m) => m.visible).length,
        r: r.length,
        rGhost: r.filter((m) => m.material.transparent && m.material.opacity < 0.5).length,
        rShadow: r.filter((m) => m.castShadow).length,
        nHi: n.filter((m) => m.material.emissive && m.material.emissive.getHex() === 0x1f8a80).length,
        cur: V.details.current() && V.details.current().code,
        info: $("info").hidden ? "" : $("info-body").textContent
      };
    });
  const visCount = (p) =>
    p.evaluate(() => {
      let n = 0;
      OMAD_VIEW.scene.traverseVisible((o) => {
        if (o.isMesh) n++;
      });
      return n;
    });
  const click = async (p, sel) => {
    await p.click(sel);
    await p.waitForTimeout(400);
  };

  // 1. настоящий проект (папка src/project/): все ссылки находятся;
  // пустой проект ничего в сцене не меняет, непустой видно
  // только в проекте; ссылка #проект открывает проект
  {
    const { p, ctx, errs } = await open(BASE, null, "#проект");
    const R = await p.evaluate(() => ({
      n: (window.OMAD_PROJECT.changes || []).length,
      list: OMAD_VIEW.project.list().map((it) => ({ id: it.id, problems: it.problems })),
      meshes: OMAD_VIEW.project.meshes.length
    }));
    ok(
      "проект: изменений в списке столько же, сколько в папке src/project/",
      R.list.length === R.n,
      R.list.length + " из " + R.n
    );
    ok(
      "проект: у изменений нет ошибок",
      R.list.every((it) => !it.problems.length),
      R.list
        .filter((it) => it.problems.length)
        .map((it) => it.id + ": " + it.problems.join("; "))
        .join(" | ")
    );
    const s = await ST(p);
    ok("ссылка #проект открывает проект", s.mode === "proj" && s.proj === "true" && s.body, s.mode + " " + s.hash);
    if (!R.n) {
      ok("пустой проект: отдельных объектов нет", R.meshes === 0, R.meshes);
      const a = await visCount(p);
      await click(p, "#b-orig");
      const c = await visCount(p);
      ok("пустой проект: сцена в обоих режимах одинакова", a === c, a + " / " + c);
      await click(p, ".tabs [data-tab=changes]");
      ok("пустой проект: в списке «Изменения» пояснение", /Проект пока пуст/.test(await p.textContent("#clist")));
    } else {
      const M = await p.evaluate(() => ({
        mats: Object.keys(window.OMAD_PROJECT.materials || {}),
        names: OMAD_VIEW.project.meshes.map((m) => m.name),
        els: OMAD_VIEW.details.els
          .filter((e) => e.proj)
          .map((e) => ({ code: e.code, parts: e.parts.length, coded: e.parts.every((q) => q.code) }))
      }));
      ok(
        "проект: у каждого изменения с постройкой есть детали с номерами",
        M.els.length && M.els.every((e) => e.parts && e.coded),
        JSON.stringify(M.els)
      );
      ok(
        "проект: свои материалы проекта есть в сцене",
        M.mats.every((k) => M.names.some((n) => n.split(":")[1] === k)),
        M.mats.filter((k) => !M.names.some((n) => n.split(":")[1] === k)).join(", ")
      );
      const vis = () =>
        p.evaluate(() => {
          const n = OMAD_VIEW.project.meshes.filter((m) => m.userData.pmode === "n");
          return [n.length, n.filter((m) => m.visible).length];
        });
      const v1 = await vis();
      await click(p, "#b-orig");
      const v2 = await vis();
      await click(p, "#b-proj");
      ok(
        "проект: новое видно в проекте и скрыто в оригинале",
        v1[0] > 0 && v1[1] === v1[0] && v2[1] === 0,
        v1 + " / " + v2
      );
      // «только в проекте» (take): детали ушли из оригинала и стали частями изменения
      const T = await p.evaluate(() =>
        OMAD_VIEW.project
          .list()
          .filter((it) => it.taken.length)
          .map((it) => ({
            id: it.id,
            n: it.taken.length,
            coded: it.taken.filter((e) => e.code).length,
            left: it.taken.filter((e) => e.parts.length).length,
            own: it.el ? it.el.parts.length : 0,
            moved: it.taken.reduce((s, e) => s + (e.takenParts || []).length, 0),
            inEl: it.taken.every((e) => (e.takenParts || []).every((q) => q.el === it.el && /^Н-/.test(q.code)))
          }))
      );
      if (T.length) {
        ok(
          "только в проекте: у перенесённых в оригинале нет номеров и частей",
          T.every((t) => !t.coded && !t.left),
          JSON.stringify(T)
        );
        ok(
          "только в проекте: их части — части изменения с номерами Н",
          T.every((t) => t.inEl && t.moved > 0 && t.own >= t.moved),
          JSON.stringify(T)
        );
        globalThis.TAKEN = T.reduce((s, t) => s + t.n, 0);
      }
    }
    ok("проект: страница без ошибок", !errs.length, errs.join(" | "));
    globalThis.REALCODES = await codes(p);
    await ctx.close();
  }
  {
    const { p, ctx } = await open(EMPTY);
    globalThis.BASECODES = await codes(p);
    const nOrig = (m) => Object.keys(m).filter((k) => /^[А-Я]-\d+$/.test(k)).length,
      a = nOrig(globalThis.BASECODES),
      b = nOrig(globalThis.REALCODES);
    ok(
      "оригинал с настоящим проектом: элементов меньше ровно на перенесённые в проект",
      a - b === (globalThis.TAKEN || 0),
      a + " без проекта, " + b + " с проектом, перенесено " + (globalThis.TAKEN || 0)
    );
    await ctx.close();
  }
  {
    const { p, ctx } = await open(BASE);
    const s = await ST(p);
    ok("без #проект страница открывается оригиналом", s.mode === "orig" && s.orig === "true", s.mode);
    await ctx.close();
  }

  // 2. пример: четыре изменения — добавить, убрать, заменить и ссылка на несуществующую деталь
  const { p, ctx, errs } = await open(EX);
  const C = await codes(p),
    B0 = globalThis.BASECODES,
    diff = Object.keys(Object.assign({}, B0, C)).filter((k) => B0[k] !== C[k]);
  ok(
    "номера оригинала не сдвинулись",
    !diff.length && Object.keys(C).length > 1000,
    Object.keys(C).length + " номеров, отличий " + diff.length + " " + diff.slice(0, 5).join(", ")
  );
  const L = await p.evaluate(() =>
    OMAD_VIEW.project.list().map((it) => ({
      id: it.id,
      action: it.action,
      el: it.el && it.el.code,
      zone: it.el && it.el.zone,
      parts: it.el ? it.el.parts.map((q) => q.code) : [],
      removed: it.removed.map((e) => e.name),
      problems: it.problems
    }))
  );
  const I = {};
  L.forEach((it) => {
    I[it.id] = it;
  });
  ok("в списке 4 изменения", L.length === 4, L.map((it) => it.id).join(","));
  ok(
    "Н-001 добавляет элемент Н-001 из двух частей",
    I["Н-001"] &&
      I["Н-001"].el === "Н-001" &&
      I["Н-001"].zone === "Н" &&
      I["Н-001"].parts.join() === "Н-001.01,Н-001.02",
    JSON.stringify(I["Н-001"])
  );
  ok(
    "Н-002 убирает одно дерево",
    I["Н-002"] && !I["Н-002"].el && I["Н-002"].removed.join() === "Дерево" && !I["Н-002"].problems.length,
    JSON.stringify(I["Н-002"])
  );
  ok(
    "Н-003 заменяет кадку скамьёй",
    I["Н-003"] &&
      I["Н-003"].action === "replace" &&
      I["Н-003"].parts.length === 1 &&
      I["Н-003"].removed.join() === "Деревянная кадка с самшитом" &&
      !I["Н-003"].problems.length,
    JSON.stringify(I["Н-003"])
  );
  ok(
    "Н-004: ненайденная деталь — ошибка в списке",
    I["Н-004"] && I["Н-004"].problems.length === 1 && /не найдена/.test(I["Н-004"].problems[0]),
    JSON.stringify(I["Н-004"])
  );
  const tags = await p.evaluate(() => {
    const D = OMAD_VIEW.details;
    return {
      noCode: D.els.concat(D.parts).filter((d) => !d.code).length,
      dup: D.parts.length - new Set(D.parts.map((q) => q.code)).size
    };
  });
  ok("у всех частей есть номер, номера не повторяются", !tags.noCode && !tags.dup, JSON.stringify(tags));

  let s = await ST(p);
  ok(
    "оригинал: нового нет, убираемое на месте",
    s.mode === "orig" && s.n > 0 && s.r > 0 && !s.nVis && s.rVis === s.r && !s.rGhost && !s.chBtn && !s.body,
    JSON.stringify(s)
  );
  await click(p, "#b-proj");
  s = await ST(p);
  ok(
    "«Проект»: новое видно, убранного нет, кнопка «Что меняется» появилась",
    s.mode === "proj" &&
      s.proj === "true" &&
      s.orig === "false" &&
      s.nVis === s.n &&
      !s.rVis &&
      s.chBtn &&
      s.body &&
      s.hash === "#проект" &&
      !s.nHi,
    JSON.stringify(s)
  );
  await click(p, "#b-changes");
  s = await ST(p);
  ok(
    "«Что меняется»: новое подсвечено, убранное полупрозрачное без тени",
    s.changes &&
      s.chPressed === "true" &&
      s.nVis === s.n &&
      s.nHi === s.n &&
      s.rVis === s.r &&
      s.rGhost === s.r &&
      !s.rShadow,
    JSON.stringify(s)
  );
  await click(p, "#b-changes");
  s = await ST(p);
  ok(
    "«Что меняется» выключается повторным нажатием",
    !s.changes && !s.rVis && !s.nHi && s.nVis === s.n,
    JSON.stringify(s)
  );
  await click(p, "#b-orig");
  s = await ST(p);
  ok(
    "обратно в оригинал: всё как было",
    s.mode === "orig" && !s.nVis && s.rVis === s.r && !s.rGhost && s.rShadow > 0 && !s.chBtn && !s.hash,
    JSON.stringify(s)
  );

  await click(p, ".tabs [data-tab=changes]");
  const T = await p.evaluate(() => ({
    rows: document.querySelectorAll("#clist .chg").length,
    err: document.querySelectorAll("#clist .chg-err").length,
    n: document.getElementById("proj-n").textContent,
    cnt: document.getElementById("ccount").textContent
  }));
  ok(
    "вкладка «Изменения»: 4 строки, 1 ошибка, счётчик на кнопке",
    T.rows === 4 && T.err === 1 && T.n === "4" && /Изменений: 4/.test(T.cnt),
    JSON.stringify(T)
  );
  await click(p, '#clist .chg[data-i="0"]');
  await p.waitForTimeout(600);
  s = await ST(p);
  ok(
    "строка Н-001 → проект с подсветкой и карточка Н-001",
    s.mode === "proj" && s.changes && s.cur === "Н-001" && /проект · добавить/.test(s.info),
    s.mode + " " + s.cur + " " + s.info.slice(0, 80)
  );
  await click(p, ".tabs [data-tab=changes]");
  await click(p, '#clist .chg[data-i="1"]');
  await p.waitForTimeout(600);
  s = await ST(p);
  ok(
    "строка Н-002 → карточка убираемого дерева с пометкой",
    /^У-/.test(s.cur || "") && /В проекте убирается: Н-002/.test(s.info) && s.rVis === s.r,
    s.cur + " " + s.info.slice(0, 120)
  );
  const remCode = s.cur;
  await click(p, "#b-changes"); // проект без подсветки: убранного не видно, карточка закрывается
  s = await ST(p);
  ok("убранное скрылось — карточка закрылась", !s.cur && !s.info, s.cur);
  await p.evaluate((c) => OMAD_VIEW.details.select(c), remCode);
  s = await ST(p);
  ok(
    "выбор убираемой детали из списка «Детали» переключает на оригинал",
    s.mode === "orig" && s.cur === remCode,
    s.mode + " " + s.cur
  );
  await p.evaluate(() => OMAD_VIEW.details.select("Н-001.02"));
  s = await ST(p);
  ok("выбор новой детали переключает на проект", s.mode === "proj" && s.cur === "Н-001.02", s.mode + " " + s.cur);

  // нажатие по сцене: в проекте попадает в новую крышу, в оригинале — нет
  await p.evaluate(() => OMAD_VIEW.details.select("Н-001"));
  await p.waitForTimeout(3500);
  const xy = await p.evaluate(() => {
    const V = OMAD_VIEW,
      e = V.details.byCode["Н-001"],
      c = e.bb.getCenter(new THREE.Vector3());
    c.y = e.bb.max.y;
    V.camera.updateMatrixWorld();
    const v = c.project(V.camera),
      r = document.querySelector("#stage canvas").getBoundingClientRect();
    return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height];
  });
  await p.evaluate(() => OMAD_VIEW.select(null, true));
  await p.evaluate(() => {
    const D = OMAD_VIEW.details;
    D.select("");
  });
  await p.mouse.click(xy[0], xy[1]);
  await p.waitForTimeout(1200);
  s = await ST(p);
  ok("в проекте нажатие по павильону открывает его", /^Н-001/.test(s.cur || ""), s.cur + " @" + xy.map(Math.round));
  await click(p, "#b-orig");
  await p.mouse.click(xy[0], xy[1]);
  await p.waitForTimeout(1200);
  s = await ST(p);
  ok("в оригинале на том же месте павильона нет", !/^Н/.test(s.cur || ""), s.cur);
  ok("пример: страница без ошибок", !errs.length, errs.join(" | "));
  await ctx.close();

  // 3. телефон и компьютер: переключатель не налезает на другие окна
  for (const [name, opt] of [
    ["компьютер", null],
    ["телефон", { viewport: { width: 412, height: 760 }, isMobile: true, hasTouch: true }]
  ]) {
    const o = await open(EX, opt);
    const ov = await o.p.evaluate(() => {
      const m = document.getElementById("modebar").getBoundingClientRect(),
        bad = [];
      document.querySelectorAll(".ui.card").forEach((e) => {
        if (e.id === "modebar" || e.hidden || getComputedStyle(e).display === "none") return;
        const r = e.getBoundingClientRect();
        if (r.width && r.left < m.right && r.right > m.left && r.top < m.bottom && r.bottom > m.top)
          bad.push((e.id || e.className) + " " + [r.left, r.top, r.right, r.bottom].map(Math.round));
      });
      return {
        m: [m.left, m.top, m.right, m.bottom].map(Math.round),
        bad,
        inView: m.right <= innerWidth && m.bottom <= innerHeight
      };
    });
    ok(name + ": переключатель ни с чем не пересекается", !ov.bad.length && ov.inView, JSON.stringify(ov));
    await o.ctx.close();
  }

  await b.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  checks.forEach((c) =>
    console.log((c.ok ? "  ок  " : "  ОШИБКА ") + c.name + (c.ok || c.info == null ? "" : " — " + c.info))
  );
  const bad = checks.filter((c) => !c.ok).length;
  console.log(bad ? "не прошло: " + bad + " из " + checks.length : "проект: все " + checks.length + " проверок прошли");
  process.exit(bad ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
