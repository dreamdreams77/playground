/** Playing like an app: an icon on the home screen, the whole screen, and no internet needed after the first visit. Only on a page of its own; a page that shows the game in a frame has its own rules. */
const own = (() => { try { return window.top === window && /^https?:$/.test(location.protocol); } catch { return false; } })();
let ask = null, told = null;
export const App = {
  /** installed: running from its icon. ready: the browser can install it at a tap. how: there is a menu for it. null: not here. */
  get state() { if (!own) return null; if (navigator.standalone || ['fullscreen', 'standalone'].some((m) => matchMedia(`(display-mode: ${m})`).matches && !document.fullscreenElement)) return 'installed'; if (ask) return 'ready'; return /iP(hone|ad|od)|Android/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform)) ? 'how' : null; },
  get how() { return /Android/.test(navigator.userAgent) ? 'Open your browser’s menu and choose “Add to Home screen” or “Install app”.' : 'Tap your browser’s Share button, then “Add to Home Screen”.'; },
  async install() { const a = ask; if (!a) return false; ask = null; a.prompt(); const r = await a.userChoice; if (r.outcome !== 'accepted') ask = a; else navigator.storage?.persist?.().catch(() => {}); told?.(); return r.outcome === 'accepted'; },
  onChange(f) { told = f; },
  begin() {
    if (!own || import.meta.env.DEV) return; const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.append(l);
    addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; told?.(); }); addEventListener('appinstalled', () => { ask = null; told?.(); }); if ('serviceWorker' in navigator && isSecureContext) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* it plays without one */ }));
  },
};
