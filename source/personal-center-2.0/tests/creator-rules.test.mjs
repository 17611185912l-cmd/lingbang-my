import test from 'node:test';
import assert from 'node:assert/strict';
import { createCreatorMembers } from '../src/creator-data.ts';
import { buildPromotionPreview, examplePromotionData } from '../src/promotion-data.ts';
import { canFollowMember, canTransferMember, quoteWithdrawal, validateReceivingBank } from '../src/creator-rules.ts';

test('invited users are the team; received follow-ups do not add to the team count', () => {
  const users = examplePromotionData.invitedUsers;
  const rows = createCreatorMembers(users);
  const own = rows.filter(row => row.relation === 'team');
  assert.equal(own.length, users.length);
  assert.deepEqual(own.map(({ phoneIdentity, name, phone, registeredAt }) => ({ phoneIdentity, name, phone, registeredAt })), users.map(({ phoneIdentity, name, phone, registeredAt }) => ({ phoneIdentity, name, phone, registeredAt })));
  assert.equal(rows.filter(row => row.relation === 'received').length, 3);
  assert.equal(new Set(rows.map(row => row.phoneIdentity)).size, rows.length);
});

test('new registrations join once and masked-phone collisions remain separate identities', () => {
  const original = examplePromotionData.invitedUsers;
  const next = { ...original[0], id: 'new-user', phoneIdentity: 'new-phone', registeredAt: '2026.12.05 10:00' };
  const duplicate = { ...original[0], id: 'same-phone-new-id', registeredAt: '2026.12.05 09:00' };
  const users = [...original, next, duplicate, { ...next, id: 'missing-identity', phoneIdentity: '' }];
  const team = createCreatorMembers(users).filter(row => row.relation === 'team');
  const promotion = buildPromotionPreview(users);
  assert.equal(team.length, 13);
  assert.equal(team.length, promotion.invitedUsers.length);
  assert.equal(team.filter(row => row.phoneIdentity === original[0].phoneIdentity).length, 1);
  assert.equal(team.find(row => row.phoneIdentity === original[0].phoneIdentity).registeredAt, original[0].registeredAt);
  assert.notEqual(team.find(row => row.phoneIdentity === next.phoneIdentity).id, team.find(row => row.phoneIdentity === original[0].phoneIdentity).id);
  const existingBefore = createCreatorMembers(original).find(row => row.phoneIdentity === original[0].phoneIdentity);
  const existingAfter = team.find(row => row.phoneIdentity === original[0].phoneIdentity);
  assert.deepEqual(existingAfter, existingBefore);
  assert.equal(team.find(row => row.phoneIdentity === next.phoneIdentity).kind, 'registered');
  assert.equal(promotion.rewardMonths, 1);
  assert.equal(promotion.voucherAmount, 26);
  assert.equal(createCreatorMembers([]).filter(row => row.relation === 'team').length, 0);
});

test('handoff preserves membership while changing follow-up permissions', () => {
  const own = createCreatorMembers(examplePromotionData.invitedUsers)[0];
  assert.equal(canFollowMember(own), true);
  assert.equal(canTransferMember(own), true);
  const transferred = { ...own, transferredTo: '陈顾问' };
  assert.equal(canFollowMember(transferred), false);
  assert.equal(canTransferMember(transferred), false);
  assert.equal(transferred.relation, 'team');
  const received = createCreatorMembers(examplePromotionData.invitedUsers).at(-1);
  assert.equal(canFollowMember(received), true);
  assert.equal(canTransferMember(received), false);
});

test('cash validation uses cents, rejects malformed amounts and never changes a ledger', () => {
  const applications = [];
  const before = structuredClone(applications);
  const at = '2026.12.04 12:00';
  for (const value of ['-10', '1e3', '10.001', '', 'Infinity']) assert.ok(quoteWithdrawal(value, 25538650, applications, at).error);
  assert.equal(quoteWithdrawal('10.01', 25538650, applications, at).amountFen, 1001);
  assert.equal(quoteWithdrawal('10', 25538650, applications, at).error, '');
  assert.ok(quoteWithdrawal('9.99', 25538650, applications, at).error);
  assert.ok(quoteWithdrawal('2000.01', 25538650, applications, at).error);
  assert.ok(quoteWithdrawal('10', 999, applications, at).error);
  assert.deepEqual(applications, before);
});

test('daily withdrawal limits respect the China-date boundary', () => {
  const record = (amountFen, date = '2026.12.04 10:00') => ({ amountFen, date });
  assert.equal(quoteWithdrawal('1000', 999999, [record(200000)], '2026.12.04 12:00').error, '');
  assert.match(quoteWithdrawal('1000.01', 999999, [record(200000)], '2026.12.04 12:00').error, /3,000/);
  assert.match(quoteWithdrawal('10', 999999, [record(1000), record(1000), record(1000)], '2026.12.04 12:00').error, /3次/);
  assert.equal(quoteWithdrawal('10', 999999, [record(300000)], '2026.12.05 00:00').error, '');
});

test('bank drafts require all receiving fields and a 16-19 digit card', () => {
  const bank = { bank: '中国建设银行', holder: '演示用户', card: '6222000000000000' };
  assert.equal(validateReceivingBank(bank), '');
  for (const patch of [{ bank: ' ' }, { holder: '' }, { card: '1234' }, { card: '622200000000000x' }]) assert.ok(validateReceivingBank({ ...bank, ...patch }));
});
