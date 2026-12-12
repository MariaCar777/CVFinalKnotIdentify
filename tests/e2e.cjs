// End-to-end test in real Chromium (owner: Vera, qa-engineer).
// Usage: python3 tools/serve.py 8080 &  then  node tests/e2e.cjs [http://localhost:8080]
// Checks: loads to Ready with the netlify.toml CSP, every sample is identified (expected knot in the top 3),
// the page stays responsive while identifying, the Wasm heap does not grow, the log survives a reload, Reset empties it.
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.argv[2] || 'http://localhost:8080';
const OUT = __dirname + '/screenshots';
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const check = (name, pass, evidence) => { results.push({ name, pass, evidence }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}  ${evidence || ''}`); };

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  const t0 = Date.now();
  await page.goto(BASE);
  await page.waitForSelector('#status.pill-ok', { timeout: 120000 });
  check('Loads OpenCV + model to Ready', true, `${Date.now() - t0} ms`);
  await page.screenshot({ path: `${OUT}/01-ready.png`, fullPage: true });

  const samples = await page.$$eval('.sample span', (s) => s.map((x) => x.textContent));
  for (let i = 0; i < samples.length; i++) {
    // Responsiveness probe: count animation frames while the worker identifies.
    await page.evaluate(() => { window.__frames = 0; const tick = () => { window.__frames++; window.__raf = requestAnimationFrame(tick); }; tick(); });
    const t = Date.now();
    await page.click(`.sample >> nth=${i}`);
    await page.waitForSelector('#result:not([hidden])', { timeout: 30000 });
    const ms = Date.now() - t;
    const frames = await page.evaluate(() => { cancelAnimationFrame(window.__raf); return window.__frames; });
    const name = await page.textContent('#knotName');
    const others = await page.$$eval('#others li', (l) => l.map((x) => x.textContent));
    const top3 = [name, ...others.map((o) => o.split(' — ')[0])];
    const expected = samples[i];
    const hit = top3.some((k) => k.toLowerCase().replace(/ knot$/, '').startsWith(expected.toLowerCase().replace(/ knot$/, '')));
    const conf = await page.textContent('#confText');
    check(`Sample "${expected}" → ${name} (${conf})`, hit, `top3: ${top3.join(' | ')}; ${ms} ms`);
    check(`Page responsive while identifying "${expected}"`, frames >= Math.min(5, ms / 50), `${frames} frames in ${ms} ms`);
    if (i === 0) await page.screenshot({ path: `${OUT}/02-result.png`, fullPage: true });
    await page.click('#againBtn');
  }

  // Wasm heap after repeated runs (worker reports cv.HEAPU8.length).
  const heap = await page.evaluate(async () => {
    const { KnotWorker } = await import('./js/worker-client.js');
    const w = new KnotWorker(); await w.init();
    const blob = await (await fetch('samples/' + 'bowline.jpg')).blob();
    for (let i = 0; i < 3; i++) await w.identify(await createImageBitmap(blob));
    const before = (await w.memory()).heapBytes;
    for (let i = 0; i < 20; i++) await w.identify(await createImageBitmap(blob));
    const after = (await w.memory()).heapBytes;
    w.worker.terminate();
    return { before, after };
  });
  check('No Wasm heap growth over 20 identifications', heap.after === heap.before, `${heap.before} → ${heap.after} bytes`);

  const countBefore = await page.$$eval('.log-item', (l) => l.length);
  await page.reload();
  await page.waitForSelector('#status.pill-ok', { timeout: 120000 });
  const countAfter = await page.$$eval('.log-item', (l) => l.length);
  check('Practice log survives a reload (IndexedDB)', countBefore === samples.length && countAfter === countBefore, `${countBefore} → ${countAfter}`);
  await page.screenshot({ path: `${OUT}/03-log-after-reload.png`, fullPage: true });

  page.once('dialog', (d) => d.accept());
  await page.click('#resetBtn');
  await page.waitForFunction(() => document.querySelectorAll('.log-item').length === 0, null, { timeout: 10000 });
  const emptyVisible = await page.isVisible('#logEmpty');
  check('Reset app data empties the log', emptyVisible, '');

  check('No console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
  fs.writeFileSync(__dirname + '/qa-results.json', JSON.stringify(results, null, 1));
  const failed = results.filter((r) => !r.pass).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
