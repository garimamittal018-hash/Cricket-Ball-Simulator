const Ball = require('../models/Ball');
const User = require('../models/User');
const OverPrediction = require('../models/OverPrediction');

const BUCKETS = ['0-5', '6-10', '11+'];

// The only over open for prediction is the next one that has not started
async function findOpenOver(matchId) {
    const last = await Ball.findOne({ matchId }).sort({ seq: -1 }).lean();
    if (!last) return null;
    const { game, innings, balls } = last.next;
    let over = Math.floor(balls / 6) + 1;
    const started = last.game === game && last.innings === innings && last.over === over;
    if (started) over += 1;
    if (over <= 20) return { game, innings, over };
    return innings === 1
        ? { game, innings: 2, over: 1 }
        : { game: game + 1, innings: 1, over: 1 };
}

function pointsFor(picked, runs) {
    const actual = runs <= 5 ? 0 : runs <= 10 ? 1 : 2;
    const gap = Math.abs(BUCKETS.indexOf(picked) - actual);
    return gap === 0 ? 10 : gap === 1 ? 3 : 0;
}

async function scoreOver(ball) {
    const overDone = (!ball.extra && ball.overs.endsWith('.0')) || ball.totalWickets === 10;
    if (!overDone) return;
    const key = { matchId: ball.matchId, game: ball.game, innings: ball.innings, over: ball.over };
    const balls = await Ball.find(key).lean();
    const runs = balls.reduce((sum, item) => sum + item.runs, 0);
    for (const bucket of BUCKETS) {
        await OverPrediction.updateMany(
            { ...key, bucket, points: null },
            { points: pointsFor(bucket, runs) }
        );
    }
}

async function getOpenOver(req, res) {
    try {
        res.json({ open: await findOpenOver(req.params.id) });
    } catch (error) {
        res.status(500).json({ message: 'Could not load the open over' });
    }
}

async function createPrediction(req, res) {
    try {
        const { innings, over, bucket } = req.body || {};
        if (!BUCKETS.includes(bucket)) {
            return res.status(400).json({ message: 'bucket must be 0-5, 6-10 or 11+' });
        }
        const open = await findOpenOver(req.params.id);
        if (!open || Number(innings) !== open.innings || Number(over) !== open.over) {
            return res.status(409).json({ message: 'This over is locked or not open yet', open });
        }
        const user = await User.findById(req.user.id);
        const prediction = await OverPrediction.create({
            userId: req.user.id,
            name: user?.name || 'Fan',
            matchId: req.params.id,
            ...open,
            bucket
        });
        res.status(201).json({ prediction });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'You already predicted this over' });
        }
        res.status(500).json({ message: 'Could not save prediction' });
    }
}

async function getLeaderboard(req, res) {
    try {
        const rows = await OverPrediction.aggregate([
            { $match: { matchId: req.params.id } },
            {
                $group: {
                    _id: '$userId',
                    name: { $first: '$name' },
                    points: { $sum: '$points' },
                    predictions: { $sum: 1 }
                }
            },
            { $sort: { points: -1, name: 1 } },
            { $limit: 20 }
        ]);
        res.json({
            leaderboard: rows.map((row, i) => ({
                rank: i + 1,
                userId: row._id,
                name: row.name,
                points: row.points,
                predictions: row.predictions
            }))
        });
    } catch (error) {
        res.status(500).json({ message: 'Could not load leaderboard' });
    }
}

module.exports = { findOpenOver, pointsFor, scoreOver, getOpenOver, createPrediction, getLeaderboard };