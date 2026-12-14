#!/usr/bin/env node
// Writes src/synced.js (window.SLOKAM_SYNCED) from the Windows app's settings.json: the owner's synced
// timings, which the TVs and phones always play with and Windows uses for a work it hasn't synced (see
// loadTimings in src/app.js). Only the timings go in: for each work its seq, timings, rev, synced and
// full — no offset (each device keeps its own) and no other settings (window position, scripts, modes).
//
//   node tools/export_synced.js "%APPDATA%\Slokam Player\settings.json"
//
// Each work is checked against the current text: the indices must be lines of the text and the times
// must not go backwards. Timings synced to an older revision are kept as they are; the app migrates
// them on load exactly as the Windows app does (lineMap / removedLines / keepTimingsBefore) or drops them.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC = path.join(__dirname, '..', 'src');
const file = process.argv[2];
if (!file) { console.error('usage: node tools/export_synced.js <settings.json>'); process.exit(1); }
const settings = JSON.parse(fs.readFileSync(file, 'utf8'));

// the texts and the library, loaded as the page loads them
const ctx = { window: {} }; ctx.window.window = ctx.window; vm.createContext(ctx);
const html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
for (const m of html.matchAll(/<script src="(texts\/[^"]+|library\.js)"/g)) vm.runInContext(fs.readFileSync(path.join(SRC, m[1]), 'utf8'), ctx);
const texts = ctx.window.SLOKAM_TEXTS;
const items = ctx.window.SLOKAM_LIBRARY.flatMap((c) => c.items).map((it) => Object.assign({ id: it.text || `n${it.n}` }, it));

const out = {};
const notes = [];
for (const it of items) {
  const m = (settings.slokams || {})[it.id], T = texts[it.text];
  if (!m || !Array.isArray(m.timings) || !Array.isArray(m.seq) || !m.seq.length) { notes.push(`${it.n} ${it.id}: not synced (estimates)`); continue; }
  const problem = m.timings.length !== m.seq.length ? 'seq and timings differ in length'
    : !m.seq.every((i) => Number.isInteger(i) && i >= 0 && T && i < T.lines.length) ? 'a line index is outside the text'
    : !m.timings.every((t, k) => typeof t === 'number' && (k === 0 || t >= m.timings[k - 1])) ? 'times go backwards'
    : null;
  if (problem) { notes.push(`${it.n} ${it.id}: left out — ${problem}`); continue; }
  const rev = m.rev || 1, cur = (T && T.revision) || 1;
  if (rev !== cur) notes.push(`${it.n} ${it.id}: synced to revision ${rev}, text is at ${cur} (the app migrates or drops it)`);
  const e = { seq: m.seq, timings: m.timings, rev };
  if (m.synced != null) e.synced = m.synced;
  if (m.full != null) e.full = m.full;
  out[it.id] = e;
}

const ids = Object.keys(out).sort();
const body = ids.map((id) => `  ${JSON.stringify(id)}: ${JSON.stringify(out[id])}`).join(',\n');
fs.writeFileSync(path.join(SRC, 'synced.js'),
  `// Timings synced in the Windows app (%APPDATA%\\Slokam Player\\settings.json, its "slokams"), one slokam\n`
  + `// per line: { seq, timings, rev, synced, full }. The TV always uses these (it never syncs); the phone apps\n`
  + `// use them too; on Windows they only fill in a work that computer hasn't synced (see loadTimings in app.js).\n`
  + `// Exported ${new Date().toISOString().slice(0, 10)} by tools/export_synced.js — don't edit by hand.\n`
  + `window.SLOKAM_SYNCED = {\n${body},\n};\n`);
console.log(`src/synced.js: ${Object.keys(out).length} of ${items.length} works`);
notes.forEach((n) => console.log('  ' + n));
