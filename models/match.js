const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
    teamA: { type: String, required: true },
    teamB: { type: String, required: true },
    totalOvers: { type: Number, default: 20 },
    runs: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    balls: { type: Number, default: 0 },
    status: {
        type: String,
        enum: ['LIVE', 'COMPLETED'],
        default: 'LIVE'
    },
    history: [{
        runs: Number,
        isWicket: Boolean,
        ballNumber: Number,
        createdAt: { type: Date, default: Date.now }
    }]
}, { timestamps: true });

module.exports = mongoose.model('Match', matchSchema);