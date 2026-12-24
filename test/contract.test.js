const test = require('node:test');
const assert = require('node:assert');

// Runs against a running server, for example BASE_URL=http://localhost:5000
const BASE = process.env.BASE_URL;
const options = { skip: !BASE && 'BASE_URL is not set' };

test('health', options, async () => {
    const res = await fetch(`${BASE}/api/health`);
    assert.deepStrictEqual(await res.json(), { status: 'ok' });
});

test('balls after a seq come in order', options, async () => {
    const res = await fetch(`${BASE}/api/matches/demo/balls?since=0`);
    const { balls } = await res.json();
    assert.ok(balls.length > 0);
    balls.slice(1).forEach((ball, i) => assert.strictEqual(ball.seq, balls[i].seq + 1));
});

test('prediction, chat and ask need a token', options, async () => {
    for (const path of ['predictions', 'chat', 'ask']) {
        const res = await fetch(`${BASE}/api/matches/demo/${path}`, { method: 'POST' });
        assert.strictEqual(res.status, 401, path);
    }
});