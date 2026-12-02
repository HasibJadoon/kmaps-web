import { test } from 'node:test';
import assert from 'node:assert/strict';
import { laneSections } from '../src/lib/lane-senses';

const blocks = [
  { block_type: 'entry_header', text_plain: '1. كتب' },
  { block_type: 'definition', text_plain: 'كَتَبَهُ, aor. ـُ {يَكْتُبُ}, inf. n. كَتْبٌ and كِتَابٌ (Ṣ, Ḳ) the first of these inf. ns. agreeable with analogy; He wrote it. (Ṣ.)' },
  { block_type: 'definition', text_plain: '― B2. كَتَبَ عَلَيْهِ كَذَا ‡ He judged, passed sentence, or decreed, against him that he should do such a thing. (A.)' },
  { block_type: 'entry_header', text_plain: '2. كتّب' },
  { block_type: 'definition', text_plain: 'See 1 and 4' },
  { block_type: 'definition', text_plain: '＝ C. كتّب الكَتَائِبَ, inf. n. تَكْتِيبٌ; (Ṣ, Ḳ;) ‡ He prepared the troops; (Ḳ;) he disposed the troops in order. (Ṣ.)' },
  { block_type: 'entry_header', text_plain: 'سُمَىٌّ' },
  { block_type: 'definition', text_plain: 'سُمَىٌّ dim. of سَمِىٌّ' },
];

test("Lane's article as each form's senses: label, the Arabic use, his first English gloss", () => {
  const s = laneSections(blocks);
  assert.deepEqual(s.map((x) => [x.form, x.head, x.senses.length]), [[1, 'كتب', 2], [2, 'كتّب', 1]], 'cross-references and stubs dropped');
  assert.deepEqual(s[0].senses[0], { label: 'A', ar: 'كَتَبَهُ', en: 'He wrote it' });
  assert.equal(s[0].senses[1].ar, 'كَتَبَ عَلَيْهِ كَذَا');
  assert.match(s[0].senses[1].en, /^He judged, passed sentence, or decreed, against him/);
  assert.match(s[1].senses[0].en, /^He prepared the troops/);
});
