const test = require('node:test');
const assert = require('node:assert/strict');
const { hashPassword, verifyPassword, isPasswordHash } = require('../src/utils/password');

test('password hashes do not contain the original password and verify correctly', async () => {
    const password = 'Example-password-123!';
    const hash = await hashPassword(password);

    assert.notEqual(hash, password);
    assert.equal(isPasswordHash(hash), true);
    assert.equal(await verifyPassword(password, hash), true);
    assert.equal(await verifyPassword('wrong-password', hash), false);
});

test('plain text passwords are recognized as not yet migrated', () => {
    assert.equal(isPasswordHash('legacy-plain-password'), false);
});
