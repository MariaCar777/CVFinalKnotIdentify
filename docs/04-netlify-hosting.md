# 4. Hosting opencv.js and an ONNX model on Netlify

Sources:
- Netlify file-based configuration: https://docs.netlify.com/configure-builds/file-based-configuration/
- Netlify custom headers: https://docs.netlify.com/routing/headers/
- Netlify caching overview: https://docs.netlify.com/platform/caching/
- MDN Content-Security-Policy (`wasm-unsafe-eval`): https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy/script-src
- MDN `application/wasm` and streaming compilation: https://developer.mozilla.org/en-US/docs/WebAssembly/JavaScript_interface/instantiateStreaming_static

## Facts that shape the deploy
- KnotCheck is a static site: `publish = "."`, no build command, no functions, no API keys.
- `vendor/opencv/4.12.0/opencv.js` is ~10.4 MB (WebAssembly embedded as base64). Netlify compresses it on the wire (~3.5 MB). It lives in a **versioned folder**, so it can be cached for a year with `immutable`.
- `models/knotnet.onnx` is ~4 MB. Served as a plain binary; also versioned in its file name (`knotnet-v1.onnx`) so it can be cached for a year.
- HTML, JS and CSS get `Cache-Control: no-cache` so a new deploy shows up on the next visit.
- If a split OpenCV build is ever used, `.wasm` must be served as `application/wasm`. Never upload pre-compressed `.gz` / `.br` files.
- Security headers: same-origin CSP (with `'wasm-unsafe-eval' 'unsafe-eval'` for OpenCV.js), `Permissions-Policy: camera=(self)`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`.
- HTTPS is automatic on `*.netlify.app`, which the camera (`getUserMedia`) requires.
