const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema({
    name: String,
    role: String,
    runs: Number,
    wickets: Number,
    matches: Number
});

module.exports = mongoose.models.player || mongoose.model('Player', playerSchema);