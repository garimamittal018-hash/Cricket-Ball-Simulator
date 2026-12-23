const ChatMessage = require('../models/ChatMessage');
const Match = require('../models/Match');
const { moderateMessage } = require('../services/moderationService');

const getUserId = (req) =>
    req.user?.id || req.user?._id || req.user?.userId;

const getChatHistory = async (req, res) => {
    try {
        const { matchId } = req.params;

        const messages = await ChatMessage.find({ matchId })
            .sort({ createdAt: -1 })
            .limit(100)
            .lean();

        res.status(200).json({
            messages: messages.reverse()
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const sendMessage = async (req, res) => {
    try {
        const userId = getUserId(req);
        const { matchId, message } = req.body;

        if (!userId) {
            return res.status(401).json({
                message: 'Authentication required.'
            });
        }

        if (!matchId || !/^[0-9a-fA-F]{24}$/.test(matchId)) {
            return res.status(400).json({
                message: 'Valid match ID is required.'
            });
        }

        if (typeof message !== 'string' || !message.trim()) {
            return res.status(400).json({
                message: 'Message cannot be empty.'
            });
        }

        if (message.trim().length > 500) {
            return res.status(400).json({
                message: 'Message cannot exceed 500 characters.'
            });
        }

        const match = await Match.findById(matchId);

        if (!match) {
            return res.status(404).json({
                message: 'Match not found.'
            });
        }

        const moderation = await moderateMessage(message.trim());

        if (!moderation.allowed) {
            return res.status(400).json({
                message: moderation.reason,
                blocked: true
            });
        }

        const savedMessage = await ChatMessage.create({
            matchId,
            userId,
            userName:
                req.user.name ||
                req.user.email ||
                'User',
            message: message.trim(),
            isModerated: moderation.aiModerated
        });

        const io = req.app.get('io');

        if (io) {
            io.to(`match_${matchId}`).emit(
                'newChatMessage',
                savedMessage
            );
        }

        res.status(201).json({
            message: 'Chat message sent successfully.',
            chatMessage: savedMessage
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    getChatHistory,
    sendMessage
};