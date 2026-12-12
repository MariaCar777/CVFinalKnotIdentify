---
name: netlify-static-deploy
description: Deploy a static site to Netlify.
---

# Deploy a static site to Netlify

publish = ".", no build command. Versioned vendor/model folders get immutable 1-year caching; HTML/JS/CSS get no-cache. CSP must allow wasm-unsafe-eval + unsafe-eval for OpenCV.js. Never upload pre-compressed files.
