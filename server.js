const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.static('public'));
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

const rooms = {};

app.get('/', (req, res) => res.send('سرور هیچ فعال است ✅'));

io.on('connection', (socket) => {
  socket.on('join-room', ({ roomCode, profile }) => {
    socket.join(roomCode);
    if (!rooms[roomCode]) {
      rooms[roomCode] = { members: [], profiles: {}, scores: { me: 0, them: 0 }, gifts: [], events: [], memories: [], chats: { main: [], online: [], rps: [], td: [], challenge: [] }, turn: 'me', isLocked: false, snakePos: 0 };
    }
    rooms[roomCode].members.push(socket.id);
    rooms[roomCode].profiles[socket.id] = profile;
    socket.emit('room-state', rooms[roomCode]);
    socket.to(roomCode).emit('user-joined', { id: socket.id, profile });
  });

  socket.on('update-data', ({ roomCode, data }) => {
    if (!rooms[roomCode]) return;
    rooms[roomCode] = { ...rooms[roomCode], ...data };
    socket.to(roomCode).emit('data-updated', data);
  });

  socket.on('send-message', ({ roomCode, chatType, message }) => {
    if (!rooms[roomCode]) return;
    if (!rooms[roomCode].chats[chatType]) rooms[roomCode].chats[chatType] = [];
    rooms[roomCode].chats[chatType].push(message);
    io.to(roomCode).emit('new-message', { chatType, message });
  });

  socket.on('disconnect', () => {
    for (const roomCode in rooms) {
      rooms[roomCode].members = rooms[roomCode].members.filter(id => id !== socket.id);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server on ${PORT}`));
