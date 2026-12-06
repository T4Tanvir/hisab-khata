import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createTemplateSchema, updateTemplateSchema } from '../schemas/template';

describe('createTemplateSchema', () => {
  const base = { name: 'রিকশা', type: 'expense', walletId: 'w1', categoryId: 'c1' };

  it('accepts an expense with or without an amount', () => {
    assert.equal(createTemplateSchema.parse({ ...base, amount: 50 }).amount, 50);
    assert.equal(createTemplateSchema.parse({ ...base, amount: '' }).amount, null);
    assert.equal(createTemplateSchema.parse(base).amount ?? null, null);
  });

  it('needs a category for income/expense and a different wallet for a transfer', () => {
    assert.equal(createTemplateSchema.safeParse({ ...base, categoryId: null }).success, false);
    const transfer = { name: 'DBBL → bKash', type: 'transfer', walletId: 'w1' };
    assert.equal(createTemplateSchema.safeParse({ ...transfer, toWalletId: 'w1' }).success, false);
    assert.equal(createTemplateSchema.safeParse({ ...transfer, toWalletId: 'w2' }).success, true);
  });

  it('rejects an empty name, a zero amount and loan types', () => {
    assert.equal(createTemplateSchema.safeParse({ ...base, name: '  ' }).success, false);
    assert.equal(createTemplateSchema.safeParse({ ...base, amount: 0 }).success, false);
    assert.equal(createTemplateSchema.safeParse({ ...base, type: 'loan_in' }).success, false);
  });

  it('update can clear the amount', () => {
    assert.equal(updateTemplateSchema.parse({ amount: null }).amount, null);
    assert.equal(updateTemplateSchema.parse({ amount: '' }).amount, null);
  });
});
