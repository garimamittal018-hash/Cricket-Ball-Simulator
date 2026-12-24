const Ball = require('../models/Ball');
const liveHub = require('./liveHub');
const { askLLM } = require('./ai');

// Free Groq limits are small, so the LLM is used carefully
const GAP_MS = 10000;
const DAILY_LIMIT = 600;

let lastCall = 0;
let day = '';
let used = 0;

function templateLine(ball) {
    const who = `${ball.bowler} to ${ball.batter}`;
    if (ball.wicket) return `${who}: OUT! A big wicket.`;
    if (ball.extra === 'wide') return `${who}: wide ball, one extra run.`;
    if (ball.runs === 6) return `${who}: SIX! Over the rope.`;
    if (ball.runs === 4) return `${who}: FOUR! Finds the boundary.`;
    if (ball.runs === 0) return `${who}: dot ball, good bowling.`;
    return `${who}: ${ball.runs} run(s) taken.`;
}

function canUseLLM() {
    const today = new Date().toDateString();
    if (today !== day) {
        day = today;
        used = 0;
    }
    return liveHub.viewers('demo') > 0 && used < DAILY_LIMIT && Date.now() - lastCall >= GAP_MS;
}

// Reject a line that has a number which is not in the ball data
function isGrounded(line, ball) {
    const allowed = JSON.stringify(ball).match(/\d+/g) || [];
    return (line.match(/\d+/g) || []).every((n) => allowed.includes(n));
}

async function writeLine(ball) {
    if (!canUseLLM()) return templateLine(ball);
    lastCall = Date.now();
    used += 1;
    try {
        const line = await askLLM(
            'openai/gpt-oss-20b',
            'Write ONE short cricket commentary sentence using only the given ball data. Do not add any other fact or number.',
            JSON.stringify(ball)
        );
        return line && isGrounded(line, ball) ? line : templateLine(ball);
    } catch (error) {
        console.error('Commentary error:', error.message);
        return templateLine(ball);
    }
}

async function addCommentary(ball) {
    const { type, game, seq, matchId, ...facts } = ball;
    const text = await writeLine(facts);
    await Ball.updateOne({ matchId, seq }, { commentary: text });
    liveHub.notify(matchId, { type: 'commentary', matchId, seq, text });
}

module.exports = { addCommentary, templateLine, isGrounded };