const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();
const path = require('path');

const Match = require('./models/Match');

const authRoutes = require('./routes/authRoutes');
const matchRoutes = require('./routes/matchRoutes');
const simulationRoutes = require('./routes/simulationRoutes');
const chatRoutes=require('./routes/chatRoutes');
const aiRoutes=require('./routes/aiRoutes');

const app = express();
const server = http.createServer(app);
const liveHub = require('./services/liveHub');
const demoMatch = require('./services/demoMatch');
const predictions = require('./services/predictions');
const commentary = require('./services/commentary');
const demoChat = require('./services/demoChat');
const askMatch = require('./services/askMatch');
const { authMiddleware, adminMiddleware } = require('./middleware/authMiddleware');
const User = require('./models/User');
// Accounts made earlier had the role "user"
mongoose.connection.once('open', () => User.updateMany({ role: 'user' }, { role: 'fan' }).catch(console.error));
liveHub.attach(server);
mongoose.connection.once('open', () => demoMatch.start((ball) => {
    liveHub.broadcast(ball);
        // Not awaited, so the LLM never delays the next ball
    commentary.addCommentary(ball).catch((error) => console.error('Commentary error:', error.message));
    predictions.scoreOver(ball).catch((error) => console.error('Scoring error:', error.message));
}));

const io = new Server(server, {
    cors: {
        origin: 'http://localhost:5173',
        methods: ['GET', 'POST', 'PUT', 'DELETE']
    }
});

app.set('io', io);

app.use(cors({
    origin: 'http://localhost:5173'
}));

app.use(express.json());
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.get('/api/matches/:id/balls', liveHub.getBalls);
app.set('trust proxy', 1);
app.use(express.static(path.join(__dirname, 'client', 'dist')));
app.get('/api/matches/:id/predictions/open', predictions.getOpenOver);
app.post('/api/matches/:id/predictions', authMiddleware, predictions.createPrediction);
app.get('/api/matches/:id/leaderboard', predictions.getLeaderboard);
app.get('/api/matches/:id/chat', demoChat.getMessages);
app.post('/api/matches/:id/chat', authMiddleware, demoChat.postMessage);
app.post('/api/matches/:id/ask', authMiddleware, askMatch.ask);
app.post('/api/matches/:id/simulate', authMiddleware, adminMiddleware, demoMatch.simulate);

app.use('/api/auth', authRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/simulations', simulationRoutes);
app.use('/api/chat',chatRoutes);
app.use('/api/ai',aiRoutes);

app.get('/', (req, res) => {
    res.json({
        message: 'Cricket Ball Simulator API is running'
    });
});

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('joinMatch', async ({ matchId, lastBall = 0 }) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(matchId)) {
                return;
            }

            socket.join(matchId);

            const match = await Match.findById(matchId);

            if (!match) {
                socket.emit('matchError', {
                    message: 'Match not found'
                });
                return;
            }

            const missedUpdates = match.history.filter(
                ball => ball.ballNumber > Number(lastBall)
            );

            socket.emit('missedUpdates', {
                matchId,
                updates: missedUpdates,
                match
            });

        } catch (error) {
            console.error('Socket replay error:', error);
            socket.emit('matchError', {
                message: 'Unable to load missed updates'
            });
        }
    });

    socket.on('joinChatRoom', ({ matchId }) => {
    if (
        typeof matchId === 'string' &&
        /^[0-9a-fA-F]{24}$/.test(matchId)
    ) {
        socket.join(`match_${matchId}`);
        console.log(`User joined chat room: ${matchId}`);
    }
});

    socket.on('leaveMatch', (matchId) => {
        socket.leave(matchId);
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});

const PORT = process.env.PORT || 5000;
const adminRoutes=require('./routes/adminRoutes');
app.use('/api/admin',adminRoutes);

const predictionRoutes = require('./routes/predictionRoutes');
app.use('/api/predictions', predictionRoutes);

mongoose.connect(
    process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/cricketDB'
)
.then(() => {
    console.log('MongoDB connected successfully');

    server.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
})
.catch((error) => {
    console.error('MongoDB connection error:', error);
});

module.exports = { app, server, io };