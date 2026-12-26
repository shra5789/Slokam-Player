// What each work is: who composed it, roughly when, the larger collection it belongs to, its deity or
// place, and what it's about. Shown on the ⓘ card; `composer` (and its `aka` names) and `collection`
// are also found by the Library search. Names are in IAST (ISO 15919 for Tamil: ḻ ழ, ṟ ற, ṉ ன).
// `images`: real photographs or paintings only (never generated), each with its source and licence.
//
// Dates: the Āḻvārs are dated by scholars to roughly the 6th–9th centuries CE, while Śrīvaiṣṇava
// tradition places them thousands of years earlier; both are given where they differ.
(function () {
  // Scholars date the Āḻvārs to roughly the 8th–9th century CE. Śrīvaiṣṇava tradition (the
  // guruparamparā) places each one's birth early in the Kali yuga (which began in 3102 BCE); sources
  // differ by a few years, hence "c.".
  const azhvar = (trad) => `c. 8th–9th century CE, as scholars date it. By Śrīvaiṣṇava tradition, born ${trad}`;
  const D_PERIYAZHVAR = azhvar('in 3056 BCE, the 47th year of the Kali yuga');
  const D_ANDAL = azhvar('in 3005 BCE, the 98th year of the Kali yuga');
  const D_TONDARADIPPODI = azhvar('c. 2814 BCE');
  const D_TIRUPPAN = azhvar('c. 2760 BCE');
  const D_MADHURAKAVI = azhvar('c. 3224 BCE, before the Kali yuga began');
  const D_TIRUMANGAI = azhvar('c. 2706 BCE');
  const DESIKA = { iast: 'Vēdānta Dēśika', native: 'ஸ்வாமி தேசிகன்', sa: 'वेदान्तदेशिकः',
    aka: ['Swāmi Dēśikan', 'Vēṅkaṭanātha', 'Tūppul Piḷḷai', 'Kavitārkikasiṃha', 'Vedanta Desika', 'Swami Desikan'] };
  const DESIKA_DATE = '14th century CE — Swāmi Dēśika lived 1268–1369';
  const PERIYAZHVAR = { iast: 'Periyāḻvār', native: 'பெரியாழ்வார்', aka: ['Viṣṇucittar', 'Bhaṭṭarpirāṉ', 'Periyalvar', 'Periazhwar'] };
  const ANDAL = { iast: 'Āṇḍāḷ', native: 'ஆண்டாள்', aka: ['Kōdai', 'Gōdā', 'Cūḍikkoḍutta Nācciyār', 'Andal'] };
  const TIRUMANGAI = { iast: 'Tirumaṅgai Āḻvār', native: 'திருமங்கையாழ்வார்', aka: ['Parakāla', 'Kaliyaṉ', 'Tirumangai Alvar', 'Thirumangai Azhwar'] };
  const PT = 'Periya Tirumoḻi — the Iraṇḍām Āyiram (second thousand) of the Nālāyira Divya Prabandham';
  const PAT = 'Periyāḻvār Tirumoḻi — in the Mudal Āyiram (first thousand) of the Nālāyira Divya Prabandham';
  const STOTRAMALA = 'Dēśika Stōtramālā — Swāmi Dēśika\'s Sanskrit hymns';
  const DPRAB = 'Dēśika Prabandham — Swāmi Dēśika\'s Tamil works';
  const VEDA_DATE = 'Vēdic. Scholars date the Ṛgvēda to c. 1500–1200 BCE and the Yajurvēda texts somewhat later; in tradition the Vēda is apauruṣēya — not composed, but seen by the ṛṣis';
  const VEDA = { iast: 'Apauruṣēya (the Vēda)', native: 'अपौरुषेयम्', aka: ['Vēdic ṛṣis', 'Veda'] };

  const INFO = {
    // ---------- Divya Prabandhams ----------
    tirupallandu: { composer: PERIYAZHVAR, when: D_PERIYAZHVAR,
      collection: 'Opens the Mudal Āyiram (first thousand) of the Nālāyira Divya Prabandham',
      deity: 'Śrīman Nārāyaṇa',
      about: 'Twelve pāsurams of benediction — “pallāṇḍu”, many years — in which Periyāḻvār, in loving fear for the Lord\'s safety, wishes Him long life. Tradition says he sang it on seeing the Lord appear on Garuḍa over Madurai, after he had established the supremacy of Nārāyaṇa in the Pāṇḍya king\'s court. Every recitation of the Divya Prabandham begins with it.' },
    tiruppalliyezucci: { composer: { iast: 'Toṇḍaraḍippoḍi Āḻvār', native: 'தொண்டரடிப்பொடியாழ்வார்', aka: ['Vipranārāyaṇa', 'Thondaradippodi Alvar'] }, when: D_TONDARADIPPODI,
      collection: 'Mudal Āyiram (first thousand) of the Nālāyira Divya Prabandham',
      deity: 'Śrī Raṅganātha, Śrīraṅgam',
      about: 'Ten pāsurams waking Śrī Raṅganātha at dawn (paḷḷi eḻucci, rising from sleep): the sun rises, the birds stir, and the dēvas and sages crowd the gateway waiting to serve Him.' },
    tiruppavai: { composer: ANDAL, when: D_ANDAL,
      collection: 'Mudal Āyiram (first thousand) of the Nālāyira Divya Prabandham',
      deity: 'Śrī Kṛṣṇa',
      about: 'Thirty pāsurams on the pāvai nōṉbu, the vow kept in the month of Mārgaḻi. As a gōpī of Āyppāḍi, Āṇḍāḷ wakes her friends one by one and goes with them to Nandagōpa\'s house to seek Kṛṣṇa — not for worldly gifts, but to serve Him in every birth. It is recited every day of Mārgaḻi.' },
    nirattam: { composer: PERIYAZHVAR, when: D_PERIYAZHVAR,
      collection: PAT + ' (decade 2.4)', deity: 'Śrī Kṛṣṇa as a child',
      about: 'Ten pāsurams in which Periyāḻvār, as Yaśōdā, coaxes little Kṛṣṇa — grimy from play — to come for His bath (nīrāṭṭam), with oil, warm water and promised treats.' },
    puccuttal: { composer: PERIYAZHVAR, when: D_PERIYAZHVAR,
      collection: PAT + ' (decade 2.7)', deity: 'Śrī Kṛṣṇa as a child',
      about: 'Ten pāsurams in which Yaśōdā calls Kṛṣṇa to have flowers put in His hair (pū cūṭṭal), naming a different flower in each pāsuram and recalling His deeds.' },
    kappidal: { composer: PERIYAZHVAR, when: D_PERIYAZHVAR,
      collection: PAT + ' (decade 2.8)', deity: 'Śrī Kṛṣṇa as a child',
      about: 'Ten pāsurams in which Yaśōdā, at dusk, calls Kṛṣṇa in from play to ward off the evil eye with the protective rite (kāppu iḍal).' },
    senniyongu: { composer: PERIYAZHVAR, when: D_PERIYAZHVAR,
      collection: PAT + ' (decade 5.4, the last of the work)', deity: 'Śrī Śrīnivāsa, Tiruvēṅkaṭam (Tirumala)',
      about: 'The closing decade of Periyāḻvār Tirumoḻi, addressed to the Lord of Tiruvēṅkaṭam: the Āḻvār, having surrendered, rejoices that the Lord has made his heart His home.' },
    amalanadipiran: { composer: { iast: 'Tiruppāṇ Āḻvār', native: 'திருப்பாணாழ்வார்', aka: ['Muṉivāhaṉa', 'Yōgivāhaṉa', 'Tiruppan Alvar', 'Thiruppanazhwar'] }, when: D_TIRUPPAN,
      collection: 'Mudal Āyiram (first thousand) of the Nālāyira Divya Prabandham',
      deity: 'Śrī Raṅganātha, Śrīraṅgam',
      about: 'Ten pāsurams describing Śrī Raṅganātha from His feet to His crown. Tradition says Tiruppāṇ Āḻvār sang them as the priest Lōkasāraṅga Muni carried him into the temple on his shoulders; having seen the Lord, he would see nothing else.' },
    kanninun: { composer: { iast: 'Madhurakavi Āḻvār', native: 'மதுரகவியாழ்வார்', aka: ['Madhurakavi Alvar', 'Madurakavi'] }, when: D_MADHURAKAVI,
      collection: 'Mudal Āyiram (first thousand) of the Nālāyira Divya Prabandham',
      deity: 'Nammāḻvār, his ācārya',
      about: 'Eleven pāsurams addressed not to the Lord but to Madhurakavi\'s ācārya, Nammāḻvār — the model of devotion to one\'s teacher. Tradition says Nāthamuni recited it at Tirukkurugūr until Nammāḻvār appeared and gave him the four thousand pāsurams.' },
    ramanujanutrandadi: { composer: { iast: 'Tiruvaraṅgattu Amudaṉār', native: 'திருவரங்கத்தமுதனார்', aka: ['Amudanar', 'Amudhanar'] },
      when: 'c. 11th–12th century CE, in the lifetime of Śrī Rāmānuja (1017–1137)',
      collection: 'Iyaṟpā — the Nāṉkām Āyiram (fourth thousand) of the Nālāyira Divya Prabandham, in the Vaḍakalai order',
      deity: 'Śrī Rāmānuja',
      about: '108 verses in praise of Śrī Rāmānuja, in andādi form (each verse begins with the end of the last). It is also called the Prapanna Gāyatrī, to be recited daily by those who have surrendered.' },
    varanamayiram: { composer: ANDAL, when: D_ANDAL,
      collection: 'Nācciyār Tirumoḻi (decade 6) — in the Mudal Āyiram (first thousand) of the Nālāyira Divya Prabandham',
      deity: 'Śrī Kṛṣṇa',
      about: 'Āṇḍāḷ tells her friend of her dream of her wedding to Kṛṣṇa, rite by rite — the procession of a thousand elephants (vāraṇam āyiram), the pandal, the holding of hands, the seven steps. It is recited at Śrīvaiṣṇava weddings.' },
    tiruvezukurrirukkai: { composer: TIRUMANGAI, when: D_TIRUMANGAI,
      collection: 'Iyaṟpā — the Nāṉkām Āyiram (fourth thousand) of the Nālāyira Divya Prabandham, in the Vaḍakalai order',
      deity: 'Śrī Ārāvamudaṉ (Śārṅgapāṇi), Tirukkuḍandai (Kumbakōṇam)',
      about: 'A single long poem whose numbers climb from one to seven and back, so that the verse can be laid out in the shape of a temple chariot (ratha-bandha). It praises the Lord of Tirukkuḍandai and ends in surrender at His feet.' },
    anganjalam: { composer: TIRUMANGAI, when: D_TIRUMANGAI,
      collection: PT + ' (decade 1.7)', deity: 'Śrī Narasiṃha, Śiṅgavēḷ Kuṉṟam (Ahōbilam)',
      about: 'Ten pāsurams on Narasiṃha at Ahōbilam, remembering how He tore Hiraṇya apart, and describing the wild hill around His shrine — so fearsome that, the refrain says, none but the gods can reach it.' },
    kasaiyadai: { composer: TIRUMANGAI, when: D_TIRUMANGAI,
      collection: PT + ' (decade 2.2)', deity: 'Śrī Vīrarāghava, Tiruvevvuḷ (Tiruvaḷḷūr)',
      about: 'Ten pāsurams on the Lord who lies at Tiruvevvuḷ, each ending “evvuḷ kiḍandāṉē” — recalling His deeds as Rāma and Kṛṣṇa.' },
    vanilamuruval: { composer: TIRUMANGAI, when: D_TIRUMANGAI,
      collection: PT + ' (decade 1.6)', deity: 'Śrī Dēvarāja, Naimiśāraṇyam',
      about: 'Ten pāsurams of repentance: looking back on a life spent in pleasure, the Āḻvār comes to the Lord of Naimiśāraṇyam and takes refuge at His feet.' },

    // ---------- Dēśika Prabandham ----------
    adaikkalappattu: { composer: DESIKA, when: DESIKA_DATE, collection: DPRAB,
      deity: 'Śrī Varadarāja (Pēraruḷāḷaṉ), Kāñcī',
      about: 'Ten pāsurams of surrender (aḍaikkalam, refuge) at the feet of Varadarāja, setting out prapatti — its requirements and its certainty — with a closing pāsuram on the fruit of reciting it.' },
    mummanikkovai: { composer: DESIKA, when: DESIKA_DATE + '; his first Tamil work', collection: DPRAB,
      deity: 'Śrī Dēvanātha and Śrī, Tiruvahīndrapuram',
      about: 'A “garland of three gems”: ten verses in three alternating metres, one of the 96 kinds of Tamil prabandham. Composed at Tiruvahīndrapuram, it praises Śrī and then Dēvanātha, and ends with the fruit of surrender at His feet.' },
    navamanimalai: { composer: DESIKA, when: DESIKA_DATE, collection: DPRAB,
      deity: 'Śrī Dēvanātha, Tiruvahīndrapuram',
      about: 'A “garland of nine gems”, one of the works Swāmi Dēśika composed for Dēvanātha of Tiruvahīndrapuram.' },
    adhikarasangraham: { composer: DESIKA, when: DESIKA_DATE, collection: DPRAB,
      deity: 'Śrīman Nārāyaṇa; the Āḻvārs and ācāryas',
      about: 'Tamil verses gathering up the chapters (adhikāras) of Swāmi Dēśika\'s Śrīmad Rahasyatrayasāram, opening with praise of the Āḻvārs and the ācāryas.' },
    vaishnavadinasari: { composer: DESIKA, when: DESIKA_DATE, collection: DPRAB,
      deity: 'Śrī Varadarāja, Kāñcī',
      about: 'Ten pāsurams on a Śrīvaiṣṇava\'s day (dinacari), two for each of its five parts — abhigamanam (rising and turning to the Lord), upādānam (gathering what worship needs), ijyā (worship), svādhyāya (study) and yōga (meditation) — all as service to Varadarāja.' },
    prabandhasaram: { composer: DESIKA, when: DESIKA_DATE, collection: DPRAB,
      deity: 'The Āḻvārs and their works',
      about: 'The essence of the Divya Prabandham: for each Āḻvār, his birthplace, birth star and month, the prabandhams he composed and how many pāsurams each has — adding up to the four thousand.' },
    pillaiyandadi: { composer: { iast: 'Kumāra Varadācārya', native: 'நயினாசார்யர்', aka: ['Nayinācārya', 'Naiṉācārya', 'Nainacharya', 'Kumara Varadacharya', 'Swāmi Dēśika\'s son'] },
      when: '14th century CE — by Swāmi Dēśika\'s son and disciple',
      collection: 'Recited with the Dēśika Prabandham',
      deity: 'Swāmi Dēśika (Tūppul Piḷḷai)',
      about: 'Twenty verses in andādi form praising Swāmi Dēśika — “Tūppul Piḷḷai”, the child of Tūppul — composed by his son.' },
    meyviradamanmiyam: { composer: DESIKA, when: DESIKA_DATE, collection: DPRAB,
      deity: 'Śrī Varadarāja, Hastigiri (Kāñcī)',
      about: 'Twenty-nine pāsurams on the glory (māṉmiyam) of Kāñcī, the Satyavrata (Meyviradam) kṣetra, and how Varadarāja appeared on Hastigiri in answer to Brahmā\'s aśvamēdha.' },

    // ---------- Dēśika Stōtramālā ----------
    hayagrivastotram: { composer: DESIKA, when: DESIKA_DATE, collection: STOTRAMALA,
      deity: 'Śrī Hayagrīva',
      about: 'Thirty-three verses on Hayagrīva, the horse-faced form of Viṣṇu who restored the Vēdas — the god of knowledge, at whose feet learning begins. Tradition says Swāmi Dēśika had a vision of Hayagrīva on the Auṣadhagiri hill at Tiruvahīndrapuram.' },
    dasavatarastotram: { composer: DESIKA, when: DESIKA_DATE, collection: STOTRAMALA,
      deity: 'Śrī Raṅganātha, Śrīraṅgam',
      about: 'A verse for each of the ten avatāras of Viṣṇu, seen as the sports of Raṅganātha of Śrīraṅgam.' },
    bhagavaddhyanasopanam: { composer: DESIKA, when: DESIKA_DATE, collection: STOTRAMALA,
      deity: 'Śrī Raṅganātha, Śrīraṅgam',
      about: 'A “stairway of meditation” (dhyāna-sōpāna): verses that lead the mind step by step over the form of Raṅganātha.' },
    abhitistava: { composer: DESIKA, when: DESIKA_DATE + '; traditionally linked to the troubled years of the invasions of Śrīraṅgam', collection: STOTRAMALA,
      deity: 'Śrī Raṅganātha, Śrīraṅgam',
      about: 'A prayer to Raṅganātha for freedom from fear (abhīti) — for His devotees and His temple — in a time of danger.' },
    dayasatakam: { composer: DESIKA, when: DESIKA_DATE, collection: STOTRAMALA,
      deity: 'Śrī Śrīnivāsa, Tirumala; His compassion (dayā)',
      about: '108 verses, in ten metres, on Dayā Dēvī — the compassion of Śrīnivāsa of Tiruvēṅkaṭam, pictured as a goddess who moves the Lord to save even the worst of sinners.' },
    vegasetustotram: { composer: DESIKA, when: DESIKA_DATE, collection: STOTRAMALA,
      deity: 'Śrī Yathōktakāri, Tiruveḥkā (Kāñcī)',
      about: 'Verses on the Lord who lay across the Vēgavatī as a dam (vēgā-sētu) to stop the river from washing away Brahmā\'s sacrifice — and who, as Yathōktakāri, “did as He was told” for Tirumaḻisai Āḻvār.' },
    ashtabhujashtakam: { composer: DESIKA, when: DESIKA_DATE, collection: STOTRAMALA,
      deity: 'Śrī Aṣṭabhuja Perumāḷ, Tiruvaṭṭapuyakaram (Kāñcī)',
      about: 'Eight verses on the eight-armed Lord of Kāñcī, whose eight arms hold His weapons ready to protect those who take refuge in Him.' },
    kamasikashtakam: { composer: DESIKA, when: DESIKA_DATE, collection: STOTRAMALA,
      deity: 'Śrī Narasiṃha (Kāmāsikā), Tiruvēḷukkai (Kāñcī)',
      about: 'Eight verses on Narasiṃha of Tiruvēḷukkai, who sits there as He wishes (kāmāsikā), gentle to His devotees and terrible to their foes.' },
    paramarthastuti: { composer: DESIKA, when: DESIKA_DATE, collection: STOTRAMALA,
      deity: 'Śrī Vijayarāghava, Tiruputkuḻi',
      about: 'Verses to Vijayarāghava of Tiruputkuḻi — Rāma, who gave Jaṭāyu his last rites there — asking Him for the highest good (paramārtha).' },
    accuasaam: { composer: DESIKA, when: DESIKA_DATE, collection: STOTRAMALA + ' (in Prakrit, with a Sanskrit chāyā)',
      deity: 'Śrī Acyuta (Dēvanātha), Tiruvahīndrapuram',
      about: 'The Acyuta Śatakam: a hundred verses in Prakrit (Mahārāṣṭrī), in the voice of a beloved longing for Acyuta, the Lord of Tiruvahīndrapuram.' },
    raghuviragadyam: { composer: DESIKA, when: DESIKA_DATE, collection: STOTRAMALA,
      deity: 'Śrī Rāma',
      about: 'The Mahāvīra Vaibhavam: rhythmic Sanskrit prose (gadya) hailing Rāma\'s deeds kāṇḍa by kāṇḍa, from His birth to His coronation, in ringing calls of “jaya”.' },
    gopalavimsati: { composer: DESIKA, when: DESIKA_DATE, collection: STOTRAMALA,
      deity: 'Śrī Kṛṣṇa (Gōpāla)',
      about: 'Twenty verses (viṃśati) on Kṛṣṇa the cowherd — His childhood in Gōkula, His flute and His play — as one meditates on Him.' },
    sristuti: { composer: DESIKA, when: DESIKA_DATE, collection: STOTRAMALA,
      deity: 'Śrī Mahālakṣmī',
      about: 'Twenty-five verses on Śrī, the Lord\'s consort and the mediator of His grace. Tradition links it to a poor brahmacārī who came to Swāmi Dēśika for help, and a shower of gold.' },
    bhustuti: { composer: DESIKA, when: DESIKA_DATE, collection: STOTRAMALA,
      deity: 'Śrī Bhūdēvī',
      about: 'Thirty-three verses on Bhūdēvī, the Earth, the Lord\'s consort — patient with all beings, and pleading for them.' },
    godastuti: { composer: DESIKA, when: DESIKA_DATE, collection: STOTRAMALA,
      deity: 'Śrī Āṇḍāḷ (Gōdā), Śrīvilliputtūr',
      about: 'Twenty-nine verses on Gōdā — Āṇḍāḷ — who gave the Lord the garland she had first worn, and the Tiruppāvai.' },
    nyasadasakam: { composer: DESIKA, when: DESIKA_DATE, collection: STOTRAMALA,
      deity: 'Śrī Varadarāja, Kāñcī',
      about: 'Ten verses (daśaka) of nyāsa — surrender — at the feet of Varadarāja: the essence of prapatti, its parts and its result.' },
    sudarsanashtakam: { composer: DESIKA, when: DESIKA_DATE, collection: STOTRAMALA,
      deity: 'Śrī Sudarśana, the Lord\'s discus',
      about: 'Eight verses hailing Sudarśana, each ending “jaya jaya śrī sudarśana”. Tradition says Swāmi Dēśika composed it to end an epidemic.' },
    shodasayudhastotram: { composer: DESIKA, when: DESIKA_DATE, collection: STOTRAMALA,
      deity: 'Śrī Sudarśana and the sixteen weapons',
      about: 'A verse for each of the sixteen weapons held by the sixteen-armed Sudarśana.' },
    garudadandakam: { composer: DESIKA, when: DESIKA_DATE, collection: STOTRAMALA,
      deity: 'Śrī Garuḍa',
      about: 'Long, rolling daṇḍaka verses on Garuḍa, the Lord\'s mount — the Vēdas embodied. Tradition links it to the Garuḍa mantra Swāmi Dēśika received from his ācārya.' },
    desikamangalam: { composer: { iast: 'Kumāra Varadācārya', native: 'நயினாசார்யர்', aka: ['Nayinācārya', 'Naiṉācārya', 'Nainacharya', 'Kumara Varadacharya', 'Swāmi Dēśika\'s son'] },
      when: '14th century CE — by Swāmi Dēśika\'s son and disciple', collection: 'Recited at the end of the Dēśika Stōtramālā',
      deity: 'Swāmi Dēśika',
      about: 'Verses of maṅgaḷam — auspicious wishes — for Swāmi Dēśika, traditionally recited at the close of his works.' },

    // ---------- Vēdam ----------
    purushasuktam: { composer: Object.assign({}, VEDA, { aka: VEDA.aka.concat(['ṛṣi Nārāyaṇa']) }), when: VEDA_DATE,
      collection: 'Ṛgvēda 10.90; recited in the Taittirīya Āraṇyaka (3.12–13) form', deity: 'The Puruṣa — Śrīman Nārāyaṇa',
      about: 'The hymn of the cosmic Person, with a thousand heads, eyes and feet, from whose sacrifice the worlds and all beings come; its seer is Nārāyaṇa. It is recited in the worship of Viṣṇu.' },
    vishnusuktam: { composer: VEDA, when: VEDA_DATE,
      collection: 'Kṛṣṇa Yajurvēda (Taittirīya); its verses are also in the Ṛgvēda (1.154 and 1.22)', deity: 'Śrī Viṣṇu',
      about: 'Viṣṇu\'s three strides across the worlds, and His highest abode (paramaṃ padam) that the wise ever behold.' },
    narayanasuktam: { composer: VEDA, when: VEDA_DATE,
      collection: 'Taittirīya Āraṇyaka 10.13 (the Mahānārāyaṇa Upaniṣad), Kṛṣṇa Yajurvēda', deity: 'Śrīman Nārāyaṇa',
      about: 'Nārāyaṇa as the supreme Being, pervading all that is, within and without, and dwelling in the lotus of the heart.' },
    srisuktam: { composer: VEDA, when: VEDA_DATE,
      collection: 'Ṛgvēda khila (an appendix to the Ṛgvēda)', deity: 'Śrī Mahālakṣmī',
      about: 'A hymn calling Śrī — golden, lotus-born and lotus-dwelling — to come and stay, bringing prosperity and driving away misfortune.' },
    bhusuktam: { composer: VEDA, when: VEDA_DATE,
      collection: 'Kṛṣṇa Yajurvēda (Taittirīya)', deity: 'Śrī Bhūdēvī',
      about: 'A hymn to Bhūdēvī, the Earth who bears all, consort of Viṣṇu.' },
    nilasuktam: { composer: VEDA, when: VEDA_DATE,
      collection: 'Kṛṣṇa Yajurvēda (Taittirīya Saṃhitā)', deity: 'Śrī Nīḷādēvī',
      about: 'A short hymn to Nīḷādēvī, the third consort of Viṣṇu with Śrī and Bhū.' },
  };

  // Images: Wikimedia Commons, each with its author and licence (loaded when the card opens; left out offline).
  const IMAGES = {"tirupallandu": ["Periazhwar.jpg", "Vishnu_from_Gita_Govinda.jpg"],
    "tiruppalliyezucci": ["Thondaradipodi_Azhwar.jpg", "Ranganathaswamy_temple_tiruchirappalli.jpg"],
    "tiruppavai": ["Srivilliputhur_Andal_temple_(29).jpg", "Krishna_Holds_Up_Mount_Govardhan_(MET_70694)_cropped.png"],
    "nirattam": ["Periazhwar.jpg", "Raja_Ravi_Varma,_Yasodha_and_Krishna_(1901).jpg"],
    "puccuttal": ["Periazhwar.jpg", "Raja_Ravi_Varma,_Yasoda_Adorning_Krishna.jpg"],
    "kappidal": ["Periazhwar.jpg", "Raja_Ravi_Varma,_Yasodha_and_Krishna_(1901).jpg"],
    "senniyongu": ["Periazhwar.jpg", "Tirumala_090615.jpg"],
    "amalanadipiran": ["Thirupaan_Azhwar.jpg", "Ranganathaswamy_temple_tiruchirappalli.jpg"],
    "kanninun": ["Madurakavi_Alvar_PBA.jpg"],
    "ramanujanutrandadi": ["Shri_Ramanujar_pics_2.jpg"],
    "varanamayiram": ["Srivilliputhur_Andal_temple_(29).jpg"],
    "tiruvezukurrirukkai": ["Tirumangai_Alvar.jpg", "Sarangapani_chariot1.jpg"],
    "anganjalam": ["Tirumangai_Alvar.jpg", "Upper_Ahobilam_temple_Gopuram_02.jpg"],
    "kasaiyadai": ["Tirumangai_Alvar.jpg", "Tiruvallur7.jpg"],
    "vanilamuruval": ["Tirumangai_Alvar.jpg"],
    "adaikkalappattu": ["Srimad_Vedanta_Desika_Swami.jpg", "Varadharaja_Perumal_Temple_8.jpg"],
    "mummanikkovai": ["Srimad_Vedanta_Desika_Swami.jpg", "Devanathaswamytemple_(6).jpg"],
    "navamanimalai": ["Srimad_Vedanta_Desika_Swami.jpg", "Devanathaswamytemple_(6).jpg"],
    "adhikarasangraham": ["Srimad_Vedanta_Desika_Swami.jpg"],
    "vaishnavadinasari": ["Srimad_Vedanta_Desika_Swami.jpg", "Varadharaja_Perumal_Temple_8.jpg"],
    "prabandhasaram": ["Srimad_Vedanta_Desika_Swami.jpg"],
    "pillaiyandadi": ["Srimad_Vedanta_Desika_Swami.jpg", "Vedanta_Desika_2019_stamp_of_India.jpg"],
    "meyviradamanmiyam": ["Srimad_Vedanta_Desika_Swami.jpg", "Varadharaja_Perumal_Temple_8.jpg"],
    "hayagrivastotram": ["Lakshmi_Hayagreeva_Vigraha_at_Parakala_Mutt.JPG", "Hayagreeva.jpg"],
    "dasavatarastotram": ["Srimad_Vedanta_Desika_Swami.jpg", "Ranganathaswamy_temple_tiruchirappalli.jpg"],
    "bhagavaddhyanasopanam": ["Srimad_Vedanta_Desika_Swami.jpg", "Ranganathaswamy_temple_tiruchirappalli.jpg"],
    "abhitistava": ["Srimad_Vedanta_Desika_Swami.jpg", "Ranganathaswamy_temple_tiruchirappalli.jpg"],
    "dayasatakam": ["Srimad_Vedanta_Desika_Swami.jpg", "Tirumala_090615.jpg"],
    "vegasetustotram": ["Srimad_Vedanta_Desika_Swami.jpg", "Yathothkari_(9).jpg"],
    "ashtabhujashtakam": ["Srimad_Vedanta_Desika_Swami.jpg", "Ashtabhujakaram_(8).jpg"],
    "kamasikashtakam": ["Srimad_Vedanta_Desika_Swami.jpg", "TiruvellukaiNarasimhar.JPG"],
    "paramarthastuti": ["Srimad_Vedanta_Desika_Swami.jpg", "Tirupukuzhi1.jpg"],
    "accuasaam": ["Srimad_Vedanta_Desika_Swami.jpg", "Devanathaswamytemple_(6).jpg"],
    "raghuviragadyam": ["Srimad_Vedanta_Desika_Swami.jpg", "Rama_Coronation.jpg"],
    "gopalavimsati": ["Srimad_Vedanta_Desika_Swami.jpg", "Krishna_Holds_Up_Mount_Govardhan_(MET_70694)_cropped.png"],
    "sristuti": ["Srimad_Vedanta_Desika_Swami.jpg", "Raja_Ravi_Varma,_Goddess_Lakshmi,_1896.jpg"],
    "bhustuti": ["Srimad_Vedanta_Desika_Swami.jpg", "Bronze_Statue_of_Bhudevi_from_Vijayanagar_Empire.jpg"],
    "godastuti": ["Srimad_Vedanta_Desika_Swami.jpg", "Srivilliputhur_Andal_temple_(29).jpg"],
    "nyasadasakam": ["Srimad_Vedanta_Desika_Swami.jpg", "Varadharaja_Perumal_Temple_8.jpg"],
    "sudarsanashtakam": ["Srimad_Vedanta_Desika_Swami.jpg", "Chakra_ayudhapurusha.jpg"],
    "shodasayudhastotram": ["Srimad_Vedanta_Desika_Swami.jpg", "Chakra_ayudhapurusha.jpg"],
    "garudadandakam": ["Srimad_Vedanta_Desika_Swami.jpg", "Raja_Ravi_Varma,_Lord_Garuda.jpg"],
    "desikamangalam": ["Srimad_Vedanta_Desika_Swami.jpg", "Vedanta_Desika_2019_stamp_of_India.jpg"],
    "purushasuktam": ["The_Rig_Veda.jpg", "Vishnu_from_Gita_Govinda.jpg"],
    "vishnusuktam": ["Vishnu_from_Gita_Govinda.jpg"],
    "narayanasuktam": ["Vishnu_from_Gita_Govinda.jpg"],
    "srisuktam": ["Raja_Ravi_Varma,_Goddess_Lakshmi,_1896.jpg"],
    "bhusuktam": ["Bronze_Statue_of_Bhudevi_from_Vijayanagar_Empire.jpg"]};
  const IMG = {
    "Ashtabhujakaram_(8).jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/95/Ashtabhujakaram_%288%29.jpg/500px-Ashtabhujakaram_%288%29.jpg",
      "alt": "Śrī Aṣṭabhuja Perumāḷ temple, Kāñcī",
      "caption": "Śrī Aṣṭabhuja Perumāḷ temple, Kāñcī",
      "credit": "Ssriram mt · CC BY-SA 4.0 · Wikimedia Commons"
    },
    "Bronze_Statue_of_Bhudevi_from_Vijayanagar_Empire.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/25/Bronze_Statue_of_Bhudevi_from_Vijayanagar_Empire.jpg/500px-Bronze_Statue_of_Bhudevi_from_Vijayanagar_Empire.jpg",
      "alt": "Bhūdēvī, Vijayanagara bronze",
      "caption": "Bhūdēvī, Vijayanagara bronze",
      "credit": "Natasha Khaitan · CC BY-SA 4.0 · Wikimedia Commons"
    },
    "Chakra_ayudhapurusha.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/5/54/Chakra_ayudhapurusha.jpg",
      "alt": "The Lord's discus personified",
      "caption": "The Lord's discus personified",
      "credit": "c. 1825 painting, V&A Museum · public domain · Wikimedia Commons"
    },
    "Rama_Coronation.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3f/Rama_Coronation.jpg/500px-Rama_Coronation.jpg",
      "alt": "Śrī Rāma's coronation (paṭṭābhiṣēkam)",
      "caption": "Śrī Rāma's coronation (paṭṭābhiṣēkam)",
      "credit": "Ravi Varma Press, 1910s · public domain · Wikimedia Commons"
    },
    "Devanathaswamytemple_(6).jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b9/Devanathaswamytemple_%286%29.jpg/500px-Devanathaswamytemple_%286%29.jpg",
      "alt": "Śrī Dēvanātha temple, Tiruvahīndrapuram",
      "caption": "Śrī Dēvanātha temple, Tiruvahīndrapuram",
      "credit": "Ssriram mt · CC BY-SA 4.0 · Wikimedia Commons"
    },
    "Hayagreeva.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/0/0b/Hayagreeva.jpg",
      "alt": "Hayagrīva, ceiling painting at Cidambaram",
      "caption": "Hayagrīva, ceiling painting at Cidambaram",
      "credit": "Jean-Pierre Dalbéra · CC BY 2.0 · Wikimedia Commons"
    },
    "Krishna_Holds_Up_Mount_Govardhan_(MET_70694)_cropped.png": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Krishna_Holds_Up_Mount_Govardhan_%28MET_70694%29_cropped.png/500px-Krishna_Holds_Up_Mount_Govardhan_%28MET_70694%29_cropped.png",
      "alt": "Kṛṣṇa lifting Gōvardhana",
      "caption": "Kṛṣṇa lifting Gōvardhana",
      "credit": "Miskin, c. 1590–95, The Met · CC0 · Wikimedia Commons"
    },
    "Lakshmi_Hayagreeva_Vigraha_at_Parakala_Mutt.JPG": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/Lakshmi_Hayagreeva_Vigraha_at_Parakala_Mutt.JPG/500px-Lakshmi_Hayagreeva_Vigraha_at_Parakala_Mutt.JPG",
      "alt": "Lakṣmī Hayagrīva at the Parakāla Maṭham, Mysore, held to have been Swāmi Dēśika's",
      "caption": "Lakṣmī Hayagrīva at the Parakāla Maṭham, Mysore, held to have been Swāmi Dēśika's",
      "credit": "Venkatarangan T.N.C. · CC BY-SA 4.0 · Wikimedia Commons"
    },
    "Madurakavi_Alvar_PBA.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/0/08/Madurakavi_Alvar_PBA.jpg",
      "alt": "Madhurakavi Āḻvār",
      "caption": "Madhurakavi Āḻvār",
      "credit": "from P. B. Aṇṇaṅgarācārya's 1879 edition of Kaṇṇinuṇ Ciṟuttāmbu · public domain · Wikimedia Commons"
    },
    "Periazhwar.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0c/Periazhwar.jpg/500px-Periazhwar.jpg",
      "alt": "Periyāḻvār",
      "caption": "Periyāḻvār",
      "credit": "Ssriram mt · CC BY-SA 4.0 · Wikimedia Commons"
    },
    "Raja_Ravi_Varma,_Goddess_Lakshmi,_1896.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a6/Raja_Ravi_Varma%2C_Goddess_Lakshmi%2C_1896.jpg/500px-Raja_Ravi_Varma%2C_Goddess_Lakshmi%2C_1896.jpg",
      "alt": "Śrī Mahālakṣmī",
      "caption": "Śrī Mahālakṣmī",
      "credit": "Raja Ravi Varma, 1896 · public domain · Wikimedia Commons"
    },
    "Raja_Ravi_Varma,_Lord_Garuda.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/Raja_Ravi_Varma%2C_Lord_Garuda.jpg/500px-Raja_Ravi_Varma%2C_Lord_Garuda.jpg",
      "alt": "Garuḍa",
      "caption": "Garuḍa",
      "credit": "Raja Ravi Varma · public domain · Wikimedia Commons"
    },
    "Raja_Ravi_Varma,_Yasoda_Adorning_Krishna.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/2/2a/Raja_Ravi_Varma%2C_Yasoda_Adorning_Krishna.jpg",
      "alt": "Yaśōdā adorning Kṛṣṇa",
      "caption": "Yaśōdā adorning Kṛṣṇa",
      "credit": "Raja Ravi Varma · public domain · Wikimedia Commons"
    },
    "Raja_Ravi_Varma,_Yasodha_and_Krishna_(1901).jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/d/d3/Raja_Ravi_Varma%2C_Yasodha_and_Krishna_%281901%29.jpg",
      "alt": "Yaśōdā and Kṛṣṇa",
      "caption": "Yaśōdā and Kṛṣṇa",
      "credit": "Raja Ravi Varma, 1901 · public domain · Wikimedia Commons"
    },
    "Ranganathaswamy_temple_tiruchirappalli.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/99/Ranganathaswamy_temple_tiruchirappalli.jpg/500px-Ranganathaswamy_temple_tiruchirappalli.jpg",
      "alt": "Śrī Raṅganātha temple, Śrīraṅgam",
      "caption": "Śrī Raṅganātha temple, Śrīraṅgam",
      "credit": "RUPESH MAURYA · CC BY-SA 4.0 · Wikimedia Commons"
    },
    "Sarangapani_chariot1.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/20/Sarangapani_chariot1.jpg/500px-Sarangapani_chariot1.jpg",
      "alt": "The temple chariot of Śārṅgapāṇi, Kumbakōṇam",
      "caption": "The temple chariot of Śārṅgapāṇi, Kumbakōṇam",
      "credit": "Ssriram mt · CC BY-SA 4.0 · Wikimedia Commons"
    },
    "Shri_Ramanujar_pics_2.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/3/32/Shri_Ramanujar_pics_2.jpg/500px-Shri_Ramanujar_pics_2.jpg",
      "alt": "Śrī Rāmānuja, at Śrīraṅgam",
      "caption": "Śrī Rāmānuja, at Śrīraṅgam",
      "credit": "Todayindian · CC BY-SA 3.0 · Wikimedia Commons"
    },
    "Srimad_Vedanta_Desika_Swami.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/6/69/Srimad_Vedanta_Desika_Swami.jpg",
      "alt": "Swāmi Vēdānta Dēśika",
      "caption": "Swāmi Vēdānta Dēśika",
      "credit": "N. Dēśikācārya, 1956 (Parakāla Maṭham) · public domain · Wikimedia Commons"
    },
    "Srivilliputhur_Andal_temple_(29).jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/Srivilliputhur_Andal_temple_%2829%29.jpg/500px-Srivilliputhur_Andal_temple_%2829%29.jpg",
      "alt": "Śrī Āṇḍāḷ temple, Śrīvilliputtūr",
      "caption": "Śrī Āṇḍāḷ temple, Śrīvilliputtūr",
      "credit": "Ssriram mt · CC BY-SA 4.0 · Wikimedia Commons"
    },
    "The_Rig_Veda.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/The_Rig_Veda.jpg/500px-The_Rig_Veda.jpg",
      "alt": "Ṛgvēda 10.90, the Puruṣasūktam, in print",
      "caption": "Ṛgvēda 10.90, the Puruṣasūktam, in print",
      "credit": "F. Max Müller's edition of the Ṛgvēda (Library of Congress) · public domain · Wikimedia Commons"
    },
    "Thirupaan_Azhwar.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/d/d6/Thirupaan_Azhwar.jpg",
      "alt": "Tiruppāṇ Āḻvār",
      "caption": "Tiruppāṇ Āḻvār",
      "credit": "Ssriram mt · CC BY-SA 4.0 · Wikimedia Commons"
    },
    "Thondaradipodi_Azhwar.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/f/fd/Thondaradipodi_Azhwar.jpg",
      "alt": "Toṇḍaraḍippoḍi Āḻvār",
      "caption": "Toṇḍaraḍippoḍi Āḻvār",
      "credit": "Ssriram mt · CC BY-SA 4.0 · Wikimedia Commons"
    },
    "Tirumala_090615.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/Tirumala_090615.jpg/500px-Tirumala_090615.jpg",
      "alt": "The Ānanda Nilaya vimāna, Tirumala",
      "caption": "The Ānanda Nilaya vimāna, Tirumala",
      "credit": "Nikhilb239 · CC BY-SA 4.0 · Wikimedia Commons"
    },
    "Tirumangai_Alvar.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/b/be/Tirumangai_Alvar.jpg/500px-Tirumangai_Alvar.jpg",
      "alt": "Tirumaṅgai Āḻvār, at the Yōga Narasiṃha temple, Vēḷaccēri",
      "caption": "Tirumaṅgai Āḻvār, at the Yōga Narasiṃha temple, Vēḷaccēri",
      "credit": "Chronikhiles · CC0 · Wikimedia Commons"
    },
    "Tirupukuzhi1.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9c/Tirupukuzhi1.jpg/500px-Tirupukuzhi1.jpg",
      "alt": "Śrī Vijayarāghava temple, Tiruputkuḻi",
      "caption": "Śrī Vijayarāghava temple, Tiruputkuḻi",
      "credit": "Ssriram mt · CC BY-SA 3.0 · Wikimedia Commons"
    },
    "Tiruvallur7.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/Tiruvallur7.jpg/500px-Tiruvallur7.jpg",
      "alt": "Śrī Vīrarāghava temple, Tiruvaḷḷūr",
      "caption": "Śrī Vīrarāghava temple, Tiruvaḷḷūr",
      "credit": "Ssriram mt · CC BY-SA 4.0 · Wikimedia Commons"
    },
    "TiruvellukaiNarasimhar.JPG": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/3/30/TiruvellukaiNarasimhar.JPG",
      "alt": "Śrī Narasiṃha temple, Tiruvēḷukkai",
      "caption": "Śrī Narasiṃha temple, Tiruvēḷukkai",
      "credit": "Raji.srinivas · CC BY-SA 3.0 · Wikimedia Commons"
    },
    "Upper_Ahobilam_temple_Gopuram_02.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4c/Upper_Ahobilam_temple_Gopuram_02.jpg/500px-Upper_Ahobilam_temple_Gopuram_02.jpg",
      "alt": "Upper Ahōbilam",
      "caption": "Upper Ahōbilam",
      "credit": "Gopal Venkatesan · CC BY 2.0 · Wikimedia Commons"
    },
    "Varadharaja_Perumal_Temple_8.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/dd/Varadharaja_Perumal_Temple_8.jpg/500px-Varadharaja_Perumal_Temple_8.jpg",
      "alt": "Śrī Varadarāja temple, Kāñcī",
      "caption": "Śrī Varadarāja temple, Kāñcī",
      "credit": "IM3847 · CC BY-SA 4.0 · Wikimedia Commons"
    },
    "Vedanta_Desika_2019_stamp_of_India.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/1/1b/Vedanta_Desika_2019_stamp_of_India.jpg",
      "alt": "Swāmi Dēśika on a 2019 Indian stamp",
      "caption": "Swāmi Dēśika on a 2019 Indian stamp",
      "credit": "India Post, 2019 · GODL-India · Wikimedia Commons"
    },
    "Vishnu_from_Gita_Govinda.jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/e/ef/Vishnu_from_Gita_Govinda.jpg/500px-Vishnu_from_Gita_Govinda.jpg",
      "alt": "Viṣṇu, from a Gītagōvinda series",
      "caption": "Viṣṇu, from a Gītagōvinda series",
      "credit": "Manaku of Guler, c. 1730, Government Museum, Chandigarh · public domain · Wikimedia Commons"
    },
    "Yathothkari_(9).jpg": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2c/Yathothkari_%289%29.jpg/500px-Yathothkari_%289%29.jpg",
      "alt": "Śrī Yathōktakāri temple, Kāñcī",
      "caption": "Śrī Yathōktakāri temple, Kāñcī",
      "credit": "Ssriram mt · CC BY-SA 4.0 · Wikimedia Commons"
    }
  };
  for (const id in IMAGES) if (INFO[id]) INFO[id].images = IMAGES[id].map((n) => IMG[n]);
  window.SLOKAM_INFO = INFO;
})();
