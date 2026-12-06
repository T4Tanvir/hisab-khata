import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { changePasswordSchema, PASSWORD_MIN_LENGTH } from '../schemas/auth';

describe('changePasswordSchema', () => {
  const ok = { currentPassword: 'old-pass', newPassword: 'new-pass-1', confirmPassword: 'new-pass-1' };
  const issuePath = (input: object) => {
    const r = changePasswordSchema.safeParse(input);
    return r.success ? null : r.error.issues[0].path[0];
  };

  it('accepts a valid change', () => {
    assert.equal(changePasswordSchema.safeParse(ok).success, true);
  });

  it('needs the current password', () => {
    assert.equal(issuePath({ ...ok, currentPassword: '' }), 'currentPassword');
  });

  it(`needs at least ${PASSWORD_MIN_LENGTH} characters`, () => {
    const short = 'a'.repeat(PASSWORD_MIN_LENGTH - 1);
    assert.equal(issuePath({ ...ok, newPassword: short, confirmPassword: short }), 'newPassword');
  });

  it('needs the confirmation to match', () => {
    assert.equal(issuePath({ ...ok, confirmPassword: 'something-else' }), 'confirmPassword');
  });

  it('rejects the same password again', () => {
    assert.equal(issuePath({ ...ok, newPassword: 'old-pass', confirmPassword: 'old-pass' }), 'newPassword');
  });
});
