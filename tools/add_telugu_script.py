"""Give each line of a Dēśika stōtra (src/texts/<id>.js) its Telugu-script form ("tel"), from prapatti.com's
Telugu edition (https://prapatti.com/slokas/telugu/desika-stotramaala/desikastotraani.pdf, all the stōtras in
one PDF), for the app's అ script toggle. The library's Telugu names come from the headings printed there.

  python tools/add_telugu_script.py desikastotraani.pdf              # every stōtra in TITLES
  python tools/add_telugu_script.py desikastotraani.pdf sristuti     # just one
  python tools/add_telugu_script.py desikastotraani.pdf --text       # print the repaired text, to check it

Extracting the text. The PDF is set in Noto Sans Telugu 2.005 (Regular and Medium, same glyph ids), and
plain text extraction garbles it in three ways, all repaired here:
  * Glyphs that stand for more than one letter have no Unicode mapping (they come out as U+FFFD, or as
    stray letters such as Ȭ ȡ Ȝ ° ţ in other extractors). They are read by glyph id from GLYPHS below:
    the vattu (subscript) consonants, ్ర in its many shapes, క్ష with its vowel signs, the consonants
    with ై, and the ై length mark drawn together with a vattu. Each id was identified by rendering the
    PDF's embedded glyph and matching it against Noto Sans Telugu's own glyphs (all at ≥ 98% overlap),
    whose GSUB tables say which letters each one stands for. An id not in the table stops the script.
  * The glyphs are in visual order: a vattu is drawn after the vowel signs of its syllable
    (వరో్య for వర్యో, శీ్ర for శ్రీ). Each vattu is moved back in front of the vowel signs.
  * There are no space characters: a space is put wherever the gap between two glyphs is wide, measured
    from each glyph's advance width (vattus have none and are drawn lower, so they belong to their syllable).
Daṇḍas are in a separate font (glyph 1 of Wikner-sktb10), and come out as Á, as in the Tamil PDFs.

Matching, as tools/add_tamil_script.py does for Tamil: the Telugu edition breaks lines in its own places,
so its text is read as one stream of words and each Devanagari line is found in it by sound (both reduced
to a rough skeleton), then each break between neighbouring lines is settled; weak matches and words left
between two lines of a verse are listed. The line's own closing daṇḍa is kept. The Telugu edition marks a
compound running on to the next printed line with " -" at the end of it, as the Devanagari does (no word
is split across lines, unlike the Tamil edition).
"""
import importlib.util, io, json, os, re, sys, unicodedata
import pymupdf
from fontTools.ttLib import TTFont
from indic_transliteration import sanscript

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
spec = importlib.util.spec_from_file_location('alt', os.path.join(HERE, 'add_latin_tamil.py'))
alt = importlib.util.module_from_spec(spec); spec.loader.exec_module(alt)

# the headings in the Telugu edition, by text id (also the library's `telugu` names)
TITLES = {
    'hayagrivastotram': 'శ్రీహయగ్రీవస్తోత్రం', 'dasavatarastotram': 'శ్రీదశావతారస్తోత్రం',
    'bhagavaddhyanasopanam': 'శ్రీభగవద్ధ్యానసోపానం', 'abhitistava': 'శ్రీ అభీతిస్తవః', 'dayasatakam': 'శ్రీదయాశతకం',
    'vegasetustotram': 'శ్రీవేగాసేతుస్తోత్రం', 'ashtabhujashtakam': 'శ్రీ అష్టభుజాష్టకం',
    'kamasikashtakam': 'శ్రీకామాసికాష్టకం', 'paramarthastuti': 'శ్రీపరమార్థస్తుతిః', 'accuasaam': 'శ్రీ అచ్చుఅసఅఅం',
    'raghuviragadyam': 'శ్రీమహావీరవైభవం', 'gopalavimsati': 'శ్రీగోపాలవింశతిః', 'sristuti': 'శ్రీస్తుతిః',
    'bhustuti': 'శ్రీభూస్తుతిః', 'godastuti': 'శ్రీగోదాస్తుతిః', 'nyasadasakam': 'శ్రీన్యాసదశకం',
    'sudarsanashtakam': 'శ్రీసుదర్శనాష్టకం', 'shodasayudhastotram': 'శ్రీ షోడశాయుధస్తోత్రం',
    'garudadandakam': 'శ్రీగరుడదండకః', 'desikamangalam': 'శ్రీదేశికమంగళం',
}

# glyph id → the letters it stands for, in logical order (Noto Sans Telugu 2.005; the font's glyph names)
GLYPHS = {
    176: 'క్షా',  # kassaavoweltelu
    212: 'క్షి',  # kassivoweltelu
    248: 'క్షీ',  # kassiivoweltelu
    328: 'క్షే',  # kasseevoweltelu
    329: 'కై', 330: 'ఖై', 331: 'గై', 332: 'ఘై', 334: 'చై', 336: 'జై', 339: 'టై', 340: 'ఠై', 341: 'డై', 342: 'ఢై',
    343: 'ణై', 344: 'తై', 345: 'థై', 346: 'దై', 347: 'ధై', 348: 'నై', 349: 'పై', 350: 'ఫై', 352: 'భై', 353: 'మై',
    354: 'యై', 355: 'రై', 357: 'లై', 358: 'ళై', 359: 'వై', 360: 'శై', 361: 'షై', 362: 'సై', 363: 'హై',  # <c>aivoweltelu
    364: 'క్షై',  # kassaivoweltelu
    436: 'క్షో',  # kassoovoweltelu
    472: 'క్షౌ',  # kassauvoweltelu
    493: '్క్ష',  # kassasubscripttelu
    494: 'ు', 495: 'ు', 496: 'ు',  # uvowelsign1/2/3telu
    498: 'ూ',  # uuvowelsign2telu
    521: 'ృ',  # rvocalicvowelsign1telu
    # vattus: <c>subscript1telu
    501: '్గ', 506: '్ఞ', 511: '్ణ', 512: '్త', 513: '్థ', 780: '్భ', 781: '్చ', 782: '్ఛ', 783: '్క', 785: '్మ',
    786: '్న', 787: '్ప', 791: '్వ', 792: '్య',
    561: '్త', 563: '్త',  # tasubscriptnarrowtelu, tasubscriptlowtelu
    580: '్త్ర',  # tarasubscriptligtelu
    581: '్ష్ణ',  # ssannasubscripttelu (as in క్ష్ణ)
    # ్ర, shaped for the consonant above it: <c>rasubscripttelu
    525: '్ర', 527: '్ర', 528: '్ర', 532: '్ర', 537: '్ర', 540: '్ర', 542: '్ర', 543: '్ర', 545: '్ర', 547: '్ర',
    548: '్ర', 549: '్ర', 555: '్ర', 556: '్ర', 558: '్ర', 559: '్ర',
    # a vattu with the ై length mark under it: <c>ailengthmarktelu (the ె before it makes ై)
    564: '్తౖ', 565: '్తౖ', 568: '్గౖ', 571: '్టౖ', 573: '్ణౖ', 574: '్థౖ', 576: '్ధౖ', 579: '్హౖ',
}
MATRA = 'ా-ౌౕౖౢౣ'   # vowel signs (not the virama ్ U+0C4D)

def reorder(t):
    """Put each vattu back before the vowel signs it was drawn after (శీ్ర → శ్రీ, తా్తం → త్తాం)."""
    def fix(m):
        toks = re.findall(r'్క్ష|్[క-హ]|[' + MATRA + ']', m.group(2))
        return m.group(1) + ''.join(x for x in toks if x[0] == '్') + ''.join(x for x in toks if x[0] != '్')
    return re.sub(r'([క-హ])((?:్క్ష|్[క-హ]|[' + MATRA + '])+)', fix, t)

def pdf_lines(path):
    doc = pymupdf.open(path)
    fonts, out = {}, []
    for pno, page in enumerate(doc):
        for f in page.get_fonts():
            name = f[3].split('+')[-1]
            if 'Telugu' in name and name not in fonts:
                font = TTFont(io.BytesIO(doc.extract_font(f[0])[3]))
                fonts[name] = (font['hmtx'], font.getGlyphOrder())
        cur, end, prev_y = None, None, None
        for tr in page.get_texttrace():
            size, telugu = tr['size'], 'Telugu' in tr['font']
            for c in tr['chars']:
                u, g, (x, y) = c[0], c[1], c[2]
                if g == -1:          # the rest of a glyph that stands for several letters
                    cur[-1] += chr(u); continue
                if telugu:
                    if u == 0xfffd:
                        if g not in GLYPHS:
                            sys.exit(f'{path}: page {pno + 1}: glyph {g} of {tr["font"]} is not in GLYPHS')
                        s = GLYPHS[g]
                    else:
                        s = chr(u)
                    hmtx, order = fonts[tr['font']]
                    adv = hmtx[order[g]][0] * size / 1000
                else:                # daṇḍas (Wikner font, no Unicode), verse numbers, Latin
                    s, adv = ('Á' if u == 0xfffd else chr(u)), None
                if prev_y is None or abs(y - prev_y) > 0.6 * size or (end is not None and x < end - 3 * size):
                    if cur is not None: out.append(''.join(cur))
                    cur, end = [], None
                elif end is not None and x - end > 0.12 * size and s != ' ':
                    cur.append(' ')
                cur.append(s)
                if adv is None or adv > 0:   # a vattu has no advance and is drawn lower: same line
                    prev_y = y
                right = x + adv if adv is not None else c[3][2]
                end = right if end is None else max(end, right)
        if cur: out.append(''.join(cur))
    return [unicodedata.normalize('NFC', reorder(re.sub(' +', ' ', l))).strip() for l in out]

def work_lines(lines, title):
    """The lines of one stōtra: from its heading (Á Á title Á Á) to the next stōtra's heading, without the
    page furniture (running title, www.prapatti.com … footer, the śrīḥ / śrīmatē … invocations)."""
    head = re.compile(r'^Á Á (.+?) Á Á$')
    start = next(k for k, l in enumerate(lines) if head.match(l) and head.match(l).group(1) == title)
    end = next((k for k in range(start + 1, len(lines)) if head.match(lines[k])
                and not head.match(lines[k]).group(1).startswith('ఇతి') and lines[k - 1] == 'శ్రీమతే నిగమాంతమహాదేశికాయ నమః'),
               len(lines))
    out = []
    for l in lines[start + 1:end]:
        if l == title or 'prapatti.com' in l:
            continue
        # daṇḍas: kept on the word before them, so one inside a line (Garuḍa Daṇḍakam) stays; verse numbers dropped
        l = re.sub(r'Á\s*Á\s*[\d.]*\s*Á\s*Á|Á\s*Á', ' ॥ ', l).replace('Á', ' । ')
        l = re.sub(r'\s+', ' ', l).strip()
        if l:
            out.append(l)
    return out

LINE = re.compile(r'^(\s*)(\{"v".*\}),\s*$')

def iso_dev(t):
    return sanscript.transliterate(re.sub(r'[।॥|]', ' ', t), sanscript.DEVANAGARI, sanscript.ISO)

def iso_tel(t):
    return sanscript.transliterate(t, sanscript.TELUGU, sanscript.ISO)

def add(target, lines, title):
    ws = alt.words(work_lines(lines, title), drop_repeated=False)
    wk = [alt.skeleton(iso_tel(w)) for w in ws]
    raw = open(target, encoding='utf-8').read().split('\n')
    objs = [(k, LINE.match(r)) for k, r in enumerate(raw)]
    objs = [(k, m, json.loads(m.group(2))) for k, m in objs if m]
    span = lambda a, n: ''.join(wk[a:a + n])
    sim = alt.sim
    ptr, weak, spans = 0, [], []
    for k, m, o in objs:
        ts = alt.skeleton(iso_dev(o['text']))
        nw = len(o['text'].split())
        lengths = range(max(1, nw - 3), nw + 4)
        best, ba, bn = 0, None, None
        for a in range(ptr, min(len(ws), ptr + 30)):
            for n in lengths:
                r = sim(ts, span(a, n))
                if r > best: best, ba, bn = r, a, n
            if best >= 0.92: break
        if best < 0.7:
            for a in range(ptr, len(ws)):
                r = sim(ts, span(a, nw))
                if r > best + 0.15: best, ba, bn = r, a, nw
        if ba is not None:
            # drop a word at either edge only if the line then matches strictly better (on a long daṇḍaka
            # line a short word like జయ hardly moves the score)
            while bn > 1 and sim(ts, span(ba + 1, bn - 1)) > best:
                ba, bn = ba + 1, bn - 1; best = sim(ts, span(ba, bn))
            while bn > 1 and sim(ts, span(ba, bn - 1)) > best:
                bn -= 1; best = sim(ts, span(ba, bn))
        if ba is None or best < 0.6:
            weak.append((round(best, 2), o['text'], ' '.join(ws[ba:ba + bn]) if ba is not None else None)); continue
        if best < 0.8:
            weak.append((round(best, 2), o['text'], ' '.join(ws[ba:ba + bn])))
        spans.append([k, m, o, ts, ba, bn]); ptr = ba + bn
    for _ in range(2):   # settle each break between neighbouring lines
        for x, y in zip(spans, spans[1:]):
            if x[4] + x[5] != y[4]:
                continue
            cut0, end = y[4], y[4] + y[5]
            best = (sim(x[3], span(x[4], cut0 - x[4])) + sim(y[3], span(cut0, end - cut0)), cut0)
            for cut in range(max(x[4] + 1, cut0 - 2), min(end - 1, cut0 + 2) + 1):
                r = sim(x[3], span(x[4], cut - x[4])) + sim(y[3], span(cut, end - cut))
                if r > best[0] + 0.02: best = (r, cut)
            x[5] = best[1] - x[4]; y[4], y[5] = best[1], end - best[1]
    for x, y in zip(spans, spans[1:]):
        gap = ws[x[4] + x[5]:y[4]]
        if gap and x[2]['v'] == y[2]['v'] and len(gap) < 6:
            weak.append(('gap', ' '.join(gap), 'between ' + x[2]['text'] + ' / ' + y[2]['text']))
    for k, m, o, ts, ba, bn in spans:
        tel = re.sub(r'\s+-$', '-', ' '.join(ws[ba:ba + bn]))   # a compound running on into the next line
        tel = re.sub(r'(\S) - (\S)', r'\1\2', tel)   # … or into the next printed line, inside this one
        tel = re.sub(r'(\s*[|।॥])+\s*$', '', tel).strip()
        if tel.count('।') + tel.count('॥') != len(re.findall(r'[।॥]', o['text'].rstrip('।॥ '))):
            weak.append(('daṇḍa', tel, o['text']))   # a daṇḍa inside the line in only one of them
        end = re.search(r'\s*([।॥\s]*)$', o['text']).group(1).split()   # the line's own closing daṇḍa
        o['tel'] = tel + (' ' + ' '.join(end) if end else '')
        raw[k] = m.group(1) + json.dumps(o, ensure_ascii=False) + ','
    open(target, 'w', encoding='utf-8').write('\n'.join(raw))
    print(f'{target}: {len(spans)}/{len(objs)} lines given Telugu script', file=sys.stderr)
    for r, t, s_ in weak:
        print(f'  {r}  {t}  →  {s_}', file=sys.stderr)

if __name__ == '__main__':
    pdf, rest = sys.argv[1], sys.argv[2:]
    lines = pdf_lines(pdf)
    if rest == ['--text']:
        print('\n'.join(lines)); sys.exit()
    for tid in rest or TITLES:
        add(os.path.join(ROOT, 'src', 'texts', tid + '.js'), lines, TITLES[tid])
