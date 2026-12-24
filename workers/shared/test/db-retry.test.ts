import test from 'node:test';
import assert from 'node:assert/strict';
import { retryBusy } from '../src/db';

const busy = (fails: number) => {
  let calls = 0;
  return { run: async () => { if (calls++ < fails) throw new Error('D1_ERROR: D1 DB is overloaded. Too many resources consumed'); return 'ok'; },
           calls: () => calls };
};

test('a read is asked again while D1 is overloaded', async () => {
  const b = busy(2);
  assert.equal(await retryBusy('SELECT 1', b.run, [1, 1, 1]), 'ok');
  assert.equal(b.calls(), 3);
});

test('it gives up after the last wait', async () => {
  const b = busy(9);
  await assert.rejects(retryBusy('SELECT 1', b.run, [1, 1]), /overloaded/);
  assert.equal(b.calls(), 3);
});

test('a write is never repeated', async () => {
  const b = busy(1);
  await assert.rejects(retryBusy('INSERT INTO t VALUES (1) RETURNING id', b.run, [1]), /overloaded/);
  assert.equal(b.calls(), 1);
});

test('any other error is thrown at once', async () => {
  let calls = 0;
  await assert.rejects(retryBusy('SELECT x', async () => { calls++; throw new Error('no such column: x'); }, [1]), /no such column/);
  assert.equal(calls, 1);
});
