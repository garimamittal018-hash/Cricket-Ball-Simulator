const Ball = require('../models/Ball');
const { askLLM } = require('./ai');

const REFUSAL = 'I cannot answer that from the match data.';

// All totals are calculated here in code, the LLM never adds anything up
function buildStats(balls) {
    const innings = {};
    for (const b of balls) {
        const inn = (innings[b.innings] ||= { runs: 0, wickets: 0, overs: '0.0', batters: {}, bowlers: {} });
        inn.runs = b.totalRuns;
        inn.wickets = b.totalWickets;
        inn.overs = b.overs;
        const bat = (inn.batters[b.batter] ||= { runs: 0, balls: 0, fours: 0, sixes: 0, out: false });
        const bowl = (inn.bowlers[b.bowler] ||= { runsGiven: 0, wickets: 0 });
        bowl.runsGiven += b.runs;
        if (b.wicket) {
            bowl.wickets += 1;
            bat.out = true;
        }
        if (b.extra === 'wide') continue;
        bat.balls += 1;
        bat.runs += b.runs;
        if (b.runs === 4) bat.fours += 1;
        if (b.runs === 6) bat.sixes += 1;
    }
    for (const inn of Object.values(innings)) {
        const best = Math.max(...Object.values(inn.batters).map((x) => x.runs));
        inn.topScorers = Object.entries(inn.batters)
            .filter(([, x]) => x.runs === best)
            .map(([name]) => ({ name, runs: best }));
    }
    return { innings };
}

// Reject an answer that has a number which is not in the stats
function isGrounded(answer, stats) {
    const allowed = JSON.stringify(stats).match(/\d+(\.\d+)?/g) || [];
    return (answer.match(/\d+(\.\d+)?/g) || []).every((n) => allowed.includes(n));
}

const asked = new Map();

async function ask(req, res) {
    const question = String(req.body?.question || '').trim();
    if (!question || question.length > 300) {
        return res.status(400).json({ message: 'Question must be 1 to 300 characters' });
    }
    if (Date.now() - (asked.get(req.user.id) || 0) < 3000) {
        return res.status(429).json({ message: 'Please wait a few seconds' });
    }
    asked.set(req.user.id, Date.now());
    try {
        const last = await Ball.findOne({ matchId: req.params.id }).sort({ seq: -1 }).lean();
        if (!last) return res.json({ answer: REFUSAL });
        const balls = await Ball.find({ matchId: req.params.id, game: last.game }).sort({ seq: 1 }).lean();
        const stats = buildStats(balls);
        const answer = await askLLM(
            'openai/gpt-oss-120b',
            `Answer the cricket question using only the JSON stats of the current match. Do not calculate or guess. Write numbers as digits. If the stats cannot answer it, reply exactly: ${REFUSAL}`,
            `Stats: ${JSON.stringify(stats)}\nQuestion: ${question}`
        );
        res.json({ answer: answer && isGrounded(answer, stats) ? answer : REFUSAL });
    } catch (error) {
        console.error('Ask error:', error.message);
        res.status(503).json({ message: 'AI is busy. Try again in a minute.' });
    }
}

module.exports = { ask, buildStats, isGrounded };