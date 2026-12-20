// A person's works: the record's list merged with the library's copies — each held work opens, none twice.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { personWorks, foldTitle } from '../src/lib/person-works';

test('titles fold to words', () => {
  assert.equal(foldTitle('Al-Bayān wa-l-Tabyīn'), 'bayan wa l tabyin');
  assert.equal(foldTitle('The Rise of Christianity'), 'rise christianity');
});

test('the record and the library merge: held works open, the rest stay named, oldest first, none twice', () => {
  const held = [
    { id: 'src-orientalism', title: 'Orientalism', published_year: 1978, source_type: 'book', source_type_label: 'Book' },
    { id: 'src-culture', title: 'Culture and Imperialism (Vintage edition)', published_year: 1993, source_type: 'book' },
    { id: 'src-talk', title: 'A talk on exile', published_year: 2001, source_type: 'video', source_type_label: 'Lecture' },
  ];
  const ws = personWorks([
    { title: 'Culture and Imperialism', year: 1993, kind: 'book' },
    { title: 'Orientalism', year: 1978, kind: 'book' },
    { title: 'Out of Place', year: 1999, kind: 'book', note: 'memoir' },
    { title: 'Beginnings: Intention and Method', year: 1975, kind: 'book' },
  ], held);
  assert.deepEqual(ws.map((w) => [w.title, w.source?.id ?? null]), [
    ['Beginnings: Intention and Method', null],
    ['Orientalism', 'src-orientalism'],
    ['Culture and Imperialism', 'src-culture'],
    ['Out of Place', null],
    ['A talk on exile', 'src-talk'],
  ]);
  assert.equal(ws.find((w) => w.title === 'A talk on exile')?.kind, 'Lecture');
});

test('BC years read as BC; short titles never swallow long ones', () => {
  const ws = personWorks([{ title: 'On Nature', year: -540 }], [{ id: 's', title: 'On Nature and the Gods of the Greeks' }]);
  assert.equal(ws[0].year_label, '540 BC');
  assert.equal(ws[0].source, null);
  assert.equal(ws.length, 2);
});

test('a two-script library title meets the record by either half', () => {
  const ws = personWorks([{ title: 'al-Ṭuruq al-Ḥukmiyya', title_ar: 'الطرق الحكمية في السياسة الشرعية' }],
    [{ id: 'src-turuq', title: 'الطرق الحكمية في السياسة الشرعية — al-Ṭuruq al-Ḥukmiyya', published_year: 1340 }]);
  assert.equal(ws.length, 1);
  assert.equal(ws[0].source?.id, 'src-turuq');
});
