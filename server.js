require('dotenv').config();
const path = require('path');
const http = require('http');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const matchRoutes = require('./routes/matchRoutes');
const User = require('./models/User');
const { authMiddleware, adminMiddleware } = require('./middleware/authMiddleware');
const liveHub = require('./services/liveHub');
const demoMatch = require('./services/demoMatch');
const predictions = require('./services/predictions');
const commentary = require('./services/commentary');
const demoChat = require('./services/demoChat');
const askMatch = require('./services/askMatch');

const app = express();
const server = http.createServer(app);
liveHub.attach(server);

app.set('trust proxy', 1);
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);

app.get('/api/matches/:id/balls', liveHub.getBalls);
app.get('/api/matches/:id/predictions/open', predictions.getOpenOver);
app.post('/api/matches/:id/predictions', authMiddleware, predictions.createPrediction);
app.get('/api/matches/:id/leaderboard', predictions.getLeaderboard);
app.get('/api/matches/:id/chat', demoChat.getMessages);
app.post('/api/matches/:id/chat', authMiddleware, demoChat.postMessage);
app.post('/api/matches/:id/ask', authMiddleware, askMatch.ask);
app.post('/api/matches/:id/simulate', authMiddleware, adminMiddleware, demoMatch.simulate);
app.use('/api/matches', matchRoutes);

app.use(express.static(path.join(__dirname, 'client', 'dist')));

function onBall(ball) {
    liveHub.broadcast(ball);
    // Not awaited, so AI and scoring never delay the next ball
    commentary.addCommentary(ball).catch((error) => console.error('Commentary error:', error.message));
    predictions.scoreOver(ball).catch((error) => console.error('Scoring error:', error.message));
}

const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/cricketDB')
    .then(async () => {
        console.log('MongoDB connected successfully');
        // Accounts made earlier had the role "user"
        await User.updateMany({ role: 'user' }, { role: 'fan' });
        demoMatch.start(onBall);
        server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
    })
    .catch((error) => console.error('MongoDB connection error:', error));