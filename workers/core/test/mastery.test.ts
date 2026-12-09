// Mastery shelves: each practised Qurʾān drill lands on one shelf (root, words, expressions, idioms, verses, satellites, grammar, balāgha;
// satellites), skill drills on none.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { place, levelOf, itemLevel, type MasteryCard } from '../src/srs/mastery';

const card = (resource_ref: string, card_kind: string, more: Partial<MasteryCard> = {}): MasteryCard => ({
  id: 'x', card_kind, resource_type: 'vocabulary', resource_ref, root_norm: null, front_text: '', extra_json: null,
  intro_surah: null, intro_ayah: null, card_state: 'review', stability: 1, difficulty: 5, lapses: 0, next_review_at: null, ...more,
});

test('the root, its story and its words come from the drill refs', () => {
  assert.deepEqual(place(card('QR:vocab:root:اله:إِلَٰه', 'vocab')), { shelf: 'root', key: 'اله', word: 'إِلَٰه' });
  assert.deepEqual(place(card('QR:vocab:form:شدد:شَدِيد', 'vocab')), { shelf: 'words', key: 'شَدِيد', root: 'شدد', word: 'شَدِيد' });
  assert.equal(place(card('QR:sarf:table:SV:نزل:II:2.0', 'sarf'))?.key, 'نزل');
  assert.equal(place(card('QR:sarf:root:نزل', 'sarf'))?.key, 'نزل');
  assert.equal(place(card('DRL:QR:DL:rg:core:عزز', 'lex_asl'))?.key, 'عزز');
  assert.deepEqual(place(card('QR:arc2:arc_core:طول', 'meaning_arc')), { shelf: 'root', key: 'طول' });
  const range = place(card('DRL:QR:DL:rg:sense:اله:0:21:43', 'vocab_range', { extra_json: JSON.stringify({ drill: { prompt: 'آلِهَةٌ' } }) }));
  assert.deepEqual(range, { shelf: 'words', key: 'آلِهَةٌ', root: 'اله', word: 'آلِهَةٌ' });
});

test('grammar and balāgha drills sit on what they ask about', async () => {
  const { targetOf } = await import('../src/srs/mastery');
  assert.equal(targetOf('كَذَّبَتْ قَبْلَهُمْ …\nقَبْلَهُمْ — ?'), 'قَبْلَهُمْ');
  assert.equal(targetOf('وَجَادَلُوا بِالْبَاطِلِ لِيُدْحِضُوا بِهِ الْحَقَّ\n— place each part in its role'), 'وَجَادَلُوا بِالْبَاطِلِ لِيُدْحِضُوا بِهِ الْحَقَّ');
  assert.equal(targetOf('وَجَادَلُوا بِالْبَاطِلِ لِيُدْحِضُوا بِهِ الْحَقَّ\n(40:5) — ?'), 'وَجَادَلُوا بِالْبَاطِلِ لِيُدْحِضُوا بِهِ الْحَقَّ');
  const w = place(card('QR:wordclass:40:5:15', 'wordclass', { intro_surah: 40, intro_ayah: 5, front_text: 'وَجَادَلُوا …\nلِيُدْحِضُوا' }));
  assert.deepEqual(w, { shelf: 'grammar', key: '40:5|ليدحضوا', target: 'لِيُدْحِضُوا', kind: 'wordclass' });
  // the same sentence asked twice (sentence parts, structure) is one concept
  const t1 = place(card('QR:sentpart:x', 'sentpart', { intro_surah: 40, intro_ayah: 5, front_text: 'a\nوَجَادَلُوا بِالْبَاطِلِ' }));
  const t2 = place(card('QR:ss:tree:x', 'ss', { intro_surah: 40, intro_ayah: 5, front_text: 'وَجَادَلُوا  بِالْبَاطِلِ\n— place each part' }));
  assert.equal(t1?.key, t2?.key);
  assert.equal(place(card('QR:balagha:GTE:h:x', 'balagha', { intro_surah: 40, intro_ayah: 5, front_text: 'لِيُدْحِضُوا بِهِ الْحَقَّ\n(40:5) — ?' }))?.shelf, 'balagha');
});

test('expressions group by their id, whichever drill met them', () => {
  const a = place(card('QR:expression:ex_meaning:ex:QE:40:2:TANZIL_AL_KITAB:40:2', 'expression', { front_text: 'تَنْزِيلُ الْكِتَابِ\n…' }));
  assert.deepEqual(a, { shelf: 'expressions', key: 'QE:40:2:TANZIL_AL_KITAB', label: 'تَنْزِيلُ الْكِتَابِ' });
  assert.equal(place(card('QR:expression:ex_where:ex:VI:40:4:285', 'expression'))?.key, 'VI:40:4:285');
  assert.equal(place(card('QR:idiom:VI:40:4:285', 'idiom'))?.key, 'VI:40:4:285');
  assert.notEqual(place(card('QR:idiom:VI:40:6:96', 'idiom'))?.key, 'VI:40:4:285');
});

test('verses come from the drill ref or its place', () => {
  assert.deepEqual(place(card('QR:transbuild:QR:SS:40:7:jadwal:s1', 'transbuild')), { shelf: 'verses', key: '40:7' });
  assert.deepEqual(place(card('44:11', 'translation', { resource_type: 'ayah' })), { shelf: 'verses', key: '44:11' });
  assert.deepEqual(place(card('DRL:QR:BL:tf:idafa:aghrad', 'translation_compare', { intro_surah: 40, intro_ayah: 3 })), { shelf: 'verses', key: '40:3' });
});

test('satellites are the key terms', () => {
  assert.deepEqual(place(card('QR:keyterm:story:KS:janna:4', 'keyterm', { front_text: 'الجَنَّة — What flows…' })),
    { shelf: 'satellites', key: 'janna', label: 'الجَنَّة' });
  assert.equal(place(card('QR:keyterm:kt_word:SK:re_skt_e709096b4073716c|kitāb:40:2', 'keyterm'))?.key, 'kitab');
});

test('skill drills sit on no shelf', () => {
  for (const [ref, kind] of [['QR:fill:40:3', 'fill'], ['QR:hear:12:56', 'hear'], ['QR:shadow:QR:SS:40:3:s1', 'shadow'],
                             ['QR:order:QR:SS:40:9:jadwal:s9', 'order'], ['QR:wordclass:40:2:1', 'wordclass']]) {
    assert.equal(place(card(ref, kind)), null, ref);
  }
});

test('levels: mastered after ten days all correct, an item as far as its weakest drill', () => {
  assert.equal(levelOf({ card_state: 'review' }, { best: 10 }), 'mastered');
  assert.equal(levelOf({ card_state: 'review' }, { best: 9 }), 'known');
  assert.equal(levelOf({ card_state: 'review' }), 'known');
  assert.equal(levelOf({ card_state: 'relearning' }, { best: 3 }), 'learning');
  assert.equal(itemLevel(['mastered', 'known']), 'known');
  assert.equal(itemLevel(['mastered', 'mastered']), 'mastered');
  assert.equal(itemLevel(['mastered', 'learning']), 'learning');
});

test('masteryOf fills the shelves with levels and practice days', async () => {
  const { masteryOf, streakOf } = await import('../src/srs/mastery');
  const cards = [
    card('QR:vocab:root:اله:إِلَٰه', 'vocab', { id: 'a', stability: 30 }),
    card('QR:sarf:root:اله', 'sarf', { id: 'b', stability: 2 }),
    card('QR:fill:40:3', 'fill', { id: 'c' }),
    card('QR:transbuild:QR:SS:40:7:jadwal:s1', 'transbuild', { id: 'd', difficulty: 8 }),
    card('44:11', 'translation', { id: 'e', difficulty: 3 }),
  ];
  const m = masteryOf(cards, [{ card_id: 'a', d: '2026-12-01' }, { card_id: 'b', d: '2026-12-02' }, { card_id: 'c', d: '2026-12-03' }],
                      new Date('2026-12-02T10:00:00Z'));
  const roots = m.shelves.find((s) => s.id === 'root')!;
  assert.equal(roots.items.length, 1);
  assert.equal(roots.items[0].days, 2);
  assert.equal(roots.items[0].level, 'known');
  assert.deepEqual(roots.items[0].words?.map((w) => [w.word, w.level]), [['إِلَٰه', 'known']]);
  assert.deepEqual(m.shelves.find((s) => s.id === 'verses')!.items.map((i) => i.key), ['40:7', '44:11']);
  assert.equal(m.summary.days, 2);       // the skill drill's day does not count
  assert.equal(m.summary.drills, 4);
  assert.equal(streakOf(['2026-12-01', '2026-12-02'], '2026-12-03'), 2);
  assert.equal(streakOf(['2026-12-01'], '2026-12-03'), 0);
});

test('only / except split the shelves by the roots being mastered now', async () => {
  const { masteryOf } = await import('../src/srs/mastery');
  const cards = [
    card('QR:vocab:root:دحض:يُدْحِضُ', 'vocab', { id: 'a' }),
    card('QR:vocab:kin:دحض:دَاحِضَة', 'vocab', { id: 'b' }),
    card('QR:vocab:root:اله:إِلَٰه', 'vocab', { id: 'c' }),
    card('QR:idiom:VI:40:5:12', 'idiom', { id: 'd', front_text: 'لِيُدْحِضُوا بِهِ الْحَقَّ\n…' }),
    card('QR:idiom:VI:40:6:96', 'idiom', { id: 'e', front_text: 'حَقَّ عَلَى\n…' }),
  ];
  const now = masteryOf(cards, [], new Date(), { only: ['دحض'] });
  const shelf = (m: typeof now, id: string) => m.shelves.find((s) => s.id === id)!.items.map((i) => i.key);
  assert.deepEqual(shelf(now, 'root'), ['دحض']);
  assert.deepEqual(shelf(now, 'words'), ['دَاحِضَة']);
  assert.deepEqual(shelf(now, 'idioms'), ['VI:40:5:12']);
  const before = masteryOf(cards, [], new Date(), { except: ['دحض'] });
  assert.deepEqual(shelf(before, 'root'), ['اله']);
  assert.deepEqual(shelf(before, 'words'), []);
  assert.deepEqual(shelf(before, 'idioms'), ['VI:40:6:96']);
});

test('each item counts the times it was reviewed and when last', async () => {
  const { masteryOf } = await import('../src/srs/mastery');
  const m = masteryOf([card('QR:vocab:root:دحض:يُدْحِضُ', 'vocab', { id: 'a' }), card('QR:sarf:root:دحض', 'sarf', { id: 'b' })],
    [{ card_id: 'a', d: '2026-12-01', n: 3, last: '2026-12-01T09:00:00Z' }, { card_id: 'b', d: '2026-12-02', n: 2, last: '2026-12-02T08:00:00Z' }]);
  const item = m.shelves.find((s) => s.id === 'root')!.items[0];
  assert.equal(item.reviews, 5);
  assert.equal(item.lastAt, '2026-12-02T08:00:00Z');
  assert.equal(m.summary.reviews, 5);
});

test('each item lists the sūras its drills come from', async () => {
  const { masteryOf } = await import('../src/srs/mastery');
  const m = masteryOf([card('QR:vocab:root:دحض:يُدْحِضُ', 'vocab', { id: 'a', intro_surah: 40 }),
                       card('QR:vocab:kin:دحض:دَاحِضَة', 'vocab', { id: 'b', intro_surah: 42 }),
                       card('QR:sarf:root:دحض', 'sarf', { id: 'c', intro_surah: 40 })], []);
  assert.deepEqual(m.shelves.find((s) => s.id === 'root')!.items[0].surahs, [40]);
  assert.deepEqual(m.shelves.find((s) => s.id === 'words')!.items[0].surahs, [42]);
});

test('mastered = ten days in a row all correct; a wrong day starts the run again', async () => {
  const { runsOf, levelOf, masteryOf } = await import('../src/srs/mastery');
  const day = (n: number) => `2026-12-${String(n).padStart(2, '0')}`;
  const ten = Array.from({ length: 10 }, (_, i) => ({ card_id: 'a', d: day(i + 1), wrong: 0 }));
  assert.equal(runsOf(ten).get('a')!.best, 10);
  assert.equal(levelOf({ card_state: 'review' }, runsOf(ten).get('a')), 'mastered');
  const broken = ten.map((r, i) => (i === 5 ? { ...r, wrong: 1 } : r));
  assert.equal(runsOf(broken).get('a')!.best, 5);
  const gap = ten.filter((_, i) => i !== 4);
  assert.equal(runsOf(gap).get('a')!.best, 5);
  const cards = [card('QR:vocab:root:دحض:يُدْحِضُ', 'vocab', { id: 'a' }), card('QR:sarf:root:اله', 'sarf', { id: 'b' })];
  const all = masteryOf(cards, [...ten, { card_id: 'b', d: day(10), wrong: 0 }]);
  assert.deepEqual(all.shelves.find((s) => s.id === 'root')!.items.map((i) => [i.key, i.level]), [['اله', 'known'], ['دحض', 'mastered']]);
  const toMaster = masteryOf(cards, ten, new Date(), { toMaster: true });
  assert.deepEqual(toMaster.shelves.find((s) => s.id === 'root')!.items.map((i) => i.key), ['اله']);
});

test('a verse drill belongs to a root by its answer, not its distractor tiles', async () => {
  const { masteryOf } = await import('../src/srs/mastery');
  const x = (tokens: string[], solution: number[]) => JSON.stringify({ drill: { tokens, solution } });
  const cards = [
    card('QR:transbuild:QR:SS:40:4:s1', 'transbuild', { id: 'a', front_text: 'None dispute…', extra_json: x(['مَا', 'يُجَادِلُ', 'لِيُدْحِضُوا'], [0, 1]) }),
    card('QR:transbuild:QR:SS:40:5:s3', 'transbuild', { id: 'b', front_text: 'and they disputed…', extra_json: x(['وَجَادَلُوا', 'لِيُدْحِضُوا', 'فَكَيْفَ'], [0, 1]) }),
  ];
  const m = masteryOf(cards, [], new Date(), { only: ['دحض'] });
  assert.deepEqual(m.shelves.find((s) => s.id === 'verses')!.items.map((i) => i.key), ['40:5']);
});

test('expressions and verbal idioms are separate concepts; shelves come in their groups', async () => {
  const { masteryOf } = await import('../src/srs/mastery');
  assert.equal(place(card('QR:expression:ex_where:ex:VI:40:4:285', 'expression'))?.shelf, 'idioms');
  assert.equal(place(card('QR:expression:ex_meaning:ex:QE:40:2:X:40:2', 'expression'))?.shelf, 'expressions');
  const m = masteryOf([], []);
  assert.deepEqual(m.groups.map((g) => g.id), ['lexical', 'verse', 'language']);
  assert.deepEqual(m.shelves.map((s) => s.id), ['root', 'words', 'expressions', 'idioms', 'verses', 'satellites', 'grammar', 'balagha']);
});

test('Master (only these roots) holds the root-tied groups alone — no grammar, no balāgha', async () => {
  const { masteryOf } = await import('../src/srs/mastery');
  const m = masteryOf([], [], new Date(), { only: ['دحض'] });
  assert.deepEqual(m.groups.map((g) => g.id), ['lexical', 'verse']);
  assert.deepEqual(m.shelves.map((s) => s.id), ['root', 'words', 'expressions', 'idioms', 'verses', 'satellites']);
});

test('to master, by kind: a drill ten days in a row all correct drops out', async () => {
  const { toMasterKinds } = await import('../src/srs/mastery');
  const c = (id: string, ref: string) => ({ id, card_kind: null, resource_type: 'passage', resource_ref: ref, root_norm: null, front_text: '', back_text: '', card_state: 'review' } as any);
  const runs = new Map([['b', { best: 10 }]]);
  assert.deepEqual(toMasterKinds([c('a', 'QR:vocab:1'), c('b', 'QR:vocab:2'), c('d', 'QR:sarf:x:y'), c('e', 'AL:root:1')], runs, 'QR'), { vocab: 1, sarf: 1 });
});
