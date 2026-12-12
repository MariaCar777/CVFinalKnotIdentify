---
name: indexeddb-persistence
description: Persist results in IndexedDB.
---

# Persist results in IndexedDB

Versioned open, schema only in onupgradeneeded, onblocked + onversionchange handlers, Blobs for images, one transaction per logical operation, resolve on oncomplete, a reset that closes the connection then deleteDatabase().
