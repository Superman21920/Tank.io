const express = require('express');
const http = require('http');
const socketIO = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIO(server);

const PORT = process.env.PORT || 3000;

app.use(express.static('public'));

const lobbies = {};

io.on('connection', (socket) => {
    console.log('A user connected');

    socket.on('create-lobby', () => {
        let lobbyId = Math.random().toString(36).substring(2, 8);
        while (lobbies[lobbyId]) {
            lobbyId = Math.random().toString(36).substring(2, 8);
        }
        lobbies[lobbyId] = { players: {} };
        lobbies[lobbyId].players[socket.id] = { ready: false };
        socket.join(lobbyId);
        socket.emit('lobby-created', lobbyId);
        io.to(lobbyId).emit('update-players', lobbies[lobbyId].players);
    });

    socket.on('join-lobby', (lobbyId) => {
        if (lobbies[lobbyId] && Object.keys(lobbies[lobbyId].players).length < 4) {
            lobbies[lobbyId].players[socket.id] = { ready: false };
            socket.join(lobbyId);
            io.to(lobbyId).emit('update-players', lobbies[lobbyId].players);
        } else {
            socket.emit('lobby-full');
        }
    });

    socket.on('chat-message', (msg) => {
        for (const lobbyId in lobbies) {
            if (lobbies[lobbyId].players[socket.id]) {
                io.to(lobbyId).emit('chat-message', `${socket.id}: ${msg}`);
                break;
            }
        }
    });

    socket.on('player-ready', () => {
        for (const lobbyId in lobbies) {
            if (lobbies[lobbyId].players[socket.id]) {
                const lobby = lobbies[lobbyId];
                lobby.players[socket.id].ready = !lobby.players[socket.id].ready;
                io.to(lobbyId).emit('update-players', lobby.players);

                const allReady = Object.values(lobby.players).every(p => p.ready);
                if (allReady && Object.keys(lobby.players).length > 1) {
                    let countdown = 10;
                    const interval = setInterval(() => {
                        io.to(lobbyId).emit('countdown', countdown);
                        countdown--;
                        if (countdown < 0) {
                            clearInterval(interval);
                            io.to(lobbyId).emit('game-start');
                            startGame(lobbyId);
                        }
                    }, 1000);
                }
                break;
            }
        }
    });

    socket.on('disconnect', () => {
        console.log('A user disconnected');
        for (const lobbyId in lobbies) {
            if (lobbies[lobbyId].players[socket.id]) {
                delete lobbies[lobbyId].players[socket.id];
                if (Object.keys(lobbies[lobbyId].players).length === 0) {
                    delete lobbies[lobbyId];
                } else {
                    io.to(lobbyId).emit('update-players', lobbies[lobbyId].players);
                }
                break;
            }
        }
    });
});

const gameStates = {};

function startGame(lobbyId) {
    const lobby = lobbies[lobbyId];
    if (!lobby) return;

    gameStates[lobbyId] = {
        players: {}
    };

    let i = 0;
    for (const playerId in lobby.players) {
        gameStates[lobbyId].players[playerId] = {
            x: 100 + i * 100,
            y: 100,
            width: 50,
            height: 50,
            color: `hsl(${i * 90}, 100%, 50%)`
        };
        i++;
    }

    const interval = setInterval(() => {
        if (!lobbies[lobbyId]) {
            clearInterval(interval);
            delete gameStates[lobbyId];
            return;
        }
        io.to(lobbyId).emit('game-update', gameStates[lobbyId]);
    }, 1000 / 60);
}

server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
