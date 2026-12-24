const Match = require('../models/Match');

// Create a new match
exports.createMatch = async (req, res) => {
    try {
        const match = await Match.create(req.body);
        res.status(201).json({
            message: 'Match created successfully',
            match
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get all matches
exports.getMatches = async (req, res) => {
    try {
        const matches = await Match.find();
        const demo = { id: 'demo', name: 'Demo match', teamA: 'Team A', teamB: 'Team B', status: 'LIVE' };
        res.status(200).json([...matches, demo]);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get match by ID
exports.getMatchById = async (req, res) => {
    try {
        const match = await Match.findById(req.params.id);

        if (!match) {
            return res.status(404).json({ message: 'Match not found' });
        }

        res.status(200).json(match);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Update match
exports.updateMatch = async (req, res) => {
    try {
        const match = await Match.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!match) {
            return res.status(404).json({ message: 'Match not found' });
        }

        res.status(200).json({
            message: 'Match updated successfully',
            match
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Delete match
exports.deleteMatch = async (req, res) => {
    try {
        const match = await Match.findByIdAndDelete(req.params.id);

        if (!match) {
            return res.status(404).json({ message: 'Match not found' });
        }

        res.status(200).json({ message: 'Match deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};