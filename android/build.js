#!/usr/bin/env node
// Builds the Android app (Capacitor) from the shared src/ plus the Android layer in android/.
//
//   node android/build.js            stage android/www/ (the web app the APK carries)
//   node android/build.js --sync     … then copy it into the native project (npx cap sync android)
//   node android/build.js --apk      … then build a debug APK: android/dist/SlokamPlayer-debug.apk
//                                     (needs JDK 21 and the Android SDK: ANDROID_HOME, or sdk.dir in
//                                     android/native/local.properties)
//   --tv                              the Google TV / Android TV app instead: the TV page (src/ plus tv/tv.js and
//                                     tv/tv.css, the Samsung TV's remote-control layer, over android/android.js)
//                                     and the "tv" flavor: android/dist/SlokamPlayer-tv-debug.apk
//   --bundle-audio                    put every recording (src/audio/, ~560 MB) in the APK as well, so it
//                                     plays offline from the start. Without it (the default) the APK is a
//                                     few MB: recordings stream from GitHub and are saved on the phone.
//
// Run `npm ci` in android/ first. android/www/, android/dist/ and the web assets copied into
// android/native/ are build outputs (git-ignored): never edit them, edit src/ or android/ and build again.
// Nothing here creates or stores signing keys: a debug APK is signed with the build machine's debug key.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const AND = __dirname;
const WWW = path.join(AND, 'www');
const NATIVE = path.join(AND, 'native');
const DIST = path.join(AND, 'dist');
const TVDIR = path.join(ROOT, 'tv');

const args = process.argv.slice(2);
const wantApk = args.includes('--apk');
const wantSync = wantApk || args.includes('--sync');
const bundleAudio = args.includes('--bundle-audio');
const tv = args.includes('--tv');
const FLAVOR = tv ? 'tv' : 'phone';
const APK_NAME = tv ? 'SlokamPlayer-tv-debug.apk' : 'SlokamPlayer-debug.apk';

function copyDir(from, to, skip = []) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (skip.includes(e.name)) continue;
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) copyDir(a, b);
    else fs.copyFileSync(a, b);
  }
}

// The phone page is the desktop page (so every text the desktop loads, the phone loads too) with the
// Android layer added: a phone viewport, android.css after style.css, Capacitor's runtime and android.js
// before app.js, and the body in full-screen mode (the lyrics view is the main screen).
// The TV page instead lays out 1920 × 1080 like the Samsung TV (tv/tv.css, not android.css) and adds the
// Samsung TV's remote-control layer (tv/tv.js) after android.js, which still plays, saves the recordings
// and drives the media session.
function tvPage(html) {
  const edits = [
    ['<meta charset="utf-8">', '<meta charset="utf-8">\n  <meta name="viewport" content="width=1920, user-scalable=no">'],
    ['<link rel="stylesheet" href="style.css">', '<link rel="stylesheet" href="style.css">\n  <link rel="stylesheet" href="tv/tv.css">'],
    ['<body>', '<body class="tv androidtv fullscreen">'],
    ['<script src="app.js"></script>', '<script src="android/config.js"></script>\n  <script src="android/synced.js"></script>\n  <script src="android/capacitor.js"></script>\n  <script src="android/android.js"></script>\n  <script src="tv/tv.js"></script>\n  <script src="app.js"></script>'],
  ];
  return applyEdits(html, edits);
}
function applyEdits(html, edits) {
  for (const [from, to] of edits) {
    if (html.split(from).length !== 2) throw new Error(`src/index.html: expected exactly one ${from} — update android/build.js`);
    html = html.replace(from, to);
  }
  return html;
}
function androidPage(html) {
  const edits = [
    ['<meta charset="utf-8">', '<meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">'],
    ['<link rel="stylesheet" href="style.css">', '<link rel="stylesheet" href="style.css">\n  <link rel="stylesheet" href="android/android.css">'],
    ['<body>', '<body class="android fullscreen">'],
    ['<script src="app.js"></script>', '<script src="android/config.js"></script>\n  <script src="android/synced.js"></script>\n  <script src="android/capacitor.js"></script>\n  <script src="android/android.js"></script>\n  <script src="app.js"></script>'],
  ];
  return applyEdits(html, edits);
}

function stage() {
  const core = path.join(AND, 'node_modules', '@capacitor', 'core', 'dist', 'capacitor.js');
  if (!fs.existsSync(core)) throw new Error('android/node_modules is missing: run `npm ci` in android/ first');
  fs.rmSync(WWW, { recursive: true, force: true });
  copyDir(SRC, WWW, bundleAudio ? [] : ['audio']);   // the recordings stream from GitHub (SLOKAM_AUDIO_REMOTE)
  const page = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
  fs.writeFileSync(path.join(WWW, 'index.html'), tv ? tvPage(page) : androidPage(page));
  fs.mkdirSync(path.join(WWW, 'android'), { recursive: true });
  for (const f of tv ? ['android.js'] : ['android.js', 'android.css']) fs.copyFileSync(path.join(AND, f), path.join(WWW, 'android', f));
  if (tv) {
    fs.mkdirSync(path.join(WWW, 'tv'), { recursive: true });
    for (const f of ['tv.js', 'tv.css']) fs.copyFileSync(path.join(TVDIR, f), path.join(WWW, 'tv', f));
  }
  // the owner's synced timings, exported from the Windows app's settings and committed (the first of
  // these that exists); without one, every slokam uses its estimated timings
  const synced = ['src/synced.js', 'tv/synced.js'].map((f) => path.join(ROOT, f)).find((f) => fs.existsSync(f));
  if (synced) fs.copyFileSync(synced, path.join(WWW, 'android', 'synced.js'));
  else fs.writeFileSync(path.join(WWW, 'android', 'synced.js'), '// no synced timings committed yet: estimates are used\n');
  console.log(synced ? `Synced timings from ${path.relative(ROOT, synced)}` : 'No synced timings committed (src/synced.js or tv/synced.js): using estimates');
  fs.writeFileSync(path.join(WWW, 'android', 'config.js'),
    `// written by android/build.js\nwindow.SLOKAM_ANDROID = ${JSON.stringify({ bundledAudio: bundleAudio, tv })};\n`);
  // Capacitor's runtime as a plain script (the web app has no bundler): window.Capacitor.registerPlugin
  fs.copyFileSync(core, path.join(WWW, 'android', 'capacitor.js'));
  console.log(`Staged the Android${tv ? ' TV' : ''} web app in ${path.relative(ROOT, WWW)}${path.sep} (recordings ${bundleAudio ? 'included' : 'streamed and saved on the device'})`);
}

const run = (cmd, cmdArgs, cwd) => {
  const r = spawnSync(cmd, cmdArgs, { cwd, stdio: 'inherit', shell: process.platform === 'win32' });
  if (r.error || r.status !== 0) { console.error(`${cmd} ${cmdArgs.join(' ')} failed`); process.exit(1); }
};

stage();
if (wantSync) run('npx', ['cap', 'sync', 'android'], AND);
if (wantApk) {
  const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
  // the web page staged above goes into whichever flavor is built here: build one flavor per staging
  const task = `assemble${FLAVOR[0].toUpperCase()}${FLAVOR.slice(1)}Debug`;
  run(gradlew, [task, '--no-daemon'], NATIVE);
  const built = path.join(NATIVE, 'app', 'build', 'outputs', 'apk', FLAVOR, 'debug', `app-${FLAVOR}-debug.apk`);
  fs.mkdirSync(DIST, { recursive: true });
  fs.copyFileSync(built, path.join(DIST, APK_NAME));
  const mb = (fs.statSync(path.join(DIST, APK_NAME)).size / 1048576).toFixed(0);
  console.log(`Built ${path.relative(ROOT, path.join(DIST, APK_NAME))} (${mb} MB)`);
}
