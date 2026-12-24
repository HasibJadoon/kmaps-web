// The Thinkers as shelves: years read as years, bios as plain text, every person on one shelf of each lens.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { thinkerLenses, thinkerCard, yearsLabel, plainText, centuryOf, type ThinkerRow } from '../src/lib/thinker-lenses';

test('years read as a reader writes them', () => {
  assert.equal(yearsLabel(-570, -475), 'c. 570–475 BC');
  assert.equal(yearsLabel(-20, 50), '20 BC – 50 CE');
  assert.equal(yearsLabel(675, 749), '675–749');
  assert.equal(yearsLabel(null, 860), 'd. 860');
  assert.equal(yearsLabel(1910, null), 'b. 1910');
  assert.equal(yearsLabel(null, null), null);
});

test('a bio is plain text, never raw markdown', () => {
  assert.equal(plainText('**Xenophanes of Colophon** (c. 570 – c. 475 BC), poet'), 'Xenophanes of Colophon (c. 570 – c. 475 BC), poet');
  assert.equal(plainText("Reads Genesis through Plato's *Timaeus* and _Stoic_ physics"), "Reads Genesis through Plato's Timaeus and Stoic physics");
  assert.equal(plainText('See [his work](https://x.org) and `al-Siyar`'), 'See his work and al-Siyar');
  assert.equal(plainText('al-Ḥasan al-Shaybānī; 2 * 3'), 'al-Ḥasan al-Shaybānī; 2 * 3');
});

test('centuries: no year 0', () => {
  assert.equal(centuryOf(-475), -5);
  assert.equal(centuryOf(-1), -1);
  assert.equal(centuryOf(1), 1);
  assert.equal(centuryOf(100), 1);
  assert.equal(centuryOf(101), 2);
});

test('each lens puts every person on a shelf, oldest century first, the undated last', () => {
  const p = (id: string, o: Partial<ThinkerRow>): ThinkerRow => ({ id, name: id, name_ar: null, person_type: null,
    birth_year: null, death_year: null, nationality: null, bio_md: null, ...o });
  const people = [p('xen', { person_type: 'philosopher', birth_year: -570, death_year: -475 }),
                  p('shay', { person_type: 'scholar', death_year: 805 }),
                  p('anon', { person_type: 'scholar' }),
                  p('odd', { person_type: 'astronaut', birth_year: 1950 }),
                  p('none', {})];
  const [century, domain] = thinkerLenses(people);
  for (const l of [century, domain]) assert.deepEqual(l.groups.flatMap((g) => g.idx).sort(), [0, 1, 2, 3, 4]);
  assert.deepEqual(century.groups.map((g) => g.title), ['5th century BC', '9th century', '20th century', 'Undated']);
  assert.equal(century.groups[0].line, '500–401 BC');
  assert.equal(century.groups.at(-1)?.count, 2);
  assert.deepEqual(domain.groups.map((g) => [g.title, g.count]), [['Religion & theology', 2], ['Philosophy', 1], ['Others', 2]]);
  // a person of several domains stands on each, in the domains' own order
  const [, many] = thinkerLenses([p('locke', { person_type: 'philosopher', domains: '["philosophical","political"]' }), people[0]]);
  assert.deepEqual(many.groups.map((g) => [g.title, g.count]), [['Political thought', 1], ['Philosophy', 2]]);
});

test('a person with no year is shelved by the century kept for them, and their era is the years line', () => {
  const homer = { id: 'h', name: 'Homer', name_ar: null, person_type: 'poet', birth_year: null, death_year: null,
    nationality: null, bio_md: null, century: -8, era: 'c. 8th century BC' };
  const [byCentury] = thinkerLenses([homer]);
  assert.equal(byCentury.groups[0].title, '8th century BC');
  assert.equal(thinkerCard(homer).years, 'c. 8th century BC');
});
