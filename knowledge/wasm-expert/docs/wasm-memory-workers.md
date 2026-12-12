# WebAssembly memory and Web Workers
Sources: https://webassembly.org/ · https://developer.mozilla.org/en-US/docs/WebAssembly/JavaScript_interface/Memory · https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers · https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects · https://developer.mozilla.org/en-US/docs/WebAssembly/JavaScript_interface/instantiateStreaming_static

- A Wasm module has a linear memory (an ArrayBuffer, grows in 64 KiB pages, never shrinks). Emscripten's `malloc` lives there; `cv.Mat` data too. JS GC can't free it: call `.delete()`.
- `instantiateStreaming` compiles while downloading and requires `Content-Type: application/wasm`. Our single-file build embeds the Wasm as base64, so this only matters for split builds.
- Classic workers can `importScripts(url)`; module workers can't. opencv.js is a classic script → classic worker.
- Transfer `ImageBitmap`/`ArrayBuffer` with `postMessage(msg, [obj])` to avoid copies; the sender loses access.
- `OffscreenCanvas` (+ `convertToBlob`) works in workers: decode → pixels → Mat, and Mat → PNG Blob.
