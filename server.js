const express = require('express');
const http = require('http');
const path = require('path');
const { WebSocketServer, WebSocket } = require('ws');

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files from the current directory (neon-rift)
app.use(express.static(path.join(__dirname)));

// Health and stats endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: Math.floor(process.uptime()),
    clientsCount: wss.clients.size,
    activeRooms: rooms.size,
    queuedPlayers: matchmakingQueues.ranked.length + matchmakingQueues.casual.length,
    queuedRanked: matchmakingQueues.ranked.length,
    queuedCasual: matchmakingQueues.casual.length
  });
});

// Fallback to index.html for root or SPA navigation
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

/**
 * Rooms map: roomId -> { id, players: [ws1, ws2], isCustom, createdAt }
 */
const rooms = new Map();

/**
 * Matchmaking queues for quick match (separated by mode: ranked vs casual)
 */
const matchmakingQueues = {
  ranked: [],
  casual: []
};

// Backwards-compatible alias for any code inspecting matchmakingQueue directly
const matchmakingQueue = matchmakingQueues.ranked;

/**
 * Generate a unique 4-character uppercase alphanumeric code (excluding ambiguous chars 0, O, 1, I)
 */
function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  let attempts = 0;
  do {
    code = '';
    for (let i = 0; i < 4; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    attempts++;
    if (attempts > 1000) break;
  } while (rooms.has(code));
  return code;
}

/**
 * Clean up client from queues and active rooms
 */
function cleanUpClient(ws) {
  // Remove from both matchmaking queues
  for (const m of ['ranked', 'casual']) {
    const q = matchmakingQueues[m];
    const queueIdx = q.indexOf(ws);
    if (queueIdx !== -1) {
      q.splice(queueIdx, 1);
      console.log(`[Queue] Player removed from ${m} matchmaking queue (Remaining: ${q.length})`);
    }
  }

  // Handle active room
  if (ws.roomId && rooms.has(ws.roomId)) {
    const roomId = ws.roomId;
    const room = rooms.get(roomId);

    // Notify opponent
    const opponent = room.players.find(p => p !== ws);
    if (opponent && opponent.readyState === WebSocket.OPEN) {
      opponent.send(JSON.stringify({
        type: 'opponent_left',
        room: roomId,
        message: 'Opponent disconnected or left the room.'
      }));
      opponent.roomId = null;
      opponent.playerNum = null;
    }

    rooms.delete(roomId);
    console.log(`[Room] Room ${roomId} dissolved.`);
  }

  ws.roomId = null;
  ws.playerNum = null;
}

/**
 * Relay a message to the opponent in the same room
 */
function relayToOpponent(ws, data) {
  if (!ws.roomId || !rooms.has(ws.roomId)) {
    return;
  }
  const room = rooms.get(ws.roomId);
  const opponent = room.players.find(p => p !== ws && p.readyState === WebSocket.OPEN);
  if (opponent) {
    if (data.playerNum === undefined && ws.playerNum !== undefined) {
      data.playerNum = ws.playerNum;
    }
    opponent.send(JSON.stringify(data));
  }
}

wss.on('connection', (ws, req) => {
  ws.isAlive = true;
  ws.roomId = null;
  ws.playerNum = null;

  const clientIp = req.socket.remoteAddress;
  console.log(`[WS] Client connected from ${clientIp} (Total: ${wss.clients.size})`);

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (message) => {
    let data;
    try {
      data = JSON.parse(message);
    } catch (err) {
      console.warn('[WS] Received non-JSON message:', message.toString());
      return;
    }

    const { type } = data;

    switch (type) {
      // JSON heartbeat ping/pong
      case 'ping':
        ws.isAlive = true;
        ws.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
        break;

      // 1v1 Quick Match Matchmaking
      case 'quick_match':
      case 'join_queue':
      case 'matchmake': {
        // Leave any existing room or queue first
        cleanUpClient(ws);

        const mode = (data.mode === 'casual') ? 'casual' : 'ranked';
        ws.mode = mode;

        // Filter out closed connections from matchmaking queue for this mode
        matchmakingQueues[mode] = matchmakingQueues[mode].filter(p => p.readyState === WebSocket.OPEN && p !== ws);
        const queue = matchmakingQueues[mode];

        if (queue.length > 0) {
          // Pair with first waiting player in the same mode
          const opponent = queue.shift();
          const roomId = 'QM_' + generateRoomCode();

          const room = {
            id: roomId,
            players: [opponent, ws],
            isCustom: false,
            mode: mode,
            createdAt: Date.now()
          };
          rooms.set(roomId, room);

          opponent.roomId = roomId;
          opponent.playerNum = 1;

          ws.roomId = roomId;
          ws.playerNum = 2;

          console.log(`[Matchmaking] Match found in room ${roomId} (${mode}): Player 1 & Player 2 paired.`);

          // Notify both players
          opponent.send(JSON.stringify({
            type: 'match_found',
            room: roomId,
            playerNum: 1,
            mode: mode
          }));

          ws.send(JSON.stringify({
            type: 'match_found',
            room: roomId,
            playerNum: 2,
            mode: mode
          }));
        } else {
          // Add to queue for this mode
          queue.push(ws);
          console.log(`[Matchmaking] Player added to ${mode} queue (Total ${mode} queued: ${queue.length})`);
          ws.send(JSON.stringify({
            type: 'queued',
            mode: mode,
            message: `Searching for a ${mode} opponent...`
          }));
        }
        break;
      }

      // Cancel Matchmaking
      case 'leave_queue':
      case 'cancel_match': {
        for (const m of ['ranked', 'casual']) {
          const q = matchmakingQueues[m];
          const idx = q.indexOf(ws);
          if (idx !== -1) {
            q.splice(idx, 1);
            console.log(`[Queue] Player left ${m} queue (Total queued: ${q.length})`);
          }
        }
        ws.send(JSON.stringify({ type: 'queue_left' }));
        break;
      }

      // Create Custom Private Room
      case 'create_room': {
        cleanUpClient(ws);

        const mode = (data.mode === 'casual') ? 'casual' : 'ranked';
        const code = generateRoomCode();
        const room = {
          id: code,
          players: [ws],
          isCustom: true,
          mode: mode,
          createdAt: Date.now()
        };
        rooms.set(code, room);

        ws.roomId = code;
        ws.playerNum = 1;
        ws.mode = mode;

        console.log(`[CustomRoom] Room ${code} (${mode}) created by Player 1.`);
        ws.send(JSON.stringify({
          type: 'room_created',
          room: code,
          playerNum: 1,
          mode: mode
        }));
        break;
      }

      // Join Custom Private Room
      case 'join_room': {
        const rawCode = data.room || data.code;
        if (!rawCode || typeof rawCode !== 'string') {
          ws.send(JSON.stringify({ type: 'error', message: 'Room code is required.' }));
          break;
        }

        const code = rawCode.trim().toUpperCase();
        const room = rooms.get(code);

        if (!room) {
          ws.send(JSON.stringify({ type: 'error', message: `Room "${code}" not found.` }));
          break;
        }

        if (room.players.length >= 2) {
          ws.send(JSON.stringify({ type: 'error', message: `Room "${code}" is already full.` }));
          break;
        }

        // Clean up client from queues/rooms before joining
        cleanUpClient(ws);

        // Re-check room still valid
        if (!rooms.has(code) || rooms.get(code).players.length >= 2) {
          ws.send(JSON.stringify({ type: 'error', message: `Room "${code}" is unavailable.` }));
          break;
        }

        room.players.push(ws);
        ws.roomId = code;
        ws.playerNum = 2;
        const roomMode = room.mode || 'ranked';
        ws.mode = roomMode;

        const player1 = room.players[0];

        console.log(`[CustomRoom] Player 2 joined room ${code} (${roomMode}). Match starting!`);

        // Notify Player 2 (the joiner)
        ws.send(JSON.stringify({
          type: 'room_joined',
          room: code,
          playerNum: 2,
          mode: roomMode
        }));
        ws.send(JSON.stringify({
          type: 'match_found',
          room: code,
          playerNum: 2,
          mode: roomMode
        }));

        // Notify Player 1 (the host)
        player1.send(JSON.stringify({
          type: 'peer_joined',
          room: code,
          playerNum: 1,
          mode: roomMode
        }));
        player1.send(JSON.stringify({
          type: 'match_found',
          room: code,
          playerNum: 1,
          mode: roomMode
        }));
        break;
      }

      // Leave Room
      case 'leave_room': {
        cleanUpClient(ws);
        ws.send(JSON.stringify({ type: 'room_left' }));
        break;
      }

      // Gameplay state synchronization and actions
      case 'sync_state':
      case 'action':
      case 'round_end':
      case 'rematch':
      default: {
        // Relay gameplay message to opponent
        relayToOpponent(ws, data);
        break;
      }
    }
  });

  ws.on('close', () => {
    console.log(`[WS] Client disconnected (Remaining: ${wss.clients.size})`);
    cleanUpClient(ws);
  });

  ws.on('error', (err) => {
    console.error('[WS] Client socket error:', err.message);
    cleanUpClient(ws);
  });
});

// Heartbeat ping interval to prune dead connections
const heartbeatInterval = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.isAlive === false) {
      console.log('[WS] Terminating unresponsive client connection');
      return ws.terminate();
    }
    ws.isAlive = false;
    ws.ping();
  });
}, 30000);

wss.on('close', () => {
  clearInterval(heartbeatInterval);
});

// Start the server
server.listen(PORT, () => {
  console.log(`===============================================`);
  console.log(`⚡ NEON RIFT Server running on port ${PORT}`);
  console.log(`   Local URL:    http://localhost:${PORT}`);
  console.log(`   WebSocket:    ws://localhost:${PORT}`);
  console.log(`===============================================`);
});
