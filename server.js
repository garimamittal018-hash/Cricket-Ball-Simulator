const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const matchRoutes = require('./routes/matchRoutes');
const simulationRoutes = require('./routes/simulationRoutes');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: 'http://localhost:5173',
        methods: ['GET', 'POST']
    }
});

app.set('io', io);

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.json({ message: 'Cricket Ball Simulator Backend Running!' });
});

app.use('/api/matches', matchRoutes);
app.use('/api/simulation', simulationRoutes);

io.on('connection', (socket) => {
    console.log('Frontend connected:', socket.id);

    socket.on('disconnect', () => {
        console.log('Frontend disconnected:', socket.id);
    });
});

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/cricketDB';

mongoose.connect(MONGO_URI)
    .then(() => {
        console.log('MongoDB Connected Successfully');

        server.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    })
    .catch((error) => {
        console.error('MongoDB connection error:', error.message);
    });