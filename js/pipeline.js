/* KnotCheck vision pipeline (owner: Iris, opencv-expert; memory review: Forge, wasm-expert).
 * Classic script: works with importScripts() in the worker and with require() in Node tests.
 * Every cv.Mat / MatVector / Net is deleted in finally.
 */
(function (root) {
  'use strict';

  const MODEL_W = 144, MODEL_H = 96;      // the classifier's input size (width x height), RGB 0..255
  const MAX_SIDE = 1024;                  // cap big phone photos before processing

  function softmax(logits) {
    const m = Math.max(...logits);
    const e = logits.map((v) => Math.exp(v - m));
    const s = e.reduce((a, b) => a + b, 0);
    return e.map((v) => v / s);
  }

  /** Load the ONNX classifier once. bytes: Uint8Array of the .onnx file. */
  function loadNet(cv, bytes, fileName) {
    const name = fileName || 'knotnet.onnx';
    try { cv.FS_unlink('/' + name); } catch (e) { /* not there yet */ }
    cv.FS_createDataFile('/', name, bytes, true, false, false);
    return cv.readNetFromONNX(name);
  }

  /** Run the classifier on an RGB Mat (any size). Averages the photo and its mirror image. */
  function classify(cv, net, rgb) {
    const small = new cv.Mat(), flipped = new cv.Mat();
    let blob = null, blobF = null, out = null, outF = null;
    try {
      cv.resize(rgb, small, new cv.Size(MODEL_W, MODEL_H), 0, 0, cv.INTER_AREA);
      cv.flip(small, flipped, 1);
      // scale 1, mean 0, swapRB false: the model normalizes inside and expects RGB.
      blob = cv.blobFromImage(small, 1.0, new cv.Size(MODEL_W, MODEL_H), new cv.Scalar(0, 0, 0, 0), false, false);
      net.setInput(blob);
      out = net.forward();
      const p1 = softmax(Array.from(out.data32F));
      blobF = cv.blobFromImage(flipped, 1.0, new cv.Size(MODEL_W, MODEL_H), new cv.Scalar(0, 0, 0, 0), false, false);
      net.setInput(blobF);
      outF = net.forward();
      const p2 = softmax(Array.from(outF.data32F));
      return p1.map((v, i) => (v + p2[i]) / 2);
    } finally {
      small.delete(); flipped.delete();
      if (blob) blob.delete(); if (blobF) blobF.delete();
      if (out) out.delete(); if (outF) outF.delete();
    }
  }

  /**
   * Find the rope and the knot.
   * rgba: CV_8UC4 Mat (already size-capped). Returns geometry + an annotated RGBA Mat (caller deletes it).
   */
  function locate(cv, rgba, opts) {
    const o = Object.assign({ showEdges: false }, opts || {});
    const W = rgba.cols, H = rgba.rows, minSide = Math.min(W, H);
    const gray = new cv.Mat(), edges = new cv.Mat(), mask = new cv.Mat(), density = new cv.Mat();
    const kernel = cv.Mat.ones(5, 5, cv.CV_8U);
    const contours = new cv.MatVector(), hierarchy = new cv.Mat();
    const ropeContours = new cv.MatVector();
    const annotated = new cv.Mat();
    let hot = null, hotContours = null, hotHier = null;
    try {
      cv.cvtColor(rgba, gray, cv.COLOR_RGBA2GRAY);
      cv.GaussianBlur(gray, gray, new cv.Size(5, 5), 0);
      cv.Canny(gray, edges, 40, 120);

      // Rope: join the edges into blobs and keep the big ones.
      cv.dilate(edges, mask, kernel, new cv.Point(-1, -1), 2);
      cv.findContours(mask, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
      const minArea = 0.004 * W * H;
      let ropeArea = 0;
      for (let i = 0; i < contours.size(); i++) {
        const c = contours.get(i);
        const a = cv.contourArea(c);
        if (a >= minArea) { ropeContours.push_back(c); ropeArea += a; }
        c.delete();
      }

      // Knot: where the rope crosses itself, edges are densest. Average the edge map over a window.
      const win = Math.max(9, Math.round(minSide / 5)) | 1;
      edges.convertTo(density, cv.CV_32F, 1 / 255);
      cv.boxFilter(density, density, -1, new cv.Size(win, win));
      const mm = cv.minMaxLoc(density);
      const peak = mm.maxLoc;

      // Knot box: region around the peak where density is at least 65% of the peak.
      hot = new cv.Mat();
      cv.threshold(density, hot, mm.maxVal * 0.65, 255, cv.THRESH_BINARY);
      hot.convertTo(hot, cv.CV_8U);
      hotContours = new cv.MatVector(); hotHier = new cv.Mat();
      cv.findContours(hot, hotContours, hotHier, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
      let box = { x: Math.max(0, peak.x - win), y: Math.max(0, peak.y - win), width: 2 * win, height: 2 * win };
      for (let i = 0; i < hotContours.size(); i++) {
        const c = hotContours.get(i);
        if (cv.pointPolygonTest(c, new cv.Point(peak.x, peak.y), false) >= 0) box = cv.boundingRect(c);
        c.delete();
      }
      // Braided rope is textured everywhere, so cap the box at half the photo, centered on the peak.
      const maxW = Math.round(W * 0.5), maxH = Math.round(H * 0.5);
      if (box.width > maxW) box = { x: Math.round(peak.x - maxW / 2), y: box.y, width: maxW, height: box.height };
      if (box.height > maxH) box = { x: box.x, y: Math.round(peak.y - maxH / 2), width: box.width, height: maxH };
      // Pad a little so the whole knot is inside.
      const pad = Math.round(win * 0.25);
      box = { x: box.x - pad, y: box.y - pad, width: box.width + 2 * pad, height: box.height + 2 * pad };
      box.x = Math.max(0, box.x); box.y = Math.max(0, box.y);
      box.width = Math.min(W - box.x, box.width); box.height = Math.min(H - box.y, box.height);

      // Annotated result.
      if (o.showEdges) {
        const tint = new cv.Mat();
        cv.cvtColor(edges, tint, cv.COLOR_GRAY2RGBA);
        cv.addWeighted(rgba, 0.55, tint, 0.45, 0, annotated);
        tint.delete();
      } else {
        rgba.copyTo(annotated);
      }
      const t = Math.max(2, Math.round(minSide / 220));
      cv.drawContours(annotated, ropeContours, -1, new cv.Scalar(10, 132, 255, 255), t);          // rope outline (blue)
      cv.rectangle(annotated, new cv.Point(box.x, box.y), new cv.Point(box.x + box.width, box.y + box.height),
        new cv.Scalar(255, 214, 10, 255), t + 1);                                                     // knot box (yellow)
      cv.circle(annotated, peak, Math.max(4, t * 2), new cv.Scalar(255, 55, 95, 255), -1);           // densest point (pink)

      return {
        annotated,
        knotBox: box,
        peak: { x: peak.x, y: peak.y },
        ropeCoverage: ropeArea / (W * H),
        ropePieces: ropeContours.size(),
        edgeDensityPeak: mm.maxVal,
      };
    } catch (e) {
      annotated.delete();
      throw e;
    } finally {
      gray.delete(); edges.delete(); mask.delete(); density.delete(); kernel.delete();
      contours.delete(); hierarchy.delete(); ropeContours.delete();
      if (hot) hot.delete(); if (hotContours) hotContours.delete(); if (hotHier) hotHier.delete();
    }
  }

  /** Full analysis of an RGBA Mat. Returns {probs, geometry, annotated (RGBA Mat, caller deletes), size}. */
  function analyze(cv, net, rgbaIn, opts) {
    const rgba = new cv.Mat(), rgb = new cv.Mat();
    try {
      const s = Math.min(1, MAX_SIDE / Math.max(rgbaIn.cols, rgbaIn.rows));
      if (s < 1) cv.resize(rgbaIn, rgba, new cv.Size(Math.round(rgbaIn.cols * s), Math.round(rgbaIn.rows * s)), 0, 0, cv.INTER_AREA);
      else rgbaIn.copyTo(rgba);
      cv.cvtColor(rgba, rgb, cv.COLOR_RGBA2RGB);
      const probs = net ? classify(cv, net, rgb) : null;
      const geo = locate(cv, rgba, opts);
      return { probs, geometry: geo, annotated: geo.annotated, size: { width: rgba.cols, height: rgba.rows } };
    } finally {
      rgba.delete(); rgb.delete();
    }
  }

  const api = { MODEL_W, MODEL_H, MAX_SIDE, softmax, loadNet, classify, locate, analyze };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.KnotPipeline = api;
})(typeof self !== 'undefined' ? self : globalThis);
