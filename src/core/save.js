/** Persistence with an in-memory fallback, because storage can be missing or throw in sandboxed frames. */
const KEY = 'petey-festival-save-v1', SKEY = 'petey-festival-settings-v1';
const mem = {};
const get = (k) => { try { const v = localStorage.getItem(k); return v ?? mem[k] ?? null; } catch { return mem[k] ?? null; } };
const set = (k, v) => { mem[k] = v; try { localStorage.setItem(k, v); return true; } catch { return false; } };
const parse = (s) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
export const Save = {
  load: () => parse(get(KEY)),
  store: (d) => set(KEY, JSON.stringify(d)),
  clear: () => { delete mem[KEY]; try { localStorage.removeItem(KEY); } catch { /* sandboxed */ } },
  loadSettings: () => parse(get(SKEY)),
  storeSettings: (d) => set(SKEY, JSON.stringify(d)),
};
