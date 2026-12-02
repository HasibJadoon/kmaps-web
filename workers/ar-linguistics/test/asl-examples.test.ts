import { test } from 'node:test';
import assert from 'node:assert/strict';
import { examplesOf } from '../src/routes/root-present';

test('evidence: a book’s own short examples of the root — no verse lines, not the stated line, at most two', () => {
  const maq = 'الكاف والتاء والباء أصلٌ صحيح واحد يدلُّ على جمع شيءٍ إلى شيءٍ. من ذلك الكِتَابُ والكتابة. يقال: كتبت الكتابَ أكْتبه كَتْباً. ويقولون: كتبتُ البَغلَة، إذا جمعتُ شُفرَي رَحِمها بحَلْقة. قال:';
  assert.deepEqual(examplesOf(maq, 'الكاف والتاء والباء أصلٌ صحيح واحد يدلُّ على جمع شيءٍ إلى شيءٍ', 'كتب'),
    ['من ذلك الكِتَابُ والكتابة', 'يقال: كتبت الكتابَ أكْتبه كَتْباً']);
  const sih = 'الكتاب معروف، والجمع كُتُبٌ وكُتْبٌ. وقد كتبْتُ كَتْباً وكِتاباً وكِتابَةً. والكتاب: الفَرْضُ والحُكْمُ والقَدَر. قال الجعديّ: يا ابنة عَمِّي كتابُ الله أخرجَني * عنكمْ';
  const ex = examplesOf(sih, 'الكتاب معروف…وقد كتبْتُ كَتْباً', 'كتب');
  assert.ok(ex.length <= 2 && !ex.some((x) => x.includes('*')), JSON.stringify(ex));
  assert.deepEqual(examplesOf(null, 'x', 'كتب'), []);
});
