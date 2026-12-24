const express = require('express');
const router = express.Router();

const {
    register,
    login,
    getMe
} = require('../controllers/authController');

const {
    authMiddleware
} = require('../middleware/authMiddleware');

// Register user
router.post('/register', register);
router.post('/signup', register);

// Login user
router.post('/login', login);

// Get logged-in user profile
router.get('/me', authMiddleware, getMe);

module.exports = router;