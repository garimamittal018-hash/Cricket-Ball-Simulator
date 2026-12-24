const express = require('express');
const router = express.Router();
const { startSimulation, stopSimulation } =
    require('../controllers/simulationController');
const { authMiddleware, adminMiddleware } =
    require('../middleware/authMiddleware');

router.post('/:id/start', authMiddleware, adminMiddleware, startSimulation);
router.post('/:id/stop', authMiddleware, adminMiddleware, stopSimulation);

module.exports = router;