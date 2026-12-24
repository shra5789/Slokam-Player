/* Slokam Player — iPhone / iPad layer (a web app added to the Home Screen from Safari).
 *
 * Loaded before the shared src/app.js on the page ios/build.js makes from src/index.html. It
 *  - stands in for the Electron bridge (window.widget): settings in the page's localStorage, always the
 *    full-screen lyrics view (no window buttons, no minimized pill, no Quit: iOS closes apps itself);
 *  - plays only, with the owner's synced timings (src/synced.js, SLOKAM_SYNCED_WINS), like the TVs and the
 *    Android app: every sync and timing control is hidden;
 *  - works with iOS's audio rules: a page may start audio only from an element that was played during a
 *    tap, and iOS doesn't even load a recording before that. The shared players get their <audio>
 *    elements from here (SLOKAM_AUDIO_ELEMENT), the same ones every time, and the first tap anywhere
 *    unlocks them; after that ⏭, the next slokam when one ends and the lock-screen buttons all work;
 *  - gets the recordings: they aren't part of the web app (see SLOKAM_AUDIO_REMOTE in src/library.js).
 *    A recording that has played is saved on the device (the Cache API; sw.js serves it back, offline),
 *    and Settings has "Download all for offline", with how much is saved and how much room it takes;
 *  - sets up the Media Session (title, artwork, play / pause, previous / next) for the lock screen,
 *    Control Centre and headphones, and keeps the screen on while a slokam plays (Screen Wake Lock);
 *  - registers the service worker (sw.js) that keeps the app itself on the device, so it opens offline.
 */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const app = () => window.SlokamApp;   // set by app.js
  const noop = () => {};
  const CONFIG = window.SLOKAM_IOS || {};   // ios/config.js, written by ios/build.js: recording sizes

  // ---------- the owner's choices for this front end ----------
  // Play only, always with the owner's synced timings (app.js keeps this device's own offset, which is
  // hidden here and stays 0).
  window.SLOKAM_SYNCED_WINS = true;
  // Recordings not saved on the device stream from GitHub (SLOKAM_AUDIO_URL below picks per recording).
  window.SLOKAM_AUDIO_STREAM = true;

  const ua = navigator.userAgent;
  const isIPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const isIOS = isIPad || /iPhone|iPod/.test(ua);
  const device = isIPad ? 'iPad' : /iPhone|iPod/.test(ua) ? 'iPhone' : 'device';
  const standalone = navigator.standalone === true
    || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  document.documentElement.classList.toggle('ios-standalone', standalone);

  // ---------- the app itself, kept on the device ----------
  const swReady = ('serviceWorker' in navigator && window.isSecureContext)
    ? navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).catch(() => null)
    : Promise.resolve(null);

  // ---------- <audio> elements that a tap has unlocked ----------
  const pool = [];
  function element(k) {
    while (pool.length <= k) {
      const a = new Audio();
      a.setAttribute('playsinline', '');
      a.setAttribute('webkit-playsinline', '');
      pool.push(a);
    }
    return pool[k];
  }
  element(1);   // two: aṅgaṇ ñālam and the like play the Periya Tirumoḻi taniyans first, from a second element
  window.SLOKAM_AUDIO_ELEMENT = element;
  // a moment of silence (a tiny WAV), to play on an element that has no recording yet
  const SILENCE = (function () {
    const n = 800, b = new Uint8Array(44 + n), v = new DataView(b.buffer);
    const s = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
    s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true);
    v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true);
    b.fill(128, 44);
    let bin = ''; b.forEach((x) => { bin += String.fromCharCode(x); });
    return 'data:audio/wav;base64,' + btoa(bin);
  })();
  let unlocked = false;
  function unlock(e) {
    if (unlocked) return;
    unlocked = true;
    window.removeEventListener('touchend', unlock, true);
    window.removeEventListener('click', unlock, true);
    // recordings keep playing with the ring / silent switch on, and mix like a music app's
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (err) { /* older iOS */ }
    const onPlay = !!(e && e.target && e.target.closest && e.target.closest('#btnPlay'));
    pool.forEach((a, k) => {
      if (!a.getAttribute('src')) {
        // nothing loaded: play the silence, then let it go again
        a.src = SILENCE;
        const p = a.play();
        const done = () => { if (a.src === SILENCE) { a.pause(); a.removeAttribute('src'); a.load(); } };
        if (p && p.then) p.then(done, done); else done();
      } else if (a.readyState < 1) {
        // a recording waiting for this tap (iOS hadn't loaded it). Tapping ▶ plays it — app.js can't yet,
        // as it waits for the recording to load; any other tap only unlocks it, and it loads now.
        const p = a.play();
        if (!(onPlay && k === 0)) a.pause();
        if (p && p.catch) p.catch(noop);
      }
      // an element that already loaded wasn't held back (not iOS): nothing to do
    });
  }
  window.addEventListener('touchend', unlock, true);
  window.addEventListener('click', unlock, true);

  // ---------- recordings saved on the device ----------
  const AUDIO_CACHE = 'slokam-audio-v2';   // the same name as in sw.js
  // The constant-bitrate copies published beside the app (ios/build.js --audio: Safari seeks in them
  // exactly, unlike the variable-bitrate originals), or else the originals on GitHub.
  const LOCAL = !!CONFIG.audioBase;
  const REMOTE = LOCAL ? new URL(CONFIG.audioBase, location.href).href : window.SLOKAM_AUDIO_REMOTE;
  const keyOf = (name) => new URL('audio/' + encodeURIComponent(name), location.href).href;
  const nameOf = (url) => decodeURIComponent(new URL(url).pathname.split('/').pop());
  const MB = (bytes) => Math.round(bytes / 1048576);
  const audio = {
    saved: new Set(),
    pending: new Map(),
    progress: [],
    queue: Promise.resolve(),
    async init() {
      if (!window.caches) return;
      try {
        const keys = await (await caches.open(AUDIO_CACHE)).keys();
        keys.forEach((r) => this.saved.add(nameOf(r.url)));
      } catch (err) { /* storage blocked (a private tab): nothing saved */ }
    },
    // the address a recording plays from: beside the app (sw.js answers from the saved copy when there is
    // one), or GitHub
    url(name) {
      if (this.saved.has(name) && navigator.serviceWorker && navigator.serviceWorker.controller) return 'audio/' + encodeURIComponent(name) + '?saved';
      return REMOTE + encodeURIComponent(name);
    },
    // one download at a time; a copy goes in the cache only once all of it has arrived
    download(name) {
      if (!window.caches || this.saved.has(name)) return Promise.resolve(true);
      if (this.pending.has(name)) return this.pending.get(name);
      const p = this.queue.then(async () => {
        if (this.saved.has(name)) return true;
        try {
          const res = await fetch(REMOTE + encodeURIComponent(name), { mode: 'cors', cache: 'no-store' });
          if (!res.ok) return false;
          await (await caches.open(AUDIO_CACHE)).put(keyOf(name), res);
          this.saved.add(name);
          return true;
        } catch (err) { return false; }   // offline, or out of room
      });
      this.queue = p.then(noop, noop);
      this.pending.set(name, p);
      p.then(() => this.pending.delete(name));
      return p;
    },
    async clear() {
      try { await caches.delete(AUDIO_CACHE); } catch (err) { /* nothing there */ }
      this.saved.clear();
      const c = navigator.serviceWorker && navigator.serviceWorker.controller;
      if (c) c.postMessage('audio-cleared');
    },
    sizeOf: (names) => names.reduce((t, n) => t + ((CONFIG.audioBytes || {})[n] || 0), 0),
    // what Settings asks for (the same calls as the Windows app's window.widget.audio)
    api() {
      return {
        where: `on this ${device}`,
        status: (names) => Promise.resolve({ saved: names.filter((n) => this.saved.has(n)).length, total: names.length }),
        downloadAll: async (names) => {
          try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (err) { /* not offered */ }
          let failed = 0;
          const tell = () => {
            const done = names.filter((n) => this.saved.has(n));
            this.progress.forEach((fn) => fn({ saved: done.length, total: names.length }));
            const all = this.sizeOf(names);
            if (all) storageNote(`${MB(this.sizeOf(done))} of ${MB(all)} MB downloaded. Keep the app open until it finishes.`);
          };
          tell();
          for (const n of names) { if (!(await this.download(n))) failed++; tell(); }
          setTimeout(updateStorage, 300);
          return { failed };
        },
        onProgress: (fn) => { this.progress.push(fn); },
      };
    },
  };
  window.SLOKAM_AUDIO_URL = (name) => audio.url(name);
  const ready = Promise.all([audio.init(), Promise.race([swReady, new Promise((r) => setTimeout(r, 1500))])]);

  // a recording is saved once it has played (not merely been opened)
  function filesOf(id) {
    for (const cat of window.SLOKAM_LIBRARY || []) {
      for (const it of cat.items) {
        if ((it.text || `n${it.n}`) === id) return [].concat(it.audio || []).filter((u) => /^audio\//.test(u)).map((u) => u.slice(6));
      }
    }
    return [];
  }

  // ---------- the bridge app.js would get from Electron ----------
  function loadSettings() { try { return JSON.parse(localStorage.getItem('mmk') || '{}'); } catch (e) { return {}; } }
  window.widget = {
    // (after the list of saved recordings is read, so the first slokam plays its saved copy)
    getSettings: () => ready.then(() => loadSettings(), () => loadSettings()),
    setSettings: (patch) => {
      try { localStorage.setItem('mmk', JSON.stringify(Object.assign(loadSettings(), patch))); }
      catch (e) { /* storage full or blocked: settings last until the app closes */ }
    },
    setCompact: noop, hide: noop,
    quit: () => { const A = app(); if (A) A.pause(); },   // (hidden: an iOS app is closed by swiping it away)
    setFullscreen: noop,                                   // always the full-screen lyrics view
    onFullscreenChanged: (fn) => fn(true),
    onCompactChanged: noop, onCommand: noop,
    // no ytPage: every recording is an MP3
  };
  if (window.caches) window.widget.audio = audio.api();

  // ---------- lock screen, Control Centre and headphone controls ----------
  const ms = navigator.mediaSession || null;
  const artwork = ['icon-96.png|96x96', 'icon-128.png|128x128', 'apple-touch-icon.png|180x180', 'icon-192.png|192x192',
    'icon-256.png|256x256', 'icon-384.png|384x384', 'icon-512.png|512x512'].map((s) => {
    const [f, sizes] = s.split('|');
    return { src: new URL('ios/icons/' + f, location.href).href, sizes, type: 'image/png' };
  });
  const session = {
    shown: {},
    update(forcePosition) {
      const A = app(), now = A && A.now && A.now();
      if (!ms || !now) return;
      const s = this.shown;
      if (s.id !== now.id || s.name !== now.name) {
        s.id = now.id; s.name = now.name;
        try { ms.metadata = new MediaMetadata({ title: now.name, artist: 'Slokam Player', album: now.category || '', artwork }); } catch (e) { /* no MediaMetadata */ }
        forcePosition = true;
      }
      if (s.playing !== now.playing && !(now.duration <= 1 && !now.playing)) {
        s.playing = now.playing;
        ms.playbackState = now.playing ? 'playing' : 'paused';
        forcePosition = true;
      }
      const dur = now.duration;
      if (!(dur > 1) || !ms.setPositionState) return;
      const expected = s.pos == null ? null : s.pos + (s.playing ? (Date.now() - s.posAt) / 1000 : 0);
      if (forcePosition || expected == null || Math.abs(expected - now.time) > 1.5 || Math.abs((s.dur || 0) - dur) > 0.5) {
        s.pos = Math.min(Math.max(0, now.time), dur); s.posAt = Date.now(); s.dur = dur;
        try { ms.setPositionState({ duration: dur, position: s.pos, playbackRate: 1 }); } catch (e) { /* out of range */ }
      }
    },
  };
  function handler(action, fn) {
    if (!ms) return;
    try { ms.setActionHandler(action, fn && ((d) => { fn(d || {}); setTimeout(() => session.update(true), 150); })); }
    catch (e) { /* not offered here */ }
  }

  // ---------- keep the screen on while a slokam plays (the lyrics are for reading along) ----------
  let wakeLock = null;
  async function keepAwake(on) {
    if (!('wakeLock' in navigator)) return;
    try {
      if (on && !wakeLock && document.visibilityState === 'visible') {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (e) { wakeLock = null; /* refused (Low Power Mode) */ }
  }

  // The lock screen, Control Centre and Dynamic Island buttons: ⏮ ▶ ⏭, as in the app. No ±10 s buttons: iOS
  // shows either those or ⏮ ⏭, not both (the scrubber still seeks, through seekto).
  function registerButtons() {
    const A = app();
    handler('play', () => A.play());
    handler('pause', () => A.pause());
    handler('previoustrack', () => A.prevTrack());
    handler('nexttrack', () => A.nextTrack());
    handler('seekto', (d) => { if (d.seekTime != null) A.seekTo(d.seekTime); });
    handler('seekbackward', null); handler('seekforward', null);
  }

  function wire() {
    const A = app();
    if (!A || !A.onChange) return;
    // iOS takes up a page's buttons for its Now Playing controls only once audio is playing: buttons set
    // before that leave its default ±10 s ones. So they're set again whenever playback starts or the work
    // changes.
    let lastPlaying = false, lastId = null;
    A.onChange(() => {
      const now = A.now();
      session.update();
      keepAwake(!!(now && now.playing));
      if (now && now.playing) {
        filesOf(now.id).forEach((n) => audio.download(n));
        if (!lastPlaying || now.id !== lastId) {
          registerButtons();
          setTimeout(registerButtons, 600);
        }
      }
      lastPlaying = !!(now && now.playing); lastId = now && now.id;
    });
    // the position drifts from what the lock screen shows after a seek or a tapped line: check now and then
    setInterval(() => session.update(), 1000);
    document.addEventListener('visibilitychange', () => {
      const now = A.now();
      if (document.visibilityState === 'visible') keepAwake(!!(now && now.playing));
      else if (now && now.playing) registerButtons();   // leaving the app: make sure iOS has them
    });
    registerButtons();
  }


  // ---------- Settings: how much room the recordings take ----------
  function storageNote(text) { const el = $('iosStorage'); if (el) el.textContent = text; }
  async function updateStorage() {
    const names = Object.keys(CONFIG.audioBytes || {});
    const all = audio.sizeOf(names), have = audio.sizeOf(names.filter((n) => audio.saved.has(n)));
    let text = all ? `All ${names.length} recordings take about ${MB(all)} MB; ${MB(have)} MB are saved now.` : '';
    try {
      if (navigator.storage && navigator.storage.estimate) {
        const est = await navigator.storage.estimate();
        if (est.quota) text += ` iOS lets this app use up to ${(est.quota / 1073741824).toFixed(1)} GB.`;
      }
    } catch (e) { /* not offered */ }
    text += standalone
      ? ' iOS keeps them while the app is on your Home Screen, but may clear them if the device runs very low on storage.'
      : ' Add the app to your Home Screen first: iOS clears what a website saves after a few weeks unused, but keeps a Home Screen app’s.';
    storageNote(text);
    const clear = $('iosClear');
    if (clear) clear.classList.toggle('ios-hidden', !audio.saved.size);
  }

  // ---------- the page ----------
  function setUp() {
    // the seek line on a row of its own above the buttons
    const controls = document.querySelector('.controls');
    const row = document.createElement('div');
    row.className = 'ios-seekrow';
    ['time', 'progress', 'duration'].forEach((id) => row.appendChild($(id)));
    controls.parentNode.insertBefore(row, controls);
    // shuffle on the left of ⏮ ▶ ⏭, and a repeat button (the "Loop the recitation" setting) on the right
    controls.insertBefore($('btnShuffle'), controls.firstChild);
    const loopBtn = document.createElement('button');
    loopBtn.id = 'iosLoop'; loopBtn.className = 'icon'; loopBtn.textContent = '↻';
    const showLoop = () => {
      const on = loadSettings().loop !== false;
      loopBtn.classList.toggle('on', on);
      loopBtn.title = on ? 'Repeat: on (this slokam plays again)' : 'Repeat: off (the next slokam plays)';
      loopBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    };
    loopBtn.onclick = () => {
      const box = $('optLoop');
      box.checked = loadSettings().loop === false;
      box.dispatchEvent(new Event('change'));
      showLoop();
      const t = $('toast');
      t.textContent = box.checked ? 'Repeat on: this slokam plays again when it ends.' : 'Repeat off: the next slokam plays when this one ends.';
      t.classList.remove('hidden'); clearTimeout(loopBtn._t); loopBtn._t = setTimeout(() => t.classList.add('hidden'), 2500);
    };
    $('optLoop').addEventListener('change', () => setTimeout(showLoop, 0));
    controls.appendChild(loopBtn);
    showLoop();
    $('btnPlay').setAttribute('aria-label', 'Play or pause');
    $('btnPrev').setAttribute('aria-label', 'Previous'); $('btnNext').setAttribute('aria-label', 'Next');
    $('btnLibrary').setAttribute('aria-label', 'Library'); $('btnSettings').setAttribute('aria-label', 'Settings');

    // what isn't for a phone: the window buttons, the minimized pill, transparency, Quit — and, as the
    // app only plays, every sync and timing control
    const hide = (el) => { if (el) el.classList.add('ios-hidden'); };
    ['btnFull', 'btnMin', 'btnClose', 'btnQuit', 'syncBanner', 'btnResume', 'btnSync', 'btnReset', 'timingNote'].forEach((id) => hide($(id)));
    hide(document.querySelector('.pill'));
    hide($('optOpacity').closest('label'));
    hide($('offMinus').closest('label'));   // timing offset
    // no sync messages either (a toast could still mention syncing)
    const toastEl = $('toast');
    new MutationObserver(() => {
      // (only when it's showing: adding the class again is itself a change, and would loop forever)
      if (!toastEl.classList.contains('hidden') && /sync|timings|press R/i.test(toastEl.textContent)) toastEl.classList.add('hidden');
    }).observe(toastEl, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    // a keyboard on an iPad: R would resume a sync in app.js
    window.addEventListener('keydown', (e) => { if (e.code === 'KeyR') e.stopImmediatePropagation(); }, true);

    // Settings: storage, removing the saved recordings, and how to install
    const audioRow = $('audioRow');
    const note = document.createElement('p');
    note.id = 'iosStorage'; note.className = 'note';
    const clear = document.createElement('button');
    clear.id = 'iosClear'; clear.className = 'pill-btn ios-hidden'; clear.textContent = 'Remove saved recordings';
    clear.onclick = async () => {
      if (!confirm('Remove every recording saved on this ' + device + '? They’ll stream again (and be saved again) when they play.')) return;
      await audio.clear();
      $('audioState').textContent = `None of the recordings are on this ${device}; they stream the first time they play.`;
      $('btnDownloadAll').classList.remove('hidden');
      updateStorage();
    };
    audioRow.after(note);
    note.after(clear);
    $('btnDownloadAll').title = `Save every recording on this ${device}, so all of them play without internet`;
    $('btnSettings').addEventListener('click', () => setTimeout(updateStorage, 0));
    if (isIOS && !standalone) {
      const how = document.createElement('div');
      how.className = 'ios-install';
      how.innerHTML = '<b>Install</b><span>In Safari, tap <span class="ios-share" aria-label="Share"></span> Share, then <b>Add to Home Screen</b>. '
        + 'It then opens full screen, like an app, and keeps the recordings you save.</span>';
      $('sheet').querySelector('.sheet-head').after(how);
    }
    // the Library's search: keep it above the keyboard, and let a finger scrolling the results put the
    // keyboard away
    const vv = window.visualViewport;
    if (vv) {
      const fitKeyboard = () => {
        const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
        const open = kb > 80 && document.activeElement === $('libSearch');
        document.documentElement.style.setProperty('--ios-kb', open ? kb + 'px' : '0px');
        document.body.classList.toggle('ios-kb-open', open);
        if (vv.offsetTop && open) window.scrollTo(0, 0);   // iOS can push the page up under the status bar
      };
      vv.addEventListener('resize', fitKeyboard);
      vv.addEventListener('scroll', fitKeyboard);
      $('libSearch').addEventListener('focus', () => setTimeout(fitKeyboard, 350));
      $('libSearch').addEventListener('blur', () => setTimeout(fitKeyboard, 50));
    }
    $('libSearch').setAttribute('enterkeyhint', 'search');
    $('libList').addEventListener('touchmove', () => { if (document.activeElement === $('libSearch')) $('libSearch').blur(); }, { passive: true });
    setUpViewer();
    wire();
  }

  // ---------- the ⓘ card's pictures, full screen: pinch or double-tap to zoom, drag to look around ----------
  function setUpViewer() {
    let viewer = null;
    // a larger Wikimedia Commons thumbnail than the card's (…/500px-name.jpg → …/1280px-name.jpg)
    const larger = (src) => (/upload\.wikimedia\.org\/.+\/thumb\//.test(src) ? src.replace(/\/\d+px-([^/]+)$/, '/1280px-$1') : src);
    function close() {
      if (!viewer) return;
      viewer.remove(); viewer = null;
      document.removeEventListener('keydown', onKey, true);
    }
    function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); } }
    function open(img) {
      close();
      viewer = document.createElement('div');
      viewer.className = 'ios-viewer';
      viewer.setAttribute('role', 'dialog'); viewer.setAttribute('aria-label', 'Picture');
      const stage = document.createElement('div'); stage.className = 'ios-viewer-stage';
      const big = document.createElement('img'); big.alt = img.alt || '';
      big.src = img.currentSrc || img.src;                       // what's already loaded, at once
      const hi = larger(img.src);
      if (hi !== big.src) { const pre = new Image(); pre.onload = () => { if (big.isConnected) big.src = hi; }; pre.src = hi; }
      const hint = document.createElement('div'); hint.className = 'ios-viewer-hint'; hint.textContent = 'Pinch or double-tap to zoom';
      stage.append(big, hint);
      const x = document.createElement('button'); x.className = 'ios-viewer-close'; x.textContent = '×'; x.setAttribute('aria-label', 'Close');
      x.onclick = close;
      const cap = document.createElement('div'); cap.className = 'ios-viewer-cap';
      const fc = img.closest('figure') && img.closest('figure').querySelector('figcaption');
      if (fc) cap.innerHTML = fc.innerHTML; else cap.hidden = true;
      viewer.append(x, stage, cap);
      $('panel').appendChild(viewer);
      document.addEventListener('keydown', onKey, true);
      setTimeout(() => { hint.style.opacity = '0'; }, 2200);
      gestures(stage, big);
    }
    function gestures(stage, img) {
      let s = 1, tx = 0, ty = 0;
      const pts = new Map();
      let start = null, lastTap = null, moved = false;
      const W = () => stage.clientWidth, H = () => stage.clientHeight;
      // keep the picture itself (not its letterboxed box) in view: centred along a side where it's smaller
      // than the screen, and never dragged past its own edges where it's bigger
      const clamp = () => {
        s = Math.min(6, Math.max(1, s));
        if (s === 1) { tx = 0; ty = 0; return; }
        const bw = W(), bh = H(), r = (img.naturalWidth || bw) / (img.naturalHeight || bh);
        const w = Math.min(bw, bh * r), h = w / r, ox = (bw - w) / 2, oy = (bh - h) / 2;
        const fit = (t, o, len, box) => (len * s <= box ? (box - len * s) / 2 - o * s : Math.min(-o * s, Math.max(box - (o + len) * s, t)));
        tx = fit(tx, ox, w, bw);
        ty = fit(ty, oy, h, bh);
      };
      const apply = (anim) => {
        img.classList.toggle('ios-anim', !!anim);
        img.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
      };
      const local = (e) => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      const zoomAt = (ns, p) => { tx = p.x - (p.x - tx) * (ns / s); ty = p.y - (p.y - ty) * (ns / s); s = ns; };
      function begin() {
        const ps = [...pts.values()];
        if (ps.length >= 2) {
          const [a, b] = ps;
          start = { s, tx, ty, d: Math.hypot(a.x - b.x, a.y - b.y) || 1, m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
        } else if (ps.length === 1) start = { s, tx, ty, p: ps[0] };
        else start = null;
      }
      stage.addEventListener('pointerdown', (e) => {
        try { stage.setPointerCapture(e.pointerId); } catch (err) { /* a pointer the page made up */ }
        pts.set(e.pointerId, local(e));
        if (pts.size === 1) moved = false;
        begin();
      });
      stage.addEventListener('pointermove', (e) => {
        if (!pts.has(e.pointerId) || !start) return;
        pts.set(e.pointerId, local(e));
        const ps = [...pts.values()];
        if (ps.length >= 2 && start.d) {
          const [a, b] = ps;
          const d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          const ns = Math.min(6, Math.max(1, start.s * d / start.d));
          tx = m.x - (start.m.x - start.tx) * (ns / start.s);
          ty = m.y - (start.m.y - start.ty) * (ns / start.s);
          s = ns; moved = true;
          clamp(); apply(false);
        } else if (ps.length === 1 && start.p) {
          const dx = ps[0].x - start.p.x, dy = ps[0].y - start.p.y;
          if (Math.abs(dx) + Math.abs(dy) > 8) moved = true;
          if (s > 1) { tx = start.tx + dx; ty = start.ty + dy; clamp(); apply(false); }
        }
      });
      const end = (e) => {
        if (!pts.has(e.pointerId)) return;
        const p = pts.get(e.pointerId);
        pts.delete(e.pointerId);
        if (pts.size === 0 && !moved && e.type === 'pointerup') {
          // a double tap zooms in on that spot, or back out
          const now = Date.now();
          if (lastTap && now - lastTap.t < 320 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 40) {
            if (s > 1) { s = 1; tx = 0; ty = 0; } else zoomAt(2.5, p);
            clamp(); apply(true); lastTap = null;
          } else lastTap = { t: now, x: p.x, y: p.y };
        }
        begin();
      };
      stage.addEventListener('pointerup', end);
      stage.addEventListener('pointercancel', end);
      // a trackpad or mouse wheel on an iPad
      stage.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(Math.min(6, Math.max(1, s * Math.exp(-e.deltaY / 300))), local(e)); clamp(); apply(false); }, { passive: false });
      // Safari's own pinch gesture events: keep them from zooming the page
      ['gesturestart', 'gesturechange', 'gestureend'].forEach((t) => stage.addEventListener(t, (e) => e.preventDefault()));
      apply(false);
    }
    $('infoBody').addEventListener('click', (e) => {
      const img = e.target.closest && e.target.closest('.info-fig img');
      if (img && img.naturalWidth) open(img);
    });
    // the card closing (a new work, the Library) takes the viewer with it
    new MutationObserver(() => { if ($('infoCard').classList.contains('hidden')) close(); })
      .observe($('infoCard'), { attributes: true, attributeFilter: ['class'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setUp); else setUp();
})();
