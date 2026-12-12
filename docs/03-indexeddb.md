# 3. IndexedDB: the knot practice log

Sources:
- IndexedDB API: https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API
- Using IndexedDB: https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB
- IDBOpenDBRequest blocked event: https://developer.mozilla.org/en-US/docs/Web/API/IDBOpenDBRequest/blocked_event
- IDBDatabase versionchange event: https://developer.mozilla.org/en-US/docs/Web/API/IDBDatabase/versionchange_event
- Storage quotas and eviction: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
- Chrome DevTools, view and change IndexedDB data: https://developer.chrome.com/docs/devtools/storage/indexeddb

## Design
- Database **`knotcheck`**, version **1**.
- Object store **`identifications`** (`keyPath: 'id'`), index **`byDate`** on `createdAt`, index **`byKnot`** on `knot`.
  Record: `{ id, name, knot, confidence, top3:[{knot, p}], createdAt, original: Blob, result: Blob }`.
- Object store **`settings`** (`keyPath: 'key'`), e.g. `{ key: 'showEdges', value: true }`.

## Rules we follow
- Schema is created only in `onupgradeneeded`, which runs when the version number goes up.
- Every read/write happens inside a transaction; a write is done when the transaction's `oncomplete` fires (not when `put` returns).
- Images are stored as **Blobs** (structured clone supports Blobs), never as base64 strings: smaller and faster.
- `onblocked`: another open tab holds an older version. We show "Close other KnotCheck tabs, then reload".
- `onversionchange` on an open connection: we close it so a newer tab can upgrade.
- `navigator.storage.estimate()` shows how much space the log uses; `navigator.storage.persist()` asks the browser not to evict it.
- **Reset app data** closes the connection and calls `indexedDB.deleteDatabase('knotcheck')`.
