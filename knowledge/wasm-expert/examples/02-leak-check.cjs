// Run with: node knowledge/wasm-expert/examples/02-leak-check.cjs
// Runs a Canny+contours pipeline 200 times; with correct delete() the Wasm heap stops growing.
let cv = require('../../../vendor/opencv/4.12.0/opencv.js');
(async () => {
  if (cv instanceof Promise) cv = await cv; else if (!cv.Mat) await new Promise((r) => (cv.onRuntimeInitialized = r));
  const run = () => {
    const src = new cv.Mat(480, 640, cv.CV_8UC4, new cv.Scalar(90, 90, 90, 255)), g = new cv.Mat(), e = new cv.Mat();
    const cs = new cv.MatVector(), h = new cv.Mat();
    try {
      cv.circle(src, new cv.Point(320, 240), 80, new cv.Scalar(250, 250, 250, 255), -1);
      cv.cvtColor(src, g, cv.COLOR_RGBA2GRAY); cv.Canny(g, e, 50, 150);
      cv.findContours(e, cs, h, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
      for (let i = 0; i < cs.size(); i++) cs.get(i).delete();
    } finally { src.delete(); g.delete(); e.delete(); cs.delete(); h.delete(); }
  };
  for (let i = 0; i < 20; i++) run();
  const before = cv.HEAPU8.length;
  for (let i = 0; i < 200; i++) run();
  const after = cv.HEAPU8.length;
  console.log('heap before', before, 'after', after, after === before ? 'OK: no growth' : 'LEAK?');
  process.exit(after === before ? 0 : 1);
})();
