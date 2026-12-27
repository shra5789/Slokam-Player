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
 *
 * The Google TV / Android TV build (`node android/build.js --tv`, android/config.js says `tv: true`) loads
 * this too, followed by the Samsung TV's remote-control layer (tv/tv.js): this file still stands in for
 * Electron, saves the recordings and drives the media session (the remote's play / pause and the TV's
 * "now playing"), while tv.js lays the page out for 1920 × 1080 and moves the focus with the D-pad.
 * Back goes to tv.js (close a sheet, or exit on the main screen).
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
  const KeepScreen = plugin('KeepScreen');   // the app's own (KeepScreenPlugin.java)
  const TvKeyboard = plugin('TvKeyboard');   // the app's own (TvKeyboardPlugin.java)
  const CONFIG = window.SLOKAM_ANDROID || {};   // android/config.js, written by android/build.js
  const TV = !!CONFIG.tv;                        // the Google TV build
  const device = TV ? 'TV' : 'phone';
  // for tv.js: OK on the Library's search box brings up the TV's on-screen keyboard
  if (TV && TvKeyboard) {
    window.SlokamKeyboard = { show: () => TvKeyboard.show().catch(noop), hide: () => TvKeyboard.hide().catch(noop) };
  }

  // ---------- the recordings: saved on the phone, or streamed while a copy is saved ----------
  const audio = {
    saved: new Set(),     // file names with a finished copy in the app's storage (DATA/audio/)
    base: null,           // that folder, as an address the page can load
    pending: new Map(),   // name → Promise of a download under way
    progress: [],
    async init() {
      if (!Filesystem) return;
      // Copies saved from an older set of recordings (SLOKAM_AUDIO_REMOTE pinned to another commit) are
      // dropped: a re-encoded file keeps its name (e.g. the constant-bitrate MP3s that seek exactly), so
      // a saved copy can't tell it's out of date otherwise. They're fetched again as they play.
      try {
        // (nothing noted yet: copies from a build before this check, or none at all — clear either way)
        if (localStorage.getItem('slokamAudioFrom') !== window.SLOKAM_AUDIO_REMOTE) {
          await Filesystem.rmdir({ path: 'audio', directory: 'DATA', recursive: true }).catch(noop);
          localStorage.setItem('slokamAudioFrom', window.SLOKAM_AUDIO_REMOTE);
        }
      } catch (e) { /* storage blocked: keep what's there */ }
      try {
        const d = await Filesystem.getUri({ path: 'audio', directory: 'DATA' });
        this.base = Cap.convertFileSrc(d.uri);
        const r = await Filesystem.readdir({ path: 'audio', directory: 'DATA' });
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
      const part = `audio/${name}.part`;
      const p = this.queue.then(async () => {
        if (this.saved.has(name)) return true;
        try {
          await Filesystem.downloadFile({ url: window.SLOKAM_AUDIO_REMOTE + name, path: part, directory: 'DATA', recursive: true });
          await Filesystem.rename({ from: part, to: `audio/${name}`, directory: 'DATA' });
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
        where: `on this ${device}`,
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
  // The owner's synced timings (src/synced.js, loaded by the shared page): the phone and the TV never
  // sync, so they always win over anything stored here (app.js's loadTimings; each keeps its own offset).
  window.SLOKAM_SYNCED_WINS = true;
  function loadSettings() { try { return JSON.parse(localStorage.getItem('mmk') || '{}'); } catch (e) { return {}; } }
  window.widget = {
    // (after the list of saved recordings is read, so the first slokam plays its saved copy)
    getSettings: () => ready.then(loadSettings),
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
      const wrapped = (d) => {
        // a remote's play / pause key can reach the page (tv.js) and the media session both: act once
        const tvKeys = window.SlokamTV;
        if (tvKeys && Date.now() - tvKeys.mediaKeyAt < 600) return;
        fn(d || {});
        setTimeout(() => session.update(true), 150);
      };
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

  // ---------- TV: no screen saver while a recitation plays ----------
  // The screen stays on while playing; once paused or stopped (for a few seconds, so the gap between
  // two slokams doesn't count) the TV's own screen-saver timer applies again. Phones aren't affected:
  // there, playing on with the screen off is the point.
  const awake = {
    on: false, timer: null, lock: null,
    apply(on) {
      if (this.on === on) return;
      this.on = on;
      if (KeepScreen) { KeepScreen.set({ on }).catch(noop); return; }
      // in a browser (testing): the Screen Wake Lock API
      if (on && navigator.wakeLock) navigator.wakeLock.request('screen').then((l) => { if (this.on) this.lock = l; else l.release(); }, noop);
      else if (!on && this.lock) { this.lock.release().catch(noop); this.lock = null; }
    },
    update() {
      const A = app();
      const playing = !!(A && A.playing());
      clearTimeout(this.timer);
      if (playing) this.apply(true);
      else if (this.on) this.timer = setTimeout(() => { if (!(app() && app().playing())) this.apply(false); }, 4000);
    },
  };
  window.SlokamKeepAwake = awake;   // (read by tests)

  function wireSession() {
    const A = app();
    if (!A || !A.onChange) return;
    A.onChange(() => session.update());
    if (TV) {
      A.onChange(() => awake.update());
      // a browser drops its wake lock when the page is hidden: ask again when it's back
      document.addEventListener('visibilitychange', () => { if (!document.hidden && awake.on && !KeepScreen) { awake.on = false; awake.update(); } });
    }
    // the page can't see a seek's effect on the clock right away; check once a second (timers keep
    // running, more slowly, in the background)
    setInterval(() => session.update(), 1000);
    ms.handler('play', () => A.play());
    ms.handler('pause', () => A.pause());
    ms.handler('previoustrack', () => A.prevTrack());
    ms.handler('nexttrack', () => A.nextTrack());
    ms.handler('seekto', (d) => { if (d.seekTime != null) A.seekTo(d.seekTime); });
    if (TV) {
      // the TV remote's (or Google TV app's) rewind / fast-forward / stop, as tv.js does with the keys
      ms.handler('seekbackward', () => A.seekBy(-10));
      ms.handler('seekforward', () => A.seekBy(10));
      ms.handler('stop', () => A.pause());
    }
    makeArtwork();
  }

  // ---------- Android's Back button ----------
  const openSheet = () => (!$('library').classList.contains('hidden') ? $('library')
    : !$('sheet').classList.contains('hidden') ? $('sheet') : null);
  if (App) {
    App.addListener('backButton', () => {
      // on the TV, tv.js decides: close the open sheet, or exit from the main screen
      if (TV && window.SlokamTV) { window.SlokamTV.back(); return; }
      const s = openSheet();
      if (s) (s.id === 'library' ? $('btnLibClose') : $('btnSheetClose')).click();
      else App.minimizeApp();   // like a music app: Back leaves it playing in the background
    });
  }
  // in a browser, Escape stands in for Back (app.js already closes the sheets with it)
  // a keyboard plugged into the phone: R would resume a sync in app.js
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyR') e.stopImmediatePropagation(); }, true);

  // ---------- the page ----------
  function setUp() {
    // the TV's layout, hidden controls and keys are tv.js's
    if (TV) { wireSession(); return; }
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
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setUp); else setUp();
})();
