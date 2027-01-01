/* Slokam Player — renderer */
(function () {
  const $ = (id) => document.getElementById(id);
  const LIB = window.SLOKAM_LIBRARY;
  const TEXTS = window.SLOKAM_TEXTS || {};
  const REPEAT_WORD = { ta: 'மீண்டும்', sa: 'पुनः' };
  // Script setting: any combination of Tamil script (அ), Latin (A), Devanagari (अ) and Telugu (అ). A work
  // shows each selected script it has: its own script first, full size, the others smaller underneath. If
  // it has none of them, it shows its own script. Latin is each line's "lat" (prapatti.com's romanised
  // edition); the Dēśika stōtras also have Tamil script ("tam") and Telugu script ("tel"), from
  // prapatti.com's Tamil and Telugu editions.
  // Labels and verse words in Latin:
  const LATIN = {
    'தனியன்': 'taniyan', 'तनियन्': 'taniyan', 'பாசுரம்': 'pāsuram', 'श्लोकः': 'ślōkaḥ', 'गायत्री': 'gāyatrī',
    'हरिः ओम्': 'hariḥ ōm', 'மீண்டும்': 'mīṇḍum', 'पुनः': 'punaḥ',
    'बालकाण्डम्': 'bālakāṇḍam', 'अयोध्याकाण्डम्': 'ayōdhyākāṇḍam', 'आरण्यकाण्डम्': 'āraṇyakāṇḍam',
    'किष्किन्धाकाण्डम्': 'kiṣkindhākāṇḍam', 'सुन्दरकाण्डम्': 'sundarakāṇḍam', 'युद्धकाण्डम्': 'yuddhakāṇḍam',
    'उत्तरकाण्डम्': 'uttarakāṇḍam',
    'मङ्गलश्लोकः': 'maṅgalaślōkaḥ', 'नमस्कारश्लोकः': 'namaskāraślōkaḥ', 'फलश्रुतिः': 'phalaśrutiḥ',
  };
  // … and in Tamil script, for the Dēśika stōtras:
  const TAMIL = {
    'तनियन्': 'தனியன்', 'श्लोकः': 'ஶ்லோக:', 'पुनः': 'புந:', 'बालकाण्डम्': 'பா₃லகாண்ட₃ம்', 'अयोध्याकाण्डम्': 'அயோத்₄யாகாண்ட₃ம்',
    'आरण्यकाण्डम्': 'ஆரண்யகாண்ட₃ம்', 'किष्किन्धाकाण्डम्': 'கிஷ்கிந்தா₄காண்ட₃ம்', 'सुन्दरकाण्डम्': 'ஸுந்த₃ரகாண்ட₃ம்',
    'युद्धकाण्डम्': 'யுத்₃த₄காண்ட₃ம்', 'उत्तरकाण्डम्': 'உத்தரகாண்ட₃ம்',
    'मङ्गलश्लोकः': 'மங்க₃லஶ்லோக:', 'नमस्कारश्लोकः': 'நமஸ்காரஶ்லோக:', 'फलश्रुतिः': 'ப₂லஶ்ருதி:',
  };
  // … and in Telugu script (the kāṇḍas as prapatti.com's Telugu edition heads them):
  const TELUGU = {
    'तनियन्': 'తనియన్', 'श्लोकः': 'శ్లోకః', 'पुनः': 'పునః', 'बालकाण्डम्': 'బాలకాండం', 'अयोध्याकाण्डम्': 'అయోధ్యాకాండం',
    'आरण्यकाण्डम्': 'ఆరణ్యకాండం', 'किष्किन्धाकाण्डम्': 'కిష్కింధాకాండం', 'सुन्दरकाण्डम्': 'సుందరకాండం',
    'युद्धकाण्डम्': 'యుద్ధకాండం', 'उत्तरकाण्डम्': 'ఉత్తరకాండం',
    'मङ्गलश्लोकः': 'మంగలశ్లోకః', 'नमस्कारश्लोकः': 'నమస్కారశ్లోకః', 'फलश्रुतिः': 'ఫలశ్రుతిః',
  };
  const SCRIPTS = ['ta', 'te', 'lat', 'sa'];   // அ అ A अ
  const hasTamilScript = (it) => !!it && it.cat.id === 'desika-stotramala';
  // Each kind of work keeps its own choice, and offers only its scripts: the Tamil prabandhams அ A
  // (no Devanagari), the Dēśika stōtras अ அ అ A, the Vēdam अ A (no Tamil or Telugu script).
  const kindOf = (it) => (!it ? 'prabandham' : it.cat.id === 'desika-stotramala' ? 'stotra' : it.cat.id === 'vedam' ? 'vedam' : 'prabandham');
  const OFFERS = { prabandham: ['ta', 'lat'], stotra: ['sa', 'ta', 'te', 'lat'], vedam: ['sa', 'lat'] };
  const DEFAULTS = { prabandham: ['ta'], stotra: ['sa'], vedam: ['sa'] };
  const chosen = (kind) => {
    const c = ((S.scriptsBy || {})[kind] || []).filter((x) => OFFERS[kind].includes(x));
    return c.length ? c : DEFAULTS[kind];
  };
  // the scripts a work is shown in, in order (its own first)
  function shownScripts(it) {
    const kind = kindOf(it), c = chosen(kind);
    return OFFERS[kind].filter((x) => c.includes(x));
  }
  const primary = (it) => shownScripts(it)[0];
  const latinOnly = () => primary(item) === 'lat';
  const inTamil = (it) => hasTamilScript(it) && primary(it) === 'ta';
  const inTelugu = (it) => hasTamilScript(it) && primary(it) === 'te';
  // the name of a work (or of a category, through its first work `it`) in the script it's shown in
  const nameIn = (o, it) => (primary(it) === 'lat' ? o.iast : (inTamil(it) && o.tamil) || (inTelugu(it) && o.telugu) || o.native);
  const nativeName = (it) => nameIn(it, it);
  const nativeLang = (it) => (primary(it) === 'lat' ? it.lang + '-Latn' : inTamil(it) && it.tamil ? 'sa-Taml'
    : inTelugu(it) && it.telugu ? 'sa-Telu' : it.lang);
  // a line in a given script ('ta' on a Sanskrit text is its Tamil-script form, 'te' its Telugu)
  const lineIn = (ln, x) => (x === 'lat' ? ln.lat : x === 'ta' && item.lang === 'sa' ? ln.tam : x === 'te' ? ln.tel : ln.text) || ln.text;
  const langOf = (x) => (x === 'lat' ? item.lang + '-Latn' : x === 'ta' && item.lang === 'sa' ? 'sa-Taml' : x === 'te' ? 'sa-Telu' : item.lang);
  const L = (w) => (!w ? w : latinOnly() ? LATIN[w] || w : inTamil(item) ? TAMIL[w] || w : inTelugu(item) ? TELUGU[w] || w : w);

  // every library entry, with its category's language, by id (the text key, or "n<number>")
  const ITEMS = {};
  LIB.forEach((cat) => cat.items.forEach((it) => {
    it.lang = cat.lang; it.cat = cat;
    it.id = it.text || `n${it.n}`;
    it.available = !!(it.text && TEXTS[it.text] && (it.youtube || it.audio));
    ITEMS[it.id] = it;
  }));
  const DEFAULT_ID = 'mummanikkovai';
  // Anadhyayanam mode: the Divya Prabandhams aren't recited then, so they can't be played.
  // Mārgaḻi mode (only with Anadhyayanam on) lets Tiruppāvai and Tiruppaḷḷiyezucci through.
  const MARGAZHI = ['tiruppavai', 'tiruppalliyezucci'];
  // A front end can block more works by itself (window.SLOKAM_IS_OFF(it): a short reason, or false).
  // Only the owner's Google TV build does (android/tv-sunset.js); nothing else defines it.
  const extraOff = (it) => (typeof window.SLOKAM_IS_OFF === 'function' && window.SLOKAM_IS_OFF(it)) || false;
  const isOff = (it) => (!!S.anadhyayanam && it.cat.id === 'divya' && !(S.margazhi && MARGAZHI.includes(it.id))) || !!extraOff(it);
  const canPlay = (it) => !!it && it.available && !isOff(it);

  // settings live in the Electron main process; fall back to localStorage when opened in a plain browser
  const store = window.widget || {
    getSettings: async () => { try { return JSON.parse(localStorage.getItem('mmk') || '{}'); } catch { return {}; } },
    setSettings: (p) => { try { const s = JSON.parse(localStorage.getItem('mmk') || '{}'); localStorage.setItem('mmk', JSON.stringify({ ...s, ...p })); } catch {} },
    setCompact: (on) => applyCompact(on), hide: () => {}, quit: () => window.close(),
    setFullscreen: (on) => { try { on ? document.documentElement.requestFullscreen() : document.exitFullscreen(); } catch {} applyFullscreen(on); },
    onCompactChanged: () => {}, onCommand: () => {},
    onFullscreenChanged: (fn) => document.addEventListener('fullscreenchange', () => fn(!!document.fullscreenElement)),
  };

  // S.slokams[id] = { seq, timings, offset } — synced timings and offset, per slokam
  const S = { opacity: 0.55, font: 1, loop: true, current: DEFAULT_ID, slokams: {} };

  // The slokam on screen. Playback follows a *timeline*: every recited line in the order the
  // recording says it, so repeated verses appear more than once. seq[e] is the line shown for
  // timeline entry e and times[e] is when it starts.
  let item = null, T = null;
  let seq = [], times = [], estimatedFor = null; // estimatedFor = duration the estimates were made for (null when synced)
  let player = null;
  let entry = -2;       // current timeline entry
  let activeLine = -2;  // line currently highlighted
  let userScrollUntil = 0;
  let sync = null;      // { next, marks: [time | null (skipped)] } while in sync mode

  // ---------- helpers ----------
  const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const mine = () => (S.slokams[item.id] = S.slokams[item.id] || {});
  const offset = () => mine().offset || 0;
  const t0 = (e) => times[e] + offset();
  function entryAt(t) {
    let lo = 0, hi = times.length - 1, ans = -1;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (t0(m) <= t) { ans = m; lo = m + 1; } else hi = m - 1; }
    return ans;
  }
  const isRepeat = (e) => seq.slice(0, e).includes(seq[e]); // a line already recited earlier
  // Tamil works mark a verse that is chanted more than once with ↻ beside its number
  // (Sanskrit works don't get the mark)
  const REPEAT_MARK = '↻';
  // A Tamil work's taniyans are headed the traditional way, by who composed each: "<author> அருளிச்செய்தது",
  // in Latin "composed by <author>". Keyed by how the taniyan's first line begins (its Tamil-script text);
  // authors as acharya.org's Divya Prabandham and Nityānusandhānam editions give them. A taniyan not
  // listed here keeps the plain heading.
  const NATHAMUNI = ['நாதமுனிகள்', 'Nātamunigaḷ'], KURATTAZVAN = ['கூரத்தாழ்வான்', 'Kūrattāḻvāṉ'];
  const BHATTAR = ['பராசர பட்டர்', 'Parāśara Bhaṭṭar'], PANDIYA = ['பாண்டிய பட்டர்', 'Pāṇḍiya Paṭṭar'];
  const UYYAKKONDAR = ['உய்யக்கொண்டார்', 'Uyyakkoṇḍār'], EMPERUMANAR = ['எம்பெருமானார்', 'Emperumāṉār'];
  const VEDAPPIRAN = ['வேதப்பிரான் பட்டர்', 'Vēdappirāṉ Paṭṭar'];
  const TANIYAN_BY = [
    ['சீரொன்று தூப்புல்', ['பிள்ளை லோகாசார்யர்', 'Piḷḷai Lōkācāryar']],
    ['ராமாநுஜ த₃யாபாத்ரம்', ['ப்ரஹ்மதந்த்ர ஸ்வதந்த்ர ஜீயர்', 'Brahmatantra Svatantra Jīyar']],
    ['கு₃ருமுக₂மநதீ₄த்ய', NATHAMUNI], ['மின்னார் தட மதிள்', PANDIYA], ['பாண்டியன் கொண்டாட', PANDIYA],
    ['லக்ஷ்மீநாத₂ஸமாரம்பா₄ம்', KURATTAZVAN], ['யோ நித்யமச்யுத', KURATTAZVAN],
    ['மாதா பிதா யுவதய', ['ஆளவந்தார்', 'Āḷavandār']], ['பூ₄தம் ஸரஶ்ச', BHATTAR],
    ['தமேவமத்வா', ['திருமாலையாண்டான்', 'Tirumālaiyāṇḍāṉ']],
    ['மண்டங்குடியென்பர்', ['திருவரங்கப்பெருமாள் அரையர்', 'Tiruvaraṅgapperumāḷ Araiyar']],
    ['நீளாதுங்க₃', BHATTAR], ['அன்னவயல் புதுவை', UYYAKKONDAR], ['சூடிக் கொடுத்த', UYYAKKONDAR],
    ['ஆபாத₃சூட₃', ['பெரிய நம்பி', 'Periya Nambi']], ['காட்டவே கண்ட', ['திருமலை நம்பி', 'Tirumalai Nambi']],
    ['அவிதி₃த விஷயாந்தர', NATHAMUNI], ['வேறொன்றும் நான் அறியேன்', NATHAMUNI],
    ['முன்னை வினை அகல', VEDAPPIRAN], ['நயம் தரு பேர் இன்பம்', VEDAPPIRAN],
    ['சொல்லின் தொகை', ['அபியுக்தர்', 'Abhiyuktar']],
    ['அல்லிநாள் தாமரை', ['திருக்கண்ணமங்கையாண்டான்', 'Tirukkaṇṇamaṅgaiyāṇḍāṉ']],
    ['வாழி பரகாலன்', EMPERUMANAR], ['கலயாமி கலித்₄வம்ஸம்', ['திருக்கோட்டியூர் நம்பி', 'Tirukkōṭṭiyūr Nambi']],
    ['நெஞ்சுக்கிருள் கடி', KURATTAZVAN], ['எங்கள் கதியே', ['எம்பார்', 'Embār']],
  ];
  // the heading of verse v of text t (a taniyan's by its author), in the script shown
  function verseName(t, v) {
    const w = t.labels && t.labels[v];
    if (w === 'தனியன்') {
      const first = (t.lines.find((l) => l.v === v) || {}).text || '';
      const hit = TANIYAN_BY.find(([start]) => first.startsWith(start));
      if (hit) return latinOnly() ? `composed by ${hit[1][1]}` : `${hit[1][0]} அருளிச்செய்தது`;
    }
    return L(w);
  }
  // the number shown for a verse (texts can show two printed verses as one, e.g. Tirupallāṇḍu 1)
  const shownNum = (v) => (T.num && T.num[v] != null ? T.num[v] : v);
  function chantedAgain(v) {
    if (item.lang !== 'ta' || !(v > 0)) return false;
    // a verse traditionally chanted twice that the recording doesn't repeat (library item's readingRepeats)
    if (S.reading && item.readingRepeats && item.readingRepeats.includes(v)) return true;
    const firstLine = T.lines.findIndex((l) => l.v === v);
    return seq.filter((i) => i === firstLine).length > 1;
  }
  function label(e) {
    if (e < 0 || e >= seq.length) return '';
    const v = T.lines[seq[e]].v;
    const num = chantedAgain(v) ? `${shownNum(v)} ${REPEAT_MARK}` : shownNum(v);
    const name = verseName(T, v) || `${L(T.verseWord)} ${num} / ${T.verseCount}`.trim();
    return name + (isRepeat(e) ? ' · ' + L(REPEAT_WORD[item.lang]) : '');
  }
  let toastTimer;
  function toast(msg, ms = 3500) {
    const el = $('toast'); el.textContent = msg; el.classList.remove('hidden');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.add('hidden'), ms);
  }
  function save(patch) { Object.assign(S, patch); store.setSettings(patch); }
  const saveMine = (patch) => { Object.assign(mine(), patch); save({ slokams: S.slokams }); };

  // default playback order: each verse in `order`, all of its lines
  // (a line marked rep — Tiruvezukūṟṟirukkai's செல்வம் மல்கு — is chanted twice in a row)
  // (a line marked group: n starts n lines chanted twice together — Raghuvīra Gadyam's
  //  श्रीरामभद्र ! नमस्ते पुनस्ते नमः !)
  function defaultSeq() {
    return T.order.flatMap((v) => {
      const idx = T.lines.map((l, i) => (l.v === v ? i : -1)).filter((i) => i >= 0);
      const out = [];
      for (let k = 0; k < idx.length; k++) {
        const l = T.lines[idx[k]];
        if (l.group) { const g = idx.slice(k, k + l.group); out.push(...g, ...g); k += l.group - 1; }
        else if (l.rep) out.push(idx[k], idx[k]);
        else out.push(idx[k]);
      }
      return out;
    });
  }

  // Estimated start times, spread over the recording by how many letters each line has,
  // with a short pause between verses. Sync mode replaces these with exact ones.
  function estimate(s, dur) {
    const letters = (txt) => (txt.match(/\p{L}/gu) || []).length;
    const gap = (k) => (k > 0 && s[k] !== s[k - 1] + 1 && s[k] !== s[k - 1] ? 8 : 0);
    const w = s.map((i, k) => letters(T.lines[i].text) + 3 + gap(k));
    const start = Math.min(3, dur * 0.01), end = dur - Math.min(6, dur * 0.015);
    const scale = (end - start) / w.reduce((a, b) => a + b, 0);
    let t = start;
    return s.map((i, k) => { t += gap(k) * scale; const at = t; t += (w[k] - gap(k)) * scale; return Math.round(at * 100) / 100; });
  }
  const knownDuration = () => (player && player.duration() > 1 ? player.duration() : item.duration || 600);

  // a text's `revision` goes up when its lines change; timings synced to an older revision point
  // at the wrong lines, so they're dropped
  const revision = () => T.revision || 1;
  let keptNotice = false;   // loadTimings just kept older timings and said so; skip the generic reminder
  function loadTimings() {
    // The owner's synced timings, exported from the Windows app (src/synced.js, SLOKAM_SYNCED): a front
    // end that never syncs (the TV: SLOKAM_SYNCED_WINS) always takes them; otherwise they only fill in
    // a work this device has no timings for. The device keeps its own offset. Older revisions go
    // through the migrations below like any saved timings.
    const shared = window.SLOKAM_SYNCED && window.SLOKAM_SYNCED[item.id];
    if (shared && Array.isArray(shared.seq) && Array.isArray(shared.timings)) {
      const own = mine();
      if (window.SLOKAM_SYNCED_WINS || !(Array.isArray(own.timings) && Array.isArray(own.seq))) {
        Object.assign(own, { seq: shared.seq.slice(), timings: shared.timings.slice(), rev: shared.rev,
          synced: shared.synced, full: shared.full });
      }
    }
    const m = mine();
    const has = Array.isArray(m.timings) && Array.isArray(m.seq);
    let stale = has && (m.rev || 1) !== revision();
    // A text update that moved lines about, added some or took some out, with the recording unchanged:
    // lineMap[oldRev][old line index] = new line index (-1: taken out). Old timings follow their lines;
    // entries for new lines, or new repeats of a line, get times spread over the gap they fall in
    // (estimates, until re-synced).
    const lineMap = stale && T.lineMap && T.lineMap[m.rev || 1];
    if (lineMap && m.timings.length === m.seq.length) {
      const done = m.full === false ? (m.synced || 0) : m.seq.length;
      const old = [];
      m.seq.forEach((i, k) => { const j = lineMap[i]; if (j != null && j >= 0) old.push({ i: j, t: m.timings[k], done: k < done }); });
      const known = new Set(lineMap.filter((j) => j != null && j >= 0));
      const out = []; let o = 0; const seen = new Set();
      for (const i of defaultSeq()) {
        if (o < old.length && old[o].i === i) { seen.add(i); out.push(old[o++]); }
        // a new line, or a line now said once more (a new repeat): estimated
        else if (!known.has(i) || seen.has(i)) out.push({ i, t: null, done: true });
        // else: a line the old sync skipped stays skipped
      }
      while (o < old.length) out.push(old[o++]);
      // spread the new entries evenly between the known times around them
      for (let k = 0; k < out.length; k++) {
        if (out[k].t != null) continue;
        let e = k; while (e < out.length && out[e].t == null) e++;
        const a = k > 0 ? out[k - 1].t : 0, b = e < out.length ? out[e].t : a + 4 * (e - k + 1);
        for (let x = k; x < e; x++) out[x].t = Math.round((a + (b - a) * (x - k + 1) / (e - k + 1)) * 100) / 100;
        k = e;
      }
      let synced2 = 0; while (synced2 < out.length && out[synced2].done) synced2++;
      saveMine({ seq: out.map((x) => x.i), timings: out.map((x) => x.t), rev: revision(), synced: m.full === false ? synced2 : out.length, full: m.full });
      stale = false; keptNotice = true;
      setTimeout(() => toast(`${item.iast} was updated. Your timings are kept; any new lines have estimated times — re-sync if they’re off.`, 8000), 600);
    }
    // A text update that only took some lines out (a taniyan the recording doesn't recite) leaves the
    // recording as it was: drop those lines' timings and keep all the others, pointed at the new lines.
    const removed = stale && T.removedLines && T.removedLines[m.rev || 1];
    if (removed && m.timings.length === m.seq.length) {
      // [first old line index, count], or a list of them
      const ranges = Array.isArray(removed[0]) ? removed : [removed];
      const gone = (i) => ranges.some(([at, n]) => i >= at && i < at + n);
      const shift = (i) => ranges.reduce((d, [at, n]) => d + (i >= at + n ? n : 0), 0);
      const done = m.full === false ? (m.synced || 0) : m.seq.length;
      const seq2 = [], times2 = []; let synced2 = 0;
      m.seq.forEach((i, k) => {
        if (gone(i)) return;
        seq2.push(i - shift(i)); times2.push(m.timings[k]);
        if (k < done) synced2++;
      });
      saveMine({ seq: seq2, timings: times2, rev: revision(), synced: synced2, full: m.full });
      stale = false; keptNotice = true;
      setTimeout(() => toast(`Some lines that aren’t recited were taken out of ${item.iast}. Your timings for the rest are kept.`, 7000), 600);
    }
    // A text update that only changed the order near the end can say that older timings are still
    // right up to a given verse: keep those and leave the rest to be synced (as a partial sync).
    const keepBefore = stale && T.keepTimingsBefore && T.keepTimingsBefore[m.rev || 1];
    if (keepBefore && m.timings.length === m.seq.length) {
      const firstLine = T.lines.findIndex((l) => l.v === keepBefore);
      let k = 0;
      while (k < m.seq.length && m.seq[k] < firstLine && m.seq[k] >= 0) k++;
      const fresh = defaultSeq();
      const from = fresh.findIndex((i) => i >= firstLine);
      if (k > 0 && from >= 0) {
        const keptSeq = m.seq.slice(0, k), keptTimes = m.timings.slice(0, k);
        const restSeq = fresh.slice(from);
        const est = estimate(fresh, knownDuration()).slice(from);
        const shift = Math.max(0, keptTimes[k - 1] + 2 - est[0]);   // keep the rest after what's kept
        const wasDone = m.full === false ? Math.min(m.synced || 0, k) : k;
        saveMine({
          seq: keptSeq.concat(restSeq), timings: keptTimes.concat(est.map((t) => Math.round((t + shift) * 100) / 100)),
          rev: revision(), synced: wasDone, full: false,
        });
        stale = false; keptNotice = true;
        setTimeout(() => toast(`${item.iast} was updated from ${T.verseWord} ${keepBefore} on. Your timings before that are kept — press R to sync the rest.`, 9000), 600);
      }
    }
    if (stale) {
      saveMine({ timings: null, seq: null, rev: null });
      setTimeout(() => toast(`The text of ${item.iast} was updated, so your synced timings for it no longer fit. Please run Sync timings again.`, 9000), 600);
    }
    const ok = !stale && has && m.timings.length === m.seq.length && m.seq.length > 0
      && m.seq.every((i) => Number.isInteger(i) && i >= 0 && i < T.lines.length);
    if (ok) { seq = m.seq.slice(); times = m.timings.slice(); estimatedFor = null; }
    else { seq = defaultSeq(); const d = knownDuration(); times = estimate(seq, d); estimatedFor = d; }
  }

  // ---------- render lyrics ----------
  let lis = [];
  // ⋆⋆ at the middle of each pāsuram of a Tamil work, where the chant divides: after half of its
  // lines (each printed line is split at its ⋆ into two), rounded up — where prapatti.com prints its red
  // ⋆⋆ in the Dēśika prabandhams. A library item's halfAt gives the few that differ:
  // {v: lines}, or {v: [line, words]} for one that falls after a word partway through a line.
  // Taniyans are left unmarked. Returns line index -> words of that line before the ⋆⋆ (Infinity: all).
  function halfMarks() {
    const out = new Map();
    if (item.lang !== 'ta') return out;
    const by = new Map();
    T.lines.forEach((l, i) => { if (l.v > 0) { if (!by.has(l.v)) by.set(l.v, []); by.get(l.v).push(i); } });
    by.forEach((idx, v) => {
      if (idx.length < 2) return;
      const fix = item.halfAt && item.halfAt[v];
      if (fix === 0) return;   // halfAt 0: no ⋆⋆ in that verse
      if (Array.isArray(fix)) out.set(idx[fix[0] - 1], fix[1]);
      else out.set(idx[(fix || Math.ceil(idx.length / 2)) - 1], Infinity);
    });
    return out;
  }

  // Taniyans the recording doesn't chant, shown only in reading mode, ahead of the work: a library item's
  // readingTaniyans: { from: <text id>, v: [verse numbers there] } borrows them from another text that has
  // them. They are not part of T.lines (nor of lis), so nothing about playback or timings changes.
  function buildReadingTaniyans(ol) {
    const rt = item.readingTaniyans, src = rt && window.SLOKAM_TEXTS[rt.from];
    if (!src) return;
    rt.v.forEach((v) => src.lines.filter((ln) => ln.v === v).forEach((ln, k) => {
      const li = document.createElement('li');
      li.className = 'line reading-only';
      if (k === 0) { li.classList.add('verse-start'); li.dataset.verse = verseName(src, v) || L('தனியன்'); }
      shownScripts(item).forEach((x, j) => {
        const el = document.createElement('span');
        el.className = (j === 0 ? 'txt' : 'sub') + ' script-' + x;
        el.textContent = lineIn(ln, x); el.lang = langOf(x);
        li.appendChild(el);
      });
      ol.appendChild(li);
    }));
  }

  function buildLines() {
    const ol = $('lines'); ol.innerHTML = ''; lis = [];
    const halves = halfMarks();
    ol.lang = item.lang;
    buildReadingTaniyans(ol);
    T.lines.forEach((ln, i) => {
      const li = document.createElement('li');
      li.className = 'line';
      if (i === 0 || (T.lines[i - 1].v !== ln.v && (ln.v < 0 || shownNum(T.lines[i - 1].v) !== shownNum(ln.v)))) {
        li.classList.add('verse-start');
        li.dataset.v = ln.v;
      }
      // inline span: when a line wraps, its background is laid out as one continuous strip,
      // so the highlight sweeps the first row and then the second instead of both at once
      if (ln.rep) li.classList.add('line-repeat'); // shown with ↻ in front
      // a taniyan the recording chants that isn't read with the work (library item's readingHide: verse numbers)
      if (item.readingHide && item.readingHide.includes(ln.v)) li.classList.add('playback-only');
      // the line in each script the Script setting shows: the first full size (and highlighted), the
      // others smaller underneath
      shownScripts(item).forEach((x, k) => {
        const el = document.createElement('span');
        el.className = (k === 0 ? 'txt' : 'sub') + ' script-' + x;
        const s = lineIn(ln, x), at = halves.get(i);
        if (at === undefined) el.textContent = s;
        else {
          // the ⋆⋆ after the same word in every script (their words line up one to one)
          const ws = s.split(' '), cut = Math.min(at, ws.length);
          const star = document.createElement('span');
          star.className = 'half-mark'; star.textContent = ' ⋆⋆'; star.setAttribute('aria-hidden', 'true');
          el.append(ws.slice(0, cut).join(' '), star);
          if (cut < ws.length) el.append(' ' + ws.slice(cut).join(' '));
        }
        el.lang = langOf(x);
        li.appendChild(el);
      });
      li.addEventListener('click', () => {
        if (sync || !player) return;
        // a repeated line has several timeline entries: jump to the one nearest the current position
        const now = player.time();
        let best = -1;
        seq.forEach((l, e) => { if (l === i && (best < 0 || Math.abs(t0(e) - now) < Math.abs(t0(best) - now))) best = e; });
        if (best >= 0) { player.seek(t0(best) + 0.01); player.play(); userScrollUntil = 0; }
      });
      ol.appendChild(li); lis.push(li);
    });
    markVerses();
  }
  // the small verse number shown above each verse, with ↻ when it's chanted again
  function markVerses() {
    let prev;
    lis.forEach((li) => {
      if (li.dataset.v === undefined) { prev = undefined; return; }
      const v = +li.dataset.v;
      const base = verseName(T, v) || shownNum(v);
      const again = chantedAgain(v);
      // (reading mode marks it before the first word instead, not beside the number)
      li.dataset.verse = again && !S.reading ? `${base} ${REPEAT_MARK}` : base;
      // in reading mode, a verse chanted again also gets ↻ before its first word
      li.classList.toggle('again-first', !!(S.reading && again && v !== prev));
      prev = v;
    });
  }

  function scrollToLine(line, smooth) {
    const vp = $('viewport');
    const li = lis[Math.max(line, 0)];
    if (!li) return;
    // keep the whole line (even when it wraps) clear of the faded top edge
    const H = vp.clientHeight;
    let lead = isFull() ? H * 0.36 : Math.max(H * 0.24, 30);
    // A line too tall for the room below that (several scripts at once) goes higher, so all of it is in the
    // clear (unfaded) part of the lyrics; never into the faded top edge. A front end with other fades
    // declares that part as fractions of the height: --lyrics-clear-top / --lyrics-clear-bottom.
    const clear = () => {
      const cs = getComputedStyle(vp), frac = (name, d) => { const v = parseFloat(cs.getPropertyValue(name)); return isNaN(v) ? d : v; };
      return [H * frac('--lyrics-clear-top', isFull() ? 0.22 : 0.16), H * frac('--lyrics-clear-bottom', isFull() ? 0.74 : 0.8)];
    };
    const tall = li.offsetHeight * 1.08;   // (the current line is drawn a little larger)
    // Taller than the whole clear part (many scripts at a large text size): the viewport gets .tall-line, for
    // which a front end can thin its fades and declare the larger clear part, so the line still shows whole.
    // (Decided against the usual clear part, so the larger one can't switch it straight back off.)
    vp.classList.remove('tall-line');
    let [clearTop, clearBottom] = clear();
    if (tall > clearBottom - clearTop) { vp.classList.add('tall-line'); [clearTop, clearBottom] = clear(); }
    // (drawn larger about its middle, it reaches past its box by half the difference at the top and bottom)
    const grow = (tall - li.offsetHeight) / 2;
    if (lead + li.offsetHeight + grow > clearBottom) lead = Math.max(clearTop + grow, clearBottom - li.offsetHeight - grow);
    const top = li.offsetTop - lead;
    // smoothly only over a short way: after a text-size change the same line can be thousands of pixels off
    vp.scrollTo({ top, behavior: smooth && Math.abs(top - vp.scrollTop) < H * 1.5 ? 'smooth' : 'auto' });
  }

  // ---------- keeping the reader's place ----------
  // Turning the phone, a text-size or script change, Reset all settings, the controls appearing or going:
  // anything that changes the lyrics' layout leaves the same scroll offset pointing at other text. So the
  // place is kept as a line (the one at the top of the clear part, and how far into it), noted on every
  // scroll and put back whenever the layout changes. While the lyrics follow the recording (playing or
  // paused, and not scrolled by hand since the line last moved), the current line is kept in place instead.
  let anchor = null;          // { i: line index, frac: 0–1 into that line }
  let scrolledByHand = false; // the reader moved the lyrics since they last followed the recording
  let layoutSig = '';
  const clearTopPx = () => {
    const vp = $('viewport'), v = parseFloat(getComputedStyle(vp).getPropertyValue('--lyrics-clear-top'));
    return vp.clientHeight * (isNaN(v) ? (isFull() ? 0.22 : 0.16) : v);
  };
  const sigNow = () => { const vp = $('viewport'); return `${vp.clientWidth}x${vp.clientHeight}:${$('lines').offsetHeight}`; };
  function noteAnchor() {
    if (!lis.length) return;
    const y = $('viewport').scrollTop + clearTopPx();
    let lo = 0, hi = lis.length - 1;
    // (lines hidden in this mode — readingHide, taniyans the reading mode leaves out — have no height and sit
    // at offset 0: step past them, so the search and the place stay on lines that show)
    const shows = (k) => lis[k].offsetHeight > 0;
    while (lo < hi) {
      let m = (lo + hi + 1) >> 1;
      while (m < hi && !shows(m)) m++;
      if (shows(m) && lis[m].offsetTop <= y) lo = m; else hi = m - 1;
    }
    while (lo < lis.length - 1 && !shows(lo)) lo++;
    const li = lis[lo];
    anchor = { i: lo, frac: Math.max(0, Math.min(1, (y - li.offsetTop) / Math.max(1, li.offsetHeight))) };
  }
  function restoreAnchor() {
    if (!anchor || !lis[anchor.i]) return;
    let i = anchor.i, frac = anchor.frac;
    while (i < lis.length - 1 && !lis[i].offsetHeight) { i++; frac = 0; }   // a line hidden now: the next one that shows
    const li = lis[i], vp = $('viewport');
    // at once, even where the lyrics scroll smoothly (reading mode): positions on the way would be noted
    // as the place
    const was = vp.style.scrollBehavior;
    vp.style.scrollBehavior = 'auto';
    vp.scrollTop = li.offsetTop + frac * li.offsetHeight - clearTopPx();
    vp.style.scrollBehavior = was;
  }
  const followsRecording = () => !reading() && !!player && activeLine >= 0 && !scrolledByHand && !sync;
  function keepPlace() {
    if (followsRecording()) scrollToLine(activeLine, false); else restoreAnchor();
    layoutSig = sigNow();
  }
  // a layout change: put the place back (once the new layout is known)
  function layoutChanged() {
    if (!lis.length) return;
    if (sigNow() === layoutSig) return;
    keepPlace();
  }

  // highlight timeline entry e; `scrollLine` overrides which line to keep in view (used by sync mode)
  function setEntry(e, scrollLine) {
    if (e === entry && scrollLine === undefined) return;
    const changed = e !== entry;
    entry = e;
    const line = e < 0 ? -1 : seq[e];
    const prevLine = activeLine;
    activeLine = line;
    lis.forEach((li, k) => {
      li.classList.toggle('active', k === line);
      li.classList.toggle('past', k < line); // on a repeat, lines after it light back up as "to come"
    });
    $('verseLabel').textContent = label(e);
    $('pillText').textContent = line < 0 ? nativeName(item) : lineIn(T.lines[line], primary(item));
    $('pillText').lang = line < 0 ? nativeLang(item) : langOf(primary(item));
    if (changed && performance.now() > userScrollUntil) {
      const target = scrollLine != null ? scrollLine : line;
      scrollToLine(target, Math.abs(target - prevLine) < 14);
      scrolledByHand = false;
    }
  }

  // ---------- main loop ----------
  let adShown = false;
  let wasPlaying = false;
  let dragFrac = null;   // 0–1 while the seek dot is being dragged
  function tick() {
    if (player && item) {
      const t = player.time();
      const dur = player.duration();
      // estimates were spread over a guessed length: redo them once the real length is known
      if (estimatedFor != null && dur > 1 && Math.abs(dur - estimatedFor) > 1 && !sync) {
        times = estimate(seq, dur); estimatedFor = dur; entry = -2;
      }
      const ad = player.adPlaying && player.adPlaying();
      if (ad && !adShown) toast('An ad is playing on YouTube — the lyrics will continue when it ends.', 6000);
      adShown = ad;
      if (sync && !player.playing() && t >= dur - 0.5) finishSync(); // recording ended mid-sync
      if (advanceIfEnded()) return requestAnimationFrame(tick);
      if (sync) {
        const targetLine = seq[sync.next];
        if (sync.shown !== sync.next) {
          sync.shown = sync.next;
          entry = -2; // force refresh
          setEntry(sync.next - 1, targetLine != null ? targetLine : undefined);
          lis.forEach((li, k) => li.classList.toggle('target', k === targetLine));
          $('syncNext').textContent = sync.next < seq.length ? 'Next: ' + label(sync.next) : '';
        }
      } else {
        const e = entryAt(t);
        setEntry(e);
        if (e >= 0) {
          const end = e + 1 < times.length ? t0(e + 1) : Math.min(t0(e) + 6, dur);
          const p = Math.max(0, Math.min(1, (t - t0(e)) / Math.max(0.3, end - t0(e))));
          lis[seq[e]].style.setProperty('--p', (p * 100).toFixed(2) + '%');
        }
      }
      if (player.playing() !== document.body.classList.contains('playing')) updatePlayButtons();
      $('time').textContent = fmt(t);
      $('duration').textContent = fmt(dur);
      // while the dot is being dragged, show where it is rather than where playback is
      const frac = dragFrac != null ? dragFrac : (dur > 0 ? t / dur : 0);
      $('progressFill').style.width = (100 * frac).toFixed(2) + '%';
      $('progressKnob').style.left = (100 * frac).toFixed(2) + '%';
      if (dragFrac != null) $('time').textContent = fmt(dragFrac * dur);
    }
    requestAnimationFrame(tick);
  }

  // with looping off, a slokam that plays to the end is followed by the next one
  function advanceIfEnded() {
    if (!player) return false;
    const nowPlaying = player.playing(), t = player.time(), dur = player.duration();
    if (wasPlaying && !nowPlaying && !sync && !S.loop && dur > 1 && t >= dur - 1) {
      wasPlaying = false;
      stepTrack(1, true);
      return true;
    }
    wasPlaying = nowPlaying;
    return false;
  }

  function updatePlayButtons() {
    const on = !!(player && player.playing());
    const icon = on ? '❚❚' : '▶';
    document.body.classList.toggle('playing', on);
    $('btnPlay').textContent = icon; $('pillPlay').textContent = icon;
    notifyChange();
  }
  function togglePlay() { if (!player) return; player.playing() ? player.pause() : player.play(); setTimeout(updatePlayButtons, 50); }
  function jumpLine(d) {
    if (reading()) return readScroll(d);   // reading mode: the text just scrolls
    if (!player) return;
    const base = entry < 0 ? -1 : entry;
    const target = Math.max(0, Math.min(times.length - 1, base + d));
    // "previous" restarts the current line if we're more than 2s into it
    const e = d < 0 && entry >= 0 && player.time() - t0(entry) > 2 ? entry : target;
    player.seek(t0(e) + 0.01); userScrollUntil = 0;
    setEntry(e); // update now so quick repeated presses keep stepping
  }

  // ---------- seeking by verse ----------
  // The verse (ślōka / pāsuram / taniyan) recited at time t: its name and the time its first line
  // starts. A verse chanted again is its own stretch: walking back stops where an earlier pass ends.
  function verseAt(e) {
    if (e < 0 || e >= seq.length) return null;
    const v = T.lines[seq[e]].v;
    let a = e;
    while (a > 0 && T.lines[seq[a - 1]].v === v && seq[a - 1] < seq[a]) a--;
    let b = e;
    while (b + 1 < seq.length && T.lines[seq[b + 1]].v === v && seq[b + 1] > seq[b]) b++;
    const name = verseName(T, v) || `${L(T.verseWord)} ${shownNum(v)}`.trim();
    // a second recitation gets ↻ in the seek bubble even where the lyrics themselves don't mark repeats (the Sanskrit works)
    return { e: a, last: b, v, start: t0(a), name: name + (isRepeat(a) ? ` ${REPEAT_MARK}` : '') };
  }
  const verseAtTime = (t) => verseAt(entryAt(t)) || verseAt(0) && { ...verseAt(0), start: 0 };
  function showSeekTip(frac, text) {
    if (!player || !times.length) return;
    clearTimeout(seekTipTimer);
    const v = text ? null : verseAtTime(frac * player.duration());
    const tip = $('seekTip');
    tip.textContent = text || (v ? v.name : '');
    tip.lang = item.lang;
    tip.classList.toggle('hidden', !tip.textContent);
    // over the dot, but kept inside the window at either end of the line
    const bar = $('progress').getBoundingClientRect(), w = tip.offsetWidth, x = bar.left + frac * bar.width;
    const cx = Math.max(w / 2 + 4, Math.min(window.innerWidth - w / 2 - 4, x));
    tip.style.left = (cx - bar.left) + 'px';
    tip.style.setProperty('--arrow', (x - cx) + 'px');
  }
  let seekTipTimer;
  function hideSeekTip(ms) { clearTimeout(seekTipTimer); seekTipTimer = setTimeout(() => $('seekTip').classList.add('hidden'), ms || 0); }
  // the next / previous verse's start (TV remotes: ← → on the seek line); "previous" goes to the
  // start of the verse being recited if it's more than 2 s in
  function seekVerse(d) {
    if (!player || sync || !times.length) return;
    const now = player.time(), cur = verseAtTime(now);
    let target;
    if (!cur || entryAt(now) < 0) target = d > 0 ? verseAt(0) : null;
    else if (d > 0) target = verseAt(cur.last + 1);
    else target = now - cur.start > 2 ? cur : verseAt(cur.e - 1) || cur;
    const t = target ? target.start : 0;
    player.seek(t + 0.01); entry = -2; userScrollUntil = 0;
    showSeekTip(player.duration() ? t / player.duration() : 0, target ? target.name : '');
    hideSeekTip(1500);
  }

  // ---------- sync mode ----------
  // Walks the timeline in playback order (repeats included). Space marks the start of the
  // highlighted line; S skips it if the recording doesn't actually say it there.
  // resume = carry on from where a partial sync stopped, keeping the lines already marked
  function startSync(resume) {
    if (!player) return;
    closeSheet();
    const done = resume === true ? syncedCount() : 0;
    sync = { next: done, marks: times.slice(0, done).map((t, k) => t0(k)), shown: -1 };
    document.body.classList.add('syncing');
    $('syncBanner').classList.remove('hidden');
    player.loop = false;
    // replay from the start of the last line already marked, so the next one can be caught as it begins
    player.seek(done > 0 ? t0(done - 1) : 0); player.play();
    userScrollUntil = 0;
  }
  // how many lines at the start of the timeline have been marked by hand, for a partial sync
  function syncedCount() {
    const m = mine();
    if (!Array.isArray(m.timings) || m.full !== false) return 0;
    return Math.min(m.synced || 0, seq.length);
  }
  function lastMark() {
    for (let k = sync.marks.length - 1; k >= 0; k--) if (sync.marks[k] != null) return sync.marks[k];
    return null;
  }
  function mark() {
    if (!sync) return;
    const prev = lastMark();
    sync.marks[sync.next] = prev == null ? player.time() : Math.max(player.time(), prev + 0.1);
    sync.next++;
    if (sync.next >= seq.length) finishSync();
  }
  function skip() {
    if (!sync) return;
    sync.marks[sync.next] = null;
    sync.next++;
    if (sync.next >= seq.length) finishSync();
  }
  function undoMark() {
    if (!sync || sync.next === 0) return;
    const wasMark = sync.marks[sync.next - 1] != null;
    sync.next--; sync.marks.length = sync.next;
    // replay from the start of the last kept line so the redone mark lands after it
    if (wasMark) { const lm = lastMark(); player.seek(lm != null ? lm : 0); }
  }
  function finishSync(discard) {
    if (!sync) return;
    const n = sync.marks.length;
    const total = seq.length;
    const skipped = sync.marks.filter((m) => m == null).length;
    if (n > 0 && !discard) {
      const newSeq = [], newTimes = [];
      let delta = 0;
      for (let k = 0; k < n; k++) {
        if (sync.marks[k] == null) continue; // skipped: not in this recording
        newSeq.push(seq[k]); newTimes.push(sync.marks[k]);
        delta = sync.marks[k] - t0(k);
      }
      // shift the not-yet-synced lines so they keep their relative spacing
      for (let k = n; k < seq.length; k++) { newSeq.push(seq[k]); newTimes.push(t0(k) + delta); }
      seq = newSeq;
      times = newTimes.map((t) => Math.round(t * 100) / 100);
      estimatedFor = null;
      const marked = sync.marks.filter((m) => m != null).length;
      saveMine({ timings: times, seq, offset: 0, rev: revision(), synced: marked, full: n === total });
      markVerses();
      $('offVal').textContent = '0.0s';
      toast((n === total ? 'Timings saved for every line ✓' : `Saved ${n} of ${total} lines — run Sync again later to finish.`)
        + (skipped ? ` Skipped ${skipped} line${skipped > 1 ? 's' : ''} not in the recording.` : ''));
    }
    sync = null;
    document.body.classList.remove('syncing');
    $('syncBanner').classList.add('hidden');
    lis.forEach((li) => li.classList.remove('target'));
    entry = -2;
    if (player) player.loop = !!S.loop;
    updateTimingNote();
  }

  // ---------- settings sheet ----------
  // ---------- reading mode: just the text, all in white, scrolled by hand ----------
  function applyReading(changed) {
    const on = reading();
    // the place, taken before the layout changes (and after any change just made, e.g. by Reset all settings):
    // on, the line being recited (or the one in view); off, the one being read, where the recording then starts
    let keep = null;
    if (item && changed) {
      if (sigNow() !== layoutSig) keepPlace();
      if (on && activeLine >= 0 && !scrolledByHand) keep = { i: activeLine, frac: 0 }; else { noteAnchor(); keep = anchor; }
    }
    document.body.classList.toggle('reading', on);
    if (!item || !changed) return;
    markVerses();
    if (sync) finishSync(true);
    autoplay = false;
    resumeLine = !on && keep ? keep.i : null;
    loadPlayer();                          // off: load the recording again (paused); on: drop it
    entry = -2; activeLine = -2; setEntry(-1);
    lis.forEach((li) => { li.classList.remove('active', 'past'); li.style.removeProperty('--p'); });
    anchor = keep; scrolledByHand = !on; restoreAnchor(); layoutSig = sigNow();
    const touch = !document.body.classList.contains('tv') && window.matchMedia && matchMedia('(pointer: coarse)').matches;
    toast(on ? (touch ? 'Reading mode: text only. Swipe to scroll.' : 'Reading mode: text only. Scroll, or use ↑ ↓.') : 'Reading mode off.', 3500);
  }
  // ↑ ↓ (and Page Up / Down) in reading mode: scroll by about a verse, or a screen
  function readScroll(d, page) {
    const v = $('viewport');
    scrolledByHand = true;
    v.scrollBy({ top: d * (page ? v.clientHeight * 0.85 : Math.max(60, v.clientHeight * 0.3)), behavior: 'smooth' });
  }

  function applyLook() {
    document.documentElement.style.setProperty('--bg-a', S.opacity);
    document.documentElement.style.setProperty('--scale', S.font);
    applyScript();
    if (item) $('offVal').textContent = (offset() >= 0 ? '+' : '') + offset().toFixed(1) + 's';
    if (player) {
      player.loop = !!S.loop && !sync;
    }
    entry = -2; // refresh pill text
  }
  function applyScript() {
    const kind = kindOf(item), c = chosen(kind);
    document.querySelectorAll('#scriptSeg button').forEach((b) => {
      const offered = OFFERS[kind].includes(b.dataset.script);
      b.disabled = !offered;
      b.classList.toggle('on', offered && c.includes(b.dataset.script));
      b.title = offered ? b.dataset.name : `${b.dataset.name}: not offered for ${kind === 'vedam' ? 'the Vēdam' : 'the prabandhams'}`;
    });
    if (!item) return;
    document.body.dataset.script = primary(item);
    $('slokaTitle').textContent = nativeName(item);
    $('slokaTitle').lang = nativeLang(item);
    $('slokaTitle').title = latinOnly() ? item.native : item.iast;
    if (lis.length) markVerses();
  }
  // Settings → recordings on this computer (Windows app): how many are saved, and "Download all"
  const audioFiles = () => [...new Set(Object.values(ITEMS).filter((it) => it.available)
    .flatMap((it) => [].concat(it.audio || [])).filter((u) => /^audio\//.test(u)).map((u) => u.slice(6)))];
  const audioWhere = () => (window.widget && window.widget.audio && window.widget.audio.where) || 'on this computer';
  async function updateAudioRow() {
    const api = window.widget && window.widget.audio;
    $('audioRow').classList.toggle('hidden', !api);
    if (!api) return;
    const st = await api.status(audioFiles());
    $('audioState').textContent = st.saved >= st.total ? `All ${st.total} recordings are ${audioWhere()}.`
      : `${st.saved} of ${st.total} recordings are ${audioWhere()}; the others stream the first time they play.`;
    $('btnDownloadAll').classList.toggle('hidden', st.saved >= st.total);
  }
  function updateTimingNote() {
    const part = syncedCount();
    $('btnResume').classList.toggle('hidden', !part);
    if (part) $('btnResume').textContent = `Resume sync (${part} of ${seq.length} lines done)`;
    if (part) { $('timingNote').textContent = `${item.iast} is partly synced: ${part} of ${seq.length} lines. “Resume sync” carries on from there (or press R).`; return; }
    $('timingNote').textContent = estimatedFor == null
      ? `Using your synced timings for ${item.iast}.`
      : `Timings for ${item.iast} are estimates. Use “Sync timings” once — tap Space as each line begins — to make them exact.`;
  }
  function openSheet() {
    updateAudioRow();
    closeLibrary(); closeInfo();
    $('optOpacity').value = S.opacity; $('optFont').value = S.font; $('optLoop').checked = !!S.loop; $('optReading').checked = reading(); $('optAnadhyayanam').checked = !!S.anadhyayanam; $('optMargazhi').checked = !!S.margazhi;
    $('margazhiRow').classList.toggle('hidden', !S.anadhyayanam);
    updateTimingNote();
    $('sheet').classList.remove('hidden');
  }
  function closeSheet() { $('sheet').classList.add('hidden'); askReset(false); }

  // ---------- reset all settings (after a confirmation) ----------
  function askReset(on) {
    $('resetConfirm').classList.toggle('hidden', !on);
    $('btnResetAll').classList.toggle('hidden', !!on);
    if (on) { $('btnResetNo').focus({ preventScroll: true }); $('resetConfirm').scrollIntoView({ block: 'nearest' }); }   // (it's at the very bottom of Settings)
  }
  function resetAllSettings() {
    const wasReading = reading(), wasOff = !!S.anadhyayanam;
    if (sync) finishSync(true);
    // per-work timing offsets go back to 0; synced timings stay
    Object.values(S.slokams || {}).forEach((m) => { if (m && m.offset) m.offset = 0; });
    save({ opacity: 0.55, font: 1, loop: true, scriptsBy: null, shuffle: false, reading: false, anadhyayanam: false, margazhi: false, slokams: S.slokams });
    upcoming = null;
    buildLines(); entry = -2; activeLine = -2;
    applyLook(); applyShuffle();
    if (wasReading) applyReading(true);
    if (wasOff) buildLibrary();
    openSheet(); askReset(false);
    $('btnResetAll').focus();
    toast('All settings are back to their defaults.', 3500);
    notifyChange();
  }

  // ---------- library menu ----------
  function buildLibrary() {
    const list = $('libList'); list.innerHTML = '';
    LIB.forEach((cat) => {
      // each category in its own section, so its sticky heading only stays pinned while it's in view
      const sec = document.createElement('section');
      sec.className = 'lib-section'; sec.dataset.cat = LIB.indexOf(cat);
      list.appendChild(sec);
      const h = document.createElement('div');
      h.className = 'lib-cat';
      // original script (Tamil or Devanagari) first, IAST under it
      // a category's name follows its first work's script
      const lead = cat.items[0];
      const [main, sub] = [nameIn(cat, lead), primary(lead) === 'lat' ? cat.native : cat.iast];
      h.innerHTML = `<span class="lib-main"></span><span class="lib-sub"></span>`;
      h.children[0].textContent = main; h.children[1].textContent = sub;
      h.children[0].lang = nativeLang(lead);
      sec.appendChild(h);
      cat.items.forEach((it) => {
        const b = document.createElement('button'); b.dataset.id = it.id;
        b.className = 'lib-item' + (it.available ? '' : ' soon') + (isOff(it) ? ' off' : '') + (item && it.id === item.id ? ' current' : '');
        b.disabled = !canPlay(it);
        if (isOff(it)) b.title = extraOff(it) || 'Anadhyayanam mode is on (⚙ Settings)';
        const [m, s] = [nativeName(it), primary(it) === 'lat' ? it.native : it.iast];
        b.innerHTML = '<span class="lib-n"></span><span class="lib-names"><span class="lib-main"></span><span class="lib-sub"></span></span><span class="lib-tag"></span>';
        b.querySelector('.lib-n').textContent = it.n;
        b.querySelector('.lib-main').textContent = m;
        b.querySelector('.lib-sub').textContent = s;
        b.querySelector('.lib-main').lang = nativeLang(it);
        b.querySelector('.lib-tag').textContent = !it.available ? 'soon' : isOff(it) ? (extraOff(it) || '') : (item && it.id === item.id ? '♪' : '');
        const st = isSynced(it);
        if (st) {
          const ok = document.createElement('span');
          ok.className = 'lib-synced ' + st; ok.textContent = '✓';
          ok.title = st === 'full' ? 'Timings synced' : 'Partly synced: open it and press R (or ⚙ → Resume sync) to carry on';
          b.querySelector('.lib-tag').before(ok);
        }
        if (canPlay(it)) b.onclick = () => {
          closeLibrary();
          // the work that's already open: carry on where it is (resume it if paused), don't restart it
          if (item && it.id === item.id && player) { if (!player.playing()) togglePlay(); return; }
          selectSlokam(it.id, { play: true });
        };
        sec.appendChild(b);
      });
    });
  }
  // ---------- Library search ----------
  // Matches any name a work (or its category) has, in any script — native, iast, tamil, telugu, and
  // any name field added later: every string on the entry that isn't a file, a link or an id — plus
  // its number. Both sides are folded the same way: case and Latin diacritics ignored (tiruppāvai ~
  // tiruppavai), common spellings evened out (ee/oo, sh/zh/ch/th, ḻ/z/zh/l, doubled letters: tiruppaavai,
  // raghuveera, shodasa, thiruvezhu…), spaces and punctuation ignored, and the ₂₃₄ marks of Sanskrit in Tamil script dropped.
  // (Searching also covers each work's composer and collection, from its ⓘ card: src/info.js.)
  const NOT_NAMES = new Set(['id', 'text', 'audio', 'youtube', 'lang', 'segments', 'available', 'cat', 'items']);
  function searchKey(t) {
    let k = String(t).normalize('NFD').toLowerCase()
      .replace(/([a-z])[\u0300-\u036f]+/g, '$1')        // Latin diacritics (not Indic vowel signs)
      .replace(/[₀-₉’'`]/g, '')
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, '');           // spaces and punctuation
    k = k.replace(/ee/g, 'i').replace(/oo/g, 'u')        // English-style ī, ū (raghuveera, soora)
      .replace(/sh/g, 's').replace(/zh/g, 'z').replace(/ch/g, 'c').replace(/th/g, 't').replace(/dh/g, 'd')
      .replace(/z/g, 'l')                                   // ழ is written ḻ, z, zh or l (āḻvār, alvar, azhwar)
      .replace(/w/g, 'v')                                   // alwar / alvar
      .replace(/([a-z])\1/g, '$1');                      // a doubled letter (aa, pp …), not a longer run (zzzz)
    return k;
  }
  function namesOf(x) {
    const out = Object.entries(x).filter(([k, v]) => typeof v === 'string' && !NOT_NAMES.has(k) && !/^(https?:|audio\/)/.test(v))
      .map(([, v]) => searchKey(v));
    // a work's ⓘ card: its composer (every name and script they go by) and its collection
    const info = x.text && window.SLOKAM_INFO && window.SLOKAM_INFO[x.id];
    if (info) {
      const c = info.composer || {};
      for (const v of Object.entries(c)) [].concat(v[1]).forEach((n) => { if (typeof n === 'string') out.push(searchKey(n)); });
      if (info.collection) out.push(searchKey(info.collection));
    }
    return out;
  }
  function filterLibrary() {
    const q = searchKey($('libSearch').value);
    let shown = 0;
    $('libList').querySelectorAll('.lib-section').forEach((sec) => {
      const cat = LIB[+sec.dataset.cat];
      const catHit = q && namesOf(cat).some((n) => n.includes(q));
      let any = 0;
      sec.querySelectorAll('.lib-item').forEach((b) => {
        const it = ITEMS[b.dataset.id];
        const hit = !q || catHit || String(it.n) === q || namesOf(it).some((n) => n.includes(q));
        b.classList.toggle('hidden', !hit); if (hit) any++;
      });
      sec.classList.toggle('hidden', !any); shown += any;
    });
    $('libEmpty').classList.toggle('hidden', shown > 0);
  }

  // ---------- the ⓘ card: about the current work (src/info.js) ----------
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function buildInfo() {
    const body = $('infoBody'); body.innerHTML = '';
    const info = (window.SLOKAM_INFO || {})[item.id];
    const head = el('div', 'info-title');
    const t1 = el('div', 'info-native', nameIn(item, item)); t1.lang = nativeLang(item);
    head.append(t1, el('div', 'info-iast', item.iast));
    body.appendChild(head);
    if (!info) { body.appendChild(el('p', 'note', 'Nothing written about this work yet.')); return; }
    const figs = el('div', 'info-figs');
    (info.images || []).forEach((im) => {
      const fig = el('figure', 'info-fig');
      fig.tabIndex = 0; fig.dataset.tvFocus = ''; fig.setAttribute('role', 'button'); fig.setAttribute('aria-label', `Open picture: ${im.alt || ''}`);
      const img = el('img'); img.src = im.src; img.alt = im.alt || ''; img.loading = 'lazy';
      img.onerror = () => { const f = fig.parentNode; fig.remove(); if (f && !f.children.length) f.remove(); };   // offline: leave it out
      fig.appendChild(img);
      const cap = el('figcaption');
      if (im.caption) cap.appendChild(el('span', 'info-cap', im.caption + ' '));
      cap.appendChild(el('span', 'info-credit', im.credit || ''));
      fig.appendChild(cap);
      figs.appendChild(fig);
    });
    if (figs.children.length) body.appendChild(figs);
    const dl = el('dl', 'info-rows');
    const row = (k, v, lang) => { if (!v) return; dl.append(el('dt', null, k)); const d = el('dd', null, v); if (lang) d.lang = lang; dl.append(d); };
    const c = info.composer || {};
    row('Composed by', c.iast + (c.native ? ` · ${c.native}` : '') + (c.sa ? ` · ${c.sa}` : ''));
    row('When', info.when);
    row('Part of', info.collection);
    row('On', info.deity);
    row('About', info.about);
    body.appendChild(dl);
  }
  function openInfo() {
    closeSheet(); closeLibrary();
    buildInfo();
    $('infoCard').classList.remove('hidden');
    $('infoCard').scrollTop = 0;
  }
  function closeInfo() { closeViewer(); $('infoCard').classList.add('hidden'); }

  // ---------- a card picture, full screen: pinch, double-tap / double-click or the wheel to zoom, drag to look around ----------
  let viewer = null;
  const viewerOpen = () => !!viewer;
  // a larger Wikimedia Commons thumbnail than the card's (…/500px-name.jpg → …/1280px-name.jpg)
  const largerImage = (src) => (/upload\.wikimedia\.org\/.+\/thumb\//.test(src) ? src.replace(/\/\d+px-([^/]+)$/, '/1280px-$1') : src);
  function closeViewer() {
    if (!viewer) return;
    const back = viewer.opener; viewer.remove(); viewer = null;
    document.removeEventListener('keydown', viewerKey, true);
    if (back && back.isConnected) back.focus();
  }
  function viewerKey(e) { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); closeViewer(); } }
  function openViewer(fig) {
    const img = fig.querySelector('img');
    if (!img || !img.naturalWidth) return;
    closeViewer();
    viewer = el('div', 'img-viewer nodrag'); viewer.opener = fig;
    viewer.setAttribute('role', 'dialog'); viewer.setAttribute('aria-label', 'Picture');
    const stage = el('div', 'img-viewer-stage');
    const big = el('img'); big.alt = img.alt || '';
    big.src = img.currentSrc || img.src;                       // what's already loaded, at once
    const hi = largerImage(img.src);
    if (hi !== big.src) { const pre = new Image(); pre.onload = () => { if (big.isConnected) big.src = hi; }; pre.src = hi; }
    const tv = document.body.classList.contains('tv');
    const hint = el('div', 'img-viewer-hint', tv ? '' : matchMedia('(pointer: coarse)').matches ? 'Pinch or double-tap to zoom' : 'Scroll or double-click to zoom; drag to look around');
    stage.append(big, hint);
    const x = el('button', 'img-viewer-close icon', '×'); x.id = 'btnViewerClose'; x.setAttribute('aria-label', 'Close'); x.onclick = closeViewer;
    const cap = el('div', 'img-viewer-cap');
    const fc = fig.querySelector('figcaption');
    if (fc) cap.innerHTML = fc.innerHTML; else cap.hidden = true;
    viewer.append(x, stage, cap);
    document.body.appendChild(viewer);
    document.addEventListener('keydown', viewerKey, true);
    x.focus();
    setTimeout(() => { hint.style.opacity = '0'; }, 2500);
    if (!tv) viewerGestures(stage, big);
  }
  function viewerGestures(stage, img) {
    let s = 1, tx = 0, ty = 0, start = null, lastTap = null, moved = false;
    const pts = new Map();
    const W = () => stage.clientWidth, H = () => stage.clientHeight;
    // keep the picture itself (not its letterboxed box) in view: centred along a side where it's smaller
    // than the screen, and never dragged past its own edges where it's bigger
    const clamp = () => {
      s = Math.min(6, Math.max(1, s));
      if (s === 1) { tx = 0; ty = 0; return; }
      const bw = W(), bh = H(), r = (img.naturalWidth || bw) / (img.naturalHeight || bh);
      const w = Math.min(bw, bh * r), h = w / r, ox = (bw - w) / 2, oy = (bh - h) / 2;
      const fit = (t, o, len, box) => (len * s <= box ? (box - len * s) / 2 - o * s : Math.min(-o * s, Math.max(box - (o + len) * s, t)));
      tx = fit(tx, ox, w, bw); ty = fit(ty, oy, h, bh);
    };
    const apply = (anim) => { img.classList.toggle('anim', !!anim); img.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`; };
    const local = (e) => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const zoomAt = (ns, p) => { tx = p.x - (p.x - tx) * (ns / s); ty = p.y - (p.y - ty) * (ns / s); s = ns; };
    function begin() {
      const ps = [...pts.values()];
      if (ps.length >= 2) { const [a, b] = ps; start = { s, tx, ty, d: Math.hypot(a.x - b.x, a.y - b.y) || 1, m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }; }
      else if (ps.length === 1) start = { s, tx, ty, p: ps[0] };
      else start = null;
    }
    stage.addEventListener('pointerdown', (e) => {
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* a made-up pointer */ }
      pts.set(e.pointerId, local(e)); if (pts.size === 1) moved = false; begin();
    });
    stage.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId) || !start) return;
      pts.set(e.pointerId, local(e));
      const ps = [...pts.values()];
      if (ps.length >= 2 && start.d) {
        const [a, b] = ps, d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const ns = Math.min(6, Math.max(1, start.s * d / start.d));
        tx = m.x - (start.m.x - start.tx) * (ns / start.s); ty = m.y - (start.m.y - start.ty) * (ns / start.s);
        s = ns; moved = true; clamp(); apply(false);
      } else if (ps.length === 1 && start.p) {
        const dx = ps[0].x - start.p.x, dy = ps[0].y - start.p.y;
        if (Math.abs(dx) + Math.abs(dy) > 8) moved = true;
        if (s > 1) { tx = start.tx + dx; ty = start.ty + dy; clamp(); apply(false); }
      }
    });
    const end = (e) => {
      if (!pts.has(e.pointerId)) return;
      const p = pts.get(e.pointerId); pts.delete(e.pointerId);
      if (pts.size === 0 && !moved && e.type === 'pointerup') {
        const now = Date.now();   // a double tap / double click zooms in on that spot, or back out
        if (lastTap && now - lastTap.t < 320 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 40) {
          if (s > 1) { s = 1; tx = 0; ty = 0; } else zoomAt(2.5, p);
          clamp(); apply(true); lastTap = null;
        } else lastTap = { t: now, x: p.x, y: p.y };
      }
      begin();
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    stage.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(Math.min(6, Math.max(1, s * Math.exp(-e.deltaY / 300))), local(e)); clamp(); apply(false); }, { passive: false });
    ['gesturestart', 'gesturechange', 'gestureend'].forEach((t) => stage.addEventListener(t, (e) => e.preventDefault()));   // Safari's own pinch
    apply(false);
  }

  // a work you've synced by hand: timings saved for the current revision of its text
  function isSynced(it) {
    const m = S.slokams[it.id];
    const t = TEXTS[it.text];
    if (!(m && Array.isArray(m.timings) && m.timings.length && t && (m.rev || 1) === (t.revision || 1))) return null;
    return m.full === false ? 'partial' : 'full';
  }
  function openLibrary() {
    closeSheet(); closeInfo(); buildLibrary();
    $('libSearch').value = ''; filterLibrary();
    $('library').classList.remove('hidden');
    const cur = $('libList').querySelector('.current');
    if (cur) cur.scrollIntoView({ block: 'center' });
    // ready to type with a keyboard (not on a TV, or a touch screen where it would pop up the keyboard)
    // (after the key that opened the Library is done, so the L isn't typed into the box)
    if (!document.body.classList.contains('tv') && window.matchMedia && matchMedia('(pointer: fine)').matches) setTimeout(() => $('libSearch').focus(), 0);
  }
  function closeLibrary() { $('library').classList.add('hidden'); if (document.activeElement === $('libSearch')) $('libSearch').blur(); }

  // ---------- full screen / compact ----------
  const isFull = () => document.body.classList.contains('fullscreen');
  function applyFullscreen(on) {
    document.body.classList.toggle('fullscreen', on);
    $('btnFull').textContent = on ? '🗗' : '⛶';
    $('btnFull').title = on ? 'Exit full screen (F or Esc)' : 'Full screen (F)';
    entry = -2; activeLine = -2; // re-highlight and re-scroll for the new layout
  }
  const toggleFullscreen = () => store.setFullscreen(!isFull());

  function applyCompact(on) {
    document.body.classList.toggle('compact', on);
    if (!on) { entry = -2; activeLine = -2; } // next frame re-highlights and scrolls to the current line
  }

  // ---------- wire up ----------
  function bind() {
    $('btnPlay').onclick = togglePlay; $('pillPlay').onclick = togglePlay;
    $('btnPrev').onclick = () => prevTrack(); $('btnNext').onclick = () => nextTrack();
    $('btnPrev').addEventListener('mouseenter', showPrevPreview);
    $('btnPrev').addEventListener('mouseleave', () => $('prevPreview').classList.add('hidden'));
    $('btnPrev').addEventListener('click', () => $('prevPreview').classList.add('hidden'));
    $('btnNext').addEventListener('mouseenter', showNextPreview);
    $('btnNext').addEventListener('mouseleave', () => $('nextPreview').classList.add('hidden'));
    $('btnNext').addEventListener('click', () => $('nextPreview').classList.add('hidden'));
    $('btnShuffle').onclick = () => { save({ shuffle: !S.shuffle }); upcoming = null; applyShuffle(); toast(S.shuffle ? 'Shuffle on: ⏭ and the next slokam after one ends are picked at random.' : 'Shuffle off.', 2500); };
    $('btnMin').onclick = () => store.setCompact(true);
    $('btnFull').onclick = toggleFullscreen;
    $('btnRestore').onclick = () => store.setCompact(false);
    $('pillText').ondblclick = () => store.setCompact(false);
    $('btnClose').onclick = () => store.hide();
    $('btnLibrary').onclick = () => ($('library').classList.contains('hidden') ? openLibrary() : closeLibrary());
    $('btnInfo').onclick = () => ($('infoCard').classList.contains('hidden') ? openInfo() : closeInfo());
    $('btnInfoClose').onclick = closeInfo;
    $('infoBody').addEventListener('click', (e) => { const f = e.target.closest && e.target.closest('.info-fig'); if (f) openViewer(f); });
    $('infoBody').addEventListener('keydown', (e) => {
      const f = e.target.closest && e.target.closest('.info-fig');
      if (f && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); openViewer(f); }
    });
    $('btnLibClose').onclick = closeLibrary;
    $('libSearch').oninput = filterLibrary;
    $('libSearch').onkeydown = (e) => {
      if (e.key === 'Escape') {       // first clears the search, then closes the Library
        e.preventDefault();
        if ($('libSearch').value) { $('libSearch').value = ''; filterLibrary(); } else closeLibrary();
      } else if (e.key === 'Enter') { // Enter: the first work that matches and can play
        e.preventDefault();
        const first = [...$('libList').querySelectorAll('.lib-item:not(.hidden)')].find((b) => !b.disabled);
        if (first) first.click();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const first = [...$('libList').querySelectorAll('.lib-item:not(.hidden)')].find((b) => !b.disabled);
        if (first) first.focus();
      }
    };
    $('btnSettings').onclick = () => ($('sheet').classList.contains('hidden') ? openSheet() : closeSheet());
    $('btnSheetClose').onclick = closeSheet;
    $('optOpacity').oninput = (e) => { save({ opacity: +e.target.value }); applyLook(); };
    // Text size: resize in place and keep the current line exactly where it is on every step of the slider
    // (re-running the usual smooth scroll on each step made the lyrics jerk about while dragging)
    $('optFont').oninput = (e) => {
      const vp = $('viewport'), was = vp.scrollHeight > vp.clientHeight ? vp.scrollTop / (vp.scrollHeight - vp.clientHeight) : 0;
      save({ font: +e.target.value });
      document.documentElement.style.setProperty('--scale', S.font);
      if (reading() || activeLine < 0) vp.scrollTop = was * (vp.scrollHeight - vp.clientHeight);
      else scrollToLine(activeLine, false);
    };
    // While a finger is on the Text size slider (touch only: on phones Settings covers the lyrics), a card under
    // it shows the current line at the size the lyrics will be: a copy of the line, so each front end's own
    // .line size rules apply, and it follows --scale as the slider moves. It goes the moment the finger lifts.
    const fontPreview = document.createElement('div');
    fontPreview.id = 'fontPreview'; fontPreview.className = 'font-preview hidden'; fontPreview.setAttribute('aria-hidden', 'true');
    document.body.appendChild(fontPreview);
    const showFontPreview = (e) => {
      if (e.pointerType === 'mouse' || !lis.length) return;
      const src = lis[activeLine >= 0 ? activeLine : Math.max(0, entry >= 0 ? seq[entry] : 0)];
      const li = src.cloneNode(true);
      li.className = 'line font-preview-line'; li.removeAttribute('data-verse'); li.style.removeProperty('--p');
      const lines = document.createElement('ol'); lines.className = 'font-preview-lines'; lines.lang = item.lang; lines.appendChild(li);
      const cap = document.createElement('div'); cap.className = 'font-preview-cap'; cap.textContent = 'Text size';
      fontPreview.replaceChildren(cap, lines);
      // under the slider, or over it when there's more room there (a phone on its side); never off the screen
      const r = $('optFont').getBoundingClientRect(), gap = 14, edge = 10, H = window.innerHeight;
      const below = H - r.bottom - gap - edge, above = r.top - gap - edge;
      const under = below >= Math.min(above, 160) || below >= above;
      fontPreview.style.top = under ? Math.round(r.bottom + gap) + 'px' : 'auto';
      fontPreview.style.bottom = under ? 'auto' : Math.round(H - r.top + gap) + 'px';
      fontPreview.style.maxHeight = Math.max(60, Math.round(under ? below : above)) + 'px';
      fontPreview.classList.remove('hidden');
    };
    const hideFontPreview = () => fontPreview.classList.add('hidden');
    $('optFont').addEventListener('pointerdown', showFontPreview);
    ['pointerup', 'pointercancel', 'lostpointercapture', 'blur', 'change'].forEach((t) => $('optFont').addEventListener(t, hideFontPreview));
    window.addEventListener('blur', hideFontPreview);
    // Script: அ A अ అ toggle independently; at least one stays on
    document.querySelectorAll('#scriptSeg button').forEach((b) => {
      b.onclick = () => {
        const kind = kindOf(item);
        if (!OFFERS[kind].includes(b.dataset.script)) return;
        const cur = new Set(chosen(kind));
        if (cur.has(b.dataset.script)) {
          if (cur.size === 1) return toast('At least one script stays on.', 2000);
          cur.delete(b.dataset.script);
        } else cur.add(b.dataset.script);
        save({ scriptsBy: { ...(S.scriptsBy || {}), [kind]: SCRIPTS.filter((x) => cur.has(x)) } });
        if (item) { buildLines(); entry = -2; activeLine = -2; }
        applyLook();
      };
    });
    $('optLoop').onchange = (e) => { save({ loop: e.target.checked }); applyLook(); };
    $('optReading').onchange = (e) => { save({ reading: e.target.checked }); applyReading(true); e.target.blur(); };
    if (window.widget && window.widget.audio) {
      window.widget.audio.onProgress((p) => {
        $('audioState').textContent = `Downloading… ${p.saved} of ${p.total} recordings are ${audioWhere()}.`;
      });
      $('btnDownloadAll').onclick = async () => {
        $('btnDownloadAll').disabled = true;
        const r = await window.widget.audio.downloadAll(audioFiles());
        $('btnDownloadAll').disabled = false;
        await updateAudioRow();
        if (r.failed) toast(`${r.failed} recording${r.failed > 1 ? 's' : ''} couldn’t be downloaded — check the internet connection and try again.`, 6000);
        else toast(`Every recording is ${audioWhere()} now: the app plays without internet.`, 4000);
      };
    }
    function modeChanged(msg) {
      upcoming = null;
      $('margazhiRow').classList.toggle('hidden', !S.anadhyayanam);
      if (isOff(item)) {
        // the Divya Prabandham that's open now can't play: move on to the next slokam that can
        const next = step(1);
        if (player) player.pause();
        selectSlokam(next.id);
        toast(`${msg} ${item.iast} is up instead.`, 5000);
      } else toast(msg, 3500);
    }
    $('optAnadhyayanam').onchange = (e) => {
      save({ anadhyayanam: e.target.checked });
      modeChanged(!e.target.checked ? 'Anadhyayanam mode off.'
        : S.margazhi ? 'Anadhyayanam mode, Mārgaḻi: only Tiruppāvai and Tiruppaḷḷiyezucci of the Divya Prabandhams will play.'
          : 'Anadhyayanam mode: the Divya Prabandhams won’t play.');
    };
    $('optMargazhi').onchange = (e) => {
      save({ margazhi: e.target.checked });
      modeChanged(e.target.checked ? 'Mārgaḻi mode: Tiruppāvai and Tiruppaḷḷiyezucci can play.'
        : 'Mārgaḻi mode off: no Divya Prabandhams.');
    };
    $('offMinus').onclick = () => { saveMine({ offset: Math.round((offset() - 0.5) * 10) / 10 }); applyLook(); };
    $('offPlus').onclick = () => { saveMine({ offset: Math.round((offset() + 0.5) * 10) / 10 }); applyLook(); };
    $('btnResetAll').onclick = () => askReset(true);
    $('btnResetNo').onclick = () => { askReset(false); $('btnResetAll').focus(); };
    $('btnResetYes').onclick = resetAllSettings;
    $('btnSync').onclick = () => startSync(false);
    $('btnResume').onclick = () => startSync(true);
    $('btnMark').onclick = mark;
    $('btnSkip').onclick = skip;
    $('btnReset').onclick = () => {
      saveMine({ timings: null, seq: null, offset: 0 }); loadTimings(); markVerses(); applyLook(); updateTimingNote();
      toast('Timings reset to the built-in estimates.');
    };
    $('btnQuit').onclick = () => store.quit();

    // seek: click anywhere on the line, or drag the dot
    const bar = $('progress');
    const fracAt = (e) => { const r = bar.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
    bar.addEventListener('pointerdown', (e) => {
      if (!player) return;
      bar.setPointerCapture(e.pointerId);
      dragFrac = fracAt(e); bar.classList.add('dragging');
    });
    bar.addEventListener('pointermove', (e) => {
      if (dragFrac != null) { dragFrac = fracAt(e); showSeekTip(dragFrac); }
      else if (e.pointerType === 'mouse' && !sync) { showSeekTip(fracAt(e)); hideSeekTip(1500); }   // hovering: which verse is here
    });
    // The Windows app's draggable window area swallows mouse events, so a mouse that leaves the line
    // that way never reports leaving it: the hover bubble also goes by itself 1.5 s after the mouse
    // stops moving over the line, and when the mouse leaves the window or the window loses focus.
    bar.addEventListener('pointerleave', () => { if (dragFrac == null) hideSeekTip(); });
    document.addEventListener('pointerover', (e) => { if (dragFrac == null && !bar.contains(e.target)) hideSeekTip(); });
    document.documentElement.addEventListener('mouseleave', () => { if (dragFrac == null) hideSeekTip(); });
    window.addEventListener('blur', () => { if (dragFrac == null) hideSeekTip(); });
    bar.addEventListener('pointerdown', () => { if (dragFrac != null) showSeekTip(dragFrac); });
    const endDrag = (e) => {
      if (dragFrac == null) return;
      const f = e.type === 'pointerup' ? fracAt(e) : dragFrac;
      dragFrac = null; bar.classList.remove('dragging');
      hideSeekTip();
      if (!player) return;
      if (sync || e.type !== 'pointerup') { player.seek(f * player.duration()); userScrollUntil = 0; return; }
      // to the very start of the ślōka / pāsuram under the dot; playing or paused, it stays as it was
      const v = verseAtTime(f * player.duration());
      player.seek(v ? v.start + 0.01 : 0); entry = -2;
      userScrollUntil = 0;
    };
    bar.addEventListener('pointerup', endDrag);
    bar.addEventListener('pointercancel', endDrag);
    $('viewport').addEventListener('wheel', () => { userScrollUntil = performance.now() + 4000; }, { passive: true });
    // a finger scrolling the lyrics (touch screens, the Android app) holds off the auto-scroll the same way
    $('viewport').addEventListener('touchmove', () => { userScrollUntil = performance.now() + 4000; scrolledByHand = true; }, { passive: true });
    $('viewport').addEventListener('wheel', () => { scrolledByHand = true; }, { passive: true });
    $('viewport').addEventListener('scroll', () => { if (sigNow() !== layoutSig) keepPlace(); else noteAnchor(); }, { passive: true });
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => layoutChanged());
      ro.observe($('viewport')); ro.observe($('lines'));
    }
    window.addEventListener('resize', () => requestAnimationFrame(layoutChanged));
    window.addEventListener('orientationchange', () => setTimeout(layoutChanged, 300));

    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (sync) {
        if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); mark(); }
        else if (e.code === 'KeyS') { e.preventDefault(); skip(); }
        else if (e.code === 'Backspace') { e.preventDefault(); undoMark(); }
        else if (e.code === 'Escape') finishSync();
        return;
      }
      if (reading()) {
        const k = { ArrowUp: -1, ArrowDown: 1, PageUp: -1, PageDown: 1, Space: e.shiftKey ? -1 : 1 }[e.code];
        if (k) { e.preventDefault(); readScroll(k, e.code !== 'ArrowUp' && e.code !== 'ArrowDown'); return; }
        if (e.code === 'Home' || e.code === 'End') { e.preventDefault(); $('viewport').scrollTo({ top: e.code === 'Home' ? 0 : $('viewport').scrollHeight, behavior: 'smooth' }); return; }
        if (e.code === 'KeyR') return;   // no syncing without a recording
      }
      switch (e.code) {
        case 'Space': e.preventDefault(); togglePlay(); break;
        case 'ArrowUp': e.preventDefault(); jumpLine(-1); break;
        case 'ArrowDown': e.preventDefault(); jumpLine(1); break;
        case 'ArrowLeft': prevTrack(); break;
        case 'ArrowRight': nextTrack(); break;
        case 'KeyM': store.setCompact(!document.body.classList.contains('compact')); break;
        case 'KeyF': toggleFullscreen(); break;
        case 'KeyL': $('btnLibrary').click(); break;
        case 'KeyN': $('btnSettings').click(); break;
        case 'KeyI': $('btnInfo').click(); break;
        case 'KeyR': if (syncedCount()) startSync(true); break;
        case 'KeyQ': store.quit(); break;
        case 'Escape':
          if (!$('sheet').classList.contains('hidden')) closeSheet();
          else if (!$('infoCard').classList.contains('hidden')) closeInfo();
          else if (!$('library').classList.contains('hidden')) closeLibrary();
          else if (isFull()) store.setFullscreen(false);
          break;
      }
    });
    store.onCompactChanged(applyCompact);
    store.onFullscreenChanged(applyFullscreen);
    store.onCommand((cmd) => { if (cmd === 'toggle-play') togglePlay(); });
  }

  // ---------- players ----------
  let loadToken = 0, ytTimeout = null;
  const ytApiReady = () => !!(window.YT && window.YT.Player);
  function onLoop() { entry = -2; userScrollUntil = 0; }
  let autoplay = false; // start the next player as soon as it's ready (after ⏮ / ⏭ while playing)
  let resumeLine = null;   // reading mode just went off: start the recording where the reader was
  function adopt(p) {
    // only parts of a longer recording (Vāraṇamāyiram out of all of Nācciyār Tirumoḻi)
    if (item.segments) p = new SegmentPlayer(p, item.segments);
    player = p;
    if (resumeLine != null) {
      let e = seq.indexOf(resumeLine);
      if (e < 0) e = seq.findIndex((l) => l > resumeLine);
      if (e > 0) { p.seek(t0(e) + 0.01); scrolledByHand = false; }
      resumeLine = null;
    }
    p.onState = () => {
      updatePlayButtons();
      // while the page is hidden (screen off, app in the background) there are no animation frames,
      // so the end of a slokam is noticed here instead
      if (document.hidden && p === player) advanceIfEnded();
    };
    p.onLoop = onLoop; p.loop = !!S.loop && !sync;
    if (autoplay) { autoplay = false; p.play(); }
    updatePlayButtons();
  }
  let loading = null;   // a recording still loading (not yet the player): let go of it too
  function dropPlayer() {
    clearTimeout(ytTimeout);
    if (player) { try { player.pause(); } catch {} player.destroy && player.destroy(); }
    if (loading && loading !== player) { try { loading.destroy(); } catch {} }
    player = null; loading = null;
    document.body.classList.remove('clock-mode', 'page-mode');
    $('videoBox').innerHTML = '<div id="yt"></div>';
    updatePlayButtons();
  }
  function useClock(reason) {
    // with parts of a longer recording, the stopwatch has to reach the end of the last part
    adopt(new ClockPlayer(item.segments ? Math.max(...item.segments.map((x) => x[1])) + 5 : item.duration || 1800));
    document.body.classList.add('clock-mode');
    toast(reason + ' Using a stopwatch instead: press ▶ at the same moment you start the video.', 9000);
  }
  function usePage(token) {
    if (token !== loadToken) return;
    document.body.classList.add('page-mode');
    adopt(new PagePlayer(window.widget.ytPage, item.youtube, item.duration || 0, {
      show: false,   // the YouTube page stays hidden (it appears only if it needs a click)
      onNeedsUser: () => toast('YouTube is showing a page that needs a click (sign-in or cookies). It’s open in a separate window.', 9000),
    }));
    toast('This video can’t be embedded, so it’s playing from the YouTube page in the background. Turn on “Show video” to see it.', 6000);
  }
  const reading = () => !!S.reading;
  function loadPlayer() {
    const token = ++loadToken;
    dropPlayer();
    if (reading()) return;   // reading mode: just the text
    if (item.audio) {
      // a front end with no local server (the TV) plays the recordings straight from GitHub
      // (a front end can also pick each recording's address itself: the Android app plays its saved copy,
      // or streams it while saving one — window.SLOKAM_AUDIO_URL)
      const url = (u) => (window.SLOKAM_AUDIO_URL && /^audio\//.test(u) ? window.SLOKAM_AUDIO_URL(u.slice(6))
        : window.SLOKAM_AUDIO_STREAM && window.SLOKAM_AUDIO_REMOTE && /^audio\//.test(u) ? window.SLOKAM_AUDIO_REMOTE + u.slice(6) : u);
      const src = Array.isArray(item.audio) ? item.audio.map(url) : url(item.audio);
      // an MP3 recording (prapatti.com) instead of a YouTube video
      // a list of MP3s plays back to back as one track (the Periya Tirumoḻi taniyans, then the decade)
      const ap = new (Array.isArray(src) ? AudioListPlayer : AudioPlayer)(...(Array.isArray(src) ? [src] : [src, item.duration || 0]), {
        onReady: () => { if (token === loadToken) adopt(ap); },
        onError: (code) => { if (token === loadToken) { loading = null; try { ap.destroy(); } catch {} useClock(`Couldn’t load the recording (error ${code}). A recording needs an internet connection the first time it plays.`); } },
      });
      loading = ap;
      return;
    }
    if (!ytApiReady()) {
      ytTimeout = setTimeout(() => { if (token === loadToken && !player) useClock('Couldn’t reach YouTube.'); }, 10000);
      return; // onYouTubeIframeAPIReady calls back here
    }
    ytTimeout = setTimeout(() => { if (token === loadToken && !player) useClock('YouTube didn’t respond.'); }, 15000);
    const yp = new YouTubePlayer('yt', item.youtube, item.duration || 0, {
      onReady: () => { if (token !== loadToken) return; clearTimeout(ytTimeout); adopt(yp); },
      onError: (code) => {
        if (token !== loadToken) return;
        clearTimeout(ytTimeout);
        try { yp.destroy(); } catch {}
        if (player === yp) player = null;
        // 101 / 150 / 153: the uploader doesn't allow embedding — play the YouTube page instead
        if ([101, 150, 152, 153].includes(code) && window.widget && window.widget.ytPage) usePage(token);
        else useClock(`YouTube can’t play the video here (error ${code}).`);
      },
    });
  }
  window.onYouTubeIframeAPIReady = () => { if (item && !item.audio && !player) loadPlayer(); };

  // ---------- choosing a slokam ----------
  // ⏮ / ⏭ step through the playable slokams in menu order, wrapping around at the ends
  const ALL_PLAYABLE = Object.values(ITEMS).filter((it) => it.available).sort((a, b) => a.n - b.n);
  // what ⏮ / ⏭ / shuffle step through: the playable slokams, less the Divya Prabandhams in Anadhyayanam mode
  const playable = () => ALL_PLAYABLE.filter((it) => !isOff(it));
  // the position of the current slokam in that list (or where it would be, if it's left out)
  const posOf = (list, it) => { const k = list.findIndex((x) => x.id === it.id); return k >= 0 ? k : list.findIndex((x) => x.n > it.n) - 0.5; };
  // With shuffle on, "next" is a random other slokam, and "previous" walks back through the ones played.
  const history = [];
  const pruneHistory = () => { for (let k = history.length - 1; k >= 0; k--) if (!canPlay(ITEMS[history[k]])) history.splice(k, 1); };
  // what ⏭ (or the end of a slokam, with looping off) will play next. With shuffle on it's picked
  // ahead of time, so the preview above ⏭ shows what will really play.
  let upcoming = null;
  // the slokam d places before or after the current one, wrapping around at the ends
  function step(d) {
    const list = playable(), k = posOf(list, item), L = list.length;
    const j = Number.isInteger(k) ? k + d : (d > 0 ? Math.ceil(k) : Math.floor(k));
    return list[((j % L) + L) % L];
  }
  function upNext() {
    if (S.shuffle) {
      if (!upcoming || upcoming.id === item.id || isOff(upcoming)) {
        const others = playable().filter((it) => it.id !== item.id);
        upcoming = others[Math.floor(Math.random() * others.length)];
      }
      return upcoming;
    }
    return step(1);
  }
  // what ⏮ will do: restart this slokam when more than 3 s in, otherwise go back to the previous one
  function showPrevPreview() {
    let label, it;
    if (player && player.time() > 3) { label = 'Back to the start'; it = item; }
    else if (S.shuffle && (pruneHistory(), history.length)) { label = 'Previous (shuffle)'; it = ITEMS[history[history.length - 1]]; }
    else {
      label = 'Previous'; it = step(-1);
    }
    $('prevLabel').textContent = label;
    $('prevName').textContent = nativeName(it); $('prevName').lang = nativeLang(it);
    $('prevIast').textContent = it.iast;
    $('prevPreview').classList.remove('hidden');
  }
  function showNextPreview() {
    const n = upNext();
    $('nextName').textContent = nativeName(n);
    $('nextName').lang = nativeLang(n);
    $('nextIast').textContent = n.iast;
    $('nextLabel').textContent = S.shuffle ? 'Up next (shuffle)' : 'Up next';
    $('nextPreview').classList.remove('hidden');
  }
  function stepTrack(d, play) {
    const keepPlaying = play != null ? play : !!(player && player.playing());
    let next;
    if (S.shuffle && d > 0) {
      next = upNext();
      upcoming = null;
    } else if (S.shuffle && d < 0 && (pruneHistory(), history.length)) {
      return selectSlokam(history.pop(), { play: keepPlaying, back: true });
    } else {
      next = step(d);
    }
    selectSlokam(next.id, { play: keepPlaying });
  }
  const nextTrack = () => stepTrack(1);
  function prevTrack() {
    // like a music player: restart the slokam, or go to the previous one if it has only just started
    if (player && player.time() > 3) { player.seek(0); userScrollUntil = 0; entry = -2; }
    else stepTrack(-1);
  }
  function applyShuffle() {
    $('btnShuffle').classList.toggle('on', !!S.shuffle);
    $('btnShuffle').title = S.shuffle ? 'Shuffle is on' : 'Shuffle is off';
  }

  function selectSlokam(id, { play = false, back = false } = {}) {
    if (item && !back && id !== item.id) { history.push(item.id); if (history.length > 50) history.shift(); }
    const it = canPlay(ITEMS[id]) ? ITEMS[id] : canPlay(ITEMS[DEFAULT_ID]) ? ITEMS[DEFAULT_ID] : playable()[0];
    if (sync) finishSync(true);
    if (dragFrac == null) hideSeekTip();   // the seek bubble belongs to the work it was shown for
    item = it; T = TEXTS[it.text];
    save({ current: it.id });
    document.body.dataset.lang = it.lang;
    document.body.dataset.cat = it.cat.id;   // Vēdam lyrics use a font made for svara marks
    $('slokaTitle').textContent = it.native;
    $('slokaTitle').lang = it.lang;
    $('slokaTitle').title = it.iast;   // applyLook → applyScript swaps these in Latin mode
    loadTimings();
    buildLines();
    if (!$('infoCard').classList.contains('hidden')) { closeViewer(); buildInfo(); }   // the ⓘ card follows the work
    entry = -2; activeLine = -2;
    setEntry(-1);
    $('viewport').scrollTop = 0;
    anchor = null; scrolledByHand = false; layoutSig = sigNow();
    applyLook();
    autoplay = play;
    loadPlayer();
    setTimeout(() => { keptNotice = false; }, 0);
    const part = syncedCount();
    if (part && !keptNotice && !reading()) setTimeout(() => toast(`Partly synced (${part} of ${seq.length} lines). Press R or ⚙ → Resume sync to carry on.`, 6000), 800);
    notifyChange();
  }

  // ---------- a handle for other front ends ----------
  // The Samsung TV layer (tv/tv.js) drives playback from the remote with these, and the Android layer
  // (android/android.js) the lock-screen and notification controls; the Windows app doesn't use them.
  const watchers = [];
  function notifyChange() { watchers.forEach((fn) => { try { fn(); } catch (e) { /* a front end's problem */ } }); }
  window.SlokamApp = {
    // what's playing, for media controls outside the page
    now: () => (!item ? null : {
      id: item.id, n: item.n, name: nativeName(item), iast: item.iast,
      category: primary(item) === 'lat' ? item.cat.iast : (inTamil(item) && item.cat.tamil) || item.cat.native,
      playing: !!(player && player.playing()),
      time: player ? player.time() : 0, duration: player ? player.duration() : knownDuration(),
    }),
    // fn() runs whenever playback starts or stops, or another slokam is chosen
    onChange: (fn) => { watchers.push(fn); },
    seekTo: (t) => {
      if (!player || sync) return;
      player.seek(Math.max(0, Math.min(t, player.duration() - 0.5)));
      userScrollUntil = 0; entry = -2;
    },
    viewerOpen, closeViewer,
    reading, readScroll, seekVerse,
    playing: () => !!(player && player.playing()),
    togglePlay, jumpLine, prevTrack, nextTrack: () => nextTrack(),
    play: () => { if (player && !player.playing()) togglePlay(); },
    pause: () => { if (player && player.playing()) togglePlay(); },
    stop: () => { if (!player) return; player.pause(); player.seek(0); userScrollUntil = 0; entry = -2; setTimeout(updatePlayButtons, 50); },
    seekBy: (d) => {
      if (!player || sync) return;
      player.seek(Math.max(0, Math.min(player.time() + d, player.duration() - 0.5)));
      userScrollUntil = 0; entry = -2;
    },
  };

  // ---------- start ----------
  (async () => {
    const saved = await store.getSettings();
    Object.assign(S, saved);
    if (!saved.scriptsBy) {
      // from the earlier settings, each kind looking just as it did
      let by;
      if (Array.isArray(saved.scripts)) {
        // one choice for every work (அ A अ): each kind showed what it offered of it, or its own script
        by = {};
        for (const kind of Object.keys(OFFERS)) {
          const c = OFFERS[kind].filter((x) => saved.scripts.includes(x));
          by[kind] = SCRIPTS.filter((x) => (c.length ? c : DEFAULTS[kind]).includes(x));
        }
      } else {
        // Original / Latin / Both, and "Dēśika stōtras in Tamil script"
        const st = S.stotraTamil ? ['ta'] : ['sa'];
        const own = { prabandham: ['ta'], stotra: st, vedam: ['sa'] };
        by = {};
        for (const kind of Object.keys(OFFERS)) {
          const c = S.script === 'lat' ? ['lat'] : S.script === 'both' ? [...own[kind], 'lat'] : own[kind];
          by[kind] = SCRIPTS.filter((x) => c.includes(x));
        }
      }
      S.scriptsBy = by;
      save({ scriptsBy: by, scripts: null, script: null, stotraTamil: null });
    }
    S.slokams = S.slokams || {};
    // settings from before the library existed belonged to Mummanikkovai
    if (S.timings || S.seq || S.offset) {
      if (!S.slokams.mummanikkovai) S.slokams.mummanikkovai = { timings: S.timings, seq: S.seq, offset: S.offset || 0 };
      save({ slokams: S.slokams, timings: null, seq: null, offset: null });
    }
    bind();
    applyShuffle();
    applyReading(false);
    selectSlokam(S.current || DEFAULT_ID);
    requestAnimationFrame(tick);
  })();
})();
