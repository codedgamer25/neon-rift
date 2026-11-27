const http = require('http');
const { WebSocket } = require('ws');

// Launch server in-process for testing
process.env.PORT = '3001';
const serverProcess = require('./server.js');

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runTests() {
  console.log('\n--- Starting Server Tests ---');

  // Wait a moment for server to bind
  await delay(500);

  // Test 1: HTTP GET /health
  console.log('\n[Test 1] Testing HTTP GET /health...');
  await new Promise((resolve, reject) => {
    http.get('http://localhost:3001/health', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          console.log('Health response:', json);
          if (json.status === 'ok') {
            console.log('✓ Health check passed');
            resolve();
          } else {
            reject(new Error('Health check returned non-ok status'));
          }
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });

  // Test 2: Quick Match Matchmaking
  console.log('\n[Test 2] Testing Quick Match Matchmaking...');
  const ws1 = new WebSocket('ws://localhost:3001');
  const ws2 = new WebSocket('ws://localhost:3001');

  await Promise.all([
    new Promise(r => ws1.on('open', r)),
    new Promise(r => ws2.on('open', r))
  ]);

  let p1Match, p2Match;
  const matchPromise = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Matchmaking timeout')), 5000);

    ws1.on('message', (msg) => {
      const data = JSON.parse(msg.toString());
      if (data.type === 'match_found') {
        p1Match = data;
        if (p2Match) {
          clearTimeout(timeout);
          resolve();
        }
      }
    });

    ws2.on('message', (msg) => {
      const data = JSON.parse(msg.toString());
      if (data.type === 'match_found') {
        p2Match = data;
        if (p1Match) {
          clearTimeout(timeout);
          resolve();
        }
      }
    });
  });

  ws1.send(JSON.stringify({ type: 'quick_match' }));
  await delay(100);
  ws2.send(JSON.stringify({ type: 'quick_match' }));

  await matchPromise;
  console.log('Player 1 Match:', p1Match);
  console.log('Player 2 Match:', p2Match);

  if (p1Match.room === p2Match.room && p1Match.playerNum === 1 && p2Match.playerNum === 2) {
    console.log('✓ Quick match paired successfully with correct room & player numbers');
  } else {
    throw new Error('Quick match payload mismatch');
  }

  // Test 3: Relaying sync_state and action
  console.log('\n[Test 3] Testing sync_state and action relays...');
  let p2ReceivedSync, p1ReceivedAction;

  const relayPromise = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Relay timeout')), 5000);

    ws2.on('message', (msg) => {
      const data = JSON.parse(msg.toString());
      if (data.type === 'sync_state') {
        p2ReceivedSync = data;
        if (p1ReceivedAction) {
          clearTimeout(timeout);
          resolve();
        }
      }
    });

    ws1.on('message', (msg) => {
      const data = JSON.parse(msg.toString());
      if (data.type === 'action') {
        p1ReceivedAction = data;
        if (p2ReceivedSync) {
          clearTimeout(timeout);
          resolve();
        }
      }
    });
  });

  ws1.send(JSON.stringify({
    type: 'sync_state',
    x: 120,
    y: 80,
    vx: 1.5,
    vy: 0,
    facing: 1,
    health: 100,
    shield: 50,
    action: 'run',
    anim: 'run',
    frame: 2
  }));

  ws2.send(JSON.stringify({
    type: 'action',
    action: 'attack',
    attackType: 'light'
  }));

  await relayPromise;
  console.log('Player 2 received sync_state:', p2ReceivedSync);
  console.log('Player 1 received action:', p1ReceivedAction);
  console.log('✓ Relay of sync_state and action successful');

  // Test 4: Disconnection handling (opponent_left)
  console.log('\n[Test 4] Testing disconnection handling...');
  const opponentLeftPromise = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Opponent left notification timeout')), 5000);
    ws2.on('message', (msg) => {
      const data = JSON.parse(msg.toString());
      if (data.type === 'opponent_left') {
        clearTimeout(timeout);
        resolve(data);
      }
    });
  });

  ws1.close();
  const leftData = await opponentLeftPromise;
  console.log('Player 2 received opponent_left:', leftData);
  console.log('✓ Opponent left notification handled cleanly');
  ws2.close();

  // Test 5: Custom Room Creation and Join
  console.log('\n[Test 5] Testing custom room create and join...');
  const wsA = new WebSocket('ws://localhost:3001');
  const wsB = new WebSocket('ws://localhost:3001');

  await Promise.all([
    new Promise(r => wsA.on('open', r)),
    new Promise(r => wsB.on('open', r))
  ]);

  let createdRoomCode = null;
  const roomCreatedPromise = new Promise((resolve) => {
    wsA.on('message', (msg) => {
      const data = JSON.parse(msg.toString());
      if (data.type === 'room_created') {
        createdRoomCode = data.room;
        resolve(data);
      }
    });
  });

  wsA.send(JSON.stringify({ type: 'create_room' }));
  const createdMsg = await roomCreatedPromise;
  console.log('Room created message:', createdMsg);

  if (!createdRoomCode || createdRoomCode.length !== 4) {
    throw new Error('Invalid room code format');
  }

  let pBJoined = false;
  let pAMatch = false;
  const joinPromise = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Custom room join timeout')), 5000);

    wsB.on('message', (msg) => {
      const data = JSON.parse(msg.toString());
      if (data.type === 'room_joined') {
        pBJoined = true;
        if (pAMatch) {
          clearTimeout(timeout);
          resolve();
        }
      }
    });

    wsA.on('message', (msg) => {
      const data = JSON.parse(msg.toString());
      if (data.type === 'match_found') {
        pAMatch = true;
        if (pBJoined) {
          clearTimeout(timeout);
          resolve();
        }
      }
    });
  });

  wsB.send(JSON.stringify({ type: 'join_room', room: createdRoomCode }));
  await joinPromise;
  console.log('✓ Custom room joined and match initiated for both players');

  wsA.close();
  wsB.close();

  // Test 6: Testing Per-Mode Queues (Ranked vs Casual)
  console.log('\n[Test 6] Testing per-mode queues (ranked vs casual)...');
  const wsRanked = new WebSocket('ws://localhost:3001');
  const wsCasual1 = new WebSocket('ws://localhost:3001');
  const wsCasual2 = new WebSocket('ws://localhost:3001');

  await Promise.all([
    new Promise(r => wsRanked.on('open', r)),
    new Promise(r => wsCasual1.on('open', r)),
    new Promise(r => wsCasual2.on('open', r))
  ]);

  let rankedMatched = false;
  let casualMatched = false;
  let casualRoom = null;

  wsRanked.on('message', (msg) => {
    const data = JSON.parse(msg.toString());
    if (data.type === 'match_found') {
      rankedMatched = true;
    }
  });

  const casualMatchPromise = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Casual matchmaking timeout')), 5000);
    let c1Ready = false, c2Ready = false;

    wsCasual1.on('message', (msg) => {
      const data = JSON.parse(msg.toString());
      if (data.type === 'match_found') {
        c1Ready = true;
        casualRoom = data.room;
        if (data.mode !== 'casual') reject(new Error(`Expected mode casual, got ${data.mode}`));
        if (c2Ready) {
          clearTimeout(timeout);
          resolve();
        }
      }
    });

    wsCasual2.on('message', (msg) => {
      const data = JSON.parse(msg.toString());
      if (data.type === 'match_found') {
        c2Ready = true;
        if (data.mode !== 'casual') reject(new Error(`Expected mode casual, got ${data.mode}`));
        if (c1Ready) {
          clearTimeout(timeout);
          resolve();
        }
      }
    });
  });

  // Ranked player queues
  wsRanked.send(JSON.stringify({ type: 'quick_match', mode: 'ranked' }));
  await delay(100);

  // Casual player 1 queues
  wsCasual1.send(JSON.stringify({ type: 'quick_match', mode: 'casual' }));
  await delay(200);

  // At this point, ranked and casual players should NOT match!
  if (rankedMatched) {
    throw new Error('Ranked and casual players incorrectly matched together!');
  }
  console.log('✓ Ranked and Casual players isolated into separate queues');

  // Casual player 2 queues
  wsCasual2.send(JSON.stringify({ type: 'quick_match', mode: 'casual' }));
  await casualMatchPromise;

  if (rankedMatched) {
    throw new Error('Ranked player was incorrectly matched when casual player joined!');
  }
  console.log(`✓ Two casual players correctly paired in casual room [${casualRoom}] with mode 'casual'`);

  wsRanked.close();
  wsCasual1.close();
  wsCasual2.close();

  console.log('\n=== ALL TESTS PASSED SUCCESSFULLY! ===\n');
  process.exit(0);
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
