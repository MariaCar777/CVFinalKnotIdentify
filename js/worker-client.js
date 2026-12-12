// Main-thread client for knot.worker.js (owner: Forge, wasm-expert).
// Every request has an id and a timeout; a stuck worker is terminated and restarted.

const TIMEOUT_MS = 30000;
const INIT_TIMEOUT_MS = 120000;   // first load downloads ~10 MB of OpenCV + the model

export class KnotWorker {
  constructor(onStatus) {
    this.onStatus = onStatus || (() => {});
    this.nextId = 1;
    this.pending = new Map();
    this.info = null;
    this._start();
  }

  _start() {
    this.worker = new Worker('knot.worker.js');            // classic worker (uses importScripts)
    this.worker.onmessage = (e) => {
      const msg = e.data;
      if (msg.type === 'status') { this.onStatus(msg); return; }
      const p = this.pending.get(msg.id);
      if (!p) return;
      clearTimeout(p.timer);
      this.pending.delete(msg.id);
      msg.ok ? p.resolve(msg.result) : p.reject(new Error(msg.error));
    };
    this.worker.onerror = (e) => {
      const err = new Error(e.message || 'The worker crashed');
      for (const p of this.pending.values()) { clearTimeout(p.timer); p.reject(err); }
      this.pending.clear();
    };
  }

  restart() {
    this.worker.terminate();
    for (const p of this.pending.values()) { clearTimeout(p.timer); p.reject(new Error('Worker restarted')); }
    this.pending.clear();
    this.info = null;
    this._start();
    return this.init();
  }

  _call(type, payload, transfer, timeout) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error('timeout'));
        this.restart().catch(() => {});                     // unstick: fresh worker for the next try
      }, timeout || TIMEOUT_MS);
      this.pending.set(id, { resolve, reject, timer });
      this.worker.postMessage({ id, type, payload }, transfer || []);
    });
  }

  async init() {
    this.info = await this._call('init', null, [], INIT_TIMEOUT_MS);
    return this.info;
  }

  identify(bitmap, opts) {
    return this._call('identify', { bitmap, showEdges: !!(opts && opts.showEdges) }, [bitmap]);
  }

  memory() { return this._call('memory'); }
}
