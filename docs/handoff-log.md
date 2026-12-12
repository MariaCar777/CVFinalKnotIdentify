# Hand-off log

All hand-offs went through **Atlas (orchestrator)**; experts never handed work to each other directly. Each deliverable was reviewed by a different expert before Atlas accepted it.

**How the experts ran (honest note):** this build ran in a single Claude Code session. Agents created in a session are only loaded as separate subagents in a *new* session, so in this run Claude worked through each expert's agent file, skills and knowledge folder in turn, playing each role, and logged every hand-off below. To run them as truly separate subagents, open a new Claude Code session on this repository and address `@agent-orchestrator`.

| # | From → To (via Atlas) | What was handed over | Review / verdict |
|---|---|---|---|
| 1 | User → Atlas | Use case: identify climbing knots from a photo, in the browser, deployed on Netlify | Plan: research → team → model → pipeline/worker/db/UI in parallel → QA → deploy |
| 2 | Atlas → Kestrel | Find a dataset | 10Knots (Joseph Cameron, CC BY-SA 4.0), 1,170 train / 274 validation photos, fetched from the author's GitHub (Kaggle is not reachable from the build machine) |
| 3 | Atlas → Iris, Forge, Ledger, Harbor (parallel) | Research docs 01–05 from official sources | Accepted; written to `docs/` |
| 4 | Atlas → Quill | Roster → agents, skills, knowledge folders, brains | 13 agents, 14 skills; `docs/expert-roster.md`, `docs/agent-brains.md` |
| 5 | Kestrel → Forge (review) | Proof that OpenCV.js 4.12 can run an ONNX CNN | ACCEPT: identical logits in OpenCV.js and onnxruntime on a smoke model |
| 6 | Atlas → Kestrel | Train from scratch (pretrained weights not downloadable here) | First run at 192×128 took 54 s/epoch; Kestrel cut input to 144×96 (≈30 s/epoch) to fit the time box |
| 7 | Atlas → Iris | `js/pipeline.js`: rope (Canny + dilate + contours), knot (edge-density peak), classify | First version tested in Node on 10 validation photos: knot box too wide on the clove hitch and figure-8 (braided rope is textured everywhere) |
| 8 | Iris → Iris (revision, requested by Atlas) | Threshold 45% → 65% of peak, box capped at half the photo, small padding | ACCEPT by Kestrel: box on the knot in 10/10 photos |
| 9 | Kestrel → Iris (via Atlas) | Model contract: input 1×3×96×144, RGB 0..255, normalization inside, 10 logits in `classes.json` order | Iris set `blobFromImage(rgb, 1, 144×96, mean 0, swapRB false)`; mirror-image averaging added |
| 10 | Iris → Forge (review) | Mat/blob deletion in `classify` and `locate` | ACCEPT; Forge's leak check (200 runs) shows no heap growth |
| 11 | Rhea → Wren, Lark (via Atlas) | `models/knots.json` reference cards and the "learning aid only" rule | Wren placed the safety notice on every result; Lark reused it on How it works |
| 12 | Forge → Juniper (via Atlas) | `knot.worker.js` + `js/worker-client.js` (load once, always reply, 30 s timeout + restart) | Juniper wired it into `js/app.js` |
| 13 | Ledger → Juniper (via Atlas) | `js/db.js` (`knotcheck` v1, Blobs, blocked/versionchange, reset) | Vera reviewed persistence in the e2e test |
| 14 | Wren → Sable (via Atlas) | Flow + states (loading OpenCV / model, identifying, result, error, blocked, empty log) | Sable: `css/styles.css`, glass only on the top bar and camera controls |
| 15 | Harbor → Forge (review) | `netlify.toml` (CSP with wasm-unsafe-eval, immutable caching for vendor + versioned model) | ACCEPT |
| 16 | Kestrel → Atlas | Interim model (76% val) packaged so QA could start before training finished | `tools/package_model.py`; parity check max diff 1.9e-6 |
| 17 | Vera → Sable (via Atlas) | **Bug:** the hidden camera overlay (`display:flex`) ignored `[hidden]` and blocked every click | Sable added `[hidden]{display:none!important}`; e2e re-run 17/17 PASS |
| 18 | Vera → Iris + Juniper + Rhea (via Atlas) | **Gap:** a photo with no rope still gets a confident knot name | Iris exposed rope coverage; Juniper shows a "couldn't find a rope" warning below 1%; Rhea approved the wording |
| 19 | Kestrel → Atlas | Final model trained, packaged, parity re-checked | See `docs/06-dataset-and-model.md` and `models/metrics.json` |
| 20 | Atlas → Vera | Final e2e run on the final model | See `tests/qa-results.json` |
| 21 | Atlas → Lark | README with deploy steps and this summary | Accepted |
| 22 | User → Atlas | Live on https://knotcheck-maria.netlify.app | Vera tested the live site in a real browser: Ready, Bowline sample 90% in 1.3 s, saved to the log; Netlify headers match `netlify.toml` |
| 23 | Vera → Harbor (via Atlas) | **Bug (live only):** Chrome console shows OpenCV.js's first attempt to fetch its embedded WebAssembly from a `data:` URL blocked by `connect-src 'self'` (it then falls back and works) | Harbor added `data:` to `connect-src`; Forge reviewed: ACCEPT (data: URLs cannot reach any server) |
| 24 | Vera → Harbor (via Atlas) | **Live only:** two more console errors from `about:srcdoc`, still there in Incognito. Cause: Netlify injects a free-tier badge script (`/.netlify/scripts/hud`) whose srcdoc iframe inherits our CSP | Harbor allowed that one inline script by its sha256 hash and inline *styles* (`'unsafe-inline'` in style-src only); Forge reviewed: ACCEPT |
