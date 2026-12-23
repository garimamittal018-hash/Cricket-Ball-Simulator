const Match = require('../models/Match');
const Commentary = require('../models/Commentary');

const {
    generateCommentary
} = require('../services/matchAIService');

const activeSimulations = new Map();

const getRandomDelivery = () => {
    const chance = Math.random();

    // Wide
    if (chance < 0.04) {
        return {
            runs: 0,
            totalRuns: 1,
            extraType: 'WIDE',
            legalBall: false,
            isWicket: false,
            wicketType: null
        };
    }

    // No ball
    if (chance < 0.07) {
        const runs = [0, 1, 2, 4, 6][
            Math.floor(Math.random() * 5)
        ];

        return {
            runs,
            totalRuns: runs + 1,
            extraType: 'NO_BALL',
            legalBall: false,
            isWicket: false,
            wicketType: null
        };
    }

    // Bye
    if (chance < 0.09) {
        const runs = [1, 2, 3, 4][
            Math.floor(Math.random() * 4)
        ];

        return {
            runs: 0,
            totalRuns: runs,
            extraType: 'BYE',
            legalBall: true,
            isWicket: false,
            wicketType: null
        };
    }

    // Leg bye
    if (chance < 0.11) {
        const runs = [1, 2, 3][
            Math.floor(Math.random() * 3)
        ];

        return {
            runs: 0,
            totalRuns: runs,
            extraType: 'LEG_BYE',
            legalBall: true,
            isWicket: false,
            wicketType: null
        };
    }

    // Normal delivery / Wicket
    const isWicket = Math.random() < 0.05;

    if (isWicket) {
        const wicketTypes = [
            'BOWLED',
            'CAUGHT',
            'LBW',
            'RUN_OUT'
        ];

        return {
            runs: 0,
            totalRuns: 0,
            extraType: null,
            legalBall: true,
            isWicket: true,
            wicketType: wicketTypes[
                Math.floor(Math.random() * wicketTypes.length)
            ]
        };
    }

    const runs = [0, 1, 2, 3, 4, 6][
        Math.floor(Math.random() * 6)
    ];

    return {
        runs,
        totalRuns: runs,
        extraType: null,
        legalBall: true,
        isWicket: false,
        wicketType: null
    };
};

const startSimulation = async (req, res) => {
    try {
        const { id } = req.params;

        const match = await Match.findById(id);

        if (!match) {
            return res.status(404).json({
                message: 'Match not found'
            });
        }

        if (match.status === 'COMPLETED') {
            return res.status(400).json({
                message: 'Match is already completed'
            });
        }

        if (activeSimulations.has(id)) {
            return res.status(400).json({
                message: 'Simulation is already running'
            });
        }

        const io = req.app.get('io');

        const interval = setInterval(async () => {
            try {
                const currentMatch = await Match.findById(id);

                if (
                    !currentMatch ||
                    currentMatch.status === 'COMPLETED'
                ) {
                    clearInterval(interval);
                    activeSimulations.delete(id);
                    return;
                }

                const delivery = getRandomDelivery();

                const ballNumber =
                    currentMatch.history.length + 1;

                currentMatch.runs += delivery.totalRuns;

                if (delivery.isWicket) {
                    currentMatch.wickets += 1;
                }

                if (delivery.extraType) {
                    currentMatch.extras += delivery.totalRuns;
                }

                if (delivery.legalBall) {
                    currentMatch.legalBalls += 1;
                }

                currentMatch.balls = currentMatch.legalBalls;

                const ball = {
                    ballNumber,
                    runs: delivery.runs,
                    totalRuns: delivery.totalRuns,
                    isWicket: delivery.isWicket,
                    wicketType: delivery.wicketType,
                    extraType: delivery.extraType,
                    legalBall: delivery.legalBall,
                    createdAt: new Date()
                };

                currentMatch.history.push(ball);

                const totalLegalBalls =
                    currentMatch.totalOvers * 6;

                if (
                    currentMatch.wickets >= 10 ||
                    currentMatch.legalBalls >= totalLegalBalls
                ) {
                    currentMatch.status = 'COMPLETED';
                }

                await currentMatch.save();

                // Existing live score update
                io.emit('scoreUpdate', {
                    match: currentMatch
                });

                // Generate and save AI commentary separately.
                // This does not delay the next simulated ball.
                generateCommentary(currentMatch, ball)
                    .then(async (commentaryText) => {
                        const savedCommentary =
                            await Commentary.create({
                                matchId: currentMatch._id,
                                ballNumber,
                                commentary: commentaryText
                            });

                        io.emit('newCommentary', {
                            matchId: id,
                            commentary: savedCommentary
                        });
                    })
                    .catch((error) => {
                        console.error(
                            'AI Commentary Error:',
                            error.message
                        );
                    });

                if (currentMatch.status === 'COMPLETED') {
                    clearInterval(interval);
                    activeSimulations.delete(id);

                    io.emit('matchCompleted', {
                        match: currentMatch
                    });
                }

            } catch (error) {
                console.error('Simulation error:', error);

                clearInterval(interval);
                activeSimulations.delete(id);
            }
        }, 3000);

        activeSimulations.set(id, interval);

        return res.status(200).json({
            message: 'Simulation started successfully',
            match
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};

const stopSimulation = async (req, res) => {
    try {
        const { id } = req.params;

        if (!activeSimulations.has(id)) {
            return res.status(400).json({
                message: 'Simulation is not running'
            });
        }

        clearInterval(activeSimulations.get(id));
        activeSimulations.delete(id);

        const io = req.app.get('io');

        io.emit('simulationStopped', {
            matchId: id
        });

        return res.status(200).json({
            message: 'Simulation stopped successfully'
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};

module.exports = {
    startSimulation,
    stopSimulation
};