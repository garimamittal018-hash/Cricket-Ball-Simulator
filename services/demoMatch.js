const Ball = require('../models/Ball');

const MATCH_ID = 'demo';
const BALL_EVERY_MS = 2500;
const KEEP_BALLS = 20000;
const OUTCOMES = [0, 0, 0, 1, 1, 1, 1, 2, 2, 3, 4, 4, 6, 'W', 'WD'];
const TEAMS = [
    ['Arjun', 'Kabir', 'Rohan', 'Vivek', 'Ishaan', 'Manav', 'Dev', 'Yash', 'Nikhil', 'Sameer', 'Tarun'],
    ['Aditya', 'Farhan', 'Gaurav', 'Harsh', 'Karan', 'Mohit', 'Pranav', 'Rahul', 'Sahil', 'Uday', 'Varun']
];

let state = null;
let listener = () => {};

function newInnings(game, innings) {
    return { game, innings, balls: 0, runs: 0, wickets: 0, striker: 0, nonStriker: 1, nextBatter: 2 };
}

// Reads the last saved ball, so a server restart continues the same match
async function loadState() {
    const last = await Ball.findOne({ matchId: MATCH_ID }).sort({ seq: -1 }).lean();
    if (!last) return { seq: 0, ...newInnings(1, 1) };
    return { seq: last.seq, ...last.next };
}

async function bowl() {
    if (!state) state = await loadState();
    const s = { ...state };

    const outcome = OUTCOMES[Math.floor(Math.random() * OUTCOMES.length)];
    const wide = outcome === 'WD';
    const wicket = outcome === 'W';
    const runs = wide ? 1 : wicket ? 0 : outcome;
    const over = Math.floor(s.balls / 6);
    const ballInOver = (s.balls % 6) + 1;
    const batter = TEAMS[s.innings - 1][s.striker];
    const bowler = TEAMS[2 - s.innings][10 - (over % 5)];

    s.seq += 1;
    s.runs += runs;
    if (!wide) s.balls += 1;
    if (wicket) {
        s.wickets += 1;
        s.striker = s.nextBatter;
        s.nextBatter += 1;
    }
    const ran = !wide && runs % 2 === 1;
    const overEnded = !wide && s.balls % 6 === 0;
    if (ran !== overEnded) [s.striker, s.nonStriker] = [s.nonStriker, s.striker];

    const data = {
        matchId: MATCH_ID,
        seq: s.seq,
        game: s.game,
        innings: s.innings,
        over: over + 1,
        ball: ballInOver,
        batter,
        bowler,
        runs,
        extra: wide ? 'wide' : null,
        wicket,
        totalRuns: s.runs,
        totalWickets: s.wickets,
        overs: `${Math.floor(s.balls / 6)}.${s.balls % 6}`,
        runRate: s.balls ? Number(((s.runs * 6) / s.balls).toFixed(2)) : 0
    };

    let next = s;
    if (s.balls === 120 || s.wickets === 10) {
        const game = s.innings === 2 ? s.game + 1 : s.game;
        next = { seq: s.seq, ...newInnings(game, s.innings === 2 ? 1 : 2) };
    }

    const { seq, ...saved } = next;
    await Ball.create({ ...data, next: saved });
    state = next;
    listener({ type: 'ball', ...data });

    if (data.seq % 500 === 0) {
        await Ball.deleteMany({ matchId: MATCH_ID, seq: { $lte: data.seq - KEEP_BALLS } });
    }
}
let busy = Promise.resolve();

// One ball at a time, even when the admin and the timer bowl together
function bowlNext() {
    const run = busy.then(bowl);
    busy = run.catch(() => {
        state = null;
    });
    return run;
}

async function simulate(req, res) {
    if (req.params.id !== MATCH_ID) {
        return res.status(404).json({ message: 'Only the demo match can be simulated' });
    }
    try {
        await bowlNext();
        res.json({ message: 'One ball bowled' });
    } catch (error) {
        res.status(500).json({ message: 'Could not bowl a ball' });
    }
}

function start(onBall) {
    listener = onBall;
    const tick = async () => {
        try {
            await bowlNext();
        } catch (error) {
            console.error('Demo match error:', error.message);
        }
        setTimeout(tick, BALL_EVERY_MS);
    };
    tick();
}

module.exports = { start, simulate };