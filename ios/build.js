#!/usr/bin/env node
// Builds the iPhone / iPad web app (a Progressive Web App, added to the Home Screen from Safari) from the
// shared src/ plus the iOS layer in ios/.
//
//   node ios/build.js          stage ios/dist/ — a static site: put it on any https host (GitHub Pages:
//                              .github/workflows/ios-pages.yml does that on every push)
//   node ios/build.js --audio  … with the recordings too, as constant-bitrate copies in ios/dist/audio/
//                              (needs ffmpeg; copies are kept in ios/.audio-cache/ between builds)
//
// Why copies: most recordings in src/audio/ are variable-bitrate MP3s. Safari (the only engine on iOS)
// seeks in those with the file's rough 100-point index and can land seconds from where it reports —
// up to 13 s in Irāmānuśa Nūṟṟandādi — so after tapping a line or dragging the seek bar the lyrics run
// ahead of or behind the recitation. In a constant-bitrate file a time maps exactly onto a byte, so
// seeks land where they should. The copies are sample-aligned with the originals (the owner's synced
// timings were made on those), checked by cross-correlating the decoded audio.
//
// What it stages:
//   index.html             the desktop page (so every text the desktop loads, the phone loads too) with
//                          the iOS layer added: phone viewport, Home Screen meta tags, manifest, ios.css,
//                          ios.js before app.js, and the body in full-screen mode
//   everything in src/     except src/audio/ (~560 MB): the recordings stream from GitHub
//                          (SLOKAM_AUDIO_REMOTE in src/library.js) and are kept on the phone once played
//   ios/ios.js, ios.css    the iOS layer; ios/icons/ (made by ios/make-icons.sh); ios/config.js (written
//                          here: each recording's size, for Settings)
//   manifest.webmanifest   name, icons, standalone display, dark theme colour
//   sw.js                  the service worker, with the list of app files and a version stamp
//
// ios/dist/ is a build output (git-ignored): never edit it, edit src/ or ios/ and build again.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const IOS = __dirname;
const DIST = path.join(IOS, 'dist');
const AUDIO_CACHE = path.join(IOS, '.audio-cache');
const withAudio = process.argv.includes('--audio');
const { spawnSync } = require('child_process');

// a constant-bitrate copy of a recording (an MP3 that already is one is used as it is)
function cbrCopy(src) {
  const head = Buffer.alloc(200000);
  const fd = fs.openSync(src, 'r'); const n = fs.readSync(fd, head, 0, head.length, 0); fs.closeSync(fd);
  const vbr = head.subarray(0, n).includes('Xing') || head.subarray(0, n).includes('VBRI');
  if (!vbr) return src;
  const sum = crypto.createHash('sha1').update(fs.readFileSync(src)).digest('hex').slice(0, 16);
  const out = path.join(AUDIO_CACHE, `${path.basename(src, '.mp3')}-${sum}-cbr128.mp3`);
  if (fs.existsSync(out)) return out;
  fs.mkdirSync(AUDIO_CACHE, { recursive: true });
  const tmp = out + '.part.mp3';
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-map', '0:a', '-map_metadata', '-1',
    '-c:a', 'libmp3lame', '-b:a', '128k', tmp], { stdio: 'inherit' });
  if (r.error || r.status !== 0) throw new Error(`ffmpeg failed on ${src}` + (r.error ? ` (${r.error.message})` : ''));
  fs.renameSync(tmp, out);
  return out;
}

function copyDir(from, to, skip = []) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (skip.includes(e.name)) continue;
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) copyDir(a, b);
    else fs.copyFileSync(a, b);
  }
}
function listFiles(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? listFiles(p, base) : [path.relative(base, p).split(path.sep).join('/')];
  });
}

const THEME = '#0e0c12';   // rgb(14, 12, 18): the app's background

function iosPage(html) {
  const head = [
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">',
    '<meta name="apple-mobile-web-app-capable" content="yes">',
    '<meta name="mobile-web-app-capable" content="yes">',
    '<meta name="apple-mobile-web-app-status-bar-style" content="black">',
    '<meta name="apple-mobile-web-app-title" content="Slokam Player">',
    '<meta name="application-name" content="Slokam Player">',
    `<meta name="theme-color" content="${THEME}">`,
    '<meta name="format-detection" content="telephone=no">',
    '<link rel="manifest" href="manifest.webmanifest">',
    '<link rel="apple-touch-icon" href="ios/icons/apple-touch-icon.png">',
    '<link rel="icon" type="image/png" sizes="192x192" href="ios/icons/icon-192.png">',
  ].map((l) => '  ' + l).join('\n');
  const edits = [
    ['<meta charset="utf-8">', '<meta charset="utf-8">\n' + head],
    // the page also fetches the recordings for offline use (connect-src), and unlocks iOS audio with a
    // moment of silence (a data: WAV)
    ["media-src 'self' https://raw.githubusercontent.com", "media-src 'self' data: https://raw.githubusercontent.com"],
    ["style-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline'; connect-src 'self' https://raw.githubusercontent.com; manifest-src 'self'; worker-src 'self'"],
    ['<link rel="stylesheet" href="style.css">', '<link rel="stylesheet" href="style.css">\n  <link rel="stylesheet" href="ios/ios.css">'],
    ['<body>', '<body class="ios fullscreen">'],
    ['<script src="app.js"></script>', '<script src="ios/config.js"></script>\n  <script src="ios/whats-new.js"></script>\n  <script src="ios/ios.js"></script>\n  <script src="app.js"></script>'],
  ];
  for (const [from, to] of edits) {
    if (html.split(from).length !== 2) throw new Error(`src/index.html: expected exactly one ${from} — update ios/build.js`);
    html = html.replace(from, to);
  }
  return html;
}

const manifest = {
  name: 'Slokam Player',
  short_name: 'Slokam Player',
  description: 'Śrīvaiṣṇava recitations with the words in sync, line by line.',
  id: './',
  start_url: './',
  scope: './',
  display: 'standalone',
  orientation: 'any',
  background_color: THEME,
  theme_color: THEME,
  lang: 'ta',
  icons: [
    { src: 'ios/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'ios/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'ios/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    { src: 'ios/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
  ],
};

function stage() {
  fs.rmSync(DIST, { recursive: true, force: true });
  copyDir(SRC, DIST, ['audio']);
  fs.writeFileSync(path.join(DIST, 'index.html'), iosPage(fs.readFileSync(path.join(SRC, 'index.html'), 'utf8')));
  fs.mkdirSync(path.join(DIST, 'ios'), { recursive: true });
  for (const f of ['ios.js', 'ios.css', 'whats-new.js']) fs.copyFileSync(path.join(IOS, f), path.join(DIST, 'ios', f));
  copyDir(path.join(IOS, 'icons'), path.join(DIST, 'ios', 'icons'));
  // each recording's size, so Settings can say how much room they take and how much is downloaded
  const lib = fs.readFileSync(path.join(SRC, 'library.js'), 'utf8');
  const names = [...new Set([...lib.matchAll(/'audio\/([^']+\.mp3)'/g)].map((m) => m[1]))].sort();
  const audioBytes = {}, audioVersion = {};
  if (withAudio) fs.mkdirSync(path.join(DIST, 'audio'), { recursive: true });
  for (const n of names) {
    const f = path.join(SRC, 'audio', n);
    if (!fs.existsSync(f)) { if (withAudio) throw new Error(`src/audio/${n} is missing`); continue; }
    if (withAudio) {
      const c = cbrCopy(f);
      fs.copyFileSync(c, path.join(DIST, 'audio', n));
      audioBytes[n] = fs.statSync(c).size;
      // a fingerprint of the published file: a phone replaces its saved copy when this changes
      audioVersion[n] = crypto.createHash('sha1').update(fs.readFileSync(c)).digest('hex').slice(0, 12);
      process.stdout.write('.');
    } else audioBytes[n] = fs.statSync(f).size;
  }
  if (withAudio) process.stdout.write('\n');
  // audioBase: where the recordings are (here, beside the app), or none: straight from GitHub
  const config = withAudio ? { audioBase: 'audio/', audioBytes, audioVersion } : { audioBytes };
  fs.writeFileSync(path.join(DIST, 'ios', 'config.js'),
    `// written by ios/build.js\nwindow.SLOKAM_IOS = ${JSON.stringify(config)};\n`);
  fs.writeFileSync(path.join(DIST, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2) + '\n');
  fs.writeFileSync(path.join(DIST, '.nojekyll'), '');

  // the service worker: every staged file is the app shell, cached on install so the app opens offline;
  // the version changes whenever any of them does, so phones pick up an update on their next launch
  // (the recordings aren't part of the shell: they're saved one by one as they play, or all at once)
  const files = listFiles(DIST).filter((f) => !f.startsWith('.') && !f.startsWith('audio/')).sort();
  const hash = crypto.createHash('sha256');
  for (const f of files) hash.update(f).update(fs.readFileSync(path.join(DIST, f)));
  const remote = (lib.match(/window\.SLOKAM_AUDIO_REMOTE\s*=\s*'([^']+)'/) || [])[1];
  if (!remote) throw new Error('src/library.js: SLOKAM_AUDIO_REMOTE not found — update ios/build.js');
  const shell = ['./', ...files];
  const sw = fs.readFileSync(path.join(IOS, 'sw.js'), 'utf8')
    .replace("'__VERSION__'", JSON.stringify(hash.digest('hex').slice(0, 12)))
    .replace("'__REMOTE__'", JSON.stringify(remote))
    .replace("'__LOCAL_AUDIO__'", JSON.stringify(withAudio))
    .replace('[/* __SHELL__ */]', JSON.stringify(shell, null, 1));
  if (/__(VERSION|REMOTE|SHELL|LOCAL_AUDIO)__/.test(sw)) throw new Error('ios/sw.js: a placeholder was not filled in');
  fs.writeFileSync(path.join(DIST, 'sw.js'), sw);
  console.log(`Staged the iOS web app in ${path.relative(ROOT, DIST)}${path.sep} (${files.length + 1} files; ${withAudio ? `${names.length} constant-bitrate recordings in audio/` : 'recordings stream from GitHub'})`);
}

stage();
