// Saved games live in IndexedDB, in this browser only. localStorage is the fallback.
const DB = 'the-island', ST = 'saves';
const open = () => new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (mode, f) => { const db = await open(); return new Promise((ok, no) => { const t = db.transaction(ST, mode), q = f(t.objectStore(ST)); t.oncomplete = () => { ok(q.result); db.close(); }; t.onerror = t.onabort = () => { no(t.error); db.close(); }; }); };
export async function put(key, val) { try { await tx('readwrite', s => s.put(val, key)); } catch { localStorage.setItem('island:' + key, JSON.stringify(val)); } }
export async function get(key) { try { const v = await tx('readonly', s => s.get(key)); if (v) return v; } catch { /* fall through */ } try { return JSON.parse(localStorage.getItem('island:' + key)); } catch { return null; } }
