import test from 'node:test';
import assert from 'node:assert/strict';
import { canSubmitDeletion, clearDeletionConditions, deletionBlockers } from '../src/account-deletion-rules.ts';

test('no remaining membership or coupon is a financial blocker', () => {
  assert.deepEqual(deletionBlockers(clearDeletionConditions), []);
  assert.equal(canSubmitDeletion(true, clearDeletionConditions), true);
});
test('each outstanding service, fund, withdrawal and handover blocks deletion', () => {
  for (const key of Object.keys(clearDeletionConditions)) {
    const data = { ...clearDeletionConditions, [key]: key === 'handover' ? true : 1 };
    assert.equal(deletionBlockers(data).length, 1, key);
    assert.equal(canSubmitDeletion(true, data), false, key);
  }
});
test('explicit consent and current conditions guard submission; new orders invalidate it', () => {
  assert.equal(canSubmitDeletion(false, clearDeletionConditions), false);
  assert.equal(canSubmitDeletion(true, { ...clearDeletionConditions, activeOrders: 1 }), false);
});
test('all blockers are returned with correct money precision and actionable source', () => {
  const data = { activeOrders: 1, pendingRefunds: 2, disputes: 1, cashFen: 201, unsettledFen: 1, withdrawals: 1, handover: true };
  const blockers = deletionBlockers(data);
  assert.equal(blockers.length, 7);
  assert.match(blockers.find(x => x.id === 'cashFen').title, /2\.01/);
  assert.match(blockers.find(x => x.id === 'unsettledFen').title, /0\.01/);
  assert.ok(blockers.every(x => x.destination && x.detail));
});
