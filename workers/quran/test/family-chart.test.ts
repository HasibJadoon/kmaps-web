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
  assert.ok(md.includes('| active · المعلوم | **سَمَّى** · 5× | **يُسَمِّي** · 1× | **تَسْمِيَةً** · 1× | ‹مُسَمٍّ› | **سَمِّ** · 1× | لَا تُسَمِّ |'), md);
  assert.ok(md.includes('| passive · المجهول | ‹سُمِّيَ› | **يُسَمَّى** · 1× | — | ▸ **مُسَمًّى** · 21× | — | — |'), 'its own seat marked, both participle rows summed');
  assert.ok(md.includes('> سَمَّى يُسَمِّي تَسْمِيَةً فَهُوَ مُسَمٍّ'), 'the chant');
  assert.ok(md.includes('- **past** — سَمَّاكُمُ · 5×\n  [3:36](com.kmaps.app://quran/3/36) · [22:78](com.kmaps.app://quran/22/78)'));
  assert.ok(!md.includes('السَّمَاءِ'), 'a plain noun of the root fills no seat');
});

test('its own seat is matched with its vowels: the active past, not the passive', () => {
  const t = { id: 'PAR:كتب:I', title: 'كَتَبَ يَكْتُبُ', table: [[{ label: 'الماضي', value: 'كَتَبَ' }], [{ label: 'الماضي المجهول', value: 'كُتِبَ' }]] };
  const md = familyChartMd(t, [], 'كَتَبَ').join('\n');
  assert.ok(md.includes('▸ كَتَبَ') && !md.includes('▸ كُتِبَ'), md);
});
