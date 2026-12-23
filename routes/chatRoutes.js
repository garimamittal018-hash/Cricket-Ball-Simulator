const express = require('express');
const router = express.Router();

const {
    getChatHistory,
    sendMessage
} = require('../controllers/chatController');

const { authMiddleware } =
    require('../middleware/authMiddleware');

const chatRateLimit =
    require('../middleware/chatRateLimit');

router.get(
    '/:matchId',
    authMiddleware,
    getChatHistory
);

router.post(
    '/',
    authMiddleware,
    chatRateLimit,
    sendMessage
);

module.exports = router;