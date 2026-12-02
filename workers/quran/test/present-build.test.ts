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

test('each verb form: one range table — the verb alone, then each particle — meanings numbered, examples as links', () => {
  const nodes = lemmaNodes({ ...page, constructions: [] }, {}, { M: { key: 'M', en: 'Its meanings at a glance', ar: 'معانيه', order: 0 }, II: { key: 'II', en: 'Its family', ar: 'الصرف', order: 1 } }, 'AL:k');
  const range = nodes.find((n) => n.ui_json && JSON.parse(n.ui_json).type === 'range')!;
  const d = JSON.parse(range.ui_json!).data;
  // the top block says the Qurʾān's meanings; the table keeps the books' and Lane's senses, by particle
  assert.deepEqual(d.rows.map((r: any) => r.use), ['كَتَبَ', 'كَتَبَ + عَلَى', 'كَتَبَ + لِ']);
  const alone = d.rows[0], ala = d.rows[1];
  assert.equal(alone.kind, null, 'transitivity is the head pill, not said again');
  assert.deepEqual(alone.meanings.map((m: any) => m.en), ['He wrote it']);
  assert.deepEqual(ala.meanings.map((m: any) => m.en), ['to make binding on', 'He decreed against him']);
  assert.equal(ala.kind, 'عَلَى لِلاسْتِعْلَاء');
  const refs = JSON.parse(range.refs_json);
  assert.deepEqual(ala.links.map((i: number) => refs[i].path), ['quran/2/183'], 'its example āyah, a link {base, path}');
  const par = nodes.find((n) => n.ui_json && JSON.parse(n.ui_json).type === 'paradigm')!;
  assert.equal(par.title_en, null, 'no title repeating the meanings');
  assert.deepEqual(JSON.parse(par.ui_json!).data.chips ?? [], [], 'no chip repeating the transitivity pill');
  assert.ok(!nodes.some((n) => n.ui_json && ['usage', 'meanings'].includes(JSON.parse(n.ui_json).type)), 'nothing said twice');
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
  const range = JSON.parse(nodes.find((n) => n.ui_json && JSON.parse(n.ui_json).type === 'range')!.ui_json!).data;
  assert.deepEqual(range.rows.map((r: any) => r.use), ['كَتَبَ', 'كَتَبَ + لِ'], 'only what the chart does not say');
});
