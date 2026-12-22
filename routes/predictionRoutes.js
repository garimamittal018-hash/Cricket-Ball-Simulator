const express = require('express');
const router = express.Router();

const {
    createPrediction,
    getMyPredictions,
    declareMatchResult,
    getLeaderboard
} = require('../controllers/predictionController');

const {
    authMiddleware,
    adminMiddleware
} = require('../middleware/authMiddleware');

router.post('/', authMiddleware, createPrediction);

router.get('/my', authMiddleware, getMyPredictions);

router.get('/leaderboard', authMiddleware, getLeaderboard);

router.post(
    '/:matchId/result',
    authMiddleware,
    adminMiddleware,
    declareMatchResult
);

module.exports = router;