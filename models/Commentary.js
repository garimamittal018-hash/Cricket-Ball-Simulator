const mongoose = require('mongoose');

const commentarySchema = new mongoose.Schema({
    matchId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Match',
        required: true,
        index: true
    },
    ballNumber: {
        type: Number,
        required: true
    },
    commentary: {
        type: String,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

commentarySchema.index(
    { matchId: 1, ballNumber: 1 },
    { unique: true }
);

module.exports =
    mongoose.models.Commentary ||
    mongoose.model('Commentary', commentarySchema);