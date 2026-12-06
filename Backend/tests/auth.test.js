const test = require('node:test');
const assert = require('node:assert/strict');
const { authenticate, requireAdmin } = require('../src/middleware/auth');

const createResponse = () => ({
    statusCode: null,
    body: null,
    status(code) {
        this.statusCode = code;
        return this;
    },
    json(body) {
        this.body = body;
        return this;
    },
});

test('protected requests without a bearer token are rejected', async () => {
    const response = createResponse();
    const request = { get: () => undefined };

    await authenticate(request, response, () => {
        assert.fail('next should not be called without a token');
    });

    assert.equal(response.statusCode, 401);
});

test('non-admin users are rejected from administrator-only routes', () => {
    const response = createResponse();
    const request = { user: { role: 'staff' } };

    requireAdmin(request, response, () => {
        assert.fail('next should not be called for a staff account');
    });

    assert.equal(response.statusCode, 403);
});
