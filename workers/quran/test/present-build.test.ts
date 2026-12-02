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
  const nodes = lemmaNodes(page, {}, { M: { key: 'M', en: 'Its meanings at a glance', ar: 'معانيه', order: 0 }, II: { key: 'II', en: 'Its family', ar: 'الصرف', order: 1 } }, 'AL:k');
  const range = nodes.find((n) => n.ui_json && JSON.parse(n.ui_json).type === 'range')!;
  const d = JSON.parse(range.ui_json!).data;
  assert.deepEqual(d.rows.map((r: any) => r.use), ['كَتَبَ', 'كَتَبَ + عَلَى', 'كَتَبَ + فِي', 'كَتَبَ + لِ']);
  const alone = d.rows[0], ala = d.rows[1];
  assert.equal(alone.kind, 'متعدٍّ بنفسه');
  assert.deepEqual(alone.meanings.map((m: any) => m.en), ['to write down, to set on record', 'He wrote it']);
  assert.deepEqual(ala.meanings.map((m: any) => m.en), ['to decree on someone', 'to make binding on', 'He decreed against him']);
  assert.equal(ala.kind, 'عَلَى لِلاسْتِعْلَاء'); assert.equal(ala.n, 18);
  const refs = JSON.parse(range.refs_json);
  assert.deepEqual(ala.links.map((i: number) => refs[i].path), ['quran/2/183'], 'its example āyah, a link {base, path}');
  assert.ok(!nodes.some((n) => n.ui_json && ['usage', 'meanings'].includes(JSON.parse(n.ui_json).type)), 'nothing said twice');
});

test('the page leads with its meanings at a glance — every shade once — before any grammar', () => {
  const nodes = lemmaNodes(page, {}, { M: { key: 'M', en: 'Its meanings at a glance', ar: 'معانيه', order: 0 }, I: { key: 'I', en: 'The word', ar: 'اللفظة', order: 6 },
    II: { key: 'II', en: 'Its family', ar: 'الصرف', order: 1 } }, 'AL:k');
  assert.equal(JSON.parse(nodes[1].ui_json!).type, 'gloss', 'the general meaning right under the heading');
  assert.equal(nodes[2].anchor, 'part-M', 'then the first part');
  const gloss = JSON.parse(nodes[1].ui_json!);
  assert.equal(gloss.type, 'gloss'); assert.deepEqual(gloss.data.general, ['to write', 'to prescribe'], 'the general meaning as chips first');
  const hub = JSON.parse(nodes[3].ui_json!);
  assert.equal(hub.type, 'hub', 'three meanings: drawn as the docs\' hub, the word in the middle');
  assert.equal(hub.data.termAr, 'كَتَبَ');
  assert.deepEqual(hub.data.items.map((x: any) => x.en), ['to write down', 'to decree on someone', 'to write into a…']);
  assert.deepEqual(hub.data.items.map((x: any) => x.ar), ['خطّ وسجّل', 'كَتَبَ عَلَى', 'كَتَبَ فِي'], 'a spoke a particle brings names it');
  const g = hub.data.items;
  assert.equal(new Set(g.map((x: any) => x.en.toLowerCase())).size, g.length, 'each shade once');
  assert.ok(nodes.findIndex((n) => n.anchor === 'part-II') > nodes.findIndex((n) => n.anchor === 'part-M'));
  assert.ok(!JSON.stringify(nodes[0]).includes('form_family'), 'no family tag');
});
