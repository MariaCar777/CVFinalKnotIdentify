# Expert roster: KnotCheck

Decision: everything runs in the browser and is deployed on Netlify as a static site (no servers, no API keys). OpenCV.js does the computer vision (rope + knot localization) and runs the knot classifier with `cv.dnn`; WebAssembly makes it fast and runs in a Web Worker; IndexedDB keeps the practice log.

**Required:** orchestrator, OpenCV.js expert, WebAssembly expert, IndexedDB expert. **Added because this use case needs them:** an ML model engineer (the knot classifier has to be trained and exported) and a climbing-safety advisor (wrong wording about knots can hurt someone). No backend developer or DBA: IndexedDB lives in the browser and Netlify only serves files.

## Roles

| Agent | Persona | Job |
|---|---|---|
| orchestrator | Atlas | The only entry point. Plans the work, delegates to experts, passes hand-offs between them, runs peer reviews and accepts deliverables. |
| meta-agent | Quill | Creates and maintains agent files, skills and knowledge folders. |
| opencv-expert | Iris | Writes the vision pipeline: rope segmentation, knot localization, DNN pre-processing and the annotated result. |
| wasm-expert | Forge | Loads opencv.js and the ONNX model once inside a Web Worker, owns the message protocol, timeouts and Mat memory. |
| ml-model-engineer | Kestrel | Trains the knot classifier on 10Knots, exports it to ONNX and proves OpenCV.js reproduces its outputs. |
| indexeddb-expert | Ledger | Owns the practice log in IndexedDB: schema, versions, Blobs, quota, blocked upgrades and Reset app data. |
| climbing-safety-advisor | Rhea | Writes the knot reference data (uses, family, how to check it) and reviews every result screen for safe wording. |
| ux-designer-apple-hig | Wren | Designs the flow and every state (loading OpenCV, loading model, identifying, result, error, blocked, empty log). |
| ui-designer-apple-liquid-glass | Sable | Styles the app Apple-style: system typography, color tokens, Liquid Glass on the floating control layer only. |
| frontend-engineer | Juniper | Builds the HTML shell and main-thread wiring: input, camera, samples, rendering results, the log, pages. |
| qa-engineer | Vera | Tests the app in a real browser: loading, identification on samples, no freezing, no Mat leaks, persistence after reload, reset. |
| netlify-deploy-engineer | Harbor | Writes netlify.toml: publish folder, CSP for WebAssembly, caching for versioned vendor/model files, security headers. |
| technical-writer | Lark | Writes the README (with deploy steps and the team summary), the How it works page text and the Resources page list. |

## Shared skills

| Skill | What it covers | Used by |
|---|---|---|
| `read-knowledge-first` | Read your knowledge folder before answering | Atlas, Quill, Iris, Forge, Kestrel, Ledger, Rhea, Wren, Sable, Juniper, Vera, Harbor, Lark |
| `orchestration` | Plan, delegate in parallel, hand off through the orchestrator | Atlas |
| `handoff-report` | Return a hand-off report to the orchestrator | Atlas, Quill, Iris, Forge, Kestrel, Ledger, Rhea, Wren, Sable, Juniper, Vera, Harbor, Lark |
| `peer-review-protocol` | Review another expert's deliverable | Atlas, Iris, Forge, Kestrel, Ledger, Rhea, Wren, Sable, Juniper, Vera, Harbor |
| `opencv-js-pipeline` | Build OpenCV.js vision steps correctly | Iris, Forge, Kestrel |
| `mat-memory-hygiene` | Delete every cv.Mat | Iris, Forge, Vera |
| `worker-messaging` | Talk to the OpenCV worker safely | Forge, Juniper, Vera |
| `onnx-model-export` | Export and load an ONNX classifier | Iris, Forge, Kestrel |
| `indexeddb-persistence` | Persist results in IndexedDB | Ledger, Juniper, Vera |
| `apple-hig-design` | Apple HIG flow and Liquid Glass style | Wren, Sable, Juniper |
| `browser-testing` | Test in a real browser | Juniper, Vera |
| `netlify-static-deploy` | Deploy a static site to Netlify | Forge, Harbor, Lark |
| `climbing-safety-copy` | Write climbing-safe wording | Rhea, Wren, Lark |
| `agent-authoring` | Write Claude Code subagents and skills | Quill |
