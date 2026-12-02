import { test } from 'node:test';
import assert from 'node:assert/strict';
import { familyChartMd, type FamilyUse } from '../src/reader-lexicon';

const table = { id: 'PAR:سمو:II', title: 'سَمَّى يُسَمِّي', meaning: 'to name', chips: ['تَفْعِيل'],
  chant: 'سَمَّى يُسَمِّي تَسْمِيَةً فَهُوَ مُسَمٍّ',
  table: [[{ label: 'الماضي', value: 'سَمَّى' }, { label: 'المضارع', value: 'يُسَمِّي' }, { label: 'المصدر', value: 'تَسْمِيَةً' }, { label: 'فهو اسم الفاعل', value: 'مُسَمٍّ' }],
          [{ label: 'الماضي المجهول', value: 'سُمِّيَ' }, { label: 'المضارع المجهول', value: 'يُسَمَّى' }, { label: 'المصدر', value: 'تَسْمِيَةً' }, { label: 'فهو اسم المفعول', value: 'مُسَمًّى' }],
          [{ label: 'الأمر منه', value: 'سَمِّ' }, { label: 'والنهي عنه', value: 'لَا تُسَمِّ' }]] };
const u = (o: Partial<FamilyUse>): FamilyUse => ({ form_roman: 'II', stem_pos: 'V', gt_tense: null, gt_voice: 'GT:voice:active', gt_derivation_type: null, n: 1, words: null, refs: null, ...o });
const uses = [
  u({ gt_tense: 'GT:tense:perfect', n: 5, words: 'سَمَّاكُمُ', refs: '3:36,22:78' }),
  u({ gt_tense: 'GT:tense:imperfect', n: 1, words: 'لَيُسَمُّونَ', refs: '53:27' }),
  u({ gt_tense: 'GT:tense:imperfect', gt_voice: 'GT:voice:passive', n: 1, words: 'تُسَمَّى', refs: '76:18' }),
  u({ gt_tense: 'GT:tense:imperative', n: 1, words: 'سَمُّوهُمْ', refs: '13:33' }),
  u({ stem_pos: 'N', gt_voice: 'GT:voice:passive', gt_derivation_type: 'GT:derivation_type:passive_participle', n: 16, words: 'مُسَمًّى', refs: '11:3' }),
  u({ stem_pos: 'ADJ', gt_voice: 'GT:voice:passive', gt_derivation_type: 'GT:derivation_type:passive_participle', n: 5, words: 'مُسَمًّى', refs: '2:282' }),
  u({ stem_pos: 'N', gt_voice: null, gt_derivation_type: 'GT:derivation_type:masdar', n: 1, words: 'تَسْمِيَةَ', refs: '53:27' }),
  u({ form_roman: null, stem_pos: 'N', gt_voice: null, n: 351, words: 'السَّمَاءِ', refs: '2:22' }),   // a plain noun: no seat
];

test('the verb family as a Bayyinah chart: counts where the Qurʾān uses a seat, grey where it never does', () => {
  const md = familyChartMd(table, uses, 'مُسَمًّى').join('\n\n');
  for (const r of ['| past · الماضي | **سَمَّى** · 5× | ‹سُمِّيَ› |', '| present · المضارع | **يُسَمِّي** · 1× | **يُسَمَّى** · 1× |',
                   '| verbal noun · المصدر | **تَسْمِيَةً** · 1× | — |', '| command · الأمر | **سَمِّ** · 1× | — |', '| prohibition · النهي | لَا تُسَمِّ | — |'])
    assert.ok(md.includes(r), r);
  assert.ok(md.includes('| participle · اسم الفاعل/المفعول | ‹مُسَمٍّ› | ▸ **مُسَمًّى** · 21× |'), 'its own seat marked, both participle rows summed');
  assert.ok(md.includes('> سَمَّى يُسَمِّي تَسْمِيَةً فَهُوَ مُسَمٍّ'), 'the chant');
  assert.ok(md.includes('| past · 5× | سَمَّاكُمُ | [3:36](com.kmaps.app://quran/3/36) [22:78](com.kmaps.app://quran/22/78) |'), 'each used seat: words and āyāt');
  assert.ok(!md.includes('السَّمَاءِ'), 'a plain noun of the root fills no seat');
});

test('its own seat is matched with its vowels: the active past, not the passive', () => {
  const t = { id: 'PAR:كتب:I', title: 'كَتَبَ يَكْتُبُ', table: [[{ label: 'الماضي', value: 'كَتَبَ' }], [{ label: 'الماضي المجهول', value: 'كُتِبَ' }]] };
  const md = familyChartMd(t, [], 'كَتَبَ').join('\n');
  assert.ok(md.includes('▸ كَتَبَ') && !md.includes('▸ كُتِبَ'), md);
});

import { formSenseMd } from '../src/reader-lexicon';
test('under a form: its head line with particles, how it takes its object, its range, and Lane', () => {
  const t = { id: 'SV:كتب:I', meaning: 'to write', chips: ['بابُ نَصَرَ', 'متعدٍّ بنفسه'], masadir: ['كَتْبًا', 'كِتَابًا', 'كِتَابَةً'],
    table: [[{ label: 'الماضي', value: 'كَتَبَ' }, { label: 'المضارع', value: 'يَكْتُبُ' }]],
    preps: [{ prep: 'عَلَى', name: 'عَلَى لِلاسْتِعْلَاء', meaning: 'to make binding on', quote: '﴿كُتِبَ عَلَيۡكُمُ ٱلصِّيَامُ﴾ 2:183' },
            { prep: 'لِ', name: 'لَامُ الاخْتِصَاص', meaning: 'to decree for someone' }] };
  const meanings = [{ ar: 'كتب: خطّ', en: 'to write down', n: 5, ayat: ['2:79'] }, { ar: 'كتب في: أثبت', en: 'to write into a place', n: 3, ayat: ['7:145'] }];
  const cons = [{ construction: 'كَتَبَ (على) + مفعول', count: 18 }];
  const lane = { roman: 'I', senses: [{ label: 'A', ar: 'كَتَبَهُ', en: 'He wrote it' }, { label: 'B2', ar: 'كَتَبَ عَلَيْهِ', en: 'He decreed against him' }] };
  const md = formSenseMd(t, meanings, cons, lane, 'كتب').join('\n\n');
  assert.ok(md.includes('**كَتَبَ / كَتَبَ عَلَى / كَتَبَ لِ / كَتَبَ فِي — يَكْتُبُ، كَتْبًا وكِتَابًا وكِتَابَةً**'), md);
  assert.ok(md.includes('| كَتَبَ (متعدٍّ بنفسه) | to write | — |'), md);
  assert.ok(md.includes('| كَتَبَ عَلَى (عَلَى لِلاسْتِعْلَاء) | to make binding on | 18× ﴿كُتِبَ عَلَيۡكُمُ ٱلصِّيَامُ﴾ [2:183](com.kmaps.app://quran/2/183) |'));
  assert.ok(md.includes('| كَتَبَ فِي (متعدٍّ بحرف) | to write into a place | 3× [7:145](com.kmaps.app://quran/7/145) |'), 'a particle the Qurʾān meanings show');
  assert.ok(md.includes('- **to write down** · 5×\n  كتب: خطّ'));
  assert.ok(md.indexOf('#### With and without') < md.indexOf('| use | meaning |'), 'the table under its own heading');
  assert.ok(md.includes('#### In Lane · لين · 2 senses') && md.includes('- **B2 · كَتَبَ عَلَيْهِ** — He decreed against him'));
});

test('the parts under a form follow the registry: its order, its titles, nothing it leaves out', () => {
  const t = { id: 'SV:كتب:I', meaning: 'to write', chips: ['متعدٍّ بنفسه'], table: [[{ label: 'الماضي', value: 'كَتَبَ' }]], preps: [] };
  const meanings = [{ ar: 'كتب: خطّ', en: 'to write down', n: 5, ayat: ['2:79'] }];
  const lane = { senses: [{ label: 'A', ar: 'كَتَبَهُ', en: 'He wrote it' }] };
  const md = formSenseMd(t, meanings, [], lane, 'كتب', [
    { code: '010-SRC', shape: 'lane', title_en: 'Lane says', title_ar: 'لين' },
    { code: '14-SENSE', shape: 'range', title_en: 'Range', title_ar: 'المدى' },
  ]).join('\n');
  assert.ok(md.indexOf('#### Lane says · لين · 1 senses') < md.indexOf('#### Range · المدى (كَتَبَ)'), md);
  assert.ok(!md.includes('With and without prepositions'), 'a layer the registry does not list is not drawn');
});
