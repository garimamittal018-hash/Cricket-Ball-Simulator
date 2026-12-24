const express = require('express');
const router = express.Router();
const { createMatch, getMatches, getMatchById, updateMatch, deleteMatch } =
    require('../controllers/matchController');
const { authMiddleware, adminMiddleware } =
    require('../middleware/authMiddleware');

router.get('/', getMatches);
router.get('/:id', getMatchById);
router.post('/', authMiddleware, adminMiddleware, createMatch);
router.put('/:id', authMiddleware, adminMiddleware, updateMatch);
router.delete('/:id', authMiddleware, adminMiddleware, deleteMatch);

module.exports = router;