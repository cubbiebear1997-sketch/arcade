/* ============================================================
   iOS / phone layer — PWA install, offline, lifecycle saves,
   haptics (native via Capacitor when wrapped), save backup.
   Loaded after ui.js. No dependencies.
   ============================================================ */
(() => {
  const ua = navigator.userAgent;
  const IOS = /iP(hone|ad|od)/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const STANDALONE = NATIVE || window.navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const root = document.documentElement;
  root.classList.toggle('ios', IOS); root.classList.toggle('standalone', STANDALONE); root.classList.toggle('native', NATIVE);
  window.AREE_ENV = { IOS, NATIVE, STANDALONE };

  /* --- real viewport height (iOS Safari toolbar changes it) --- */
  const vh = () => root.style.setProperty('--vh', (window.visualViewport ? visualViewport.height : innerHeight) + 'px');
  vh(); (window.visualViewport || window).addEventListener('resize', vh); addEventListener('orientationchange', () => setTimeout(vh, 300));

  /* --- service worker (offline + instant launch) --- */
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !NATIVE) {
    navigator.serviceWorker.register('sw.js').then(reg => {
      reg.addEventListener('updatefound', () => { const w = reg.installing; if (!w) return;
        w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) banner('A new version is ready.', 'Update', () => { w.postMessage('skip'); location.reload(); }); }); });
    }).catch(() => {});
  }
  /* --- keep saves from being evicted (Safari wipes storage of sites unused for 7 days unless installed/persisted) --- */
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  /* --- lifecycle saves: iOS rarely fires beforeunload; pagehide/visibilitychange are reliable --- */
  const flush = () => { try { if (typeof G !== 'undefined' && G && typeof save === 'function') save(); } catch (e) {} };   // G is a top-level let, not on window
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { flush(); if (window.UI && UI.speed) { UI.__resume = UI.speed; UI.speed = 0; } }
    else if (window.UI && UI.__resume) { /* stay paused on return so nothing happens while you were away */ UI.__resume = 0; typeof rerender === 'function' && rerender(true); } });
  setInterval(() => { if (document.visibilityState === 'visible') flush(); }, 45000);

  /* --- haptics --- */
  const HP = NATIVE && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;
  const haptic = (kind = 'light') => {
    try {
      if (HP) { if (kind === 'success' || kind === 'warning' || kind === 'error') HP.notification({ type: kind.toUpperCase() }); else HP.impact({ style: kind.toUpperCase() }); return; }
      if (navigator.vibrate) navigator.vibrate(kind === 'success' ? [12, 40, 18] : kind === 'heavy' ? 25 : 8);
    } catch (e) {}
  };
  window.haptic = haptic;
  if (window.BUS) BUS.on(e => {
    if (e.type === 'celebrate') haptic('success');
    else if (e.type === 'ach') haptic(e.big ? 'success' : 'medium');
    else if (e.type === 'quest') haptic('success');
    else if (e.type === 'select' && e.id != null) haptic('light');
    else if (e.type === 'rentday' && e.rev > 0) haptic('light');
  });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.btn.pri,.bottomnav button'); if (b) haptic('light'); }, true);

  /* --- native status bar & splash (Capacitor) --- */
  if (NATIVE) { const P = window.Capacitor.Plugins; try { P.StatusBar && P.StatusBar.setStyle({ style: 'DARK' }); P.SplashScreen && setTimeout(() => P.SplashScreen.hide(), 250); } catch (e) {} }

  /* --- tiny DOM helpers (outside React so they never fight the app tree) --- */
  function el(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
  function banner(text, cta, fn) {
    const b = el(`<div class="iosbanner"><span>${text}</span><button>${cta}</button><button class="x" aria-label="Dismiss">✕</button></div>`);
    b.children[1].onclick = fn; b.children[2].onclick = () => b.remove(); document.body.appendChild(b);
  }

  /* --- save backup / restore (Files app or AirDrop via the share sheet) --- */
  const KEY = 'aree_save_v3';
  window.AREE_backup = async () => {
    flush(); const raw = localStorage.getItem(KEY); if (!raw) return alertish('No save yet — start a game first.');
    const yr = (typeof G !== 'undefined' && G && typeof curYear === 'function') ? '-' + curYear() : ''; const name = `real-estate-empire${yr}-saved-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([raw], name, { type: 'application/json' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Real Estate Empire save' }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  window.AREE_restore = () => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'application/json,.json';
    i.onchange = async () => { const f = i.files[0]; if (!f) return; const txt = await f.text();
      try { const o = JSON.parse(txt); if (!o || o.ver !== 3 || !Array.isArray(o.props)) throw 0; localStorage.setItem(KEY, txt); localStorage.setItem('aree_autocontinue', '1'); location.reload(); } catch (e) { alertish('That file isn\'t a valid save from this game.'); } };
    i.click();
  };
  function alertish(t) { banner(t, 'OK', () => document.querySelector('.iosbanner')?.remove()); }

  /* --- iOS "Add to Home Screen" coach sheet (Safari can't prompt install itself) --- */
  const SEEN = 'aree_ios_install_seen';
  function installSheet(force) {
    if (!IOS || STANDALONE) return; if (!force && localStorage.getItem(SEEN)) return;
    const share = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>`;
    const s = el(`<div class="iosheet-wrap"><div class="iosheet">
      <div class="grab"></div>
      <div class="row1"><img src="icons/apple-touch-icon.png" alt=""><div><b>Install Real Estate Empire</b><small>Full screen, offline, and your empire is saved on this iPhone.</small></div></div>
      <ol>
        <li>Tap <span class="chip">${share} Share</span> in Safari's toolbar</li>
        <li>Scroll and tap <span class="chip">＋ Add to Home Screen</span></li>
        <li>Tap <b>Add</b> — then launch it from your home screen</li>
      </ol>
      <div class="perks"><span>⚡ Instant launch</span><span>✈️ Plays offline</span><span>💾 Saves kept</span><span>📳 Haptics</span></div>
      <button class="btn pri wide">Got it</button>
      <div class="arrow">↓</div>
    </div></div>`);
    const close = () => { localStorage.setItem(SEEN, '1'); s.classList.add('out'); setTimeout(() => s.remove(), 220); };
    s.onclick = e => { if (e.target === s) close(); }; s.querySelector('.btn').onclick = close;
    document.body.appendChild(s);
  }
  window.AREE_install = () => installSheet(true);
  if (IOS && !STANDALONE) setTimeout(() => installSheet(false), 9000);

  /* --- phone settings sheet: backup / restore / install, reachable from a corner button --- */
  function settings() {
    const s = el(`<div class="iosheet-wrap"><div class="iosheet">
      <div class="grab"></div><b style="font-size:17px">Game & device</b>
      <div class="opts">
        <button data-a="backup">💾 Back up save <small>Share to Files, iCloud Drive or AirDrop</small></button>
        <button data-a="restore">📂 Restore a backup <small>Replaces the current game</small></button>
        ${IOS && !STANDALONE ? '<button data-a="install">📲 Install on iPhone <small>Home-screen app, full screen, offline</small></button>' : ''}
        <button data-a="tut">🎓 Replay the tutorial <small>The 5-minute walkthrough</small></button>
        <button data-a="bug">🐞 Report a bug <small>Opens GitHub Issues with your game details filled in</small></button>
        <button data-a="close">Close</button>
      </div></div></div>`);
    const close = () => { s.classList.add('out'); setTimeout(() => s.remove(), 220); };
    s.onclick = e => { if (e.target === s) return close(); const a = e.target.closest('button')?.dataset.a; if (!a) return;
      close(); if (a === 'backup') AREE_backup(); if (a === 'restore') AREE_restore(); if (a === 'install') installSheet(true); if (a === 'tut' && window.UI && UI.h.tutorial) UI.h.tutorial(); if (a === 'bug') window.open(AREE_bugUrl(), '_blank'); };
    document.body.appendChild(s);
  }
  window.AREE_settings = settings;
  const gear = el(`<button class="iosgear" aria-label="Game and device settings">⚙︎</button>`); gear.onclick = settings;
  const mountGear = () => document.body.appendChild(gear); document.readyState === 'loading' ? addEventListener('DOMContentLoaded', mountGear) : mountGear();

  /* --- block iOS double-tap zoom & pinch-zoom of the page (canvas handles its own pinch) --- */
  let lastTouch = 0;
  document.addEventListener('touchend', e => { const now = Date.now(); if (now - lastTouch < 320 && !e.target.closest('input,textarea,select')) e.preventDefault(); lastTouch = now; }, { passive: false });
  document.addEventListener('gesturestart', e => e.preventDefault());
})();

/* keep the phone drawer above the bottom tab bar: publish the tab bar's real height as --navh */
(function () {
  function sync() { const n = document.querySelector('.bottomnav'); const h = n && n.offsetParent !== null ? n.getBoundingClientRect().height : 0; document.documentElement.style.setProperty('--navh', Math.round(h) + 'px'); }
  window.addEventListener('resize', sync); setInterval(sync, 800); document.addEventListener('DOMContentLoaded', sync);
})();
