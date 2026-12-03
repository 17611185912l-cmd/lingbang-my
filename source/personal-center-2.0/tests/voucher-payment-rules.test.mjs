import test from 'node:test';
import assert from 'node:assert/strict';
import { membershipVoucherProblem, moneyFen, quoteMembershipPayment, redeemMembershipVouchers } from '../src/voucher-payment-rules.ts';

const now = Date.parse('2026-12-03T10:00:00+08:00');
const coupon = (id = 'v1', patch = {}) => ({
  id, type: 'voucher', templateId: 't1', voucherType: 'amount', amount: 2,
  reason: '邀请奖励', issuedAt: '2026.11.18 10:00', expiresAt: now + 86400000,
  usage: { orderScope: ['会员支付'], minSpend: 0, maxPerOrder: 1, withPromotion: false },
  ...patch,
});
const usage = patch => ({ ...coupon().usage, ...patch });

test('membership monthly and annual use integer cents; choosing no coupon keeps full price', () => {
  for (const price of ['19.9', '99.9']) {
    const original = moneyFen(price);
    const full = quoteMembershipPayment([coupon()], [], original, now);
    assert.equal(full.payableFen, original);
    const result = quoteMembershipPayment([coupon()], ['v1'], original, now);
    assert.equal(result.error, null);
    assert.equal(result.discountFen, 200);
    assert.equal(result.payableFen, original - 200);
  }
});

test('used, expired-at-exact-boundary, future, wrong-scope and missing-rule coupons are rejected', () => {
  for (const patch of [
    { usedAt: now - 1 }, { expiresAt: now }, { issuedAt: '2026.12.04 10:00' },
    { usage: usage({ orderScope: ['订单支付'] }) }, { usage: undefined },
    { voucherType: 'times' }, { amount: -2 }, { usage: usage({ maxPerOrder: 0 }) },
  ]) assert.ok(membershipVoucherProblem(coupon('v1', patch), 1990, now));
  assert.equal(membershipVoucherProblem(coupon('v1', { expiresAt: now + 1 }), 1990, now), null);
});

test('selection validates identity, uniqueness, per-template count and cumulative spend rules', () => {
  assert.ok(quoteMembershipPayment([coupon()], ['missing'], 1990, now).error);
  assert.ok(quoteMembershipPayment([coupon()], ['v1', 'v1'], 1990, now).error);
  const coupons = [coupon('v1'), coupon('v2')];
  assert.match(quoteMembershipPayment(coupons, ['v1', 'v2'], 1990, now).error, /上限/);
  const multiple = coupons.map(v => ({ ...v, usage: usage({ maxPerOrder: 2, minSpend: 10 }) }));
  assert.ok(quoteMembershipPayment(multiple, ['v1', 'v2'], 1990, now).error);
  assert.equal(quoteMembershipPayment(multiple, ['v1', 'v2'], 2000, now).discountFen, 400);
});

test('stacking different templates and other promotions follows each coupon snapshot', () => {
  const a = coupon('v1');
  const b = coupon('v2', { templateId: 't2' });
  assert.ok(quoteMembershipPayment([a, b], ['v1', 'v2'], 1990, now).error);
  assert.ok(quoteMembershipPayment([a], ['v1'], 1990, now, 100).error);
  const allowed = [a, b].map(v => ({ ...v, usage: usage({ withPromotion: true }) }));
  const quote = quoteMembershipPayment(allowed, ['v1', 'v2'], 1990, now, 100);
  assert.equal(quote.error, null);
  assert.equal(quote.payableFen, 1490);
});

test('discount is capped at payable and zero-value orders do not consume coupons', () => {
  const large = coupon('v1', { amount: 30 });
  const result = quoteMembershipPayment([large], ['v1'], 1990, now);
  assert.equal(result.discountFen, 1990);
  assert.equal(result.payableFen, 0);
  assert.ok(quoteMembershipPayment([large], ['v1'], 0, now).error);
  assert.equal(quoteMembershipPayment([large], [], 0, now).payableFen, 0);
});

test('quotation never changes coupons; successful redemption changes only selected vouchers', () => {
  const member = { id: 'member-reward', type: 'membership', months: 1, issuedAt: '2026.11.18 10:00', reason: '邀请' };
  const rewards = [coupon('v1'), coupon('v2'), member];
  const before = structuredClone(rewards);
  quoteMembershipPayment(rewards.filter(v => v.type === 'voucher'), ['v1'], 1990, now);
  assert.deepEqual(rewards, before);
  const result = redeemMembershipVouchers(rewards, ['v1'], 1990, now);
  assert.equal(result.error, null);
  assert.equal(result.rewards[0].usedAt, now);
  assert.equal(result.rewards[0].usedFor, 'membership');
  assert.equal(result.rewards[1], rewards[1]);
  assert.equal(result.rewards[2], member);
  assert.deepEqual(rewards, before);
  assert.ok(redeemMembershipVouchers(result.rewards, ['v1'], 1990, now).error);
});

test('expiration during payment refuses all redemption and leaves ledger unchanged', () => {
  const rewards = [coupon('v1', { expiresAt: now + 500 })];
  assert.equal(quoteMembershipPayment(rewards, ['v1'], 1990, now).error, null);
  const result = redeemMembershipVouchers(rewards, ['v1'], 1990, now + 500);
  assert.match(result.error, /过期/);
  assert.equal(result.rewards, rewards);
  assert.equal(result.rewards[0].usedAt, undefined);
});
