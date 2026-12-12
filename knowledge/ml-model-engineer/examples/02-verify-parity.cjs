// Run with: node knowledge/ml-model-engineer/examples/02-verify-parity.cjs
// Compares OpenCV.js logits with the reference logits saved by tools/train_knotnet.py (models/parity.json).
const fs = require('fs');
let cv = require('../../../vendor/opencv/4.12.0/opencv.js');
(async () => {
  if (cv instanceof Promise) cv = await cv; else if (!cv.Mat) await new Promise((r) => (cv.onRuntimeInitialized = r));
  const ref = JSON.parse(fs.readFileSync(__dirname + '/../../../models/parity.json'));
  cv.FS_createDataFile('/', 'p.onnx', new Uint8Array(fs.readFileSync(__dirname + '/../../../models/knotnet-v1.onnx')), true, false, false);
  const net = cv.readNetFromONNX('p.onnx');
  const img = new cv.Mat(ref.h, ref.w, cv.CV_8UC3); img.data.set(Uint8Array.from(ref.rgb));
  const blob = cv.blobFromImage(img, 1, new cv.Size(ref.w, ref.h), new cv.Scalar(0, 0, 0, 0), false, false);
  net.setInput(blob); const out = net.forward();
  const diff = Math.max(...Array.from(out.data32F).map((v, i) => Math.abs(v - ref.logits[i])));
  console.log('max |OpenCV.js - onnxruntime| =', diff.toExponential(2), diff < 1e-3 ? 'OK' : 'MISMATCH');
  img.delete(); blob.delete(); out.delete(); net.delete();
  process.exit(diff < 1e-3 ? 0 : 1);
})();
