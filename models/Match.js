const mongoose = require('mongoose');

const ballSchema = new mongoose.Schema({
    ballNumber: {
        type: Number,
        required: true
    },
    runs: {
        type: Number,
        default: 0
    },
    totalRuns: {
        type: Number,
        default: 0
    },
    isWicket: {
        type: Boolean,
        default: false
    },
    wicketType: {
        type: String,
        default: null
    },
    extraType: {
        type: String,
        enum: ['WIDE', 'NO_BALL', 'BYE', 'LEG_BYE', null],
        default: null
    },
    legalBall: {
        type: Boolean,
        default: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
}, { _id: true });

const matchSchema = new mongoose.Schema({
    teamA: {
        type: String,
        required: true,
        trim: true
    },
    teamB: {
        type: String,
        required: true,
        trim: true
    },
    totalOvers: {
        type: Number,
        default: 20,
        min: 1,
        max: 50
    },
    runs: {
        type: Number,
        default: 0
    },
    wickets: {
        type: Number,
        default: 0
    },
    balls: {
        type: Number,
        default: 0
    },
    legalBalls: {
        type: Number,
        default: 0
    },
    extras: {
        type: Number,
        default: 0
    },
    status: {
        type: String,
        enum: ['LIVE', 'COMPLETED'],
        default: 'LIVE'
    },
    history: {
        type: [ballSchema],
        default: []
    }
}, { timestamps: true });

module.exports = mongoose.model('Match', matchSchema);