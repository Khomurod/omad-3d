const { chromium } = require("playwright");
const fs = require("fs"),
  path = require("path");
const NM = path.join(__dirname, "..", "node_modules/three/");
const html = fs.readFileSync(path.join(__dirname, "..", "src", "omad-3d.html"), "utf8");
const page_html =
  '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" ' +
  'content="width=device-width,initial-scale=1,viewport-fit=cover">' +
  "<style>.ui,#labels,#hint,#loading{display:none!important}:root{color-scheme:light}body{margin:0;font:14px " +
  "system-ui}[hidden]{display:none!important}</style></head><body>" +
  html +
  "</body></html>";
const shots = JSON.parse(process.argv[2] || "[]");
const outDir = process.argv[3] || path.join(__dirname, "shots");
fs.mkdirSync(outDir, { recursive: true });
(async () => {
  const browser = await chromium.launch({
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
  });
  const vp = shots.wide ? { width: 1280, height: 720 } : { width: 1200, height: 900 };
  const page = await browser.newPage({ viewport: vp });
  const errs = [];
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") errs.push(m.type() + ": " + m.text());
  });
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
  await page.route("https://cdn.jsdelivr.net/npm/three@0.147.0/**", (r) => {
    const p = r.request().url().split("three@0.147.0/")[1];
    r.fulfill({ body: fs.readFileSync(NM + p), contentType: "application/javascript" });
  });
  await page.route("https://fonts.googleapis.com/**", (r) => r.fulfill({ body: "", contentType: "text/css" }));
  await page.route("https://fonts.gstatic.com/**", (r) => r.abort());
  await page.route("http://local/", (r) => r.fulfill({ body: page_html, contentType: "text/html" }));
  await page.goto("http://local/");
  await page.waitForFunction(
    () => window.OMAD_VIEW || document.getElementById("loading").textContent.includes("Ошибка"),
    null,
    { timeout: 60000 }
  );
  const list = shots.list || [];
  for (const s of list) {
    await page.evaluate((s2) => {
      const V = OMAD_VIEW,
        OX = 18.6,
        OZ = 15.5;
      V.controls.maxPolarAngle = Math.PI * 0.95;
      V.camera.fov = s2.vfov || 56.8;
      V.camera.position.set(s2.p[0] - OX, s2.p[1], s2.p[2] - OZ);
      V.controls.target.set(s2.t[0] - OX, s2.t[1], s2.t[2] - OZ);
      V.controls.update();
      V.camera.clearViewOffset();
      V.camera.updateProjectionMatrix();
    }, s);
    await page.waitForTimeout(s.wait || 1500);
    console.log("shot", s.name);
    await page.screenshot({ path: path.join(outDir, s.name + ".png"), timeout: 180000 });
  }
  if (shots.glb) {
    await page.addScriptTag({ content: fs.readFileSync(NM + "examples/js/exporters/GLTFExporter.js", "utf8") });
    const b64 = await page.evaluate(shots.glb);
    fs.writeFileSync(shots.glbOut, Buffer.from(b64, "base64"));
  }
  const info = await page.evaluate(() =>
    window.OMAD_VIEW
      ? {
          fp: window.OMAD_VIEW.footprint,
          n: (() => {
            let c = 0,
              t = 0;
            window.OMAD_VIEW.scene.traverse((o) => {
              if (o.isMesh) {
                c++;
                t += o.geometry.attributes.position.count / 3;
              }
            });
            return [c, t | 0];
          })()
        }
      : document.getElementById("loading").textContent
  );
  console.log(JSON.stringify(info));
  console.log(await page.title());
  console.log(errs.slice(0, 20).join("\n"));
  await browser.close();
})();
