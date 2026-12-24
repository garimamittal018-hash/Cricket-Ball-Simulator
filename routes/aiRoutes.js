const express = require('express');
const router = express.Router();

const {
    askMatch,
    getCommentary
} = require('../controllers/aiController');

const { authMiddleware } =
    require('../middleware/authMiddleware');

router.post('/ask', authMiddleware, askMatch);

router.get(
    '/commentary/:matchId',
    authMiddleware,
    getCommentary
);

module.exports = router;