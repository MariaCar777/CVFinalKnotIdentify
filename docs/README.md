# Research: KnotCheck, a climbing-knot identifier that runs 100% in the browser

**Use case.** A climber (or a climbing-gym instructor teaching a class) photographs a knot tied in rope. The app finds the rope and the knot in the photo with **OpenCV.js**, then a small convolutional neural network, also run by OpenCV.js (`cv.dnn`), names the knot: one of the 10 knots in the **10Knots** dataset. Every identification (photo, annotated result, knot name, confidence, date) is saved in **IndexedDB**, so a learner keeps a practice log that survives a refresh. Everything runs on the user's device; the site is static and deployed on **Netlify**.

> Safety: KnotCheck is a learning aid. It never replaces a partner check or a qualified instructor. The app says this on every result.

| # | Topic | File |
|---|---|---|
| 1 | OpenCV.js: loading, `cv.Mat`, the vision pipeline, `cv.dnn` + ONNX | [01-opencvjs.md](01-opencvjs.md) |
| 2 | WebAssembly, memory and Web Workers | [02-webassembly-workers.md](02-webassembly-workers.md) |
| 3 | IndexedDB: versions, transactions, Blobs, quotas | [03-indexeddb.md](03-indexeddb.md) |
| 4 | Hosting opencv.js + an ONNX model on Netlify | [04-netlify-hosting.md](04-netlify-hosting.md) |
| 5 | Why it can hang, and how to fix it in Chrome DevTools | [05-troubleshooting-devtools.md](05-troubleshooting-devtools.md) |
| 6 | The 10Knots dataset and the knot classifier (training + export) | [06-dataset-and-model.md](06-dataset-and-model.md) |

Team documents: [expert-roster.md](expert-roster.md) (who is on the team and which skills they share), [agent-brains.md](agent-brains.md) (models and personalities), [handoff-log.md](handoff-log.md) (every hand-off and review during the build).

## Architecture in one picture

```
 Photo / camera / sample
        │  createImageBitmap()  (main thread, never touches cv)
        ▼
 knot.worker.js  ── importScripts(opencv.js)  ← WebAssembly, loaded once
   1. cap size (≤ 1024 px)            cv.resize
   2. find the rope                   cvtColor → GaussianBlur → Canny → dilate → findContours
   3. find the knot (densest edges)   boxFilter on the edge map → minMaxLoc → bounding box
   4. name the knot                   blobFromImage(144×96) → net.forward() (+ mirrored copy)
   5. draw the result                 drawContours, rectangle, circle
   every cv.Mat deleted in finally
        │  postMessage({top3, box, annotated PNG})
        ▼
 main thread: show result → db.js saves {original, result, knot, confidence, date} in IndexedDB "knotcheck"
```
