const mongoose = require('mongoose');

const schema = new mongoose.Schema({
    matchId: { type: String, required: true },
    userId: String,
    name: String,
    text: { type: String, required: true }
}, { timestamps: true });

module.exports = mongoose.model('DemoChat', schema);