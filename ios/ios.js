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
  const device = isIPad ? 'iPad' : /iPhone|iPod/.test(ua) ? 'iPhone' : /Windows NT/.test(ua) ? 'PC' : 'device';
  // An Android phone opening the website: Settings offers the Android app (an APK, built from claude/android
  // and published as the android-latest release) with how to install it, as it shows iOS how to add the site
  const isAndroid = !isIOS && /Android/i.test(ua);
  const APK_URL = 'https://github.com/shra5789/Slokam-Player/releases/download/android-latest/SlokamPlayer-debug.apk';
  // A Windows PC opening the website: Settings offers the Windows app (the main branch's build, published as
  // the windows-latest release: an installer and a portable copy)
  const isWindows = !isIOS && !isAndroid && /Windows NT/.test(ua);
  const WIN_SETUP_URL = 'https://github.com/shra5789/Slokam-Player/releases/download/windows-latest/SlokamPlayer-setup.exe';
  const WIN_PORTABLE_URL = 'https://github.com/shra5789/Slokam-Player/releases/download/windows-latest/SlokamPlayer-portable.exe';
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
    // Which version of each recording the saved copy is (CONFIG.audioVersion: a fingerprint of the published
    // file). When a recording changes (re-trimmed, re-encoded), the copy saved from the old one no longer fits
    // the synced timings: it's removed, and the new one streams and is saved again. A copy saved before
    // versions were kept is taken to be the current one (those were checked sample-aligned).
    versions: {},
    loadVersions() { try { this.versions = JSON.parse(localStorage.getItem('slokamAudioVersions') || '{}'); } catch (e) { this.versions = {}; } },
    saveVersions() { try { localStorage.setItem('slokamAudioVersions', JSON.stringify(this.versions)); } catch (e) { /* kept for now */ } },
    async init() {
      if (!window.caches) return;
      try {
        const cache = await caches.open(AUDIO_CACHE);
        const keys = await cache.keys();
        const want = CONFIG.audioVersion || {};
        this.loadVersions();
        let stale = 0;
        for (const r of keys) {
          const name = nameOf(r.url), v = want[name];
          if (v && this.versions[name] && this.versions[name] !== v) { await cache.delete(r); delete this.versions[name]; stale++; continue; }
          if (v && !this.versions[name]) this.versions[name] = v;
          this.saved.add(name);
        }
        this.saveVersions();
        if (stale) {
          const c = navigator.serviceWorker && navigator.serviceWorker.controller;
          if (c) c.postMessage('audio-cleared');   // (sw.js may hold one in memory)
        }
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
          const v = (CONFIG.audioVersion || {})[name];
          if (v) { this.versions[name] = v; this.saveVersions(); }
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
      this.versions = {}; this.saveVersions();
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
      // reading mode: no recording, so nothing on the lock screen or in the Dynamic Island
      if (A.reading && A.reading()) {
        if (!this.shown.reading) {
          try { ms.metadata = null; ms.playbackState = 'none'; if (ms.setPositionState) ms.setPositionState(); } catch (e) { /* older iOS */ }
          this.shown = { reading: true };
        }
        return;
      }
      if (this.shown.reading) this.shown = {};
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
        if (est.quota) text += ` ${isAndroid ? 'Chrome' : isWindows ? 'This browser' : 'iOS'} lets this ${isAndroid || isWindows ? 'site' : 'app'} use up to ${(est.quota / 1073741824).toFixed(1)} GB.`;
      }
    } catch (e) { /* not offered */ }
    text += isAndroid
      ? ' The browser may clear what a website saves if the phone runs low on space; the Android app (above) keeps them until it’s uninstalled.'
      : isWindows
        ? ' The browser may clear what a website saves if the PC runs low on space, or when you clear its browsing data; the Windows app (above) keeps them in its own folder.'
      : standalone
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
    // (Reset all settings turns looping back on without a change event: the app's change notice covers it)
    if (app() && app().onChange) app().onChange(showLoop);
    // "Reset all settings…" opens its confirmation at the very bottom of Settings: bring all of it into view
    $('btnResetAll').addEventListener('click', () => setTimeout(() => {
      const box = $('resetConfirm');
      if (box && !box.classList.contains('hidden')) box.scrollIntoView({ block: 'end', behavior: 'smooth' });
    }, 0));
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
    if (isAndroid) {
      const how = document.createElement('div');
      how.className = 'ios-install and-install';
      how.innerHTML = '<b>Get the Android app</b>'
        + '<span>It plays on with the screen off, with controls on the lock screen, and keeps the recordings you save.</span>'
        + '<a class="pill-btn accent and-get" href="' + APK_URL + '">Download the app (APK, about 6 MB)</a>'
        + '<ol>'
        + '<li>Tap <b>Download</b>. If Chrome says the file may be harmful, tap <b>Download anyway</b>.</li>'
        + '<li>Open the downloaded file (from the notification, or <b>Files → Downloads</b>).</li>'
        + '<li>If Android asks, tap <b>Settings</b>, turn on <b>Allow from this source</b>, go back, and tap <b>Install</b>.</li>'
        + '<li>If Play Protect warns, tap <b>More details → Install anyway</b>.</li>'
        + '<li>Open <b>Slokam Player</b> from your apps.</li>'
        + '</ol>'
        + '<span class="and-note">To update later, uninstall the old app first, then install the new download.</span>';
      $('sheet').querySelector('.sheet-head').after(how);
    }
    if (isWindows) {
      const how = document.createElement('div');
      how.className = 'ios-install and-install win-install';
      how.innerHTML = '<b>Get the Windows app</b>'
        + '<span>A small window that floats above your other windows, with a full-screen view and the recordings kept on the PC, so it plays without internet.</span>'
        + '<a class="pill-btn accent and-get" href="' + WIN_SETUP_URL + '">Download for Windows (about 115 MB)</a>'
        + '<ol>'
        + '<li>Click <b>Download for Windows</b> and open <b>SlokamPlayer-setup.exe</b> when it has downloaded.</li>'
        + '<li>If Windows says <b>Windows protected your PC</b>, click <b>More info → Run anyway</b> (the app isn’t code-signed).</li>'
        + '<li>It installs and opens. After that, find <b>Slokam Player</b> in the Start menu.</li>'
        + '</ol>'
        + '<span class="and-note">Or the <a href="' + WIN_PORTABLE_URL + '">portable version</a> (about 105 MB), which runs without installing. '
        + 'If a download doesn’t start, try again in a few minutes: a new build is being published.</span>';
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
    keepSeekTipInside();
    newYear(whatsNew());
    installHint();
    wire();
  }

  // On the website in a phone's browser (not the Home Screen web app, and never in the Android app, which
  // doesn't load this file): a bouncing arrow under the ⚙ button, "Add to Home Screen!" on an iPhone or iPad
  // and "Install the App!" on Android, pointing at the install guide in Settings. It goes for good once ⚙
  // has been tapped.
  function installHint() {
    const KEY = 'slokamInstallHintSeen';
    let seen = false;
    try { seen = localStorage.getItem(KEY) === '1'; } catch (e) { /* storage blocked: show it */ }
    if (standalone || seen || !(isIOS || isAndroid || isWindows)) return;
    const gear = $('btnSettings');
    const hint = document.createElement('div');
    hint.className = 'install-hint';
    hint.setAttribute('role', 'note');
    hint.innerHTML = '<span class="install-hint-arrow" aria-hidden="true"></span><span class="install-hint-text"></span>';
    hint.querySelector('.install-hint-text').textContent = isAndroid ? 'Install the App!' : isWindows ? 'Install for Windows' : 'Add to Home Screen!';
    $('panel').appendChild(hint);
    // under the gear, its arrow on the gear's centre, the label kept inside the screen
    const place = () => {
      const g = gear.getBoundingClientRect(), p = $('panel').getBoundingClientRect();
      if (!g.width) { hint.style.visibility = 'hidden'; return; }
      hint.style.visibility = '';
      const cx = g.left + g.width / 2 - p.left, w = hint.offsetWidth;
      const left = Math.max(10, Math.min(p.width - w - 10, cx - w / 2));
      hint.style.left = left + 'px';
      hint.style.top = (g.bottom - p.top + 6) + 'px';
      hint.style.setProperty('--arrow-x', (cx - left) + 'px');
    };
    place();
    requestAnimationFrame(place);
    window.addEventListener('resize', place);
    window.addEventListener('orientationchange', () => setTimeout(place, 300));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    const done = () => {
      try { localStorage.setItem(KEY, '1'); } catch (e) { /* it just comes back next visit */ }
      hint.remove();
      window.removeEventListener('resize', place);
    };
    gear.addEventListener('click', done, { once: true });
  }

  // ---------- What's new (ios/whats-new.js) ----------
  // A card the first time the app opens after a new note, and from Settings → What's new any time. Someone
  // opening the app for the very first time isn't shown the history: their notes start from now.
  function whatsNew() {
    const notes = window.SLOKAM_WHATS_NEW || [];
    if (!notes.length) return;
    const KEY = 'slokamWhatsNewSeen', latest = notes[0].id;
    let seen = null, used = false;
    try { seen = localStorage.getItem(KEY); used = !!localStorage.getItem('mmk'); } catch (e) { /* storage blocked */ }
    const markSeen = () => { try { localStorage.setItem(KEY, latest); } catch (e) { /* shown again next time */ } };
    const card = document.createElement('section');
    card.id = 'iosWhatsNew'; card.className = 'whats-new hidden';
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'What’s new');
    $('panel').appendChild(card);
    const show = (list) => {
      card.innerHTML = '';
      const head = document.createElement('div'); head.className = 'whats-new-head';
      head.innerHTML = '<b>What’s new</b>';
      card.appendChild(head);
      const body = document.createElement('div'); body.className = 'whats-new-body';
      list.forEach((n) => {
        const d = document.createElement('div'); d.className = 'whats-new-date'; d.textContent = n.date || n.id;
        const ul = document.createElement('ul');
        n.items.forEach((t) => { const li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
        body.append(d, ul);
      });
      card.appendChild(body);
      const ok = document.createElement('button'); ok.className = 'pill-btn accent whats-new-ok'; ok.textContent = 'OK';
      ok.onclick = () => { card.classList.add('hidden'); markSeen(); };
      card.appendChild(ok);
      card.classList.remove('hidden');
    };
    // Settings → What's new: every note
    const btn = document.createElement('button');
    btn.id = 'iosWhatsNewBtn'; btn.className = 'pill-btn'; btn.textContent = 'What’s new';
    btn.onclick = () => { $('btnSheetClose').click(); show(notes); };
    const anchor = $('iosClear') || $('audioRow');
    if (anchor) anchor.after(btn);
    // the notes not seen yet (a first-time user: none, from now on)
    if (!used && !seen) { markSeen(); return; }
    const fresh = notes.filter((n) => !seen || n.id > seen);
    return fresh.length ? () => show(fresh) : null;
  }

  // ---------- Happy New Year ----------
  // On 1 January (the phone's own date), a greeting card the first time the app is opened or brought back that
  // day, once a year for everyone, first-time users included. Unseen What's new notes wait until it is closed.
  function newYear(thenWhatsNew) {
    const KEY = 'slokamNewYearSeen';
    const due = () => {
      const d = new Date();
      if (d.getMonth() !== 0 || d.getDate() !== 1) return 0;
      let seen = null;
      try { seen = localStorage.getItem(KEY); } catch (e) { /* storage blocked */ }
      return seen === String(d.getFullYear()) ? 0 : d.getFullYear();
    };
    let card = null;
    const show = (year, after) => {
      try { localStorage.setItem(KEY, String(year)); } catch (e) { /* might show again */ }
      if (!card) {
        card = document.createElement('section');
        card.id = 'iosNewYear'; card.className = 'whats-new new-year';
        card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'Happy New Year');
        $('panel').appendChild(card);
      }
      const sparks = Array.from({ length: 3 }, (_, i) => '<span class="ny-burst ny-b' + i + '">' + '<i></i>'.repeat(12) + '</span>').join('');
      card.innerHTML = '<div class="ny-sky" aria-hidden="true">' + sparks + '</div>'
        + '<div class="ny-year">' + year + '</div>'
        + '<div class="ny-title">Happy New Year!</div>'
        + '<p class="ny-text">Thank you for chanting along with Slokam Player. Wishing you a peaceful, joyful year ahead.</p>'
        + '<p class="ny-text ny-more">More is on the way this year — new texts and features are coming soon.</p>';
      const ok = document.createElement('button'); ok.className = 'pill-btn accent whats-new-ok'; ok.textContent = 'Thank you';
      ok.onclick = () => { card.classList.add('hidden'); if (after) setTimeout(after, 300); };
      card.appendChild(ok);
      card.classList.remove('hidden');
    };
    const year = due();
    if (year) setTimeout(() => show(year, thenWhatsNew), 600);
    else if (thenWhatsNew) setTimeout(thenWhatsNew, 600);
    // the app left open overnight and brought back on 1 January
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      const y = due();
      if (y) show(y, null);
    });
  }

  // The verse bubble over the seek dot (src/app.js) is centred on the dot: near either end of the bar a long
  // name would run off the screen, or under the notch in landscape. Nudge it back inside the safe edges.
  function keepSeekTipInside() {
    const tip = $('seekTip');
    if (!tip) return;
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding-left:var(--ios-left);padding-right:var(--ios-right)';
    document.body.appendChild(probe);
    let last = '';
    const fit = () => {
      if (tip.classList.contains('hidden')) { last = ''; return; }
      const key = tip.style.left + '|' + tip.textContent + '|' + window.innerWidth;
      if (key === last) return;
      last = key;
      tip.style.marginLeft = '0px';
      const cs = getComputedStyle(probe), r = tip.getBoundingClientRect();
      const lo = parseFloat(cs.paddingLeft) + 8, hi = window.innerWidth - parseFloat(cs.paddingRight) - 8;
      const dx = r.left < lo ? lo - r.left : r.right > hi ? hi - r.right : 0;
      tip.style.marginLeft = Math.round(dx) + 'px';
      tip.style.setProperty('--ios-tip-arrow', Math.round(-dx) + 'px');
    };
    new MutationObserver(fit).observe(tip, { attributes: true, attributeFilter: ['style', 'class'], childList: true, characterData: true, subtree: true });
    window.addEventListener('resize', () => { last = ''; fit(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setUp); else setUp();
})();
