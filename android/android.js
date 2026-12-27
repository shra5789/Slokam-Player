/* Slokam Player — Android layer (Capacitor).
 *
 * Loaded before the shared src/app.js on the phone page that android/build.js makes from src/index.html. It
 *  - stands in for the Electron bridge (window.widget): settings in the WebView's localStorage, always the
 *    full-screen lyrics view, "Exit" closes the app;
 *  - keeps playing with the screen off or the app in the background, with lock-screen, notification,
 *    headset and Bluetooth controls: the media session from @capgo/capacitor-media-session (a foreground
 *    "media playback" service on Android). The recordings themselves still play in the page (player.js);
 *  - makes Android's Back button close the Library or Settings, and otherwise send the app to the
 *    background (still playing) rather than closing it;
 *  - lays the page out for a phone: the seek line on a row of its own, big touch targets (android.css);
 *  - gets the recordings: they aren't in the APK (see SLOKAM_AUDIO_REMOTE in src/library.js). One plays
 *    from the copy saved on the phone if there is one; otherwise it streams from GitHub while a copy is
 *    saved in the background (@capacitor/filesystem, in the app's own storage), so it plays offline the
 *    next time. Settings shows how many are saved, with "Download all for offline". An APK built with
 *    `node android/build.js --apk --bundle-audio` carries them all instead (android/config.js says so).
 *
 * Opened in a plain browser (for testing) it uses the browser's own Media Session API instead.
 */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const app = () => window.SlokamApp;   // set by app.js
  const noop = () => {};

  // The phone never syncs timings (the owner's decision): like the TV it only plays, with each text's
  // estimated timings. Every sync and timing control is hidden, and the sync key (R) does nothing.

  const Cap = window.Capacitor;
  const native = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
  const plugin = (name) => (native && Cap.registerPlugin ? Cap.registerPlugin(name) : null);
  const App = plugin('App');
  const NativeSession = plugin('MediaSession');
  const Filesystem = plugin('Filesystem');
  const CONFIG = window.SLOKAM_ANDROID || {};   // android/config.js, written by android/build.js

  // ---------- the recordings: saved on the phone, or streamed while a copy is saved ----------
  // Saved copies live in a folder named after the commit SLOKAM_AUDIO_REMOTE points at (DATA/audio-6e20500/),
  // so when the recordings change (it moves to a new commit) the old copies are dropped, not played.
  const commitOf = (url) => ((/\/([0-9a-f]{7})[0-9a-f]*\/src\/audio\/?$/.exec(url || '') || [])[1]);
  const DIR = 'audio-' + (commitOf(window.SLOKAM_AUDIO_REMOTE) || 'v1');
  const audio = {
    saved: new Set(),     // file names with a finished copy in the app's storage (DATA/<DIR>/)
    base: null,           // that folder, as an address the page can load
    pending: new Map(),   // name → Promise of a download under way
    progress: [],
    async init() {
      if (!Filesystem) return;
      // copies of older recordings (an earlier folder, or the first versions' plain "audio")
      try {
        const top = await Filesystem.readdir({ path: '', directory: 'DATA' });
        for (const f of top.files) {
          if (f.type === 'directory' && /^audio(-[0-9a-z]+)?$/.test(f.name) && f.name !== DIR) {
            try { await Filesystem.rmdir({ path: f.name, directory: 'DATA', recursive: true }); } catch (e) { /* try again next time */ }
          }
        }
      } catch (e) { /* nothing saved yet */ }
      try {
        const d = await Filesystem.getUri({ path: DIR, directory: 'DATA' });
        this.base = Cap.convertFileSrc(d.uri);
        const r = await Filesystem.readdir({ path: DIR, directory: 'DATA' });
        r.files.forEach((f) => { if (/\.mp3$/.test(f.name)) this.saved.add(f.name); });
      } catch (e) { /* no folder yet: nothing saved */ }
    },
    url(name) {
      if (this.saved.has(name) && this.base) return `${this.base}/${encodeURIComponent(name)}`;
      this.download(name);   // keep a copy for next time
      return window.SLOKAM_AUDIO_REMOTE + name;
    },
    // one download at a time, into a .part file that's renamed when it's complete
    queue: Promise.resolve(),
    download(name) {
      if (!Filesystem || this.saved.has(name)) return Promise.resolve(true);
      if (this.pending.has(name)) return this.pending.get(name);
      const part = `${DIR}/${name}.part`;
      const p = this.queue.then(async () => {
        if (this.saved.has(name)) return true;
        try {
          await Filesystem.downloadFile({ url: window.SLOKAM_AUDIO_REMOTE + name, path: part, directory: 'DATA', recursive: true });
          await Filesystem.rename({ from: part, to: `${DIR}/${name}`, directory: 'DATA' });
          this.saved.add(name);
          return true;
        } catch (e) {
          try { await Filesystem.deleteFile({ path: part, directory: 'DATA' }); } catch (e2) { /* nothing written */ }
          return false;
        }
      });
      this.queue = p.then(noop, noop);
      this.pending.set(name, p);
      p.then(() => this.pending.delete(name));
      return p;
    },
    // what Settings asks for (the same calls as the Windows app's window.widget.audio)
    api() {
      return {
        where: 'on this phone',
        status: (names) => Promise.resolve({ saved: names.filter((n) => this.saved.has(n)).length, total: names.length }),
        downloadAll: async (names) => {
          let failed = 0;
          const tell = () => this.progress.forEach((fn) => fn({ saved: names.filter((n) => this.saved.has(n)).length, total: names.length }));
          tell();
          for (const n of names) { if (!(await this.download(n))) failed++; tell(); }
          return { failed };
        },
        onProgress: (fn) => { this.progress.push(fn); },
      };
    },
  };
  const bundled = !!CONFIG.bundledAudio;
  if (!bundled && window.SLOKAM_AUDIO_REMOTE) {
    // on a phone: the saved copy or GitHub; in a browser (testing): straight from GitHub
    window.SLOKAM_AUDIO_URL = Filesystem ? (name) => audio.url(name) : (name) => window.SLOKAM_AUDIO_REMOTE + name;
  }
  const ready = !bundled && Filesystem ? audio.init() : Promise.resolve();

  // ---------- the bridge app.js would get from Electron ----------
  // The owner's synced timings (src/synced.js, loaded by the shared page): the phone never syncs, so
  // they always replace anything stored here (app.js keeps the phone's own offset)
  window.SLOKAM_SYNCED_WINS = true;
  function loadSettings() { try { return JSON.parse(localStorage.getItem('mmk') || '{}'); } catch (e) { return {}; } }
  window.widget = {
    // (after the list of saved recordings is read, so the first slokam plays its saved copy)
    getSettings: () => ready.then(() => loadSettings()),
    setSettings: (patch) => {
      try { localStorage.setItem('mmk', JSON.stringify(Object.assign(loadSettings(), patch))); }
      catch (e) { /* storage full or blocked: settings last until the app closes */ }
    },
    setCompact: noop,
    hide: () => { if (App) App.minimizeApp(); },
    quit: () => {
      const A = app();
      if (A) A.pause();
      session.end();
      if (App) App.exitApp(); else window.close();
    },
    setFullscreen: noop,                                   // always the full-screen lyrics view
    onFullscreenChanged: (fn) => fn(true),
    onCompactChanged: noop, onCommand: noop,
    // no ytPage: every recording is an MP3
  };
  if (!bundled && Filesystem) window.widget.audio = audio.api();

  // ---------- media session: lock screen, notification, headset and Bluetooth buttons ----------
  // The same calls go to the native plugin on a phone, or to navigator.mediaSession in a browser.
  const web = !native && navigator.mediaSession ? navigator.mediaSession : null;
  const ms = {
    metadata(m) {
      if (NativeSession) NativeSession.setMetadata(m).catch(noop);
      else if (web && window.MediaMetadata) web.metadata = new MediaMetadata(m);
    },
    state(s) {
      if (NativeSession) NativeSession.setPlaybackState({ playbackState: s }).catch(noop);
      else if (web) web.playbackState = s;
    },
    position(p) {
      if (NativeSession) NativeSession.setPositionState(p).catch(noop);
      else if (web && web.setPositionState) { try { web.setPositionState(p); } catch (e) { /* out of range */ } }
    },
    handler(action, fn) {
      const wrapped = (d) => { fn(d || {}); setTimeout(() => session.update(true), 150); };
      if (NativeSession) NativeSession.setActionHandler({ action }, wrapped).catch(noop);
      else if (web) { try { web.setActionHandler(action, wrapped); } catch (e) { /* not supported here */ } }
    },
  };

  // the lamp logo on the app's background, as the artwork the lock screen and notification show
  let artwork = null;
  function makeArtwork() {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = c.height = 512;
        const g = c.getContext('2d');
        g.fillStyle = 'rgb(14, 12, 18)'; g.fillRect(0, 0, 512, 512);
        g.drawImage(img, 76, 76, 360, 360);
        artwork = [{ src: c.toDataURL('image/png'), sizes: '512x512', type: 'image/png' }];
        session.update(true, true);
      } catch (e) { /* no artwork then */ }
    };
    img.src = 'logo.svg';
  }

  const session = {
    started: false,    // no notification until something has been played
    shown: {},         // what the media session was last told
    update(forcePosition, forceMeta) {
      const A = app(), now = A && A.now();
      if (!now) return;
      // reading mode: no recording at all, so no notification or lock-screen controls either
      if (A.reading && A.reading()) { this.end(); return; }
      if (!this.started) { if (!now.playing) return; this.started = true; forceMeta = true; }
      const s = this.shown;
      if (forceMeta || s.id !== now.id || s.name !== now.name) {
        s.id = now.id; s.name = now.name;
        ms.metadata({ title: now.name, artist: 'Maalola Kannan', album: now.category || '', artwork: artwork || [] });
        forcePosition = true;
      }
      // between two slokams there's briefly no player: that isn't "paused"
      if (s.playing !== now.playing && !(now.duration <= 1 && !now.playing)) {
        s.playing = now.playing;
        ms.state(now.playing ? 'playing' : 'paused');
        forcePosition = true;
      }
      const dur = now.duration;
      if (!(dur > 1)) return;
      // the system moves the position on by itself while playing: tell it again only when it's off
      // (a seek, a line tapped, a repeat) or the length changed
      const expected = s.pos == null ? null : s.pos + (s.playing ? (Date.now() - s.posAt) / 1000 : 0);
      if (forcePosition || expected == null || Math.abs(expected - now.time) > 1.5 || Math.abs((s.dur || 0) - dur) > 0.5) {
        s.pos = Math.min(Math.max(0, now.time), dur); s.posAt = Date.now(); s.dur = dur;
        ms.position({ duration: dur, position: s.pos, playbackRate: 1 });
      }
    },
    end() { if (this.started) ms.state('none'); this.started = false; this.shown = {}; },
  };

  function wireSession() {
    const A = app();
    if (!A || !A.onChange) return;
    A.onChange(() => session.update());
    // the page can't see a seek's effect on the clock right away; check once a second (timers keep
    // running, more slowly, in the background)
    setInterval(() => session.update(), 1000);
    ms.handler('play', () => A.play());
    ms.handler('pause', () => A.pause());
    ms.handler('previoustrack', () => A.prevTrack());
    ms.handler('nexttrack', () => A.nextTrack());
    ms.handler('seekto', (d) => { if (d.seekTime != null) A.seekTo(d.seekTime); });
    makeArtwork();
  }

  // ---------- Android's Back button ----------
  // the Library, Settings or a work's ⓘ card, whichever is open
  const CLOSERS = { library: 'btnLibClose', sheet: 'btnSheetClose', infoCard: 'btnInfoClose' };
  const openSheet = () => ['library', 'sheet', 'infoCard'].map($).find((el) => el && !el.classList.contains('hidden')) || null;
  if (App) {
    App.addListener('backButton', () => {
      const A = app();
      if (A && A.viewerOpen && A.viewerOpen()) { A.closeViewer(); return; }   // a full-screen picture first
      const s = openSheet();
      if (s) $(CLOSERS[s.id]).click();
      else App.minimizeApp();   // like a music app: Back leaves it playing in the background
    });
  }
  // in a browser, Escape stands in for Back (app.js already closes the sheets with it)
  // a keyboard plugged into the phone: R would resume a sync in app.js
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyR' && !(e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName))) e.stopImmediatePropagation();
  }, true);   // (typing an R in the Library's search box is fine)

  // ---------- the page ----------
  function setUp() {
    // the seek line on a row of its own above the buttons
    const controls = document.querySelector('.controls');
    const row = document.createElement('div');
    row.className = 'and-seekrow';
    ['time', 'progress', 'duration'].forEach((id) => row.appendChild($(id)));
    controls.parentNode.insertBefore(row, controls);
    // shuffle on the left of ⏮ ▶ ⏭, and a repeat button (the "Loop the recitation" setting) on the right
    controls.insertBefore($('btnShuffle'), controls.firstChild);
    const loopBtn = document.createElement('button');
    loopBtn.id = 'andLoop'; loopBtn.className = 'icon'; loopBtn.textContent = '↻';
    const showLoop = () => {
      const on = loadSettings().loop !== false;
      loopBtn.classList.toggle('on', on);
      loopBtn.title = on ? 'Repeat: on (this slokam plays again)' : 'Repeat: off (the next slokam plays)';
    };
    loopBtn.onclick = () => {
      const box = $('optLoop');
      box.checked = loadSettings().loop === false;
      box.dispatchEvent(new Event('change'));
      showLoop();
      const t = $('toast'); t.textContent = box.checked ? 'Repeat on: this slokam plays again when it ends.' : 'Repeat off: the next slokam plays when this one ends.';
      t.classList.remove('hidden'); clearTimeout(loopBtn._t); loopBtn._t = setTimeout(() => t.classList.add('hidden'), 2500);
    };
    $('optLoop').addEventListener('change', () => setTimeout(showLoop, 0));
    // Reset all settings turns looping back on without a change event: show it on the ↻ button too
    $('btnResetYes').addEventListener('click', () => setTimeout(showLoop, 0));
    controls.appendChild(loopBtn);
    showLoop();

    // what isn't for the phone: the window buttons, the minimized pill, the transparency setting
    const hide = (el) => { if (el) el.classList.add('and-hidden'); };
    ['btnFull', 'btnMin', 'btnClose'].forEach((id) => hide($(id)));
    hide(document.querySelector('.pill'));
    hide($('optOpacity').closest('label'));
    $('btnQuit').textContent = 'Exit';
    // no syncing: every sync and timing control goes
    ['syncBanner', 'btnResume', 'btnSync', 'btnReset', 'timingNote'].forEach((id) => hide($(id)));
    hide($('offMinus').closest('label'));   // timing offset
    // no sync messages either (a toast could still mention syncing)
    const toastEl = $('toast');
    new MutationObserver(() => {
      // (only when it's showing: adding the class again is itself a change, and would loop forever)
      if (!toastEl.classList.contains('hidden') && /sync|timings|press R/i.test(toastEl.textContent)) toastEl.classList.add('hidden');
    }).observe(toastEl, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    wireSession();
    updates.setUp();
  }

  // ---------- "Update available": a newer APK at the download link ----------
  // Every build knows the commit it was made from (android/config.js). The android-latest release on GitHub
  // names the commit of the newest APK; when that's another one, published after this build was made, a
  // card offers it. The check goes through Capacitor's native HTTP (the page's own rules only let it reach
  // itself), at start and on coming back to the app after a few hours. "Later" hides it until a newer one.
  const updates = {
    RELEASE_API: 'https://api.github.com/repos/shra5789/Slokam-Player/releases/tags/android-latest',
    APK_URL: 'https://github.com/shra5789/Slokam-Player/releases/download/android-latest/SlokamPlayer-debug.apk',
    KEY: 'slokamUpdate',
    http: plugin('CapacitorHttp'),
    build: CONFIG.build || {},
    lastCheck: 0,
    memo() { try { return JSON.parse(localStorage.getItem(this.KEY) || '{}'); } catch (e) { return {}; } },
    remember(patch) { try { localStorage.setItem(this.KEY, JSON.stringify(Object.assign(this.memo(), patch))); } catch (e) { /* not kept */ } },
    async latest() {
      const r = await this.http.get({ url: this.RELEASE_API, headers: { Accept: 'application/vnd.github+json' } });
      const d = typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
      if (r.status !== 200 || !d || !d.target_commitish) throw new Error('no release (' + r.status + ')');
      const apk = (d.assets || []).find((a) => /\.apk$/.test(a.name)) || {};
      return { sha: d.target_commitish, at: d.published_at, url: apk.browser_download_url || this.APK_URL, mb: apk.size ? Math.round(apk.size / 1048576) : 0 };
    },
    newer(rel) {
      // another commit, published after this build was made (so an older release never shows as "new")
      return !!(rel && this.build.sha && rel.sha !== this.build.sha && (!this.build.at || !rel.at || new Date(rel.at) > new Date(this.build.at)));
    },
    async check(byHand) {
      if (!this.http) return byHand ? this.say('Updates can only be checked in the Android app.') : null;
      this.lastCheck = Date.now();
      let rel;
      try { rel = await this.latest(); } catch (e) { return byHand ? this.say('Couldn’t reach GitHub to check for updates. Try again when you’re online.') : null; }
      if (!this.newer(rel)) return byHand ? this.say('Slokam Player is up to date.') : null;
      if (!byHand && this.memo().later === rel.sha) return null;   // "Later" for this one
      this.show(rel);
    },
    say(text) { const t = $('toast'); t.textContent = text; t.classList.remove('hidden'); clearTimeout(this._t); this._t = setTimeout(() => t.classList.add('hidden'), 3500); },
    show(rel) {
      let card = $('andUpdate');
      if (!card) {
        card = document.createElement('div');
        card.id = 'andUpdate'; card.className = 'and-update'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'Update available');
        card.innerHTML = '<b>Update available</b><span class="and-update-text"></span>'
          + '<span class="row"><a class="pill-btn accent and-update-get">Download update</a><button class="pill-btn and-update-later">Later</button></span>';
        $('panel').appendChild(card);
      }
      card.querySelector('.and-update-text').textContent = 'A newer Slokam Player is ready' + (rel.mb ? ` (${rel.mb} MB)` : '')
        + '. Download it, open the file and tap Update: your settings and saved recordings stay.';
      const get = card.querySelector('.and-update-get');
      get.href = rel.url;   // a link away from the app opens in the browser, which downloads it
      get.onclick = () => { this.remember({ later: rel.sha }); setTimeout(() => card.remove(), 300); this.say('Downloading… When it’s done, open the file and tap Update.'); };
      card.querySelector('.and-update-later').onclick = () => { this.remember({ later: rel.sha }); card.remove(); };
    },
    setUp() {
      // Settings: this build, and a button to check now
      const row = document.createElement('div');
      row.className = 'and-version';
      row.innerHTML = '<span class="note"></span><button class="pill-btn">Check for updates</button>';
      row.querySelector('.note').textContent = 'Version ' + (this.build.name || 'unknown');
      row.querySelector('button').onclick = () => this.check(true);
      const after = $('btnResetAll') ? $('btnResetAll').closest('div') : null;
      if (after && after.parentNode) after.parentNode.insertBefore(row, after); else $('sheet').appendChild(row);
      if (!this.http) return;
      setTimeout(() => this.check(false), 4000);   // after the first slokam is up
      if (App) App.addListener('resume', () => { if (Date.now() - this.lastCheck > 6 * 3600 * 1000) this.check(false); });
    },
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setUp); else setUp();
})();
