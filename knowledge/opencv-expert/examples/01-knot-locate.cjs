// Run with: node knowledge/opencv-expert/examples/01-knot-locate.cjs
// Builds a synthetic "rope with a knot" image, finds the rope outline and the densest-edge point (the knot).
let cv = require('../../../vendor/opencv/4.12.0/opencv.js');
(async () => {
  if (cv instanceof Promise) cv = await cv; else if (!cv.Mat) await new Promise((r) => (cv.onRuntimeInitialized = r));
  const img = new cv.Mat(200, 300, cv.CV_8UC4, new cv.Scalar(190, 120, 60, 255));          // wood-colored background
  const rope = new cv.Scalar(40, 60, 200, 255);
  cv.line(img, new cv.Point(0, 100), new cv.Point(300, 100), rope, 10);                       // straight rope
  for (let r = 14; r <= 34; r += 10) cv.circle(img, new cv.Point(150, 100), r, rope, 6);      // tangle = knot
  const gray = new cv.Mat(), edges = new cv.Mat(), density = new cv.Mat();
  try {
    cv.cvtColor(img, gray, cv.COLOR_RGBA2GRAY);
    cv.GaussianBlur(gray, gray, new cv.Size(5, 5), 0);
    cv.Canny(gray, edges, 40, 120);
    edges.convertTo(density, cv.CV_32F, 1 / 255);
    cv.boxFilter(density, density, -1, new cv.Size(41, 41));
    const mm = cv.minMaxLoc(density);
    console.log('knot found at', mm.maxLoc, '(expected near 150,100)');
    if (Math.abs(mm.maxLoc.x - 150) > 20 || Math.abs(mm.maxLoc.y - 100) > 20) process.exit(1);
  } finally { img.delete(); gray.delete(); edges.delete(); density.delete(); }
})();
