/* KnotCheck Web Worker (owner: Forge, wasm-expert).
 * Loads opencv.js (WebAssembly) and the ONNX knot classifier ONCE, then answers {id, type, payload} messages.
 * It always replies {id, ok, result | error}, so the page never waits forever.
 * The main thread never touches cv.*; every cv.Mat is deleted in the pipeline's finally blocks.
 */
/* global cv, KnotPipeline */
'use strict';

const OPENCV_URL = 'vendor/opencv/4.12.0/opencv.js';
const MODEL_URL = 'models/knotnet-v1.onnx';
const CLASSES_URL = 'models/classes.json';

let ready = null;        // Promise that resolves when cv + model are loaded
let net = null;
let classes = [];

function status(stage, detail) { self.postMessage({ type: 'status', stage, detail }); }

async function waitForCv() {
  // The global cv may be a Promise, a module that fires onRuntimeInitialized, or already ready.
  while (typeof cv === 'undefined') await new Promise((r) => setTimeout(r, 20));
  if (cv instanceof Promise) self.cv = await cv;
  else if (!cv.Mat) await new Promise((r) => { cv.onRuntimeInitialized = r; });
}

async function init() {
  status('opencv', 'Loading OpenCV (WebAssembly)…');
  const t0 = performance.now();
  importScripts(OPENCV_URL, 'js/pipeline.js');
  await waitForCv();
  const tCv = performance.now();
  status('model', 'Loading the knot model…');
  const [modelRes, classRes] = await Promise.all([fetch(MODEL_URL), fetch(CLASSES_URL)]);
  if (!modelRes.ok) throw new Error(`Model download failed (${modelRes.status})`);
  if (!classRes.ok) throw new Error(`Class list download failed (${classRes.status})`);
  const bytes = new Uint8Array(await modelRes.arrayBuffer());
  classes = await classRes.json();
  net = KnotPipeline.loadNet(cv, bytes, 'knotnet-v1.onnx');
  const t1 = performance.now();
  return {
    opencvVersion: cv.getBuildInformation ? (cv.getBuildInformation().match(/Version control:\s*(\S+)/) || [])[1] || '4.12.0' : '4.12.0',
    classes,
    loadMs: { opencv: Math.round(tCv - t0), model: Math.round(t1 - tCv) },
    modelBytes: bytes.length,
  };
}

function bitmapToMat(bitmap) {
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0);
  const imageData = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
  bitmap.close();
  return cv.matFromImageData(imageData);   // CV_8UC4 RGBA
}

async function matToPngBlob(rgba) {
  const canvas = new OffscreenCanvas(rgba.cols, rgba.rows);
  const ctx = canvas.getContext('2d');
  ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba.data), rgba.cols, rgba.rows), 0, 0);
  return canvas.convertToBlob({ type: 'image/png' });
}

async function identify(payload) {
  const t0 = performance.now();
  const src = bitmapToMat(payload.bitmap);
  let res = null;
  try {
    res = KnotPipeline.analyze(cv, net, src, { showEdges: !!payload.showEdges });
    const ranked = res.probs.map((p, i) => ({ knot: classes[i], p })).sort((a, b) => b.p - a.p);
    const resultBlob = await matToPngBlob(res.annotated);
    return {
      top3: ranked.slice(0, 3),
      all: ranked,
      geometry: { knotBox: res.geometry.knotBox, peak: res.geometry.peak, ropeCoverage: res.geometry.ropeCoverage, ropePieces: res.geometry.ropePieces },
      size: res.size,
      resultBlob,
      ms: Math.round(performance.now() - t0),
    };
  } finally {
    src.delete();
    if (res && res.annotated) res.annotated.delete();
  }
}

self.onmessage = async (e) => {
  const { id, type, payload } = e.data || {};
  try {
    if (!ready) ready = init();
    const info = await ready;
    let result;
    if (type === 'init') result = info;
    else if (type === 'identify') result = await identify(payload);
    else if (type === 'memory') result = { heapBytes: cv.HEAPU8 ? cv.HEAPU8.length : null };
    else throw new Error('Unknown message type: ' + type);
    self.postMessage({ id, ok: true, result });
  } catch (err) {
    const msg = typeof err === 'number' && self.cv && cv.exceptionFromPtr ? cv.exceptionFromPtr(err).msg : String((err && err.message) || err);
    console.error('[knot.worker]', msg);
    if (type === 'init') ready = null;        // allow a retry after a failed load
    self.postMessage({ id, ok: false, error: msg });
  }
};
