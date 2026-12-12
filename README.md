# KnotCheck: identify climbing knots in your browser

**Live app:** https://knotcheck-maria.netlify.app  ·  CAI 2840C Computer Vision final project, Maria Carmona

Take a photo of a climbing knot and KnotCheck names it: one of 10 knots, from the Figure-8 Loop to the Alpine Butterfly. Everything runs in the browser. There is no server, no account and no upload.

- **OpenCV.js** finds the rope (Canny edges → dilate → `findContours`), finds the knot (where edge density peaks: `boxFilter` + `minMaxLoc`) and runs a small neural network with **`cv.dnn`** (`readNetFromONNX`, `blobFromImage`) that names the knot.
- **WebAssembly** runs OpenCV at near-native speed inside a **Web Worker**, so the page never freezes. Every `cv.Mat` is deleted (leak test: 0 bytes of heap growth over 20 identifications).
- **IndexedDB** keeps a **practice log** of every identification (your photo, the annotated result, the knot, the confidence and the date) that survives a refresh. There's a **Reset app data** button.
- The knot classifier was trained on the **10Knots** dataset (Joseph Cameron, CC BY-SA 4.0) and reaches **98.2% accuracy on 274 validation photos** it never trained on ([details and limits](docs/06-dataset-and-model.md)).

> **Learning aid only.** KnotCheck can be wrong and can't tell whether a knot is tied correctly. Always partner-check and follow your instructor.

## Try it locally
```bash
git clone https://github.com/MariaCar777/CVFinalKnotIdentify && cd CVFinalKnotIdentify
python3 tools/serve.py 8080        # static server that sends the same headers as netlify.toml
# open http://localhost:8080 and click a sample knot
```
Tests (Playwright with Chromium): `node tests/e2e.cjs http://localhost:8080` → **17/17 checks pass** (`tests/qa-results.json`, screenshots in `tests/screenshots/`).

## Deploy to Netlify
1. Go to **app.netlify.com** → **Add new project** → **Import an existing project** → **GitHub**.
2. Pick **CVFinalKnotIdentify**.
3. Leave **Build command** empty; **Publish directory** is `.` (both come from `netlify.toml`).
4. Click **Deploy**. Every push to `main` redeploys.

`netlify.toml` sets a same-origin Content-Security-Policy (with `'wasm-unsafe-eval' 'unsafe-eval'`, which OpenCV.js needs to start), `camera=(self)`, one-year immutable caching for `vendor/opencv/4.12.0/` and `models/knotnet-v1.onnx` (both versioned), and `no-cache` for HTML/JS/CSS. `opencv.js` is 10.4 MB (≈3.5 MB compressed on the wire); the model is 4.1 MB.

## Project map
| Path | What |
|---|---|
| `index.html`, `js/app.js`, `css/styles.css` | the app (main thread never calls `cv`) |
| `knot.worker.js`, `js/worker-client.js` | Web Worker: loads OpenCV.js + the model once, always replies, 30 s timeout + restart |
| `js/pipeline.js` | the vision pipeline (shared by the worker and the Node tests) |
| `js/db.js` | IndexedDB practice log (`knotcheck` v1) |
| `models/` | `knotnet-v1.onnx`, `classes.json`, `knots.json` (knot reference cards), `metrics.json`, `parity.json` |
| `how-it-works.html`, `resources.html` | plain-words explainer and every link the project relies on |
| `docs/` | research (01–06), team roster, agent brains, hand-off log |
| `.claude/agents`, `.claude/skills`, `knowledge/` | the agent team, its shared skills and each agent's knowledge (docs + runnable examples) |
| `tools/` | dataset download, training, model packaging, local server |

## Built by an agent team
Atlas (orchestrator) planned the work and passed every hand-off between the experts; a different expert reviewed each deliverable before it was accepted. The full log, including the two bugs QA caught, is in [docs/handoff-log.md](docs/handoff-log.md).

| Expert | Did |
|---|---|
| **Atlas** (orchestrator, opus) | Plan, delegation, 21 logged hand-offs, acceptance |
| **Quill** (meta-agent, opus) | 13 agent files, 14 skills, a knowledge folder for every agent |
| **Kestrel** (ml-model-engineer, opus) | Found 10Knots, trained KnotNet v1 (98.2% val), exported ONNX, proved OpenCV.js parity (9.5e-7) |
| **Iris** (opencv-expert, opus) | Rope + knot localization and DNN pre-processing; revised the knot box after testing on 10 photos |
| **Forge** (wasm-expert, opus) | Worker, model loading, timeouts, Mat memory review, leak check |
| **Ledger** (indexeddb-expert, sonnet) | `knotcheck` database, Blobs, blocked/versionchange handling, reset |
| **Rhea** (climbing-safety-advisor, sonnet) | Knot reference cards and the safety wording on every result |
| **Wren** / **Sable** (UX / UI, sonnet) | Flow and states; Apple-style styling with Liquid Glass on the floating layer |
| **Juniper** (frontend-engineer, sonnet) | HTML, main-thread wiring, camera, How it works and Resources pages |
| **Vera** (qa-engineer, sonnet) | Playwright e2e (17 checks); caught the hidden-overlay bug and the "no rope" gap |
| **Harbor** (netlify-deploy-engineer, haiku) | `netlify.toml` and the local server that mirrors its headers |
| **Lark** (technical-writer, haiku) | This README and the page copy |

*Honest note:* the team ran in one Claude Code session, so Claude followed each expert's agent file, skills and knowledge in turn (see the note at the top of the hand-off log).

## If the app gets stuck
Click **Reset app data** (bottom of the app). If the page is frozen: right-click → **Inspect** → **Application** → **Storage** → **Clear site data**, then reload. See [docs/05-troubleshooting-devtools.md](docs/05-troubleshooting-devtools.md).

## Credits
Dataset and sample photos: **10Knots** by Joseph Cameron, CC BY-SA 4.0 (`samples/CREDITS.md`). OpenCV.js 4.12.0 (Apache 2.0, `vendor/opencv/4.12.0/LICENSE`). Course guide and worked example: [fenago/CVFinal](https://github.com/fenago/CVFinal).
