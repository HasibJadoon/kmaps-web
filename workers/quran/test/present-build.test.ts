import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lemmaNodes } from '../src/present-build';

const page = {
  lemma: 'كَتَبَ', root: 'كتب', count: 49, gloss: 'to write; to prescribe',
  lemmaProps: [{ id: 'GT:form_family:bab_nasara', ar: 'بابُ نَصَرَ' }],
  meanings: [
    { ar: 'كتب: خطّ وسجّل', en: 'to write down, to set on record', n: 5, ayat: ['2:79', '2:282'] },
    { ar: 'كتب عليه: فرض وقضى', en: 'to decree on someone — a duty or a fate', n: 4, ayat: ['2:183'] },
    { ar: 'كتب في: أثبت وثبّت', en: 'to write into a place so it stays', n: 3, ayat: ['58:22'] },
  ],
  tables: [{ id: 'SV:كتب:I', title: 'كَتَبَ يَكْتُبُ', meaning: 'to write', chips: ['متعدٍّ بنفسه'],
    table: [[{ label: 'الماضي', value: 'كَتَبَ' }, { label: 'المضارع', value: 'يَكْتُبُ' }]],
    preps: [{ prep: 'عَلَى', name: 'عَلَى لِلاسْتِعْلَاء', meaning: 'to make binding on', quote: '﴿كُتِبَ عَلَيۡكُمُ ٱلصِّيَامُ﴾ 2:183' },
            { prep: 'لِ', name: 'لَامُ الاخْتِصَاص', meaning: 'to decree for someone, for their good', quote: '﴿مَا كَتَبَ ٱللَّهُ لَنَا﴾ 9:51' }] }],
  laneForms: [{ form: 1, roman: 'I', senses: [{ label: 'A', ar: 'كَتَبَهُ', en: 'He wrote it' }, { label: 'B2', ar: 'كَتَبَ عَلَيْهِ كَذَا', en: 'He decreed against him' }] }],
  constructions: [{ construction: 'كَتَبَ (على) + مفعول', count: 18 }],
  familyUse: [],
};

test('each verb form: ONE family card — its key forms, the books’ meanings (not the top’s), what each particle does', () => {
  const nodes = lemmaNodes({ ...page, constructions: [] }, {}, { II: { key: 'II', en: 'Its verb family', ar: 'الصرف', order: 1 } }, 'AL:k');
  const types = nodes.map((n) => n.ui_json && JSON.parse(n.ui_json).type);
  assert.ok(types.includes('family') && !types.includes('range') && !types.includes('paradigm'), 'one card, no table');
  const d = JSON.parse(nodes.find((n) => n.ui_json && JSON.parse(n.ui_json).type === 'family')!.ui_json!).data;
  assert.deepEqual(d.forms, { past: 'كَتَبَ', present: 'يَكْتُبُ', masdars: [] });
  assert.deepEqual(d.meanings.map((m: any) => m.en), ['He wrote it'], 'only what the top does not say');
  assert.deepEqual(d.particles.map((x: any) => [x.use, x.role, x.change]), [
    ['كَتَبَ عَلَى', 'عَلَى لِلاسْتِعْلَاء', 'to write → to make binding on'],
    ['كَتَبَ لِ', 'لَامُ الاخْتِصَاص', 'to write → to decree for someone, for their good']]);
  assert.ok(d.particles[0].detail.lines.length >= 1, 'each particle opens its evidence');
  assert.ok(!nodes[0].head_json!.includes('transitive'), 'transitivity is on the card, not a head pill');
});

test('one meanings block under the heading — general sense, then each Qurʾān meaning a row — nothing again below', () => {
  const nodes = lemmaNodes({ ...page, constructions: [] }, {}, { M: { key: 'M', en: 'Its meanings at a glance', ar: 'معانيه', order: 0 }, I: { key: 'I', en: 'The word', ar: 'اللفظة', order: 6 },
    II: { key: 'II', en: 'Its family', ar: 'الصرف', order: 1 } }, 'AL:k');
  const top = JSON.parse(nodes[1].ui_json!);
  assert.equal(top.type, 'gloss', 'right under the heading');
  assert.deepEqual(top.data.general, ['to prescribe'], 'the general sense, minus what the Qurʾān meanings say');
  assert.deepEqual(top.data.groups.map((g: any) => [g.w, g.words[0], g.n]), [['كَتَبَ', 'to write down, to set on record', 5],
    ['كَتَبَ عَلَى', 'to decree on someone', 4], ['كَتَبَ فِي', 'to write into a place so it stays', 3]]);
  const types = nodes.map((n) => n.ui_json && JSON.parse(n.ui_json).type);
  assert.ok(!types.includes('hub') && !types.includes('glance') && !types.includes('meanings'), 'no second meanings view');
  assert.ok(!nodes.some((n) => n.anchor === 'part-M'), 'no separate glance part');
});

test('with constructions: ONE meanings chart — each use its plain meaning, count, āyah — and nothing repeats it', () => {
  const cons = [{ construction: 'كَتَبَ (على) + مفعول', count: 18, quote: '﴿كُتِبَ عَلَيۡكُمُ ٱلصِّيَامُ﴾ 2:183', quoteEn: 'fasting is prescribed for you' },
                { construction: 'كَتَبَ + مفعول', count: 17 }, { construction: 'كَتَبَ (في) + مفعول', count: 3 }];
  const nodes = lemmaNodes({ ...page, constructions: cons }, {}, { II: { key: 'II', en: 'Its family', ar: 'الصرف', order: 1 },
    IV: { key: 'IV', en: 'How it is used', ar: 'الاستعمال', order: 3 } }, 'AL:k');
  const top = JSON.parse(nodes[1].ui_json!);
  assert.equal(top.type, 'usage');
  assert.deepEqual(top.data.rows.map((r: any) => [r.p, r.meaning, r.n]), [['عَلَى', 'to decree on someone', 18],
    ['', 'to write down, to set on record', 17], ['فِي', 'to write into a place so it stays', 3]]);
  assert.equal(top.data.rows[0].quoteEn, 'fasting is prescribed for you');
  const types = nodes.map((n) => n.ui_json && JSON.parse(n.ui_json).type);
  assert.ok(!types.includes('construction') && !types.includes('gloss'), 'the uses are not drawn a second time');
  assert.ok(!types.includes('range'), 'no range table');
});
