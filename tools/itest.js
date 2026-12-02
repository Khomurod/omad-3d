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
  await p.route("https://cdn.jsdelivr.net/npm/three@0.147.0/**", (r) =>
    r.fulfill({
      body: fs.readFileSync(NM + r.request().url().split("three@0.147.0/")[1]),
      contentType: "application/javascript"
    })
  );
  await p.route("https://fonts.**", (r) => r.abort());
  await p.route("http://local/", (r) => r.fulfill({ body: html, contentType: "text/html" }));
  await p.goto("http://local/");
  await p.waitForFunction(() => window.OMAD_VIEW);
  const R = {};
  await p.click('[data-floor="f1"]');
  await p.waitForTimeout(1500);
  // find screen pos of unit 1 centroid
  const pos = await p.evaluate(() => {
    const u = OMAD_VIEW.units[1];
    const v = new THREE.Vector3(u._c[0] - 18.6, 0, u._c[1] - 15.5).project(OMAD_VIEW.camera);
    return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
  });
  await p.mouse.click(pos[0], pos[1]);
  await p.waitForTimeout(300);
  R.clickUnit = await p.evaluate(
    () => !document.getElementById("info").hidden && document.querySelector("#info h2").textContent
  );
  // rotate by drag
  const before = await p.evaluate(() => OMAD_VIEW.camera.position.toArray());
  await p.mouse.move(600, 400);
  await p.mouse.down();
  await p.mouse.move(800, 420, { steps: 10 });
  await p.mouse.up();
  await p.waitForTimeout(600);
  R.rotated = JSON.stringify(before) !== JSON.stringify(await p.evaluate(() => OMAD_VIEW.camera.position.toArray()));
  await p.mouse.wheel(0, -600);
  await p.waitForTimeout(500);
  R.groupsF1 = await p.evaluate(() =>
    Object.fromEntries(Object.entries(OMAD_VIEW.groups).map(([k, g]) => [k, g.visible]))
  );
  await p.click("#b-measure");
  await p.mouse.click(500, 500);
  await p.mouse.click(700, 520);
  await p.waitForTimeout(300);
  R.measure = await p.textContent("#measure-out");
  await p.click("#b-in");
  await p.waitForTimeout(4000);
  R.inside = await p.evaluate(() => OMAD_VIEW.camera.position.y.toFixed(2));
  await p.click("#b-reset");
  await p.waitForTimeout(1200);
  R.reset = await p.evaluate(() =>
    OMAD_VIEW.camera.position
      .toArray()
      .map((v) => v.toFixed(1))
      .join(",")
  );
  await p.click('[data-view="top"]');
  await p.waitForTimeout(4000);
  R.top = await p.evaluate(() => OMAD_VIEW.camera.position.y.toFixed(1));
  await p.click("#b-layers");
  await p.waitForTimeout(300);
  await p.click("#b-signs");
  await p.waitForTimeout(300);
  R.signsOff = await p.evaluate(() => !OMAD_VIEW.groups.signs.visible);
  await p.click("#b-signs");
  await p.waitForTimeout(300);
  R.signsOn = await p.evaluate(() => OMAD_VIEW.groups.signs.visible);
  await p.click("#b-trees");
  await p.waitForTimeout(300);
  R.treesOff = await p.evaluate(() => !OMAD_VIEW.groups.trees.visible);
  await p.click("#b-trees");
  if (await p.isVisible("#b-plot")) {
    await p.click("#b-plot");
    await p.waitForTimeout(300);
    R.plotToggled = await p.evaluate(() => OMAD_VIEW.groups.plot.visible);
    await p.click("#b-plot");
  } else R.plotButton = "скрыта (границы нет в данных)";
  console.log(JSON.stringify(R, null, 1), errs);
  await b.close();
})();
