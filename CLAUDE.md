# CLAUDE.md: KnotCheck (climbing-knot identifier, CV final project)

## What this project is
**KnotCheck** runs 100% in the browser. The user uploads (or snaps with the camera) a photo of a climbing knot. **OpenCV.js** finds the rope (Canny + contours) and the knot (edge-density peak), and runs a small CNN with `cv.dnn` that names the knot (10 classes from the 10Knots dataset). **IndexedDB** keeps a practice log of every identification that survives a refresh. Deployed on **Netlify** as a static site.

## Fixed decisions (don't re-litigate)
- Static site on Netlify. No servers, no backend, no API keys, no build step.
- OpenCV.js is vendored at `vendor/opencv/4.12.0/opencv.js` (official single-file build). It runs **only inside `knot.worker.js`**. The main thread never calls `cv.*`.
- The classifier is `models/knotnet-v1.onnx`: input 1×3×96×144, **RGB 0..255** (normalization is inside the model), output 10 logits in `models/classes.json` order. It is loaded once with `cv.readNetFromONNX`.
- Every `cv.Mat`, `cv.MatVector` and blob is deleted in `try/finally`.
- IndexedDB database `knotcheck` v1: `identifications` (original + result Blobs, knot, confidence, top3, date) and `settings`. Handles `onblocked`/`onversionchange`. There is a "Reset app data" button.
- Every result says it is a learning aid and tells the user to partner-check (climbing-safety-advisor rule).
- Apple-style UX (HIG) and UI (Liquid Glass on the floating layer only).

## The team
Project subagents live in `.claude/agents/`, skills in `.claude/skills/`, knowledge in `knowledge/<agent>/{docs,examples}`.

| Agent | Persona | Model | Owns |
|---|---|---|---|
| orchestrator | Atlas | opus | Plan, delegation, hand-offs, reviews, acceptance |
| meta-agent | Quill | opus | Agent, skill and knowledge files |
| opencv-expert | Iris | opus | Vision pipeline (`js/pipeline.js`) |
| wasm-expert | Forge | opus | opencv.js + model loading, Web Worker, Mat memory |
| ml-model-engineer | Kestrel | opus | Knot classifier training, ONNX export, parity check |
| indexeddb-expert | Ledger | sonnet | `js/db.js`, persistence, reset |
| climbing-safety-advisor | Rhea | sonnet | Knot reference cards, safe wording |
| ux-designer-apple-hig | Wren | sonnet | Flow, states, copy, accessibility |
| ui-designer-apple-liquid-glass | Sable | sonnet | Visual style, CSS |
| frontend-engineer | Juniper | sonnet | HTML shell, main-thread wiring, camera, pages |
| qa-engineer | Vera | sonnet | Real-browser tests, QA report |
| netlify-deploy-engineer | Harbor | haiku | `netlify.toml`, headers |
| technical-writer | Lark | haiku | README, How it works, Resources |

Details: `docs/expert-roster.md` (roles + skill matrix) and `docs/agent-brains.md` (models + personalities).

## How the team works
1. **The orchestrator (Atlas) is the only entry point.** The user talks to Atlas.
2. **Experts run in parallel.** Atlas launches every expert whose inputs are ready at the same time and only waits when one expert needs another's output. Peer reviews also run in parallel.
3. **Agents hand work to each other through the orchestrator, never directly.** An expert returns a hand-off report to Atlas; Atlas passes the files and summary to the next expert.
4. **Peer review before acceptance.** Atlas asks a *different* expert to review each deliverable (`peer-review-protocol`).
5. **Every agent reads its knowledge folder first**, plus this file.
6. Hand-offs and review verdicts are logged in `docs/handoff-log.md`.

## Conventions
- Plain HTML/CSS/ES modules. The worker is a classic script (uses `importScripts`); `js/pipeline.js` is a classic script shared by the worker and the Node tests.
- Test locally with a static server (`python3 tools/serve.py 8080`), never `file://`.
- Browser tests use Playwright with the pre-installed Chromium (`require('playwright')`). Don't run `playwright install`.
- Research: `docs/01-…06-*.md`.
