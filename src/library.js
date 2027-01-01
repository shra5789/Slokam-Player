// The slokam library shown in the ☰ menu.
// Numbers follow the user's key. Each work is shown in its original script (Tamil or
// Devanagari) with IAST underneath. An entry with `text` (a key into window.SLOKAM_TEXTS, from src/texts/)
// and a recording is playable; the others are reserved places for later. Every recording is an MP3 in
// src/audio/ (`audio`: a file, or a list played back to back), fetched from SLOKAM_AUDIO_REMOTE below.
// (`youtube` and `segments` are still understood, for a YouTube video or parts of one.)
// `tamil`, `telugu`: a Dēśika stōtra's name in Tamil and Telugu script (from its prapatti.com Tamil and
// Telugu editions), shown when the Script setting puts அ or అ first.
// Where the recordings live online: this repository on GitHub, pinned to a commit so the links never
// move. The Windows app streams from here and keeps each one on the computer (main.js); the TV app
// streams from here (window.SLOKAM_AUDIO_STREAM). Add new recordings to src/audio/, commit, and move
// this to that commit.
window.SLOKAM_AUDIO_REMOTE = 'https://raw.githubusercontent.com/shra5789/Slokam-Player/6e205003e0e1b17343f4d0a3f9ec96ec0b83a914/src/audio/';

window.SLOKAM_LIBRARY = [
  {
    id: 'divya', iast: 'divya prabandaṅgaḷ', native: 'திவ்ய ப்ரபந்தங்கள்', lang: 'ta',
    items: [
      {
        n: 1, iast: 'tirupallāṇḍu', native: 'திருப்பல்லாண்டு', text: 'tirupallandu', audio: 'audio/tirupallandu.mp3', duration: 443,
        // pāsurams 1 and 2 are chanted as one, so their only ⋆⋆ is at the end of pāsuram 1 (after
        // "உன் சேவடி செவ்வி திருக்காப்பு"); ⋆⋆ in pāsuram 5 (v 6) after its 3rd line, right before திருவோணத் திருவிழவில்
        halfAt: { 1: 4, 2: 0, 6: 3 },
      },
      {
        n: 2, iast: 'tiruppaḷḷiyezucci', native: 'திருப்பள்ளியெழுச்சி', text: 'tiruppalliyezucci', audio: 'audio/tiruppalliyezucci.mp3',
        // the recording stops at 5:04, before pāsuram 9's second recitation; reading mode still marks it ↻
        readingRepeats: [9],
        duration: 304,
      },
      {
        n: 3, iast: 'tiruppāvai', native: 'திருப்பாவை', text: 'tiruppavai', audio: 'audio/tiruppavai.mp3',
        // pāsuram 28 is traditionally chanted twice, but the recording recites it once; reading mode still marks it ↻
        readingRepeats: [28],
      },
      {
        n: 4, iast: 'nīrāṭṭam', native: 'நீராட்டம்', text: 'nirattam', readingTaniyans: { from: 'tirupallandu', v: [-6, -7, -8] }, audio: 'audio/nirattam.mp3',
        // Periyāḻvār Tirumoḻi 2.4 (14:30–18:27 of a longer recording)
        duration: 237,
      },
      { n: 5, iast: 'pūccūṭṭal', native: 'பூச்சூட்டல்', text: 'puccuttal', readingTaniyans: { from: 'tirupallandu', v: [-6, -7, -8] }, audio: 'audio/puccuttal.mp3', duration: 193 },
      { n: 6, iast: 'kāppiḍal', native: 'காப்பிடல்', text: 'kappidal', readingTaniyans: { from: 'tirupallandu', v: [-6, -7, -8] }, audio: 'audio/kappidal.mp3', duration: 211 },
      { n: 7, iast: 'śenniyōṅgu', native: 'சென்னியோங்கு', text: 'senniyongu', readingTaniyans: { from: 'tirupallandu', v: [-6, -7, -8] }, audio: 'audio/senniyongu.mp3', duration: 250 },
      { n: 8, iast: 'amalanādipirān', native: 'அமலனாதிபிரான்', text: 'amalanadipiran', audio: 'audio/amalanadipiran.mp3', duration: 261 },
      {
        n: 9, iast: 'kaṇṇinuṇ śiṟuttāmbu', native: 'கண்ணிநுண் சிறுத்தாம்பு', text: 'kanninun', audio: 'audio/kanninun.mp3', duration: 225,
        // ⋆⋆ as in acharya.org's Tamil PDF: 1 after என்னப்பனில் (line 3 of 7)
        halfAt: { 1: 3 },
      },
      {
        n: 10, iast: 'irāmānuśa nūṟṟandādi', native: 'இராமாநுச நூற்றந்தாதி', text: 'ramanujanutrandadi', readingHide: [-1, -2, -3, -4, -5], audio: 'audio/ramanujanutrandadi.mp3',
        // ⋆⋆ placed as in acharya.org's rna-ta.pdf: after line 3 everywhere but 68, after its line 4's first word
        halfAt: { 68: [4, 1] },
      },
      {
        n: 11, iast: 'vāraṇamāyiram', native: 'வாரணமாயிரம்', text: 'varanamayiram', audio: 'audio/varanamayiram.mp3',
        // out of the whole of Nācciyār Tirumoḻi: its taniyan (0:00–0:21) and Vāraṇamāyiram (21:37–25:06), joined
        duration: 230,
      },
      // 13–15: Periya Tirumoḻi 1.7, 2.2 and 1.6, each played after the recording of its taniyans
      { n: 12, iast: 'tiruvezukūṟṟirukkai', native: 'திருவெழுகூற்றிருக்கை', text: 'tiruvezukurrirukkai', audio: 'audio/tiruvezukurrirukkai.mp3' },
      { n: 13, iast: 'aṅgaṇ ñālam', native: 'அங்கண் ஞாலம்', text: 'anganjalam', audio: ['audio/periyatirumozi-taniyan.mp3', 'audio/anganjalam.mp3'], duration: 262 },
      { n: 14, iast: 'kāśaiyāḍai', native: 'காசையாடை', text: 'kasaiyadai', audio: ['audio/periyatirumozi-taniyan.mp3', 'audio/kasaiyadai.mp3'], duration: 260 },
      { n: 15, iast: 'vāṇilā muṟuval', native: 'வாணிலா முறுவல்', text: 'vanilamuruval', audio: ['audio/periyatirumozi-taniyan.mp3', 'audio/vanilamuruval.mp3'], duration: 323 },
    ],
  },
  {
    id: 'desika-prabandham', iast: 'dēśika prabandaṅgaḷ', native: 'தேசிக ப்ரபந்தங்கள்', lang: 'ta',
    items: [
      { n: 16, iast: 'aḍaikkalappattu', native: 'அடைக்கலப்பத்து', text: 'adaikkalappattu', readingTaniyans: { from: 'prabandhasaram', v: [-1] }, audio: 'audio/adaikkalappattu.mp3' },
      {
        n: 17, iast: 'mummaṇikkōvai', native: 'மும்மணிக்கோவை',
        text: 'mummanikkovai', readingTaniyans: { from: 'prabandhasaram', v: [-1] }, audio: 'audio/mummanikkovai.mp3', duration: 416,
        // prapatti.com's red ⋆⋆ in pāsuram 2 is after line 2 of its 5, not 3
        halfAt: { 2: 2 },
      },
      { n: 18, iast: 'navamaṇimālai', native: 'நவமணிமாலை', text: 'navamanimalai', readingTaniyans: { from: 'prabandhasaram', v: [-1] }, audio: 'audio/navamanimalai.mp3' },
      { n: 19, iast: 'adikārasaṅgraham', native: 'அதிகாரஸங்க்ரஹம்', text: 'adhikarasangraham', readingTaniyans: { from: 'prabandhasaram', v: [-1] }, audio: 'audio/adhikarasangraham.mp3' },
      { n: 20, iast: 'śrī vaiṇavadinaśari', native: 'ஸ்ரீ வைணவ தினசரி', text: 'vaishnavadinasari', readingTaniyans: { from: 'prabandhasaram', v: [-1] }, audio: 'audio/vaishnavadinasari.mp3' },
      { n: 21, iast: 'prabandasāram', native: 'ப்ரபந்தஸாரம்', text: 'prabandhasaram', audio: 'audio/prabandhasaram.mp3' },
      { n: 22, iast: 'piḷḷaiyandādi', native: 'பிள்ளையந்தாதி', text: 'pillaiyandadi', readingTaniyans: { from: 'prabandhasaram', v: [-1] }, audio: 'audio/pillaiyandadi.mp3' },
      { n: 23, iast: 'meyviradamānmiyam', native: 'மெய்விரதமான்மியம்', text: 'meyviradamanmiyam', audio: 'audio/meyviradamanmiyam.mp3' },
    ],
  },
  {
    id: 'desika-stotramala', iast: 'dēśika stōtramālā', native: 'देशिकस्तोत्रमाला', lang: 'sa', tamil: 'தே₃ஶிகஸ்தோத்ரமாலா', telugu: 'దేశికస్తోత్రమాలా',
    items: [
      { n: 24, iast: 'śrīhayagrīvastōtram', native: 'श्रीहयग्रीवस्तोत्रम्', tamil: 'ஶ்ரீஹயக்₃ரீவஸ்தோத்ரம்', telugu: 'శ్రీహయగ్రీవస్తోత్రం', text: 'hayagrivastotram', audio: 'audio/hayagrivastotram.mp3' },
      { n: 25, iast: 'śrīdaśāvatārastōtram', native: 'श्रीदशावतारस्तोत्रम्', tamil: 'ஶ்ரீத₃ஶாவதாரஸ்தோத்ரம்', telugu: 'శ్రీదశావతారస్తోత్రం', text: 'dasavatarastotram', audio: 'audio/dasavatarastotram.mp3' },
      { n: 26, iast: 'śrībhagavaddhyānasōpānam', native: 'श्रीभगवद्ध्यानसोपानम्', tamil: 'ஶ்ரீப₄க₃வத்₃த்₄யாநஸோபாநம்', telugu: 'శ్రీభగవద్ధ్యానసోపానం', text: 'bhagavaddhyanasopanam', audio: 'audio/bhagavaddhyanasopanam.mp3', duration: 430 },
      { n: 27, iast: 'śrī abhītistavaḥ', native: 'श्री अभीतिस्तवः', tamil: 'ஶ்ரீ அபீ₄திஸ்தவ:', telugu: 'శ్రీ అభీతిస్తవః', text: 'abhitistava', audio: 'audio/abhitistava.mp3', duration: 682 },
      {
        n: 28, iast: 'śrīdayāśatakam', native: 'श्रीदयाशतकम्',
        tamil: 'ஶ்ரீத₃யாஶதகம்', telugu: 'శ్రీదయాశతకం', text: 'dayasatakam', audio: 'audio/dayasatakam.mp3', duration: 1991,
      },
      { n: 29, iast: 'śrīvēgāsētustōtram', native: 'श्रीवेगासेतुस्तोत्रम्', tamil: 'ஶ்ரீவேகா₃ஸேதுஸ்தோத்ரம்', telugu: 'శ్రీవేగాసేతుస్తోత్రం', text: 'vegasetustotram', audio: 'audio/vegasetustotram.mp3', duration: 335 },
      { n: 30, iast: 'śrī aṣṭabhujāṣṭakam', native: 'श्री अष्टभुजाष्टकम्', tamil: 'ஶ்ரீ அஷ்டபு₄ஜாஷ்டகம்', telugu: 'శ్రీ అష్టభుజాష్టకం', text: 'ashtabhujashtakam', audio: 'audio/ashtabhujashtakam.mp3', duration: 305 },
      { n: 31, iast: 'śrīkāmāsikāṣṭakam', native: 'श्रीकामासिकाष्टकम्', tamil: 'ஶ்ரீகாமாஸிகாஷ்டகம்', telugu: 'శ్రీకామాసికాష్టకం', text: 'kamasikashtakam', audio: 'audio/kamasikashtakam.mp3' },
      { n: 32, iast: 'śrīparamārthastutiḥ', native: 'श्रीपरमार्थस्तुतिः', tamil: 'ஶ்ரீபரமார்த₂ஸ்துதி:', telugu: 'శ్రీపరమార్థస్తుతిః', text: 'paramarthastuti', audio: 'audio/paramarthastuti.mp3', duration: 316 },
      { n: 33, iast: 'śrī accuasaaam', native: 'श्री अच्चुअसअअं', tamil: 'ஶ்ரீ அச்சுஅஸஅஅம்', telugu: 'శ్రీ అచ్చుఅసఅఅం', text: 'accuasaam', audio: 'audio/accuasaam.mp3', duration: 1341 },
      { n: 34, iast: 'śrīmahāvīravaibhavam (raghuvīra gadyam)', native: 'श्रीमहावीरवैभवम् (रघुवीरगद्यम्)', tamil: 'ஶ்ரீமஹாவீரவைப₄வம் (ரகு₄வீரக₃த்₃யம்)', telugu: 'శ్రీమహావీరవైభవం (రఘువీరగద్యం)', text: 'raghuviragadyam', readingTaniyans: { from: 'dayasatakam', v: [0] }, audio: 'audio/raghuviragadyam.mp3' },
      { n: 35, iast: 'śrīgōpālaviṃśatiḥ', native: 'श्रीगोपालविंशतिः', tamil: 'ஶ்ரீகோ₃பாலவிம்ஶதி:', telugu: 'శ్రీగోపాలవింశతిః', text: 'gopalavimsati', audio: 'audio/gopalavimsati.mp3' },
      { n: 36, iast: 'śrīstutiḥ', native: 'श्रीस्तुतिः', tamil: 'ஶ்ரீஸ்துதி:', telugu: 'శ్రీస్తుతిః', text: 'sristuti', audio: 'audio/sristuti.mp3' },
      { n: 37, iast: 'śrībhūstutiḥ', native: 'श्रीभूस्तुतिः', tamil: 'ஶ்ரீபூ₄ஸ்துதி:', telugu: 'శ్రీభూస్తుతిః', text: 'bhustuti', audio: 'audio/bhustuti.mp3' },
      { n: 38, iast: 'śrīgōdāstutiḥ', native: 'श्रीगोदास्तुतिः', tamil: 'ஶ்ரீகோ₃தா₃ஸ்துதி:', telugu: 'శ్రీగోదాస్తుతిః', text: 'godastuti', audio: 'audio/godastuti.mp3' },
      { n: 39, iast: 'śrīnyāsadaśakam', native: 'श्रीन्यासदशकम्', tamil: 'ஶ்ரீந்யாஸத₃ஶகம்', telugu: 'శ్రీన్యాసదశకం', text: 'nyasadasakam', audio: 'audio/nyasadasakam.mp3', duration: 160 },
      { n: 40, iast: 'śrīsudarśanāṣṭakam', native: 'श्रीसुदर्शनाष्टकम्', tamil: 'ஶ்ரீஸுத₃ர்ஶநாஷ்டகம்', telugu: 'శ్రీసుదర్శనాష్టకం', text: 'sudarsanashtakam', audio: 'audio/sudarsanashtakam.mp3' },
      { n: 41, iast: 'śrī ṣōḍaśāyudhastōtram', native: 'श्री षोडशायुधस्तोत्रम्', tamil: 'ஶ்ரீ ஷோட₃ஶாயுத₄ஸ்தோத்ரம்', telugu: 'శ్రీ షోడశాయుధస్తోత్రం', text: 'shodasayudhastotram', audio: 'audio/shodasayudhastotram.mp3' },
      { n: 42, iast: 'śrīgaruḍadaṇḍakaḥ', native: 'श्रीगरुडदण्डकः', tamil: 'ஶ்ரீக₃ருட₃த₃ண்ட₃க:', telugu: 'శ్రీగరుడదండకః', text: 'garudadandakam', audio: 'audio/garudadandakam.mp3' },
      { n: 43, iast: 'śrīdēśikamaṅgaḷam', native: 'श्रीदेशिकमङ्गळम्', tamil: 'ஶ்ரீதே₃ஶிகமங்க₃ளம்', telugu: 'శ్రీదేశికమంగళం', text: 'desikamangalam', audio: 'audio/desikamangalam.mp3' },
    ],
  },
  {
    id: 'vedam', iast: 'vēdam', native: 'वेदम्', lang: 'sa',
    items: [
      { n: 44, iast: 'puruṣasūktam', native: 'पुरुषसूक्तम्', text: 'purushasuktam', audio: 'audio/purushasuktam.mp3' },
      { n: 45, iast: 'viṣṇusūktam', native: 'विष्णुसूक्तम्', text: 'vishnusuktam', audio: 'audio/vishnusuktam.mp3' },
      { n: 46, iast: 'nārāyaṇasūktam', native: 'नारायणसूक्तम्', text: 'narayanasuktam', audio: 'audio/narayanasuktam.mp3' },
      { n: 47, iast: 'śrīsūktam', native: 'श्रीसूक्तम्', text: 'srisuktam', audio: 'audio/srisuktam.mp3' },
      { n: 48, iast: 'bhūsūktam', native: 'भूसूक्तम्', text: 'bhusuktam', audio: 'audio/bhusuktam.mp3' },
      { n: 49, iast: 'nīḷāsūktam', native: 'नीळासूक्तम्', text: 'nilasuktam', audio: 'audio/nilasuktam.mp3' },
    ],
  },
];
