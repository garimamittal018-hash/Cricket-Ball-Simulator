const mongoose = require('mongoose');

const matchResultSchema = new mongoose.Schema({
    matchId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Match',
        required: true,
        unique: true
    },
    winner: {
        type: String,
        required: true,
        trim: true
    },
    actualRuns: {
        type: Number,
        required: true,
        min: 0
    },
    declaredBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, { timestamps: true });

module.exports =
    mongoose.models.MatchResult ||
    mongoose.model('MatchResult', matchResultSchema);