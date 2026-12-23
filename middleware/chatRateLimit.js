const rateLimit = require('express-rate-limit');

const chatRateLimit = rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
        message: 'Too many chat messages. Please wait a minute.'
    }
});

module.exports = chatRateLimit;