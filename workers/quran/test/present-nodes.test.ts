import { test } from 'node:test';
import assert from 'node:assert/strict';
import { docNodes, refsOf } from '../src/present-nodes';
import { nodesDoc } from '../../ar-linguistics/src/routes/present-nodes';

const body = [
  '**to write**',
  '## :tablecells: The verb family · الصرف {#tables}',
  '### كَتَبَ يَكْتُبُ — to write',
  '| a | b |\n|---|---|\n| [2:183](com.kmaps.app://quran/2/183) | x |',
  '#### With and without prepositions · التعدية وحروف الجر',
  '```graphic\n{"kind":"hub","items":[]}\n## not a heading inside a fence\n```',
  '#### In Lane · لين · 11 senses',
  '::word[Lane | the whole entry](com.kmaps.app://reader/al/reader/entry/lane_lexicon/%D9%83%D8%AA%D8%A8)',
  '## :scope: Its meanings in the Qurʾān · المعاني {#ranges}',
  '- [3:36](com.kmaps.app://quran/3/36) · [lemma](com.kmaps.app://reader/qr/reader/lemma/AL%3Ax) · [r](com.kmaps.app://tafsir/razi/40/2?q=x)',
].join('\n\n');

test('a page cut into its node tree and written back the same', () => {
  const nodes = docNodes({ body, title: 'كَتَبَ', kicker: 'Lemma' }, { scope: 'lemma', root: 'كتب', lemmaId: 'AL:1' });
  assert.deepEqual(nodes.map((n) => [n.depth, n.kind, n.title_en, n.sub_code]), [
    [0, 'page', null, '200-LEM'], [1, 'band', 'The verb family', '22-BAB'], [2, 'section', 'كَتَبَ يَكْتُبُ — to write', '22-BAB'],
    [3, 'section', 'With and without prepositions', '20-GOV'], [3, 'section', 'In Lane', '010-SRC'], [1, 'band', 'Its meanings in the Qurʾān', '14-SENSE'],
  ]);
  assert.equal(nodes[2].parent_id, nodes[1].id); assert.equal(nodes[3].parent_id, nodes[2].id); assert.equal(nodes[5].parent_id, nodes[0].id);
  assert.ok(nodes.every((n) => n.page_id === 'PN:lemma:AL:1'));
  const back = nodesDoc(nodes.map((n) => ({ ...n, build_v: 'v' }))) as { body: string; title: string };
  assert.equal(back.title, 'كَتَبَ');
  assert.equal(back.body, body.replace('#### In Lane · لين · 11 senses', '#### In Lane · لين · 11 senses'), 'round trip');
});

test('every reference a node makes, typed, for backlinks', () => {
  const r = refsOf(body);
  assert.deepEqual(r, [
    { t: 'quran', ref: '2:183' }, { t: 'lexicon', source: 'lane_lexicon', root: 'كتب' }, { t: 'quran', ref: '3:36' },
    { t: 'lemma', id: 'AL:x' }, { t: 'tafsir', book: 'razi', ref: '40:2' },
  ]);
});

test('a Lane section is filed under 010-SRC even when its title says range of meaning', () => {
  const n = docNodes({ body: '## :tablecells: The verb family · الصرف {#tables}\n\n#### Its range in Lane · نطاق المعنى عند لين (Form II) · 2 senses\n\n- x' },
    { scope: 'lemma', root: 'سمو', lemmaId: 'AL:2' });
  assert.equal(n[2].sub_code, '010-SRC');
});
