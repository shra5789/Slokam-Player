// "What's new" in the iPhone / iPad app: shown once, the first time the app opens after a note is added here,
// and any time from Settings → What's new. Newest first. Add a note only for a change people would notice
// (the app updates often; a card for every update would soon be ignored). `id` must be new and sort after the
// older ones: the date, with a letter if there are two on one day.
window.SLOKAM_WHATS_NEW = [
  {
    id: '2026-12-31b',
    date: '31 December 2026',
    items: ['Taniyans are now headed by who composed them.'],
  },
  {
    id: '2026-12-31',
    date: '31 December 2026',
    items: [
      'Your place in the text is kept when you turn the phone, change the text size or scripts, or switch Reading mode on or off.',
      'Reading mode: works without a taniyan now show one before the first verse, and a verse that is chanted again has ↻ before its first word.',
      'Tamil works show ⋆⋆ at the middle of each pāsuram, as prapatti.com prints it.',
      'While you drag the Text size slider, a preview shows how big the lyrics will be.',
      'Telugu script is available for the Dēśika stōtras, and its dimmed lines are easier to tell apart.',
      'Four scripts at once now fit on screen, in portrait and landscape.',
      'Seeking: dragging the seek dot shows which verse you are on, and lands exactly at its start.',
      'ⓘ about each work, with pictures you can open full screen and zoom.',
    ],
  },
];
