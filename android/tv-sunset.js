/* Slokam Player — the owner's Google TV only: Nārāyaṇasūktam is not played after sunset.
 *
 * Loaded only by the Google TV page (node android/build.js --tv), before src/app.js. From sunset until
 * the next sunrise at home, Nārāyaṇasūktam can't be chosen: the Library greys it out, and ⏮ / ⏭,
 * shuffle and the end of another work pass over it (window.SLOKAM_IS_OFF, read by app.js's isOff).
 * If it is already under way at sunset (played since it was chosen), it plays to the end of the whole
 * work and then the next work follows, even with Loop on. Settings → Observances can turn this off.
 *
 * Sunrise and sunset are worked out on the TV (NOAA's solar calculator, to within seconds) for the
 * owner's home area, rounded to about 10 km: that moves the times by seconds, and keeps the address
 * out of this public repository.
 */
(function () {
  'use strict';
  var HOME = { lat: 30.7, lon: -96.4 };   // degrees; west is negative
  var WORK = 'narayanasuktam';
  var NAME = 'Nārāyaṇasūktam';
  var $ = function (id) { return document.getElementById(id); };
  var app = function () { return window.SlokamApp; };

  // ---------- sunrise and sunset ----------
  var rad = Math.PI / 180;
  var deg = function (x) { return x / rad; };
  // NOAA's solar calculator (after Meeus): the minutes after 0:00 UTC of the date at utc0 when the sun's
  // upper edge crosses the horizon (refraction included), rising (sign 1) or setting (sign -1), worked
  // out for the sun's position at about that moment
  function event(utc0, sign, minutes, lat, lon) {
    var jd = (utc0 + minutes * 6e4) / 864e5 + 2440587.5;
    var T = (jd - 2451545) / 36525;
    var L0 = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360;
    var M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
    var e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    var C = Math.sin(M * rad) * (1.914602 - T * (0.004817 + 0.000014 * T))
      + Math.sin(2 * M * rad) * (0.019993 - 0.000101 * T) + Math.sin(3 * M * rad) * 0.000289;
    var omega = 125.04 - 1934.136 * T;
    var lambda = L0 + C - 0.00569 - 0.00478 * Math.sin(omega * rad);
    var eps = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(omega * rad);
    var decl = Math.asin(Math.sin(eps * rad) * Math.sin(lambda * rad));
    var y = Math.pow(Math.tan(eps * rad / 2), 2);
    var eqtime = 4 * deg(y * Math.sin(2 * L0 * rad) - 2 * e * Math.sin(M * rad)
      + 4 * e * y * Math.sin(M * rad) * Math.cos(2 * L0 * rad) - 0.5 * y * y * Math.sin(4 * L0 * rad)
      - 1.25 * e * e * Math.sin(2 * M * rad));
    var c = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl);
    var ha = deg(Math.acos(Math.max(-1, Math.min(1, c))));
    return 720 - 4 * (lon + sign * ha) - eqtime;
  }
  // the times (ms since the epoch) of sunrise and sunset on the local calendar day of `date`
  function sunTimes(date, lat, lon) {
    var utc0 = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    var rise = 720, set = 720;
    for (var k = 0; k < 3; k++) { rise = event(utc0, 1, rise, lat, lon); set = event(utc0, -1, set, lat, lon); }
    return { sunrise: utc0 + rise * 6e4, sunset: utc0 + set * 6e4 };
  }
  window.SlokamSunTimes = sunTimes;   // (for tests)

  function loadOn() { try { return JSON.parse(localStorage.getItem('mmk') || '{}').noNarayanaAtNight !== false; } catch (e) { return true; } }
  var state = { on: loadOn(), night: false, grace: false, started: false, lastId: null, lastTime: 0 };
  // the clock can be moved for tests: window.SlokamClock = () => ms
  var now = function () { return window.SlokamClock ? window.SlokamClock() : Date.now(); };
  function isNight(t) {
    var s = sunTimes(new Date(t), HOME.lat, HOME.lon);
    return t >= s.sunset || t < s.sunrise;
  }
  state.night = isNight(now());   // before app.js chooses the first work
  window.SlokamSunsetState = state;   // (for tests)
  var clock = function (ms) { return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };

  // app.js asks this whether a work is blocked (a short reason, shown in the Library) or not
  window.SLOKAM_IS_OFF = function (it) {
    if (!it || it.id !== WORK || !state.on || !state.night) return false;
    var A = app(), cur = A && A.now();
    if (state.grace && cur && cur.id === WORK) return false;   // under way at sunset: it finishes
    return 'after sunset';
  };

  function toast(msg, ms) {
    var t = $('toast'); if (!t) return;
    t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toast.timer); toast.timer = setTimeout(function () { t.classList.add('hidden'); }, ms || 5000);
  }

  // every few seconds (and whenever playback changes): has the sun set or risen, and is the open work
  // allowed to play?
  function check() {
    var A = app(), cur = A && A.now();
    if (!cur) return;
    if (cur.id !== state.lastId) { state.lastId = cur.id; state.started = false; state.grace = false; state.lastTime = 0; }
    if (cur.id === WORK && cur.playing) state.started = true;
    var night = isNight(now());
    if (night && !state.night && cur.id === WORK && state.started) state.grace = true;   // sunset arrived mid-way
    if (!night) state.grace = false;
    state.night = night;
    if (cur.id === WORK && state.grace) {
      // Loop on (or ⏮): the work starting over means it has been recited; move on instead
      if (state.lastTime > 10 && cur.time < 3) {
        state.grace = false;
        toast(NAME + ' isn’t recited after sunset: the next work follows.');
        A.nextTrack();
        return;
      }
      state.lastTime = cur.time;
    }
    if (state.on && night && cur.id === WORK && !state.grace) {
      // opened (or left open) after sunset without having started before it: the next work instead
      toast(NAME + ' isn’t recited after sunset; it can play again after sunrise.');
      A.nextTrack();
    }
  }

  // ---------- Settings → Observances ----------
  function setUp() {
    var anad = $('optAnadhyayanam'), group = anad && anad.closest('.sheet-group');
    if (!group) return;
    var label = document.createElement('label');
    label.className = 'check';
    var box = document.createElement('input');
    box.type = 'checkbox'; box.id = 'optNoNarayanaAtNight'; box.checked = state.on;
    var hint = document.createElement('span');
    hint.className = 'hint';
    label.appendChild(box);
    label.appendChild(document.createTextNode(' Nārāyaṇasūktam only by day '));
    label.appendChild(hint);
    group.appendChild(label);
    var showHint = function () {
      var s = sunTimes(new Date(now()), HOME.lat, HOME.lon);
      hint.textContent = '(not ' + clock(s.sunset) + ' – ' + clock(s.sunrise) + ')';
    };
    showHint();
    $('btnSettings').addEventListener('click', showHint);
    function setOn(on) {
      state.on = on; box.checked = on;
      try {
        var s = JSON.parse(localStorage.getItem('mmk') || '{}');
        s.noNarayanaAtNight = on;
        localStorage.setItem('mmk', JSON.stringify(s));
      } catch (e) { /* kept until the app closes */ }
    }
    box.addEventListener('change', function () {
      setOn(box.checked);
      toast(box.checked ? NAME + ' won’t play between sunset and sunrise.' : NAME + ' can play at any time.', 3500);
      check();
    });
    // Settings → Reset all settings: this one goes back to its default (on) too
    var yes = $('btnResetYes');
    if (yes) yes.addEventListener('click', function () { setTimeout(function () { setOn(true); check(); }, 0); });
    var wire = function () {
      var A = app();
      if (!A || !A.onChange) return setTimeout(wire, 200);
      A.onChange(function () { setTimeout(check, 0); });
      // every 2 s; every ½ s while Nārāyaṇasūktam is finishing after sunset, to catch it starting over
      var ticks = 0;
      setInterval(function () { if (state.grace || ++ticks % 4 === 0) check(); }, 500);
      check();
    };
    wire();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setUp); else setUp();
})();
