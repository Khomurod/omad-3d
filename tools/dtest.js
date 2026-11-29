// Проверка деталей: у каждого куска есть номер, клики по экрану дают карточку, поиск работает.
// node tools/dtest.js [--list] — с --list печатает все элементы с числом частей
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const NM = path.join(__dirname, '..', 'node_modules/three/');
const html = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}[hidden]{display:none!important}</style></head><body>' + fs.readFileSync(path.join(__dirname, '..', 'src', 'omad-3d.html'), 'utf8') + '</body></html>';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  await p.route('https://cdn.jsdelivr.net/npm/three@0.147.0/**', r => r.fulfill({ body: fs.readFileSync(NM + r.request().url().split('three@0.147.0/')[1]), contentType: 'application/javascript' }));
  await p.route('https://fonts.**', r => r.abort()); await p.route('http://local/', r => r.fulfill({ body: html, contentType: 'text/html' }));
  const t0 = Date.now(); await p.goto('http://local/'); try { await p.waitForFunction(() => window.OMAD_VIEW, null, { timeout: 30000 }); } catch (e) { console.log('LOAD FAILED', errs); await b.close(); process.exit(1); } const load = Date.now() - t0;
  const R = await p.evaluate(() => {
    const D = OMAD_VIEW.details, zones = {};
    D.els.forEach(e => { const z = zones[e.zone] = zones[e.zone] || { els: 0, parts: 0 }; z.els++; z.parts += e.parts.length; });
    let untagged = 0, meshes = 0;
    OMAD_VIEW.scene.traverse(o => { if (!o.isMesh || o.userData.unit || o.parent && o.parent.name === 'highlight') return; meshes++;
      const a = o.geometry.attributes.pid; if (o.userData.pid != null) return; if (!a) { untagged += o.geometry.attributes.position.count / 3; return; }
      for (let i = 0; i < a.count; i += 3) if (a.array[i] < 0 || !D.parts[a.array[i]] || !D.parts[a.array[i]].code) untagged++; });
    const orphanNames = {}; D.orphans.forEach(p => { const k = Object.keys(p.groups).join('+') + ' · ' + p.name; orphanNames[k] = (orphanNames[k] || 0) + 1; });
    const dupCodes = D.parts.length - new Set(D.parts.map(p => p.code)).size;
    return { els: D.els.length, parts: D.parts.length, zones, untaggedTriangles: untagged, meshes, orphans: D.orphans.length, orphanNames, dupCodes };
  });
  R.loadMs = load;
  // клики по сетке точек экрана: каждая точка, попавшая в модель, должна дать карточку с номером
  let hits = 0, cards = 0, miss = [];
  for (let x = 120; x < 1000; x += 110) for (let y = 120; y < 760; y += 90) {
    await p.mouse.click(x, y); await p.waitForTimeout(40);
    const r = await p.evaluate(() => { const d = OMAD_VIEW.details.current(); const c = document.getElementById('info'); return { code: d && d.code, card: !c.hidden && c.querySelector('h2') && c.querySelector('h2').textContent, unit: !c.hidden && /по кадастру/.test(c.textContent) }; });
    if (r.code || r.unit) { hits++; if (r.card) cards++; } else miss.push([x, y]);
  }
  R.clicks = { hits, cards, empty: miss.length };
  const t1 = Date.now(); await p.evaluate(() => OMAD_VIEW.details.select(OMAD_VIEW.details.els[0].code)); R.selectMs = Date.now() - t1;
  R.firstEl = await p.textContent('#info h2');
  await p.click('[data-tab="details"]'); await p.fill('#dsearch', 'колонн'); await p.waitForTimeout(400);
  R.searchRows = await p.$$eval('#dlist tr[data-code]', t => t.length);
  await p.fill('#dsearch', R.firstCode = await p.evaluate(() => OMAD_VIEW.details.els[0].code)); await p.waitForTimeout(400);
  R.searchByCode = await p.$$eval('#dlist tr[data-code]', t => t.map(x => x.dataset.code).slice(0, 3));
  await p.keyboard.press('Escape'); R.escClosed = await p.evaluate(() => document.getElementById('info').hidden && !OMAD_VIEW.details.current());
  if (process.argv.includes('--list')) R.list = await p.evaluate(() => OMAD_VIEW.details.els.slice().sort((a, b) => a.code < b.code ? -1 : 1).map(e => e.code + ' ' + e.name + ' [' + e.parts.length + ']'));
  console.log(JSON.stringify(R, null, 1), errs); await b.close();
  const bad = [];
  if (R.orphans) bad.push(R.orphans + ' частей без элемента');
  if (R.untaggedTriangles) bad.push(R.untaggedTriangles + ' треугольников без номера');
  if (R.dupCodes) bad.push(R.dupCodes + ' повторных номеров');
  if (R.clicks.cards < R.clicks.hits) bad.push('клик без карточки: ' + (R.clicks.hits - R.clicks.cards));
  if (!R.escClosed) bad.push('Esc не закрывает карточку');
  if (!R.searchByCode.length || R.searchByCode[0] !== R.firstCode) bad.push('поиск по номеру не нашёл ' + R.firstCode);
  if (errs.length) bad.push('ошибки на странице');
  if (bad.length) { console.error('ПРОВАЛ: ' + bad.join('; ')); process.exit(1); } else console.log('детали: всё в порядке');
})();
