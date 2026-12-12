// Run with: node knowledge/opencv-expert/examples/02-classify-onnx.cjs
// Loads the real KnotCheck model and classifies a sample photo decoded from raw RGBA (no DOM in Node).
const fs = require('fs');
let cv = require('../../../vendor/opencv/4.12.0/opencv.js');
const P = require('../../../js/pipeline.js');
(async () => {
  if (cv instanceof Promise) cv = await cv; else if (!cv.Mat) await new Promise((r) => (cv.onRuntimeInitialized = r));
  const net = P.loadNet(cv, new Uint8Array(fs.readFileSync(__dirname + '/../../../models/knotnet-v1.onnx')), 'k.onnx');
  const classes = JSON.parse(fs.readFileSync(__dirname + '/../../../models/classes.json'));
  const rgb = new cv.Mat(96, 144, cv.CV_8UC3, new cv.Scalar(150, 100, 60));   // a blank "table": expect a low-confidence answer
  try {
    const p = P.classify(cv, net, rgb);
    const best = p.indexOf(Math.max(...p));
    console.log('blank table ->', classes[best], (p[best] * 100).toFixed(1) + '%', '(sum of probs', p.reduce((a, b) => a + b, 0).toFixed(3) + ')');
  } finally { rgb.delete(); net.delete(); }
})();
