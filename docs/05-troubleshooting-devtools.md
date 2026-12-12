# 5. Why KnotCheck can hang, and how to fix it in Chrome

Sources:
- Chrome DevTools, IndexedDB: https://developer.chrome.com/docs/devtools/storage/indexeddb
- Chrome DevTools, Clear site data: https://developer.chrome.com/docs/devtools/storage/storage
- Chrome DevTools, Console: https://developer.chrome.com/docs/devtools/console
- MDN, IndexedDB blocked: https://developer.mozilla.org/en-US/docs/Web/API/IDBOpenDBRequest/blocked_event

| What you see | Likely cause | Fix |
|---|---|---|
| Stuck on "Loading OpenCV…" | opencv.js (10 MB) still downloading or failed (CSP, offline) | Wait; reload. Console tab shows the red error. |
| Stuck on "Loading the knot model…" | `models/knotnet-v1.onnx` failed to load | Reload. Network tab: the request should be 200. |
| Stuck on "Identifying…" | worker busy or crashed on a huge photo | The app restarts the worker after 30 s; or reload. |
| Stuck on "Opening your log…" | blocked IndexedDB upgrade: another KnotCheck tab is open on an older version | Close other tabs, reload. |
| Strange old entries or errors on load | corrupt or old records | **Reset app data** button, or DevTools → Application → Storage → Clear site data. |
| Slower after many identifications | a `cv.Mat` not deleted (Wasm memory leak) | Reload; report it (the QA leak test should catch this). |

## DevTools steps
1. Right-click the page → **Inspect** (Ctrl+Shift+I / ⌘⌥I).
2. **Application** tab (under » if hidden) → **Storage → IndexedDB → knotcheck**: see version, `identifications` and `settings`. Click a row to inspect a record. Click Refresh above the table (it doesn't update live).
3. **Delete database** removes just this database; **Storage → Clear site data** removes everything for the site.
4. Console tab: worker errors are prefixed `[knot.worker]`.
