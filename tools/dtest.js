// Проверка деталей: у каждого куска есть номер, клики по экрану дают карточку, поиск работает.
// node tools/dtest.js [--list] — с --list печатает все элементы с числом частей
const { chromium } = require("playwright");
const fs = require("fs"),
  path = require("path");
const NM = path.join(__dirname, "..", "node_modules/three/");
const html =
  '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" ' +
  'content="width=device-width,initial-scale=1">' +
  "<style>body{margin:0}[hidden]{display:none!important}</style></head><body>" +
  fs.readFileSync(path.join(__dirname, "..", "src", "omad-3d.html"), "utf8") +
  "</body></html>";
(async () => {
  const b = await chromium.launch({
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
  });
  const p = await b.newPage({ viewport: { width: 1400, height: 860 } });
  const errs = [];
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
  const t0 = Date.now();
  await p.goto("http://local/");
  try {
    await p.waitForFunction(() => window.OMAD_VIEW, null, { timeout: 30000 });
  } catch (e) {
    console.log("LOAD FAILED", errs);
    await b.close();
    process.exit(1);
  }
  const load = Date.now() - t0;
  const R = await p.evaluate(() => {
    const D = OMAD_VIEW.details,
      zones = {};
    D.els.forEach((e) => {
      const z = (zones[e.zone] = zones[e.zone] || { els: 0, parts: 0 });
      z.els++;
      z.parts += e.parts.length;
    });
    let untagged = 0,
      meshes = 0;
    OMAD_VIEW.scene.traverse((o) => {
      if (!o.isMesh || o.userData.unit || (o.parent && o.parent.name === "highlight")) return;
      meshes++;
      const a = o.geometry.attributes.pid;
      if (o.userData.pid != null) return;
      if (!a) {
        untagged += o.geometry.attributes.position.count / 3;
        return;
      }
      for (let i = 0; i < a.count; i += 3)
        if (a.array[i] < 0 || !D.parts[a.array[i]] || !D.parts[a.array[i]].code) untagged++;
    });
    const orphanNames = {};
    D.orphans.forEach((p) => {
      const k = Object.keys(p.groups).join("+") + " · " + p.name;
      orphanNames[k] = (orphanNames[k] || 0) + 1;
    });
    const dupCodes = D.parts.length - new Set(D.parts.map((p) => p.code)).size;
    return {
      els: D.els.length,
      parts: D.parts.length,
      zones,
      untaggedTriangles: untagged,
      meshes,
      orphans: D.orphans.length,
      orphanNames,
      dupCodes
    };
  });
  R.loadMs = load;
  // v1.7: столбиков у северо-восточного угла нет, ряд кадок по
  // краю красной брусчатки, три арки на золотом карнизе башни
  R.v17 = await p.evaluate(() => {
    const D = OMAD_VIEW.details,
      M = OMAD_MODEL,
      S = M.site,
      OX = 18.6,
      OZ = 15.5,
      out = {};
    out.bollards =
      D.els.filter((e) => /Столбик/.test(e.name)).length + D.parts.filter((q) => /^Столбик/.test(q.name)).length;
    const crates = D.els
        .filter((e) => e.name === "Деревянная кадка с самшитом")
        .map((e) =>
          e.parts.length
            ? e
            : Object.assign({}, e, {
                parts: e.takenParts || [],
                code: (e.projTaken ? e.projTaken.id : "?") + " (из оригинала)"
              })
        ), // перенесённые в проект — тоже на своих местах
      arch = D.els.find((e) => e.name === "Три арки над башней");
    const want = {},
      cp = crates.map(() => []),
      ap = [];
    crates.forEach((e, i) =>
      e.parts.forEach((q) => {
        if (/Доски и стойки$/.test(q.name)) want[q.id] = i;
      })
    );
    if (arch)
      arch.parts.forEach((q) => {
        want[q.id] = -1;
      });
    const v = new THREE.Vector3();
    OMAD_VIEW.scene.traverse((o) => {
      if (!o.isMesh) return;
      const a = o.geometry.attributes.pid;
      if (!a) return;
      const ps = o.geometry.attributes.position;
      o.updateMatrixWorld(true);
      for (let i = 0; i < a.count; i++) {
        const w = want[a.array[i]];
        if (w === undefined) continue;
        v.fromBufferAttribute(ps, i).applyMatrix4(o.matrixWorld);
        (w < 0 ? ap : cp[w]).push([v.x + OX, v.z + OZ, v.y]);
      }
    });
    function hull(P) {
      P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]),
        lo = [],
        up = [];
      P.forEach((q) => {
        while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
        lo.push(q);
      });
      P.slice()
        .reverse()
        .forEach((q) => {
          while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
          up.push(q);
        });
      return lo.slice(0, -1).concat(up.slice(0, -1));
    }
    function gapOf(a, b) {
      let best = -1e9;
      [a, b].forEach((H) =>
        H.forEach((q, i) => {
          const r = H[(i + 1) % H.length],
            ax = r[1] - q[1],
            az = q[0] - r[0],
            l = Math.hypot(ax, az);
          if (l < 1e-6) return;
          let a0 = 1e9,
            a1 = -1e9,
            b0 = 1e9,
            b1 = -1e9;
          a.forEach((t) => {
            const d = (t[0] * ax + t[1] * az) / l;
            a0 = Math.min(a0, d);
            a1 = Math.max(a1, d);
          });
          b.forEach((t) => {
            const d = (t[0] * ax + t[1] * az) / l;
            b0 = Math.min(b0, d);
            b1 = Math.max(b1, d);
          });
          best = Math.max(best, b0 - a1, a0 - b1);
        })
      );
      return best;
    }
    const SO = S.south.concat(S.seCorner);
    let xe = S.eastX;
    for (let i = S.south.length - 1; i < SO.length - 1; i++) {
      const a = SO[i],
        b = SO[i + 1];
      if ((31 - a[1]) * (31 - b[1]) <= 0) {
        xe = a[0] + ((31 - a[1]) * (b[0] - a[0])) / (b[1] - a[1]);
        break;
      }
    }
    const E = [S.swCorner]
      .concat(S.south)
      .concat(S.seCorner.filter((q) => q[1] >= 31))
      .concat([[xe, 31]]);
    function dE(q) {
      let m = 1e9;
      for (let i = 0; i < E.length - 1; i++) {
        const a = E[i],
          b = E[i + 1],
          dx = b[0] - a[0],
          dz = b[1] - a[1],
          t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (dx * dx + dz * dz)));
        m = Math.min(m, Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dz));
      }
      return m;
    }
    const H = cp.map(hull),
      pa = S.path,
      bad = [];
    H.forEach((h, i) => {
      const c = [h.reduce((s, q) => s + q[0], 0) / h.length, h.reduce((s, q) => s + q[1], 0) / h.length];
      const dc = dE(c),
        dn = Math.min.apply(null, h.map(dE)),
        inGap = h.some((q) => q[0] > pa[0] && q[0] < pa[1]),
        north = Math.min.apply(
          null,
          h.map((q) => q[1])
        );
      if (dc > 1.2 || dn < 0.4 || inGap || north < 31.0 || crates[i].parts.length !== 3)
        bad.push(
          crates[i].code +
            " центр " +
            dc.toFixed(2) +
            ", ближний угол " +
            dn.toFixed(2) +
            (inGap ? ", на светлой плитке" : "") +
            (north < 31 ? ", заходит на «зигзаг»" : "") +
            ", частей " +
            crates[i].parts.length
        );
    });
    let minGap = 1e9;
    const over = [];
    for (let i = 0; i < H.length; i++)
      for (let j = i + 1; j < H.length; j++) {
        const g = gapOf(H[i], H[j]);
        minGap = Math.min(minGap, g);
        if (g < 0.02) over.push(crates[i].code + "/" + crates[j].code + " " + g.toFixed(3));
      }
    out.crates = {
      count: crates.length,
      bad,
      overlaps: over,
      minGap: +minGap.toFixed(3),
      lengths: [...new Set(crates.map((e) => (e.info.note.match(/Кадка ([\d,]+)/) || [])[1]))]
    };
    const o = M.octagon,
      i0 = -0.22,
      c = Math.max(0.1, o.cut - i0 * (Math.SQRT2 - 1)),
      x0 = o.x0 + i0,
      x1 = o.x1 - i0,
      z0 = o.z0 + i0,
      z1 = o.z1 - i0;
    const G8 = [
      [x0 + c, z0],
      [x1 - c, z0],
      [x1, z0 + c],
      [x1, z1 - c],
      [x1 - c, z1],
      [x0 + c, z1],
      [x0, z1 - c],
      [x0, z0 + c]
    ];
    const inside = (q) =>
      G8.every((a, k) => {
        const b = G8[(k + 1) % 8];
        return (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) >= -1e-6;
      });
    const feet = ap.filter((q) => q[2] < M.levels.octagonTop + 0.01),
      topY = ap.length
        ? Math.max.apply(
            null,
            ap.map((q) => q[2])
          )
        : null;
    let margin = 1e9;
    feet.forEach((q) =>
      G8.forEach((a, k) => {
        const b = G8[(k + 1) % 8],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        margin = Math.min(margin, ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) / l);
      })
    );
    out.arches = {
      found: !!arch,
      parts: arch ? arch.parts.length : 0,
      top: topY && +topY.toFixed(3),
      feet: feet.length,
      feetInside: feet.length > 0 && feet.every(inside),
      footMargin: +margin.toFixed(2)
    };
    return out;
  });
  // клики по сетке точек экрана: каждая точка, попавшая в модель, должна дать карточку с номером
  let hits = 0,
    cards = 0,
    miss = [];
  for (let x = 120; x < 1000; x += 110)
    for (let y = 120; y < 760; y += 90) {
      await p.mouse.click(x, y);
      await p.waitForTimeout(40);
      const r = await p.evaluate(() => {
        const d = OMAD_VIEW.details.current();
        const c = document.getElementById("info");
        return {
          code: d && d.code,
          card: !c.hidden && c.querySelector("h2") && c.querySelector("h2").textContent,
          unit: !c.hidden && /по кадастру/.test(c.textContent)
        };
      });
      if (r.code || r.unit) {
        hits++;
        if (r.card) cards++;
      } else miss.push([x, y]);
    }
  R.clicks = { hits, cards, empty: miss.length };
  const t1 = Date.now();
  await p.evaluate(() => OMAD_VIEW.details.select(OMAD_VIEW.details.els[0].code));
  R.selectMs = Date.now() - t1;
  R.firstEl = await p.textContent("#info h2");
  await p.click('[data-tab="details"]');
  // поиск срабатывает с задержкой; на загруженной машине ждём, пока список отфильтруется, а не 0,4 с
  const rows = () => p.$$eval("#dlist tr[data-code]", (t) => t.length);
  const all = await rows();
  await p.fill("#dsearch", "колонн");
  await p
    .waitForFunction((n) => document.querySelectorAll("#dlist tr[data-code]").length < n, all, { timeout: 20000 })
    .catch(() => {});
  R.searchRows = await rows();
  await p.fill("#dsearch", (R.firstCode = await p.evaluate(() => OMAD_VIEW.details.els[0].code)));
  await p
    .waitForFunction(
      (c) => {
        const t = document.querySelector("#dlist tr[data-code]");
        return t && t.dataset.code === c;
      },
      R.firstCode,
      { timeout: 20000 }
    )
    .catch(() => {});
  R.searchByCode = await p.$$eval("#dlist tr[data-code]", (t) => t.map((x) => x.dataset.code).slice(0, 3));
  await p.keyboard.press("Escape");
  R.escClosed = await p.evaluate(() => document.getElementById("info").hidden && !OMAD_VIEW.details.current());
  if (process.argv.includes("--list"))
    R.list = await p.evaluate(() =>
      OMAD_VIEW.details.els
        .slice()
        .sort((a, b) => (a.code < b.code ? -1 : 1))
        .map((e) => e.code + " " + e.name + " [" + e.parts.length + "]")
    );
  console.log(JSON.stringify(R, null, 1), errs);
  await b.close();
  const bad = [];
  if (R.orphans) bad.push(R.orphans + " частей без элемента");
  if (R.untaggedTriangles) bad.push(R.untaggedTriangles + " треугольников без номера");
  if (R.dupCodes) bad.push(R.dupCodes + " повторных номеров");
  if (R.clicks.cards < R.clicks.hits) bad.push("клик без карточки: " + (R.clicks.hits - R.clicks.cards));
  if (!R.escClosed) bad.push("Esc не закрывает карточку");
  if (!R.searchByCode.length || R.searchByCode[0] !== R.firstCode) bad.push("поиск по номеру не нашёл " + R.firstCode);
  if (errs.length) bad.push("ошибки на странице");
  const V = R.v17;
  if (V.bollards) bad.push("остались столбики у северо-восточного угла: " + V.bollards);
  if (V.crates.count < 30 || V.crates.bad.length)
    bad.push("кадки: " + V.crates.count + " шт., не на месте: " + V.crates.bad.join("; "));
  if (V.crates.overlaps.length) bad.push("кадки налезают друг на друга: " + V.crates.overlaps.join("; "));
  if (!V.arches.found || V.arches.parts !== 3 || Math.abs(V.arches.top - 14.5) > 0.02 || !V.arches.feetInside)
    bad.push("арки башни: " + JSON.stringify(V.arches));
  if (bad.length) {
    console.error("ПРОВАЛ: " + bad.join("; "));
    process.exit(1);
  } else console.log("детали: всё в порядке");
})();
