// Pattern used by knot.worker.js: load once, always reply, never leave the page waiting.
let ready = null;
self.onmessage = async (e) => {
  const { id, type, payload } = e.data;
  try {
    if (!ready) ready = (async () => { importScripts('vendor/opencv/4.12.0/opencv.js'); /* wait for cv */ })();
    await ready;
    const result = type === 'ping' ? 'pong' : await handle(type, payload);
    self.postMessage({ id, ok: true, result });
  } catch (err) {
    if (type === 'init') ready = null;                 // allow retry
    self.postMessage({ id, ok: false, error: String(err && err.message || err) });
  }
};
async function handle(type) { throw new Error('unknown type ' + type); }
