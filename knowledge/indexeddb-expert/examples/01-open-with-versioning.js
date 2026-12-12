export function openDb(onBlocked) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('knotcheck', 1);
    req.onupgradeneeded = (e) => {
      const db = req.result;
      if (e.oldVersion < 1) {
        const s = db.createObjectStore('identifications', { keyPath: 'id' });
        s.createIndex('byDate', 'createdAt');
        db.createObjectStore('settings', { keyPath: 'key' });
      }
      // if (e.oldVersion < 2) { ...future migration... }
    };
    req.onblocked = () => onBlocked && onBlocked();
    req.onsuccess = () => { req.result.onversionchange = () => req.result.close(); resolve(req.result); };
    req.onerror = () => reject(req.error);
  });
}
