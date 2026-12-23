import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-700.css';
import { LOGO } from './ui/ui.js';
import { boot } from './game/boot.js';
import { App } from './core/app.js';

App.begin();
const load = document.getElementById('load'), bar = load.querySelector('.bar i'), msg = document.getElementById('loadmsg');
load.querySelector('.logo').innerHTML = LOGO;
const paint = () => new Promise((r) => { let done = false; const f = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 60); });
const progress = async (k, text) => { bar.style.width = k * 100 + '%'; if (text) msg.textContent = text; await paint(); };
(async () => {
  try {
    await progress(0.04, 'Hanging the lanterns');
    await Promise.all(['60px "Lilita One"', '500 20px "Baloo 2"', '700 20px "Baloo 2"'].map((f) => document.fonts.load(f).catch(() => {})));
    const G = await boot(document.getElementById('c'), progress); window.G = G;
    load.classList.add('gone'); setTimeout(() => load.remove(), 900);
  } catch (e) {
    console.error(e); msg.textContent = /webgl|context/i.test(String(e)) ? 'This game needs WebGL 2, which this browser or device has switched off.' : 'The carnival failed to open. Reload the page to try again.';
  }
})();
