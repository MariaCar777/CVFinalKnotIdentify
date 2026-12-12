# IndexedDB essentials
Sources: https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB · https://developer.mozilla.org/en-US/docs/Web/API/IDBOpenDBRequest/blocked_event · https://developer.mozilla.org/en-US/docs/Web/API/IDBDatabase/versionchange_event · https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction/complete_event

- `indexedDB.open(name, version)`: if `version` > stored version, `onupgradeneeded` fires; that is the **only** place to create/delete object stores and indexes. Use `e.oldVersion` to migrate step by step.
- `onblocked` fires when another connection (another tab) is open on the old version and did not close.
- Open connections receive `versionchange` when someone else wants to upgrade or delete: call `db.close()`.
- All reads/writes run in a transaction (`readonly` / `readwrite`). A transaction auto-commits when no requests are pending; treat data as saved on `complete`.
- Values use the structured clone algorithm: Blobs, Files, Dates and ArrayBuffers can be stored directly.
- `indexedDB.deleteDatabase(name)` removes everything (used by "Reset app data").
