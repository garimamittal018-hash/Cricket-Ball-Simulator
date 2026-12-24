const mongoose = require('mongoose');

const schema = new mongoose.Schema({
    userId: { type: String, required: true },
    name: String,
    matchId: { type: String, required: true },
    game: Number,
    innings: Number,
    over: Number,
    bucket: { type: String, enum: ['0-5', '6-10', '11+'] },
    points: { type: Number, default: null }
});

// The database itself blocks a second prediction for the same over
schema.index({ userId: 1, matchId: 1, game: 1, innings: 1, over: 1 }, { unique: true });

module.exports = mongoose.model('OverPrediction', schema);