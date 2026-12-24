const Match = require('../models/Match');
const Commentary = require('../models/Commentary');

const {
    askMatchQuestion
} = require('../services/matchAIService');

const askMatch = async (req, res) => {
    try {
        const { matchId, question } = req.body;

        if (!matchId || !/^[0-9a-fA-F]{24}$/.test(matchId)) {
            return res.status(400).json({
                message: 'Valid match ID is required.'
            });
        }

        if (typeof question !== 'string' || !question.trim()) {
            return res.status(400).json({
                message: 'Question is required.'
            });
        }

        if (question.length > 500) {
            return res.status(400).json({
                message: 'Question cannot exceed 500 characters.'
            });
        }

        const match = await Match.findById(matchId);

        if (!match) {
            return res.status(404).json({
                message: 'Match not found.'
            });
        }

        const answer = await askMatchQuestion(
            match,
            question.trim()
        );

        res.status(200).json({
            question: question.trim(),
            answer
        });

    } catch (error) {
        console.error('Ask Match Error:', error.message);

        res.status(500).json({
            message: 'Unable to answer your question right now.'
        });
    }
};

const getCommentary = async (req, res) => {
    try {
        const { matchId } = req.params;

        if (!/^[0-9a-fA-F]{24}$/.test(matchId)) {
            return res.status(400).json({
                message: 'Invalid match ID.'
            });
        }

        const match = await Match.findById(matchId);

        if (!match) {
            return res.status(404).json({
                message: 'Match not found.'
            });
        }

        const commentary = await Commentary.find({ matchId })
            .sort({ ballNumber: -1 })
            .limit(50);

        res.status(200).json({
            commentary: commentary.reverse()
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

module.exports = {
    askMatch,
    getCommentary
};