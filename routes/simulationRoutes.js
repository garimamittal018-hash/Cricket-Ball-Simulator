const express = require('express');
const router = express.Router();

const {
    startSimulation,
    stopSimulation
} = require('../controllers/simulationController');

router.post('/:id/start', startSimulation);
router.post('/:id/stop', stopSimulation);

module.exports = router;