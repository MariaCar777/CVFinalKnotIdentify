// Resolve only when the transaction completes: that is when the write is durable.
export function save(db, record /* {id, knot, original: Blob, result: Blob, createdAt} */) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('identifications', 'readwrite');
    tx.objectStore('identifications').put(record);
    tx.oncomplete = () => resolve(record.id);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}
