// Bütün durum tek kayıttır; yazma sırayla yapılır, her zaman en son hali yazılır.
const open = () => new Promise((ok, no) => {
  const q = indexedDB.open('idman', 1);
  q.onupgradeneeded = () => q.result.createObjectStore('s');
  q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); q.onblocked = () => no(new Error('blocked'));
});
let db;
const tx = async (mode, fn) => {
  for (let i = 0; ; i++) try {
    db ||= await open();
    return await new Promise((ok, no) => { const t = db.transaction('s', mode), q = fn(t.objectStore('s')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); });
  } catch (e) { db = null; if (i) throw e; } // iOS arka planda bağlantıyı kesebilir, bir kez yeniden dene
};
export const load = () => tx('readonly', s => s.get('state'));
let next = null, busy = false;
export async function save(state, onError) {
  next = structuredClone(state); if (busy) return; busy = true;
  try { while (next) { const x = next; next = null; await tx('readwrite', s => s.put(x, 'state')); } }
  catch (e) { onError?.(e); } finally { busy = false; }
}
