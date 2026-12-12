// KnotCheck main thread (owner: Juniper, frontend-engineer; flow and states: Wren; copy: Rhea).
// The main thread never calls cv.*. It sends ImageBitmaps to the worker and saves results with db.js.
import { KnotWorker } from './worker-client.js';
import * as db from './db.js';

const $ = (id) => document.getElementById(id);
const LOW_CONFIDENCE = 0.5;
const MIN_ROPE = 0.01;          // rope must cover at least 1% of the photo (from OpenCV's contour areas)
const SAMPLES = [
  { file: 'samples/figure-8-loop.jpg', label: 'Figure-8 Loop' },
  { file: 'samples/bowline.jpg', label: 'Bowline' },
  { file: 'samples/clove-hitch.jpg', label: 'Clove Hitch' },
  { file: 'samples/alpine-butterfly.jpg', label: 'Alpine Butterfly' },
  { file: 'samples/flemish-bend.jpg', label: 'Flemish Bend' },
  { file: 'samples/reef-knot.jpg', label: 'Reef Knot' },
];

let knots = {};
let worker = null;
let lastInput = null;          // Blob of the last photo, for "Try again"
let stream = null;
const objectUrls = new Set();

function url(blob) { const u = URL.createObjectURL(blob); objectUrls.add(u); return u; }
function freeUrls() { for (const u of objectUrls) URL.revokeObjectURL(u); objectUrls.clear(); }

function setStatus(text, kind) {
  const s = $('status');
  s.textContent = text;
  s.className = 'pill ' + (kind === 'ok' ? 'pill-ok' : kind === 'err' ? 'pill-err' : 'pill-wait');
}

function show(section) {
  for (const id of ['working', 'error', 'result']) $(id).hidden = id !== section;
  $('pick').hidden = section === 'result' || section === 'working';
}

function fmtPct(p) { return Math.round(p * 100) + '%'; }
function card(name) { return knots[name] || { short: name, family: '', usedFor: '', check: '' }; }

// ---------------------------------------------------------------- startup
async function start() {
  try { knots = await (await fetch('models/knots.json')).json(); } catch (e) { knots = {}; }
  renderSamples();
  worker = new KnotWorker((s) => setStatus(s.stage === 'model' ? 'Loading the knot model…' : 'Loading OpenCV…', 'wait'));

  try {
    await db.openDb(() => setStatus('Close other KnotCheck tabs to open your log', 'err'));
    $('showEdges').checked = await db.getSetting('showEdges', false);
    await renderLog();
  } catch (e) {
    console.error(e);
    setStatus('Your log could not be opened', 'err');
  }

  try {
    const info = await worker.init();
    setStatus('Ready', 'ok');
    console.info('[KnotCheck] OpenCV + model loaded', info.loadMs, 'ms');
  } catch (e) {
    setStatus('OpenCV failed to load', 'err');
    showError('OpenCV or the knot model could not be loaded. Check your connection and reload the page. (' + e.message + ')');
  }
  updateStorage();
}

function renderSamples() {
  const list = $('sampleList');
  for (const s of SAMPLES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sample';
    b.innerHTML = `<img src="${s.file}" alt="" loading="lazy"><span>${s.label}</span>`;
    b.addEventListener('click', async () => {
      const blob = await (await fetch(s.file)).blob();
      identify(blob);
    });
    list.appendChild(b);
  }
}

// ---------------------------------------------------------------- identify
async function identify(blob) {
  lastInput = blob;
  if (!worker || !worker.info) {
    show('working'); $('workingText').textContent = 'Waiting for OpenCV to finish loading…';
    try { await worker.init(); } catch (e) { return showError('OpenCV is not ready: ' + e.message); }
  }
  show('working');
  $('workingText').textContent = 'Identifying…';
  try {
    const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
    const r = await worker.identify(bitmap, { showEdges: $('showEdges').checked });
    renderResult(blob, r);
    const best = r.top3[0];
    await db.saveIdentification({
      knot: best.knot, confidence: best.p, top3: r.top3, original: blob, result: r.resultBlob,
      name: card(best.knot).short,
    });
    await renderLog();
    updateStorage();
  } catch (e) {
    console.error(e);
    showError(e.message === 'timeout'
      ? 'This photo took too long. KnotCheck restarted its worker. Try again, or use a smaller photo.'
      : 'KnotCheck could not read this photo. (' + e.message + ')');
  }
}

function renderResult(blob, r) {
  freeUrls();
  $('origImg').src = url(blob);
  $('resultImg').src = url(r.resultBlob);
  const best = r.top3[0];
  const c = card(best.knot);
  $('knotName').textContent = best.knot;
  $('meterFill').style.width = fmtPct(best.p);
  $('meterFill').className = 'meter-fill ' + (best.p >= 0.75 ? 'hi' : best.p >= LOW_CONFIDENCE ? 'mid' : 'lo');
  $('confText').textContent = `${fmtPct(best.p)} confidence`;
  const noRope = r.geometry.ropeCoverage < MIN_ROPE;
  $('lowConf').textContent = noRope
    ? "OpenCV couldn't find a rope in this photo, so this guess is unreliable. Photograph one knot with the rope stretched across the frame."
    : 'Low confidence. Retake the photo with the whole knot in frame, the rope stretched out, on a plain background.';
  $('lowConf').hidden = !noRope && best.p >= LOW_CONFIDENCE;
  $('family').textContent = c.family;
  $('usedFor').textContent = c.usedFor;
  $('check').textContent = c.check;
  const ol = $('others'); ol.innerHTML = '';
  for (const o of r.top3.slice(1)) {
    const li = document.createElement('li');
    li.textContent = `${o.knot} — ${fmtPct(o.p)}`;
    ol.appendChild(li);
  }
  $('timing').textContent = `Done in ${r.ms} ms on ${r.size.width}×${r.size.height} px, in your browser.`;
  show('result');
  $('result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}

function showError(text) { $('errorText').textContent = text; show('error'); }

// ---------------------------------------------------------------- log
async function renderLog() {
  const rows = await db.listIdentifications();
  const grid = $('logGrid'); grid.innerHTML = '';
  $('logEmpty').hidden = rows.length > 0;
  $('logCount').textContent = rows.length ? `${rows.length} saved` : '';
  for (const r of rows) {
    const el = document.createElement('article');
    el.className = 'log-item card';
    const u = URL.createObjectURL(r.result);
    el.innerHTML = `<img alt="" src="${u}"><div class="log-meta"><strong></strong><span class="small muted"></span></div>
      <button class="icon-btn" type="button" aria-label="Delete this entry">✕</button>`;
    el.querySelector('img').addEventListener('load', () => URL.revokeObjectURL(u), { once: true });
    el.querySelector('strong').textContent = r.knot;
    el.querySelector('.small').textContent = `${fmtPct(r.confidence)} · ${new Date(r.createdAt).toLocaleString()}`;
    el.querySelector('button').addEventListener('click', async () => {
      await db.deleteIdentification(r.id); await renderLog(); updateStorage();
    });
    grid.appendChild(el);
  }
}

async function updateStorage() {
  const est = await db.storageEstimate().catch(() => null);
  if (est && est.usage != null) $('storage').textContent = `This site uses ${(est.usage / 1048576).toFixed(1)} MB on this device.`;
}

// ---------------------------------------------------------------- camera
async function openCamera() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
  } catch (e) {
    return showError('The camera is not available (' + e.name + '). You can choose a photo instead.');
  }
  const v = $('video'); v.srcObject = stream; await v.play();
  $('camera').hidden = false;
}
function closeCamera() {
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null; $('camera').hidden = true;
}
async function shoot() {
  const v = $('video');
  const c = document.createElement('canvas');
  c.width = v.videoWidth; c.height = v.videoHeight;
  c.getContext('2d').drawImage(v, 0, 0);
  closeCamera();
  c.toBlob((b) => identify(b), 'image/jpeg', 0.92);
}

// ---------------------------------------------------------------- events
$('file').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) identify(f); e.target.value = ''; });
$('cameraBtn').addEventListener('click', openCamera);
$('camCancel').addEventListener('click', closeCamera);
$('camShoot').addEventListener('click', shoot);
$('againBtn').addEventListener('click', () => { show(null); $('pick').hidden = false; $('pick').scrollIntoView({ block: 'center' }); });
$('retryBtn').addEventListener('click', () => (lastInput ? identify(lastInput) : (show(null), ($('pick').hidden = false))));
$('showEdges').addEventListener('change', (e) => db.setSetting('showEdges', e.target.checked).catch(() => {}));
$('resetBtn').addEventListener('click', async () => {
  if (!confirm('Delete your whole practice log and settings from this device?')) return;
  await db.resetAppData();
  await db.openDb();
  $('showEdges').checked = false;
  await renderLog(); updateStorage();
  show(null); $('pick').hidden = false;
});

start();
