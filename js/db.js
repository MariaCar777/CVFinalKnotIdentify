// KnotCheck practice log in IndexedDB (owner: Ledger, indexeddb-expert).
// Database "knotcheck" v1: identifications (Blobs + result) and settings.

const DB_NAME = 'knotcheck';
const DB_VERSION = 1;
let dbPromise = null;

export class BlockedError extends Error {}

export function openDb(onBlocked) {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = req.result;
      if (e.oldVersion < 1) {
        const store = db.createObjectStore('identifications', { keyPath: 'id' });
        store.createIndex('byDate', 'createdAt');
        store.createIndex('byKnot', 'knot');
        db.createObjectStore('settings', { keyPath: 'key' });
      }
    };
    req.onblocked = () => {
      // Another tab holds an older version open. Tell the user; the open finishes once they close it.
      if (onBlocked) onBlocked();
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => { db.close(); dbPromise = null; };   // let a newer tab upgrade
      resolve(db);
    };
    req.onerror = () => { dbPromise = null; reject(req.error); };
  });
  return dbPromise;
}

function tx(db, stores, mode, work) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(stores, mode);
    let result;
    t.oncomplete = () => resolve(result);          // a write is durable only when the transaction completes
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error('Transaction aborted'));
    result = work(t);
  });
}

export async function saveIdentification(rec) {
  const db = await openDb();
  const record = {
    id: rec.id || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()),
    name: rec.name || '',
    knot: rec.knot,
    confidence: rec.confidence,
    top3: rec.top3,
    createdAt: rec.createdAt || Date.now(),
    original: rec.original,          // Blob
    result: rec.result,              // Blob (annotated PNG)
  };
  await tx(db, 'identifications', 'readwrite', (t) => { t.objectStore('identifications').put(record); });
  return record;
}

export async function listIdentifications() {
  const db = await openDb();
  let rows = [];
  await tx(db, 'identifications', 'readonly', (t) => {
    const req = t.objectStore('identifications').index('byDate').getAll();
    req.onsuccess = () => { rows = req.result; };
  });
  return rows.reverse();             // newest first
}

export async function deleteIdentification(id) {
  const db = await openDb();
  await tx(db, 'identifications', 'readwrite', (t) => { t.objectStore('identifications').delete(id); });
}

export async function getSetting(key, fallback) {
  const db = await openDb();
  let value = fallback;
  await tx(db, 'settings', 'readonly', (t) => {
    const req = t.objectStore('settings').get(key);
    req.onsuccess = () => { if (req.result) value = req.result.value; };
  });
  return value;
}

export async function setSetting(key, value) {
  const db = await openDb();
  await tx(db, 'settings', 'readwrite', (t) => { t.objectStore('settings').put({ key, value }); });
}

export async function storageEstimate() {
  if (!navigator.storage || !navigator.storage.estimate) return null;
  return navigator.storage.estimate();
}

export async function resetAppData() {
  if (dbPromise) {
    try { (await dbPromise).close(); } catch (e) { /* ignore */ }
  }
  dbPromise = null;
  await new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();   // finishes once other tabs close; nothing else to wait for here
  });
}
