// The TV has no local server: recordings stream straight from GitHub (see SLOKAM_AUDIO_REMOTE in
// src/library.js), and the package leaves them out.
window.SLOKAM_AUDIO_STREAM = true;
// The TV never syncs: it always plays with the owner's synced timings (src/synced.js).
window.SLOKAM_SYNCED_WINS = true;
/* Slokam Player — the TV layer: Samsung Smart TV (Tizen), and Google TV / Android TV.
 *
 * Loaded before the shared src/app.js on the TV page that tv/build.js makes from src/index.html (Samsung),
 * or that `node android/build.js --tv` makes (Google TV: after android/android.js, which there provides the
 * bridge, the saved recordings and the media session; Back reaches this file through window.SlokamTV.back,
 * as Capacitor's backButton event rather than a key). It
 *  - stands in for the Electron bridge (window.widget): settings in the TV's localStorage, always full
 *    screen, "Quit" exits the Tizen app — and it offers no YouTube page player (that needs Electron), so
 *    videos that can't be embedded fall back to the shared stopwatch, with a notice;
 *  - drives everything from the remote: D-pad focus movement, Enter, Back (10009, or Escape in a
 *    browser), and the media keys, registered through tizen.tvinputdevice;
 *  - never syncs: the TV only plays, with the owner's synced timings (src/synced.js, SLOKAM_SYNCED_WINS)
 *    or, for a work not in it, each text's estimated timings. The sync and timing controls
 *    stay in the shared page (the Windows app uses them) but are hidden here, and their keys do nothing.
 *
 * Written for older TV web engines too (Tizen 5.5, Chromium 69): no ?. or ??, no class fields.
 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var body = document.body;
  var app = function () { return window.SlokamApp; };   // set by app.js
  var noop = function () {};

  // ---------- the bridge app.js would get from Electron ----------
  // On Google TV android.js has already set one up (it saves recordings and exits through Capacitor): keep it.
  var hostBridge = window.widget || null;
  function loadSettings() { try { return JSON.parse(localStorage.getItem('mmk') || '{}'); } catch (e) { return {}; } }
  function exitApp() {
    if (window.tizen && window.tizen.application) {
      try { window.tizen.application.getCurrentApplication().exit(); return; } catch (e) { /* fall through */ }
    }
    if (hostBridge && hostBridge.quit) { hostBridge.quit(); return; }
    window.tvExitRequested = true;   // in a browser there's nothing to exit
  }
  if (!hostBridge) window.widget = {
    getSettings: function () { return Promise.resolve(loadSettings()); },
    setSettings: function (patch) {
      try {
        var s = loadSettings();
        Object.keys(patch).forEach(function (k) { s[k] = patch[k]; });
        localStorage.setItem('mmk', JSON.stringify(s));
      } catch (e) { /* storage full or blocked: settings last until the app closes */ }
    },
    setCompact: noop, hide: noop, quit: exitApp,
    setFullscreen: noop,                                       // always full screen
    onFullscreenChanged: function (fn) { fn(true); },
    onCompactChanged: noop, onCommand: noop,
    // no ytPage: there's no page player on the TV
  };

  // ---------- remote keys ----------
  var MEDIA = ['MediaPlayPause', 'MediaPlay', 'MediaPause', 'MediaStop', 'MediaFastForward', 'MediaRewind',
    'MediaTrackNext', 'MediaTrackPrevious', 'ChannelUp', 'ChannelDown'];
  // Tizen's key codes (replaced by tizen.tvinputdevice's own where it has them)
  var CODES = {
    MediaPlayPause: 10252, MediaPlay: 415, MediaPause: 19, MediaStop: 413, MediaFastForward: 417,
    MediaRewind: 412, MediaTrackNext: 10233, MediaTrackPrevious: 10232, ChannelUp: 427, ChannelDown: 428,
  };
  try {
    var tid = window.tizen && window.tizen.tvinputdevice;
    if (tid) {
      MEDIA.forEach(function (name) {
        try { tid.registerKey(name); var k = tid.getKey(name); if (k && k.code) CODES[name] = k.code; } catch (e) { /* not on this remote */ }
      });
    }
  } catch (e) { /* not on a TV */ }
  var BACK = 10009;
  function keyName(e) {
    if (e.keyCode === BACK || e.key === 'Escape' || e.key === 'XF86Back' || e.key === 'GoBack') return 'Back';
    if (MEDIA.indexOf(e.key) >= 0) return e.key;
    for (var n in CODES) if (CODES[n] === e.keyCode) return n;
    if (e.keyCode === 179) return 'MediaPlayPause';
    if (e.key === 'MediaTrackPrevious' || e.key === 'MediaTrackNext') return e.key;
    var arrows = { 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight', 40: 'ArrowDown', 13: 'Enter' };
    return arrows[e.keyCode] || e.key;
  }

  // ---------- focus ----------
  var SELECT = 'button, input, [data-tv-focus]';
  function openSheet() {
    var v = document.querySelector('.img-viewer'); if (v) return v;   // a card picture, full screen
    if (!$('infoCard').classList.contains('hidden')) return $('infoCard');
    if (!$('library').classList.contains('hidden')) return $('library');
    if (!$('sheet').classList.contains('hidden')) return $('sheet');
    return null;
  }
  function shown(el) { var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  // what the D-pad can reach: an open sheet's controls, or else the main screen's
  function focusables(scope) {
    var all = (scope || $('panel')).querySelectorAll(SELECT);
    return Array.prototype.filter.call(all, function (el) {
      if (el.disabled) return false;
      if (!scope && el.closest('.sheet, .pill, .video-box, #syncBanner')) return false;
      return shown(el);
    });
  }
  function focusEl(el) {
    if (!el) return;
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
    if (el.closest('.lib-list, .sheet')) {
      try { el.scrollIntoView({ block: 'center' }); } catch (e) { el.scrollIntoView(false); }
    }
  }
  var gap = function (a1, a2, b1, b2) { return b2 < a1 ? a1 - b2 : b1 > a2 ? b1 - a2 : 0; };
  // The next control in that direction. ↑ / ↓ go to the nearest row (controls within 24 px of the
  // closest one) and pick the one in it most nearly in line; ← / → stay within the row (controls
  // that overlap vertically) and take the nearest. Nothing there: the focus stays put.
  function move(dir) {
    var scope = openSheet(), list = focusables(scope), cur = document.activeElement;
    if (list.indexOf(cur) < 0) return focusDefault();
    var a = cur.getBoundingClientRect(), acx = a.left + a.width / 2, acy = a.top + a.height / 2;
    var vertical = dir === 'ArrowUp' || dir === 'ArrowDown';
    var cands = [];
    list.forEach(function (el) {
      if (el === cur) return;
      var b = el.getBoundingClientRect(), bcx = b.left + b.width / 2, bcy = b.top + b.height / 2;
      var along, side;
      if (dir === 'ArrowDown') { if (bcy <= acy + 1) return; along = b.top - a.bottom; }
      else if (dir === 'ArrowUp') { if (bcy >= acy - 1) return; along = a.top - b.bottom; }
      else if (dir === 'ArrowRight') { if (bcx <= acx + 1) return; along = b.left - a.right; }
      else { if (bcx >= acx - 1) return; along = a.left - b.right; }
      if (vertical) side = gap(a.left, a.right, b.left, b.right) + 0.01 * Math.abs(bcx - acx);
      else { if (gap(a.top, a.bottom, b.top, b.bottom) > 0) return; side = Math.abs(bcy - acy); }
      cands.push({ el: el, along: Math.max(0, along), side: side });
    });
    if (!cands.length) return;
    var nearest = Math.min.apply(null, cands.map(function (c) { return c.along; }));
    var row = cands.filter(function (c) { return c.along <= nearest + 24; });
    row.sort(function (x, y) { return vertical ? x.side - y.side || x.along - y.along : x.along - y.along || x.side - y.side; });
    focusEl(row[0].el);
  }
  var opener = null;
  function focusDefault() {
    var s = openSheet();
    if (s === $('library')) {
      var cur = $('libList').querySelector('.lib-item.current:not(:disabled)');
      return focusEl(cur || $('libList').querySelector('.lib-item:not(:disabled)') || $('btnLibClose'));
    }
    if (s) return focusEl(focusables(s).filter(function (el) { return el.id !== 'btnSheetClose'; })[0] || $('btnSheetClose'));
    var reading = document.body.classList.contains('reading');   // no player controls: the header
    focusEl(opener && shown(opener) ? opener : reading ? $('btnLibrary') : $('btnPlay'));
  }
  // after a key: a sheet that just opened gets the focus, one that just closed gives it back
  var lastScope = null;
  function settle() {
    var s = openSheet();
    // back from a full-screen picture: stay on the picture it was opened from
    if (s !== lastScope && lastScope && lastScope.classList && lastScope.classList.contains('img-viewer') && s && s.contains(document.activeElement)) { lastScope = s; return; }
    if (s !== lastScope) {
      if (s && !lastScope) opener = document.activeElement;
      lastScope = s;
      focusDefault();
      if (!s) opener = null;
    } else if (focusables(s).indexOf(document.activeElement) < 0) focusDefault();
  }

  // ---------- controls fade while playing; any key brings them back ----------
  var idleTimer = null;
  function wake() {
    var wasIdle = body.classList.contains('tv-idle');
    body.classList.remove('tv-idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () {
      if (!openSheet() && app() && app().playing()) body.classList.add('tv-idle');
    }, 6000);
    return wasIdle && body.classList.contains('playing');
  }

  // the Library's search box: OK brings up the on-screen keyboard (Google TV: window.SlokamKeyboard);
  // OK again once something is typed (or the keyboard's own Enter) goes to the first work that matches
  var typedSinceOK = false;
  function firstResult() {
    var items = $('libList').querySelectorAll('.lib-item');
    for (var i = 0; i < items.length; i++) if (!items[i].disabled && shown(items[i])) return items[i];
    return null;
  }
  function searchOK(box) {
    var kb = window.SlokamKeyboard;
    if (typedSinceOK) {
      typedSinceOK = false;
      var first = firstResult();
      if (kb) kb.hide();
      if (first) focusEl(first);
      return;
    }
    if (kb) kb.show(); else box.focus();
  }

  function activate(el) {
    if (!el || el.disabled) return;
    if (el.id === 'libSearch') return searchOK(el);
    if (el.id === 'progress') return app() && app().togglePlay();
    if (el.type === 'range') return;
    if (el.classList.contains('lib-item')) opener = $('btnPlay');   // a work picked: back to Play
    el.click();   // buttons, and checkboxes (Enter doesn't tick a checkbox by itself)
  }
  function stepRange(el, d) {
    if (d > 0) el.stepUp(); else el.stepDown();
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // Back: close the open sheet, or leave the app from the main screen
  function back() {
    wake();
    var sheet = openSheet();
    if (sheet && sheet.classList.contains('img-viewer')) { app().closeViewer(); settle(); }   // a picture full screen
    else if (sheet) { (sheet.id === 'library' ? $('btnLibClose') : sheet.id === 'infoCard' ? $('btnInfoClose') : $('btnSheetClose')).click(); settle(); }
    else exitApp();
  }
  // for android.js: Back arrives there (Capacitor's backButton), and a play / pause the page already
  // handled as a key mustn't be handled again by the media session
  window.SlokamTV = { back: back, mediaKeyAt: 0 };

  window.addEventListener('keydown', function (e) {
    // every key stops here: app.js's desktop keys (sync marks, R, F, M, Q, arrows for lines/tracks) don't apply
    e.stopPropagation();
    var k = keyName(e), A = app(), el = document.activeElement, sheet = openSheet();
    var media = {
      MediaPlayPause: function () { A.togglePlay(); }, MediaPlay: function () { A.play(); },
      MediaPause: function () { A.pause(); }, MediaStop: function () { A.stop(); },
      MediaFastForward: function () { A.seekBy(10); }, MediaRewind: function () { A.seekBy(-10); },
      MediaTrackNext: function () { A.nextTrack(); }, MediaTrackPrevious: function () { A.prevTrack(); },
      ChannelUp: function () { A.jumpLine(-1); }, ChannelDown: function () { A.jumpLine(1); },
    };
    if (media[k]) {
      e.preventDefault();
      window.SlokamTV.mediaKeyAt = Date.now();
      if (A && !(e.repeat && k === 'MediaPlayPause')) media[k]();   // (holding play / pause doesn't flicker)
      wake(); return;
    }
    if (k === 'Back') { e.preventDefault(); back(); return; }
    var nav = k === 'ArrowUp' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowRight';
    // typing in the Library's search box: let the letters, space and Backspace through
    var typing = el && el.tagName === 'INPUT' && (el.type === 'search' || el.type === 'text');
    if (!nav && k !== 'Enter') { if (!typing && (k === ' ' || k === 'Backspace')) e.preventDefault(); return; }
    e.preventDefault();
    if (wake()) return;   // the first press only brings the controls back
    if (k === 'Enter') { activate(el); setTimeout(settle, 0); return; }
    if (sheet && sheet.classList.contains('img-viewer')) return;   // a picture full screen: OK or Back close it
    // the ⓘ card: ↑ ↓ step between × and its pictures, and scroll its text where there's nothing more to focus
    if (sheet && sheet.id === 'infoCard' && (k === 'ArrowUp' || k === 'ArrowDown')) {
      move(k);
      if (document.activeElement === el) sheet.scrollBy({ top: k === 'ArrowDown' ? 240 : -240, behavior: 'smooth' });
      else if (k === 'ArrowUp' && document.activeElement.id === 'btnInfoClose') sheet.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    // reading mode, nothing open: ↑ ↓ scroll the text (← → move along the header)
    if (!sheet && A && A.reading && A.reading() && (k === 'ArrowUp' || k === 'ArrowDown')) { A.readScroll(k === 'ArrowDown' ? 1 : -1); return; }
    if ((k === 'ArrowLeft' || k === 'ArrowRight') && el) {
      var d = k === 'ArrowRight' ? 1 : -1;
      if (el.type === 'range') return stepRange(el, d);
      if (el.id === 'progress') { if (A) A.seekVerse(d); return; }   // verse by verse
    }
    move(k);
  }, true);

  // ---------- 1920 × 1080 on any screen ----------
  // The page is laid out for 1920 × 1080 CSS pixels. Samsung's viewport meta gives that; on Google TV the
  // app turns on the WebView's wide viewport for it (MainActivity). Should a TV still give the page another
  // width (a 2× screen without it: 960 × 540), scale the whole layout to fit instead.
  function fitScreen() {
    if (window.tizen) return;
    var w = window.innerWidth, h = window.innerHeight;
    var z = Math.min(w / 1920, h / 1080);
    var root = document.documentElement;
    if (Math.abs(z - 1) < 0.02) { root.style.zoom = ''; root.style.height = ''; return; }
    root.style.zoom = z;
    root.style.height = (h / z) + 'px';   // the full height, in the scaled layout's own pixels
  }

  // ---------- the page ----------
  function setUp() {
    fitScreen();
    window.addEventListener('resize', fitScreen);
    // the seek line on a row of its own above the buttons: ↑ ↓ move between header, seek line and buttons
    var controls = document.querySelector('.controls');
    var row = document.createElement('div');
    row.className = 'tv-seekrow';
    ['time', 'progress', 'duration'].forEach(function (id) { row.appendChild($(id)); });
    controls.parentNode.insertBefore(row, controls);
    var bar = $('progress');
    bar.setAttribute('data-tv-focus', ''); bar.tabIndex = 0;
    bar.title = '◀ ▶ seek 10 s · OK play / pause';
    // the Library's search box: typing in it counts toward the next OK (see searchOK)
    var box = $('libSearch');
    if (box) {
      box.addEventListener('input', function () { typedSinceOK = true; });
      box.addEventListener('focus', function () { typedSinceOK = false; });
      box.addEventListener('blur', function () { if (window.SlokamKeyboard) window.SlokamKeyboard.hide(); });
    }
    // the shuffle button sits with the transport buttons
    controls.insertBefore($('btnShuffle'), controls.firstChild);
    // what isn't for the TV: the window buttons, and every sync and timing control
    var hide = function (el) { if (el) el.classList.add('tv-hidden'); };
    ['btnFull', 'btnMin', 'btnClose', 'syncBanner', 'btnResume', 'btnSync', 'btnReset', 'timingNote'].forEach(function (id) { hide($(id)); });
    hide(document.querySelector('.pill'));
    hide($('offMinus').closest('label'));    // timing offset
    hide($('optOpacity').closest('label'));  // background transparency: the TV is always solid
    $('btnQuit').textContent = 'Exit';
    // the up-next previews show while ⏮ / ⏭ have the focus (on the desktop they show on hover)
    ['btnPrev', 'btnNext'].forEach(function (id) {
      var b = $(id);
      b.addEventListener('focus', function () { b.dispatchEvent(new Event('mouseenter')); });
      b.addEventListener('blur', function () { b.dispatchEvent(new Event('mouseleave')); });
    });
    // no sync messages on the TV (it keeps no synced timings, but a toast could still mention them)
    var toastEl = $('toast');
    new MutationObserver(function () {
      // only when it's showing: adding the class again still counts as a change, which would set this
      // observer off again, forever
      if (!toastEl.classList.contains('hidden') && /sync|timings|press R/i.test(toastEl.textContent)) toastEl.classList.add('hidden');
    }).observe(toastEl, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    // a video that can't play here: the shared code falls back to a stopwatch; say so plainly
    var notice = document.createElement('div');
    notice.id = 'tvNotice'; notice.className = 'tv-notice tv-hidden';
    notice.textContent = 'This recording can’t be played on the TV (YouTube doesn’t allow it here, or can’t be reached). '
      + 'The lyrics follow a stopwatch instead: press ▶ when you start the recording on another device.';
    $('panel').appendChild(notice);
    new MutationObserver(function () {
      notice.classList.toggle('tv-hidden', !body.classList.contains('clock-mode'));
    }).observe(body, { attributes: true, attributeFilter: ['class'] });
    // the selected work: focus Play once the page is up
    setTimeout(function () { focusEl($('btnPlay')); wake(); }, 0);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setUp); else setUp();
})();
