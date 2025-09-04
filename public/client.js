const socket = io();

const lobbyContainer = document.getElementById('lobby-container');
const chatContainer = document.getElementById('chat-container');
const gameContainer = document.getElementById('game-container');
const createLobbyBtn = document.getElementById('create-lobby-btn');
const joinLobbyBtn = document.getElementById('join-lobby-btn');
const lobbyIdInput = document.getElementById('lobby-id-input');
const playersList = document.getElementById('players-list');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const messages = document.getElementById('messages');
const readyBtn = document.getElementById('ready-btn');
const countdownTimer = document.getElementById('countdown-timer');

createLobbyBtn.addEventListener('click', () => {
    socket.emit('create-lobby');
});

joinLobbyBtn.addEventListener('click', () => {
    const lobbyId = lobbyIdInput.value;
    socket.emit('join-lobby', lobbyId);
});

socket.on('lobby-created', (lobbyId) => {
    lobbyIdInput.value = lobbyId;
});

socket.on('update-players', (players) => {
    playersList.innerHTML = '';
    for (const id in players) {
        const playerElement = document.createElement('div');
        playerElement.innerText = `Player ${id} ${players[id].ready ? '(Ready)' : ''}`;
        playersList.appendChild(playerElement);
    }
});

readyBtn.addEventListener('click', () => {
    socket.emit('player-ready');
});

socket.on('countdown', (countdown) => {
    countdownTimer.innerText = countdown;
});

socket.on('game-start', () => {
    lobbyContainer.style.display = 'none';
    chatContainer.style.display = 'none';
    gameContainer.style.display = 'block';
    const canvas = document.getElementById('game-canvas');
    const ctx = canvas.getContext('2d');

    socket.on('game-update', (gameState) => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const id in gameState.players) {
            const player = gameState.players[id];
            ctx.fillStyle = player.color;
            ctx.fillRect(player.x, player.y, player.width, player.height);
        }
    });
});

socket.on('lobby-full', () => {
    alert('Lobby is full');
});

chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (chatInput.value) {
        socket.emit('chat-message', chatInput.value);
        chatInput.value = '';
    }
});

socket.on('chat-message', (msg) => {
    const item = document.createElement('li');
    item.textContent = msg;
    messages.appendChild(item);
    window.scrollTo(0, document.body.scrollHeight);
});
