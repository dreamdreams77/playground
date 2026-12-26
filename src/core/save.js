/** Persistence with an in-memory fallback, because storage can be missing or throw in sandboxed frames. */
const KEY = 'petey-festival-save-v1', SKEY = 'petey-festival-settings-v1';
const mem = {};
const get = (k) => { try { const v = localStorage.getItem(k); return v ?? mem[k] ?? null; } catch { return mem[k] ?? null; } };
const set = (k, v) => { mem[k] = v; try { localStorage.setItem(k, v); return true; } catch { return false; } };
const parse = (s) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
const BKEY = 'petey-festival-before-v1', OKEY = 'petey-festival-other-v1', GKEY = 'petey-festival-gifts-v1';
export const Save = {
  /** Will it still be there after closing the page? */
  lasting: () => { try { localStorage.setItem('petey-try', '1'); localStorage.removeItem('petey-try'); return true; } catch { return false; } },
  /** The adventure a save code replaced, kept until the next one. */
  before: () => parse(get(BKEY)), keepBefore: (d) => { if (d) return set(BKEY, JSON.stringify(d)); delete mem[BKEY]; try { localStorage.removeItem(BKEY); } catch { /* sandboxed */ } return true; },
  /** The festival that is asleep: the backwards one while the first is being played, and the other way round. */
  other: () => parse(get(OKEY)), keepOther: (d) => { if (d) return set(OKEY, JSON.stringify(d)); delete mem[OKEY]; try { localStorage.removeItem(OKEY); } catch { /* sandboxed */ } return true; },
  /** Things from links, kept on the title screen before anybody pressed Continue. */
  gifts: () => { const L = parse(get(GKEY)); return Array.isArray(L) ? L : []; }, keepGifts: (L) => { if (L) return set(GKEY, JSON.stringify(L)); delete mem[GKEY]; try { localStorage.removeItem(GKEY); } catch { /* sandboxed */ } return true; },
  /** Tells this window when another one has written to the same save. */
  watch: (fn) => addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) fn(); }),
  load: () => parse(get(KEY)),
  store: (d) => set(KEY, JSON.stringify(d)),
  clear: () => { delete mem[KEY]; try { localStorage.removeItem(KEY); } catch { /* sandboxed */ } },
  loadSettings: () => parse(get(SKEY)),
  storeSettings: (d) => set(SKEY, JSON.stringify(d)),
};
