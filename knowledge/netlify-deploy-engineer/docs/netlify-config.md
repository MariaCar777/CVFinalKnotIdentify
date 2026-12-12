# Netlify Config
Sources: https://docs.netlify.com/configure-builds/file-based-configuration/ · https://docs.netlify.com/routing/headers/ · https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy

- `[build] publish = "."`, `command = ""` for a static site.
- `[[headers]] for = "/path/*"` blocks set response headers.
- OpenCV.js needs `script-src 'self' 'wasm-unsafe-eval' 'unsafe-eval'`.
- Immutable caching only for versioned paths.
