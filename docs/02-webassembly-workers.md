# 2. WebAssembly, memory and Web Workers

Sources:
- WebAssembly overview: https://webassembly.org/ and https://developer.mozilla.org/en-US/docs/WebAssembly
- WebAssembly.Memory: https://developer.mozilla.org/en-US/docs/WebAssembly/JavaScript_interface/Memory
- Streaming instantiation: https://developer.mozilla.org/en-US/docs/WebAssembly/JavaScript_interface/instantiateStreaming_static
- Web Workers: https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers
- Transferable objects: https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects
- OffscreenCanvas: https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas

## Why OpenCV.js is fast
OpenCV is C++. Emscripten compiles it to WebAssembly, a compact binary format the browser compiles to machine code and runs at near-native speed inside the same sandbox as JavaScript. `opencv.js` is that WebAssembly module plus JavaScript glue ("embind") that exposes `cv.*`.

## Why every Mat must be deleted
A WebAssembly module owns one linear memory (a growable `ArrayBuffer`). `cv.Mat` pixel data lives there, not in the JavaScript heap, so the JS garbage collector cannot see or free it. Forgetting `.delete()` leaks memory until the heap grows and the tab slows or crashes. This project's test loads the worker, runs 20 identifications and checks the Wasm heap does not keep growing.

## Why a Web Worker
Loading opencv.js (~10 MB) and running Canny + a CNN takes hundreds of milliseconds; on the main thread the page would freeze. A Web Worker is a background thread:
- the worker calls `importScripts('vendor/opencv/4.12.0/opencv.js')` once and loads the ONNX model once;
- the page sends an `ImageBitmap` with `postMessage(msg, [bitmap])` (transferred, not copied);
- the worker replies with results and a PNG `Blob` made by `OffscreenCanvas.convertToBlob()`;
- every request has an `id`, and the worker **always** replies (`ok` or `error`) so the page never waits forever;
- the client side adds a timeout: if no reply in 30 s, it terminates and restarts the worker.

## CSP note
OpenCV.js compiles its embedded WebAssembly and embind creates small functions at runtime, so the Content-Security-Policy needs `'wasm-unsafe-eval'` and `'unsafe-eval'` in `script-src` (see doc 4).
