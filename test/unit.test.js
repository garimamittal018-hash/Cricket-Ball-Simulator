const test = require('node:test');
const assert = require('node:assert');
const { pointsFor } = require('../services/predictions');
const { buildStats, isGrounded } = require('../services/askMatch');
const { templateLine } = require('../services/commentary');
const { isRateLimited } = require('../services/demoChat');

test('prediction scoring: 10 right, 3 next range, 0 far', () => {
    assert.strictEqual(pointsFor('0-5', 5), 10);
    assert.strictEqual(pointsFor('6-10', 11), 3);
    assert.strictEqual(pointsFor('0-5', 11), 0);
});

test('a wide adds a run for the bowler but no ball for the batter', () => {
    const base = { innings: 1, batter: 'A', bowler: 'X', totalWickets: 0, overs: '0.1' };
    const stats = buildStats([
        { ...base, runs: 4, totalRuns: 4 },
        { ...base, runs: 1, extra: 'wide', totalRuns: 5 }
    ]);
    assert.strictEqual(stats.innings[1].batters.A.balls, 1);
    assert.strictEqual(stats.innings[1].batters.A.runs, 4);
    assert.strictEqual(stats.innings[1].bowlers.X.runsGiven, 5);
});

test('AI answers with invented numbers are rejected', () => {
    assert.strictEqual(isGrounded('A scored 4', { runs: 4 }), true);
    assert.strictEqual(isGrounded('A scored 57', { runs: 4 }), false);
});

test('template commentary announces a wicket', () => {
    assert.match(templateLine({ batter: 'A', bowler: 'B', wicket: true }), /OUT/);
});

test('sixth chat message in 10 seconds is limited', () => {
    const results = [1, 2, 3, 4, 5, 6].map(() => isRateLimited('user-1'));
    assert.deepStrictEqual(results, [false, false, false, false, false, true]);
});