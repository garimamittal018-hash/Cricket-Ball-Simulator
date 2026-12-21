const Match = require('../models/Match');

const activeSimulations = new Map();

exports.startSimulation = async (req, res) => {
    try {
        const { id } = req.params;
        const match = await Match.findById(id);

        if (!match) {
            return res.status(404).json({ message: 'Match not found' });
        }

        if (match.status === 'COMPLETED') {
            return res.status(400).json({ message: 'Match already completed' });
        }

        if (activeSimulations.has(id)) {
            return res.status(400).json({ message: 'Simulation already running' });
        }

        const io = req.app.get('io');

        const timer = setInterval(async () => {
            try {
                const currentMatch = await Match.findById(id);

                if (!currentMatch || currentMatch.status === 'COMPLETED') {
                    clearInterval(timer);
                    activeSimulations.delete(id);
                    return;
                }

                if (currentMatch.balls >= currentMatch.totalOvers * 6 ||
                    currentMatch.wickets >= 10) {
                    currentMatch.status = 'COMPLETED';
                    await currentMatch.save();
                    clearInterval(timer);
                    activeSimulations.delete(id);
                    io.emit('matchCompleted', currentMatch);
                    return;
                }

                const isWicket = Math.random() < 0.08;
                const possibleRuns = [0, 1, 2, 3, 4, 6];
                const runs = isWicket ? 0 :
                    possibleRuns[Math.floor(Math.random() * possibleRuns.length)];

                currentMatch.runs += runs;

                if (isWicket) {
                    currentMatch.wickets += 1;
                }

                currentMatch.balls += 1;

                currentMatch.history.push({
                    runs,
                    isWicket,
                    ballNumber: currentMatch.balls
                });

                if (currentMatch.balls >= currentMatch.totalOvers * 6 ||
                    currentMatch.wickets >= 10) {
                    currentMatch.status = 'COMPLETED';
                }

                await currentMatch.save();

                io.emit('scoreUpdate', currentMatch);

                if (currentMatch.status === 'COMPLETED') {
                    clearInterval(timer);
                    activeSimulations.delete(id);
                    io.emit('matchCompleted', currentMatch);
                }

            } catch (error) {
                console.error(error);
                clearInterval(timer);
                activeSimulations.delete(id);
            }
        }, 3000);

        activeSimulations.set(id, timer);

        res.status(200).json({
            message: 'Simulation started',
            matchId: id
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.stopSimulation = (req, res) => {
    const { id } = req.params;
    const timer = activeSimulations.get(id);

    if (!timer) {
        return res.status(400).json({ message: 'Simulation is not running' });
    }

    clearInterval(timer);
    activeSimulations.delete(id);

    res.json({ message: 'Simulation stopped successfully' });
};