const { WebSocketServer } = require('ws');
const Ball = require('../models/Ball');

const clients = new Set();

async function ballsSince(matchId, since) {
    const balls = await Ball.find({ matchId, seq: { $gt: since } })
        .sort({ seq: 1 })
        .select('-_id -__v -next')
        .lean();
    return balls.map((ball) => ({ type: 'ball', ...ball }));
}

function send(client, ball) {
    if (ball.seq <= client.lastSeq || client.ws.readyState !== 1) return;
    client.ws.send(JSON.stringify(ball));
    client.lastSeq = ball.seq;
}

function broadcast(ball) {
    for (const client of clients) {
        if (client.matchId !== ball.matchId) continue;
        // While old balls are still loading, keep new ones waiting
        if (client.queue) client.queue.push(ball);
        else send(client, ball);
    }
}
// Extra messages (commentary, chat) that are not balls
function notify(matchId, message) {
    for (const client of clients) {
        if (client.matchId === matchId && client.ws.readyState === 1) {
            client.ws.send(JSON.stringify(message));
        }
    }
}

function viewers(matchId) {
    return [...clients].filter((client) => client.matchId === matchId).length;
}

async function onConnection(ws, url) {
    const since = url.searchParams.get('since');
    const client = {
        ws,
        matchId: url.searchParams.get('matchId'),
        lastSeq: Number(since) || 0,
        queue: []
    };
    clients.add(client);
    ws.on('close', () => clients.delete(client));
    ws.on('error', () => clients.delete(client));

    try {
        if (since !== null) {
            const missed = await ballsSince(client.matchId, client.lastSeq);
            missed.forEach((ball) => send(client, ball));
        }
        client.queue.forEach((ball) => send(client, ball));
        client.queue = null;
    } catch (error) {
        console.error('Replay error:', error.message);
        ws.close(1011);
    }
}

function attach(server) {
    const wss = new WebSocketServer({ noServer: true });

    // Only take /ws requests, Socket.IO keeps handling its own
    server.on('upgrade', (req, socket, head) => {
        const url = new URL(req.url, 'http://localhost');
        if (url.pathname !== '/ws') return;
        wss.handleUpgrade(req, socket, head, (ws) => onConnection(ws, url));
    });
}

async function getBalls(req, res) {
    try {
        const since = Number(req.query.since) || 0;
        res.json({ balls: await ballsSince(req.params.id, since) });
    } catch (error) {
        res.status(500).json({ message: 'Could not load balls' });
    }
}

module.exports = { attach, broadcast, getBalls, notify, viewers };