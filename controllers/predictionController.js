const mongoose = require('mongoose');
const Prediction = require('../models/Prediction');
const Match = require('../models/Match');
const MatchResult = require('../models/MatchResult');

const getUserId = (req) => {
    return req.user?.id || req.user?._id || req.user?.userId;
};

// Submit prediction
const createPrediction = async (req, res) => {
    try {
        const { matchId, predictedWinner, predictedRuns } = req.body;
        const userId = getUserId(req);

        if (!userId) {
            return res.status(401).json({ message: 'User not authenticated' });
        }

        if (!mongoose.Types.ObjectId.isValid(matchId)) {
            return res.status(400).json({ message: 'Invalid match ID' });
        }

        if (!predictedWinner || predictedRuns === undefined ||
            !Number.isInteger(Number(predictedRuns)) ||
            Number(predictedRuns) < 0) {
            return res.status(400).json({
                message: 'Valid winner and predicted runs are required'
            });
        }

        const match = await Match.findById(matchId);

        if (!match) {
            return res.status(404).json({ message: 'Match not found' });
        }

        if (match.status !== 'LIVE') {
            return res.status(400).json({
                message: 'Predictions are allowed only for live matches'
            });
        }

        const winner = String(predictedWinner).trim();

        if (![match.teamA, match.teamB].includes(winner)) {
            return res.status(400).json({
                message: 'Predicted winner must be one of the match teams'
            });
        }

        const existing = await Prediction.findOne({ matchId, userId });

        if (existing) {
            return res.status(409).json({
                message: 'You have already submitted a prediction for this match'
            });
        }

        const prediction = await Prediction.create({
            matchId,
            userId,
            predictedWinner: winner,
            predictedRuns: Number(predictedRuns)
        });

        return res.status(201).json({
            message: 'Prediction submitted successfully',
            prediction
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Prediction already submitted for this match'
            });
        }

        return res.status(500).json({ message: error.message });
    }
};

// Get logged-in user's predictions
const getMyPredictions = async (req, res) => {
    try {
        const userId = getUserId(req);

        const predictions = await Prediction.find({ userId })
            .populate('matchId', 'teamA teamB status runs wickets')
            .sort({ createdAt: -1 });

        return res.status(200).json({
            count: predictions.length,
            predictions
        });

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

// Admin declares the actual result and evaluates predictions
const declareMatchResult = async (req, res) => {
    try {
        const { matchId } = req.params;
        const { winner, actualRuns } = req.body;
        const userId = getUserId(req);

        if (!mongoose.Types.ObjectId.isValid(matchId)) {
            return res.status(400).json({ message: 'Invalid match ID' });
        }

        if (!winner || actualRuns === undefined ||
            !Number.isInteger(Number(actualRuns)) ||
            Number(actualRuns) < 0) {
            return res.status(400).json({
                message: 'Valid winner and actual runs are required'
            });
        }

        const match = await Match.findById(matchId);

        if (!match) {
            return res.status(404).json({ message: 'Match not found' });
        }

        if (match.status !== 'COMPLETED') {
            return res.status(400).json({
                message: 'Match must be completed before declaring result'
            });
        }

        const actualWinner = String(winner).trim();

        if (![match.teamA, match.teamB].includes(actualWinner)) {
            return res.status(400).json({
                message: 'Winner must be one of the match teams'
            });
        }

        const existingResult = await MatchResult.findOne({ matchId });

        if (existingResult) {
            return res.status(409).json({
                message: 'Result has already been declared'
            });
        }

        const result = await MatchResult.create({
            matchId,
            winner: actualWinner,
            actualRuns: Number(actualRuns),
            declaredBy: userId
        });

        const predictions = await Prediction.find({
            matchId,
            isEvaluated: false
        });

        let evaluatedCount = 0;

        for (const prediction of predictions) {
            let points = 0;

            if (prediction.predictedWinner === actualWinner) {
                points += 10;
            }

            const difference = Math.abs(
                prediction.predictedRuns - Number(actualRuns)
            );

            if (difference === 0) {
                points += 10;
            } else if (difference <= 5) {
                points += 5;
            }

            prediction.points = points;
            prediction.isEvaluated = true;

            await prediction.save();
            evaluatedCount++;
        }

        return res.status(200).json({
            message: 'Match result declared and predictions evaluated',
            result,
            evaluatedCount
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Result has already been declared'
            });
        }

        return res.status(500).json({ message: error.message });
    }
};

// Leaderboard
const getLeaderboard = async (req, res) => {
    try {
        const leaderboard = await Prediction.aggregate([
            { $match: { isEvaluated: true } },
            {
                $group: {
                    _id: '$userId',
                    totalPoints: { $sum: '$points' },
                    predictionsCount: { $sum: 1 },
                    correctPredictions: {
                        $sum: {
                            $cond: [
                                { $gt: ['$points', 0] },
                                1,
                                0
                            ]
                        }
                    }
                }
            },
            { $sort: { totalPoints: -1, correctPredictions: -1 } },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'user'
                }
            },
            {
                $unwind: {
                    path: '$user',
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $project: {
                    _id: 0,
                    userId: '$_id',
                    name: { $ifNull: ['$user.name', '$user.email'] },
                    totalPoints: 1,
                    predictionsCount: 1,
                    correctPredictions: 1
                }
            }
        ]);

        return res.status(200).json({
            leaderboard: leaderboard.map((item, index) => ({
                rank: index + 1,
                ...item
            }))
        });

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

module.exports = {
    createPrediction,
    getMyPredictions,
    declareMatchResult,
    getLeaderboard
};