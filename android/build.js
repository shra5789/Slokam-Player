#!/usr/bin/env node
// Builds the Android app (Capacitor) from the shared src/ plus the Android layer in android/.
//
//   node android/build.js            stage android/www/ (the web app the APK carries)
//   node android/build.js --sync     … then copy it into the native project (npx cap sync android)
//   node android/build.js --apk      … then build a debug APK: android/dist/SlokamPlayer-debug.apk
//                                     (needs JDK 21 and the Android SDK: ANDROID_HOME, or sdk.dir in
//                                     android/native/local.properties)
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
const APK_NAME = 'SlokamPlayer-debug.apk';

const args = process.argv.slice(2);
const wantApk = args.includes('--apk');
const wantSync = wantApk || args.includes('--sync');
const bundleAudio = args.includes('--bundle-audio');

// which build this is: the commit and time, for the app's "Update available" check (android.js) and its
// version name; GitHub's run number makes the version code rise with every CI build
const gitSha = (() => {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
  const r = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : '';
})();
const builtAt = new Date().toISOString();
const versionName = `${builtAt.slice(0, 10)}-${gitSha.slice(0, 7) || 'local'}`;
const versionCode = process.env.GITHUB_RUN_NUMBER || '1';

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
function androidPage(html) {
  const edits = [
    ['<meta charset="utf-8">', '<meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">'],
    ['<link rel="stylesheet" href="style.css">', '<link rel="stylesheet" href="style.css">\n  <link rel="stylesheet" href="android/android.css">'],
    ['<body>', '<body class="android fullscreen">'],
    ['<script src="app.js"></script>', '<script src="android/config.js"></script>\n  <script src="android/capacitor.js"></script>\n  <script src="android/android.js"></script>\n  <script src="app.js"></script>'],
  ];
  for (const [from, to] of edits) {
    if (html.split(from).length !== 2) throw new Error(`src/index.html: expected exactly one ${from} — update android/build.js`);
    html = html.replace(from, to);
  }
  return html;
}

function stage() {
  const core = path.join(AND, 'node_modules', '@capacitor', 'core', 'dist', 'capacitor.js');
  if (!fs.existsSync(core)) throw new Error('android/node_modules is missing: run `npm ci` in android/ first');
  fs.rmSync(WWW, { recursive: true, force: true });
  copyDir(SRC, WWW, bundleAudio ? [] : ['audio']);   // the recordings stream from GitHub (SLOKAM_AUDIO_REMOTE)
  fs.writeFileSync(path.join(WWW, 'index.html'), androidPage(fs.readFileSync(path.join(SRC, 'index.html'), 'utf8')));
  fs.mkdirSync(path.join(WWW, 'android'), { recursive: true });
  for (const f of ['android.js', 'android.css']) fs.copyFileSync(path.join(AND, f), path.join(WWW, 'android', f));
  fs.writeFileSync(path.join(WWW, 'android', 'config.js'),
    `// written by android/build.js\nwindow.SLOKAM_ANDROID = ${JSON.stringify({ bundledAudio: bundleAudio, build: { sha: gitSha, at: builtAt, name: versionName, code: +versionCode } })};\n`);
  // Capacitor's runtime as a plain script (the web app has no bundler): window.Capacitor.registerPlugin
  fs.copyFileSync(core, path.join(WWW, 'android', 'capacitor.js'));
  console.log(`Staged the Android web app in ${path.relative(ROOT, WWW)}${path.sep} (recordings ${bundleAudio ? 'included' : 'streamed and saved on the phone'})`);
}

const run = (cmd, cmdArgs, cwd) => {
  const env = { ...process.env, SLOKAM_VERSION_CODE: versionCode, SLOKAM_VERSION_NAME: versionName };
  const r = spawnSync(cmd, cmdArgs, { cwd, env, stdio: 'inherit', shell: process.platform === 'win32' });
  if (r.error || r.status !== 0) { console.error(`${cmd} ${cmdArgs.join(' ')} failed`); process.exit(1); }
};

stage();
if (wantSync) run('npx', ['cap', 'sync', 'android'], AND);
if (wantApk) {
  const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
  run(gradlew, ['assembleDebug', '--no-daemon'], NATIVE);
  const built = path.join(NATIVE, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
  fs.mkdirSync(DIST, { recursive: true });
  fs.copyFileSync(built, path.join(DIST, APK_NAME));
  const mb = (fs.statSync(path.join(DIST, APK_NAME)).size / 1048576).toFixed(0);
  console.log(`Built ${path.relative(ROOT, path.join(DIST, APK_NAME))} (${mb} MB), version ${versionName} (${versionCode})`);
}
