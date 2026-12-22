const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema({
    matchId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Match',
        required: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    predictedWinner: {
        type: String,
        required: true,
        trim: true
    },
    predictedRuns: {
        type: Number,
        required: true,
        min: 0
    },
    points: {
        type: Number,
        default: 0
    },
    isEvaluated: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

predictionSchema.index(
    { matchId: 1, userId: 1 },
    { unique: true }
);

module.exports =
    mongoose.models.Prediction ||
    mongoose.model('Prediction', predictionSchema);