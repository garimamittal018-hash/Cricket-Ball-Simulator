const mongoose = require('mongoose');

const ballSchema = new mongoose.Schema({
    matchId: { type: String, required: true },
    seq: { type: Number, required: true },
    game: Number,
    innings: Number,
    over: Number,
    ball: Number,
    batter: String,
    bowler: String,
    runs: Number,
    extra: String,
    wicket: Boolean,
    totalRuns: Number,
    totalWickets: Number,
    overs: String,
    runRate: Number,
    commentary: String,
    next: Object
});

ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });

module.exports = mongoose.model('Ball', ballSchema);