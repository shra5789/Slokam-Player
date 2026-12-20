/* Slokam Player — the iOS web app's service worker (ios/build.js fills in the placeholders).
 *
 *  - The app shell (the page, texts, fonts, scripts, icons) is cached when the worker installs, so the
 *    app opens with no internet. A new build has a new VERSION: the phone fetches it on a launch, caches
 *    the new shell and drops the old one, and the launch after that runs the new version.
 *  - Recordings live in their own cache (AUDIO_CACHE), filled by the page (ios/ios.js) once one has
 *    played or with "Download all for offline", under the address audio/<name>.mp3. The page asks for
 *    that address, with ?saved, only for a recording that is saved; this worker answers it from the cache, including
 *    the byte ranges Safari's audio player asks for (Safari won't play media from a whole-file answer to
 *    a range request). A recording missing from the cache (iOS cleared it) comes from the network: the
 *    constant-bitrate copy published beside the app (LOCAL_AUDIO), or else GitHub.
 */
'use strict';
const VERSION = '__VERSION__';
const REMOTE = '__REMOTE__';                 // SLOKAM_AUDIO_REMOTE from src/library.js
const LOCAL_AUDIO = '__LOCAL_AUDIO__';       // the recordings are published beside the app (audio/)
const SHELL = [/* __SHELL__ */];
const SHELL_CACHE = 'slokam-shell-' + VERSION;
const AUDIO_CACHE = 'slokam-audio-v2';       // shared with ios/ios.js; kept across versions
// v1 held the variable-bitrate originals, which Safari seeks in inaccurately: dropped
const OLD_AUDIO_CACHES = ['slokam-audio-v1'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL_CACHE)
    .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => (k.startsWith('slokam-shell-') && k !== SHELL_CACHE) || OLD_AUDIO_CACHES.includes(k)).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const scopeUrl = new URL(self.registration.scope);
const audioPrefix = new URL('audio/', scopeUrl).pathname;

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== scopeUrl.origin) return;              // GitHub etc.: straight to the network
  if (url.pathname.startsWith(audioPrefix) && /\.mp3$/.test(url.pathname)) {
    // only a saved copy (the page asks for those as audio/<name>.mp3?saved): anything else goes straight to
    // the network, not relayed through here, since a long relayed stream can be cut off partway
    if (url.searchParams.has('saved')) e.respondWith(audio(req, url));
    return;
  }
  e.respondWith(shell(req));
});

// the app's own files: from the cache (so it opens offline), else the network
async function shell(req) {
  const c = await caches.open(SHELL_CACHE);
  const hit = await c.match(req, { ignoreSearch: true })
    || (req.mode === 'navigate' ? await c.match('./') : null);
  if (hit) return hit;
  try { return await fetch(req); }
  catch (err) { return new Response('Offline, and this file isn’t saved on the device.', { status: 503 }); }
}

// ---------- recordings ----------
let last = null;   // { key, blob }: the recording being played, so each range request doesn't re-read it
async function audio(req, url) {
  const key = url.origin + url.pathname;
  let blob = last && last.key === key ? last.blob : null;
  if (!blob) {
    const hit = await (await caches.open(AUDIO_CACHE)).match(key);
    if (hit) { blob = await hit.blob(); last = { key, blob }; }
  }
  if (blob) return ranged(req, blob);
  // not saved (any more: iOS cleared it): from where the recordings are published, passing the range on
  const range = req.headers.get('range');
  if (LOCAL_AUDIO) {
    try { return await fetch(url.origin + url.pathname, { headers: range ? { Range: range } : {} }); }
    catch (err) { return new Response('', { status: 504 }); }
  }
  const name = decodeURIComponent(url.pathname.slice(audioPrefix.length));
  const headers = {};
  if (range) headers.Range = range;
  try { return await fetch(REMOTE + encodeURIComponent(name), { headers, mode: 'cors' }); }
  catch (err) { return new Response('', { status: 504 }); }
}

function ranged(req, blob) {
  const size = blob.size;
  const base = { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes' };
  const range = req.headers.get('range');
  const m = range && /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m || (m[1] === '' && m[2] === '')) {
    return new Response(blob, { status: 200, headers: Object.assign({ 'Content-Length': String(size) }, base) });
  }
  let start, end;
  if (m[1] === '') { start = Math.max(0, size - Number(m[2])); end = size - 1; }   // the last n bytes
  else { start = Number(m[1]); end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
  if (start >= size || start > end) {
    return new Response('', { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  }
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: Object.assign({ 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1) }, base),
  });
}

// the page tells the worker when it has removed the recordings, so it lets go of the one it holds
self.addEventListener('message', (e) => { if (e.data === 'audio-cleared') last = null; });
