// A root's page lists its words as small tiles (owner, 2026-11-18: six a row, tiny): the word and a small caption of its
// count and form; and every expression of the root after them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rootReaderDoc } from '../src/reader-lexicon';

test("a root's Qurʾān words are cards in one grid, each a link to its page", () => {
  const doc = rootReaderDoc({ root: 'جدل', lemmas: [
    { id: 'L1', lemma: 'جِدَال', form: 'اِسْم', count: 2 },
    { id: 'L2', lemma: '‏جَدَل', form: 'اِسْم', count: 2 },
  ] }, []);
  assert.ok(doc.body.includes('::lemma[جِدَال | — | اِسْم | 2 | —](com.kmaps.app://reader/qr/reader/lemma/L1)'));
  assert.ok(doc.body.includes('::lemma[جَدَل | — | اِسْم | 2 | —](com.kmaps.app://reader/qr/reader/lemma/L2)'));
  assert.ok(!doc.body.includes('expressions'), 'no expressions section when the root has none');
});

test("a root's expressions follow its words, grouped by family I → X, all of them, each verse a link to the āyah", () => {
  const x = (ar: string, family: string, refs: string[] = []) => ({ ar, en: `${ar} en`, typeName: 'Idiom', source: 'Lane', explanation: null,
    refs, family, familyName: { i: 'مُجَرَّد', ii: 'تَفْعِيل', iii: 'مُفَاعَلَة', vii: 'اِنْفِعَال' }[family], familyEn: `Form ${family.toUpperCase()}` });
  const xs = [x('أ', 'iii', ['40:35', '40:56']), x('ب', 'i'), x('ج', 'vii'), x('د', 'ii'), x('ه', 'i'), x('و', 'iii')];
  const doc = rootReaderDoc({ root: 'جدل', lemmas: [{ id: 'L1', lemma: 'جِدَال', count: 2 }], expressions: xs }, []);
  const body = doc.body;
  assert.ok(body.indexOf('Its words · كلماته') < body.indexOf('```expressions'), 'the words (part III) come before the expressions (part IV)');
  const groups = JSON.parse(body.split('```expressions\n')[1]!.split('\n```')[0]!);
  assert.deepEqual(groups.map((g: any) => [g.family, g.name, g.items.length]),
    [['i', 'مُجَرَّد', 2], ['ii', 'تَفْعِيل', 1], ['iii', 'مُفَاعَلَة', 2], ['vii', 'اِنْفِعَال', 1]]);
  assert.deepEqual(groups[2].items[0].refs, [{ label: '40:35', url: 'com.kmaps.app://quran/40/35' }, { label: '40:56', url: 'com.kmaps.app://quran/40/56' }]);
});

test('root page: dictionaries as small tiles in a row; the picture not repeated above its own first-meaning quote', () => {
  const line = { ar: 'سما الشيء يسمو سموا أي ارتفع', en: 'To rise: a thing rose.', source: { book: 'al-Khalīl', page: 2622 } };
  const doc = rootReaderDoc({ root: 'سمو', picture: { ar: line.ar, en: line.en }, asl: { primary: line, books: [] } },
    [{ slug: 'jawhari_sihah', title: 'الصحاح', key: 'سمو', author: 'الجوهري', death: 393 }]);
  const md = JSON.stringify(doc);
  assert.ok(md.includes('::word[الصحاح | ت 393هـ](com.kmaps.app://reader/al/reader/entry/jawhari_sihah/'), 'dictionary is a small tile');
  assert.ok(!md.includes('::door[الصحاح'), 'no big door card for a dictionary');
  assert.ok(md.split('سما الشيء يسمو').length - 1 <= 1, 'the first-meaning line at most once — the meaning line on top says it');
});

test('root page: six parts with headings; the Core Picture as author rows; dictionaries as tiles; graphics only when data fills them', () => {
  const src = (book: string) => ({ book, page: 1, source: 'x', root: 'سمو' });
  const asl = { primary: { ar: 'سما ارتفع', en: 'it rose', source: src('al-Khalīl') },
                books: [{ ar: 'علو', en: 'height', source: src('Ibn Fāris') }, { ar: 'كل ما علاك', en: 'all above you', source: src('al-Jawharī') }] };
  const doc = rootReaderDoc({ root: 'سمو', asl, picture: { ar: 'سما ارتفع', en: 'it rose' }, count: 381,
    lemmas: [{ id: 'A', lemma: 'سَمَاء', count: 310 }, { id: 'B', lemma: 'اسْم', count: 39 }, { id: 'C', lemma: 'مُسَمًّى', count: 21 }] },
    [{ slug: 'jawhari_sihah', title: 'الصحاح', key: 'سمو', death: 393 }]);
  const b = doc.body;
  assert.ok(b.includes('## Where the meaning starts · أصل المعنى {#part-I}'), 'one heading, no subtitle under it');
  assert.ok(b.includes('## Its words · كلماته'));
  const g = [...b.matchAll(/```gloss\n(.+)\n```/g)].map((m) => JSON.parse(m[1])).find((x) => x.groups.length)!;
  assert.deepEqual(g.groups.map((x: any) => [x.w, x.words[0]]), [['al-Khalīl', 'it rose'], ['Ibn Fāris', 'height'], ['al-Jawharī', 'all above you']], 'author → what he gives');
  assert.ok(b.includes('### Its words in the Qurʾān'), 'its Qurʾān words → one table, no count in the heading');
  assert.ok(b.split('سما ارتفع').length - 1 <= 1, 'the aṣl line at most once — no quote repeating it');
  assert.ok(b.includes('::word[الصحاح | ت 393هـ]'));
  const thin = rootReaderDoc({ root: 'ابو', lemmas: [{ id: 'A', lemma: 'أَب', count: 1 }] }, []);
  assert.ok(!thin.body.includes('```graphic'), 'no graphic when the data cannot fill one');
});

test('root page: an authored presentation is drawn node by node, with its pictures, audio and doors', () => {
  const pres = {
    nodes: [
      { kind: 'lede', part: 'top', text: 'The height that gave us the sky and the name.' },
      { kind: 'narration', part: 'I', title: 'Listen', audio: { url: '/api/ar/audio/roots/smw/p1.m4a', label: 'Listen · The Picture' } },
      { kind: 'dictionaries', part: 'I' },
      { kind: 'ayah', part: 'IV', ayah: { ref: '2:22', ar: 'وَٱلسَّمَآءَ بِنَآءٗ', en: 'and built the sky' } },
    ],
    essay: { slug: 'qr-keyterm-essay-smw-root', title: 'The Height' }, deck: { slug: 'qr-keyterm-story-smw-root', title: 'The story of سمو', slides: 19 },
    images: [{ alt: 'rising', url: '/api/ar/audio/roots/smw/img/a.jpg' }, { alt: 'roof', url: '/api/ar/audio/roots/smw/img/b.jpg' }],
  } as any;
  const eps = [{ id: 'EP:bh-roots:0001', no: 1, title: 'Root #1', url: 'com.kmaps.app://episode/EP:bh-roots:0001' }];
  const b = rootReaderDoc({ root: 'سمو' }, [{ slug: 'jawhari_sihah', title: 'الصحاح', key: 'سمو' }], pres, eps).body;
  // the dictionaries right under the root's name, then the hero picture
  const firstImg = b.indexOf('::image[rising](/api/ar/audio/roots/smw/img/a.jpg)');
  assert.ok(firstImg >= 0 && !/^## /m.test(b.slice(0, firstImg)), 'the hero picture before the first part');
  const dictAt = b.indexOf('::word[الصحاح');
  assert.ok(dictAt < 0 || dictAt < firstImg, 'the dictionaries first, right under the root');
  assert.ok(b.includes('::word[Slides | 19 slides](com.kmaps.app://deck/qr-keyterm-story-smw-root)'));
  assert.ok(b.includes('::word[Full story | read](com.kmaps.app://essay/qr-keyterm-essay-smw-root)'));
  assert.ok(b.includes('::word[Root Stories | #1](com.kmaps.app://episode/EP:bh-roots:0001)'));
  assert.ok(!b.includes('::door['), 'no big cards');
  assert.ok(b.indexOf('Watch and read more') > b.indexOf('In the Qurʾān · في القرآن'), 'the links at the end, once');
  assert.equal(b.split('::word[Slides').length - 1, 1);
  assert.ok(!b.includes('::audio['), 'no Listen pills in the body');
  const v = rootReaderDoc({ root: 'سمو' }, [], pres, eps).voice;
  assert.deepEqual(v?.sections.map((x: any) => x.url), ['/api/ar/audio/roots/smw/p1.m4a'], 'the page voice plays from the header');
  assert.ok(b.includes('::word[الصحاح](com.kmaps.app://reader/al/reader/entry/jawhari_sihah/'), 'an empty dictionaries node is filled from the books');
  assert.ok(b.includes('> ﴿وَٱلسَّمَآءَ بِنَآءٗ﴾'));
  assert.ok(b.indexOf('The Picture · الصورة') < b.indexOf('In the Qurʾān · في القرآن'));
});

test('root page: AL layers drawn by their registry part and shape; word wazn and class; meanings with counts and āyāt', () => {
  const present = [
    { code: '10-DNA', part: 'top', shape: 'lede', title: 'The root in one line', rows: [{ en: 'The height from which come the sky and the name' }] },
    { code: '15-AXIS', part: 'II', shape: 'petals', title: 'Directions of meaning', icon: 'arrow.up', rows: [{ en: 'height', ar: 'العلو', note: 'above you' }, { en: 'the name', ar: 'الاسم', note: 'lifts' }] },
    { code: '24-ILAL', part: 'III', shape: 'table', title: 'Sound changes', icon: 'character.textbox', rows: [{ ar: 'سَمَآء', label: 'قلب', en: 'و → hamza', note: 'سَمَاو → سَمَاء' }] },
    { code: '06-TAQL', part: 'V', shape: 'tiles', title: 'The letters, shuffled', rows: [{ ar: 'وسم', label: 'a root' }] },
  ];
  const lemmas = [{ id: 'AL:1', lemma: 'عَلِيم', count: 163, wazn: 'فَعِيل', cls: 'intensive', meanings: [
    { en: 'a learned person', n: 11, ayat: ['7:109', '12:55'] }, { en: 'the All-Knowing', n: 152, ayat: ['2:29'] }] }];
  const b = rootReaderDoc({ root: 'علم', count: 163, present, lemmas }, []).body;
  assert.ok(b.includes('**The height from which come the sky and the name**'), 'the DNA line is the lede');
  assert.ok(b.includes('"kind":"bars"') && b.indexOf('"kind":"bars"') < b.indexOf('Its words · كلماته'), 'axes as horizontal bars, in part II');
  assert.ok(/```gloss\n[^\n]*"w":"سَمَآء"/.test(b) && !b.includes('| سَمَآء |'), 'letter changes as rows, not a grid');
  assert.ok(b.includes('::word[وسم | a root](com.kmaps.app://reader/qr/reader/root/'), 'permutations as tiles that open each root');
  assert.ok(/::lemma\[[^|\]]+ \| فَعِيل \| intensive \| 163 \|/.test(b), 'each word with its wazn and class');
  const top = JSON.parse(b.split('### What it means · معناه\n\n```graphic\n')[1].split('\n```')[0]);
  assert.equal(top.kind, 'bars', 'what it means as bars, under one heading');
  assert.deepEqual(top.items.map((i: any) => [i.ar, i.en, i.label, i.ref]), [['عَلِيم', 'a learned person', 'the All-Knowing', '163×']], 'each word: its main meaning, the rest, its count on the tab');
  assert.ok(top.details[0].more.url.includes('AL%3A1'), 'its evidence opens the word page');
  assert.ok(b.indexOf('### What it means') < b.search(/^## /m), 'at the top');
  assert.ok(!b.includes('Each word’s meanings in the Qurʾān') && !b.includes("Each word's meanings"), 'not again in part IV');
});

test('word page: what it is (pattern, class), its meanings with counts and āyāt, senses — never an empty bullet; root as a tile', () => {
  const { lemmaReaderDoc } = require('../src/reader-lexicon');
  const doc = lemmaReaderDoc({ id: 'AL:1', lemma: 'سَمَاء', root: 'سمو', count: 310, gloss: 'sky, heaven',
    wazn: { pattern: 'فَعَال', clsAr: 'اسم جامد' }, arcSteps: ['loftiness', 'sky'],
    meanings: [{ en: 'the heavens', n: 189, ayat: ['2:29', '2:33'] }, { en: 'the sky above you', n: 121, ayat: ['2:19'] }],
    ranges: [{ senses: [] }] });
  const b = doc.body;
  assert.ok(b.includes('| pattern | فَعَال |') && b.includes('| class | اسم جامد |'), 'two facts: a small table (three or more: a hub)');
  assert.ok(b.includes('- **the heavens** · 189×') && b.includes('[2:29](com.kmaps.app://quran/2/29)'));
  assert.ok(!b.includes('****'), 'no empty bullet');
  assert.ok(b.includes('::word[سمو | the root](com.kmaps.app://reader/qr/reader/root/'));
  assert.deepEqual(doc.facts, ['فَعَال', 'اسم جامد', 'الجذر سمو']);
});

test('root page: the Qurʾān words once (a table), other dictionary words as tiles without repeats', () => {
  const lemmas = [{ id: 'A', lemma: 'سَمَآء', count: 310, wazn: 'فَعَال', clsAr: 'جامد' }, { id: 'B', lemma: 'اسْم', count: 39 }, { id: 'C', lemma: 'سَمَّى', count: 8 },
                  { id: 'D', lemma: 'سما', count: 0 }, { id: 'E', lemma: 'سَمَا', count: 0 }, { id: 'F', lemma: 'سماء', count: 0 }];
  const b = rootReaderDoc({ root: 'سمو', count: 357, lemmas }, []).body;
  assert.equal(b.split('سَمَآء').length - 1, 1, 'a Qurʾān word once');
  assert.ok(!b.includes('"kind":"hub"'), 'no hub repeating the table');
  assert.equal(b.split('::word[سما').length - 1, 1, 'سما / سَمَا collapse to one tile; سماء (in the table) is not a tile');
});

test("root page: every Qurʾān meaning of its words, each once, with its word and particle (rootGlance)", async () => {
  const { rootGlance } = await import('../src/root-presentation');
  const g = rootGlance({ lemmas: [
    { lemma: 'كِتَاب', count: 260, meanings: [{ ar: 'الكتاب: المنزل', en: 'a revealed scripture — the Book', n: 200 }] },
    { lemma: 'كَتَبَ', count: 49, meanings: [{ ar: 'كتب: خطّ', en: 'to write down', n: 5 }, { ar: 'كتب عليه: فرض', en: 'to decree on someone — a duty', n: 4 }] },
    { lemma: 'كَاتِب', count: 0, meanings: [{ ar: 'x', en: 'a scribe', n: 0 }] },
  ] });
  assert.deepEqual(g.map((x) => [x.w, x.en, x.p]), [['كِتَاب', 'a revealed scripture', null], ['كَتَبَ', 'to write down', null], ['كَتَبَ', 'to decree on someone', 'عَلَى']]);
});

test("root page: the general meaning — the root's own sense words, then each word's, each word once", async () => {
  const { rootGeneral } = await import('../src/root-presentation');
  const g = rootGeneral({ core: { en: 'height, loftiness; to rise high' }, lemmas: [
    { id: 'AL:s', lemma: 'سَمَآء', count: 310, meanings: [{ en: 'the heavens' }, { en: 'the sky above you — a roof' }] },
    { id: 'AL:i', lemma: 'اسْم', count: 39, meanings: [{ en: 'a name, a person\'s name' }, { en: 'height' }] } ] });
  assert.deepEqual(g.general, ['height', 'loftiness', 'to rise high']);
  assert.deepEqual(g.groups.map((x: any) => [x.w, x.words]), [['سَمَآء', ['the heavens', 'the sky above you']], ['اسْم', ["a name, a person's name"]]], 'each sense whole, each once on the page');
});

test('a usage note in plain words: no transliteration, no capitals, first clause', async () => {
  const { plainMeaning } = await import('../src/root-presentation');
  assert.equal(plainMeaning('to sew / stitch (a waterskin) with two thongs — the concrete "join" sense (kataba s-siqāʾa)'), 'to sew / stitch (a waterskin) with two thongs — the concrete "join" sense');
  assert.equal(plainMeaning('INTRANSITIVE — the only such form. تَكَتَّبَتِ الخيلُ (the horse massed)'), 'intransitive — the only such form');
  assert.equal(plainMeaning('to write TO someone — send a letter'), 'to write to someone — send a letter');
});

test('where the meaning starts: each reading once — a brick wall per reading, its books the bricks, their words in the popup', async () => {
  const { presentedNodes } = await import('../src/root-presentation');
  const row = (who: string, d: number, en: string, reading: string, primary = false) => ({ who, count: d, en, ar: 'نص', reading, note: primary ? 'primary' : null, source: { slug: 'x', root: 'كتب', book: 'ك' } });
  const page = { root: 'كتب', present: [{ code: '12-ASL', part: 'I', shape: 'authors', title: 'Where the meaning starts', rows: [
    row('الجوهري', 393, 'writing; the book', 'writing'), row('ابن دريد', 321, 'joining one thing to another', 'joining one thing to another', true),
    row('ابن منظور', 711, 'to write a thing', 'writing'), row('الخليل', 170, 'stitching', 'joining one thing to another')] }] };
  const ns = presentedNodes(page);
  assert.equal(ns.length, 2, 'one brick wall per reading');
  assert.ok(ns.every((n) => n.part === 'I' && !n.title), 'under the part heading, no titles of their own');
  const g = ns.map((n) => n.graphic as any);
  assert.deepEqual(g.map((x) => [x.kind, x.term, x.items.length]), [['bricks', 'joining one thing to another', 2], ['bricks', 'writing', 2]], 'the agreed reading first');
  assert.deepEqual(g[0].items.map((x: any) => [x.slab, x.icon]), [['الخليل', 'book.closed'], ['ابن دريد', 'star.fill']], 'bricks oldest first, the agreed one starred');
  assert.deepEqual(g[0].details.map((d: any) => d.title), ['الخليل', 'ابن دريد'], 'each wall opens only its own books');
});

test('its words in the Qurʾān: sorted by family — each verb, then its maṣdar and participles; nouns never take a verb line', async () => {
  const { wordsNodes } = await import('../src/root-presentation');
  const page = { root: 'كتب', families: [{ lines: [
    { form: 'I', line: 'كَتَبَ يَكْتُبُ كَتْبًا وَكِتَابًا وَكِتَابَةً' }, { form: 'III', line: 'كَاتَبَ يُكَاتِبُ مُكَاتَبَةً وَكِتَابًا' },
    { form: 'VIII', line: 'اكْتَتَبَ يَكْتَتِبُ اكْتِتَابًا' }] }],
    lemmas: [{ id: 'a', lemma: 'كِتَٰب', count: 261 }, { id: 'b', lemma: 'كَتَبَ', count: 49 }, { id: 'c', lemma: 'كَاتِب', count: 6 },
      { id: 'd', lemma: 'كَاتَبَ', count: 1 }, { id: 'e', lemma: 'اكْتَتَبَ', count: 1 }, { id: 'f', lemma: 'مَكْتُوب', count: 1 }] };
  const w = wordsNodes(page).find((n) => n.kind === 'words')!.lemmas as any[];
  assert.deepEqual(w.map((x) => x.w), ['كَتَبَ', 'كِتَٰب', 'كَاتِب', 'مَكْتُوب', 'كَاتَبَ', 'اكْتَتَبَ']);
  assert.deepEqual(w.map((x) => !!x.en), [true, false, false, false, true, true], 'only verbs carry the ṣarf line');
});

test('root page: no word meanings yet — the root\'s sense is a line, never an empty graphic', () => {
  const b = rootReaderDoc({ root: 'دحض', count: 4, present: [], lemmas: [{ id: 'AL:1', lemma: 'دَاحِضَة', count: 1, meanings: [] }],
    core: { en: 'slipping; losing its footing' } }, []).body;
  assert.ok(b.includes('### What it means · معناه\n\n**slipping · losing its footing**'), b.slice(0, 300));
  assert.ok(!b.includes('"items":[]'), 'no bars without items');
});

test('a word without a QR display row takes its meanings from its AL senses, with their āyāt', () => {
  const { sensesAsMeanings } = require('../src/routes/practice-sarf');
  const m = sensesAsMeanings([{ lemma_ar: 'دَاحِضَة', sense_en: 'null — with nothing to stand on', sense_ar: 'باطلة زائلة', cites_json: '[{"surah":42,"ayah":16,"needle":"x"},{"surah":42,"ayah":16,"needle":"y"}]' }]);
  assert.deepEqual(m, [{ en: 'null — with nothing to stand on', ar: 'دَاحِضَة: باطلة زائلة', ayat: ['42:16'] }]);
  const b = rootReaderDoc({ root: 'دحض', count: 4, present: [], lemmas: [{ id: 'AL:1', lemma: 'دَاحِضَة', count: 1, meanings: m }] }, []).body;
  const top = JSON.parse(b.split('### What it means · معناه\n\n```graphic\n')[1].split('\n```')[0]);
  assert.deepEqual(top.items.map((i: any) => [i.ar, i.en, i.ref]), [['دَاحِضَة', 'null', '1×']]);
  assert.equal(top.details[0].lines[0].cite, '42:16');
});
