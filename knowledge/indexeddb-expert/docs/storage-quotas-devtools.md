# Quotas and DevTools
Sources: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria · https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/estimate · https://developer.chrome.com/docs/devtools/storage/indexeddb

- `navigator.storage.estimate()` → `{usage, quota}` for the origin. Chrome gives an origin up to ~60% of disk.
- Best-effort storage may be evicted under pressure; `navigator.storage.persist()` requests persistence.
- DevTools → Application → IndexedDB → database → store: view rows, refresh (not live), delete database. Application → Storage → Clear site data wipes everything.
