
const WebSocket = require("ws");
const Ball = require("../models/ball");

let wss;

const sendBall = (ws, ball) => {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({
      type: "ball",
      data: ball
    }));
  }
};

const initializeWebSocket = (server) => {
  wss = new WebSocket.Server({
    server,
    path: "/ws"
  });

  console.log("WebSocket server initialized");

  wss.on("connection", async (ws, req) => {
    try {
      const url = new URL(req.url, "http://localhost");

      const matchId = url.searchParams.get("matchId");
      const since = Number(url.searchParams.get("since")) || 0;

      if (!matchId) {
        ws.close(1008, "Match ID is required");
        return;
      }

      // Track the match this client is watching
      ws.matchId = matchId;

      // Buffer live balls while replaying history
      ws.isReplaying = true;
      ws.pendingBalls = [];

      console.log(`Client connected to match: ${matchId}`);

      // Fetch missed balls in sequence order
      const missedBalls = await Ball.find({
        matchId,
        seq: { $gt: since }
      })
        .sort({ seq: 1 })
        .lean();

      let lastSentSeq = since;

      // Send historical balls first
      for (const ball of missedBalls) {
        sendBall(ws, ball);
        lastSentSeq = Math.max(lastSentSeq, ball.seq);
      }

      // Send new balls received during replay
      ws.pendingBalls.sort((a, b) => a.seq - b.seq);

      for (const ball of ws.pendingBalls) {
        if (ball.seq > lastSentSeq) {
          sendBall(ws, ball);
          lastSentSeq = ball.seq;
        }
      }

      // Start normal live delivery
      ws.pendingBalls = [];
      ws.isReplaying = false;

      console.log(`Replay completed for match: ${matchId}`);

    } catch (error) {
      console.error("WebSocket Error:", error.message);
      ws.close(1011, "Server error");
    }
  });
};

const broadcastBall = (ball) => {
  if (!wss) return;

  wss.clients.forEach((client) => {
    if (
      client.readyState === WebSocket.OPEN &&
      client.matchId === ball.matchId
    ) {
      if (client.isReplaying) {
        client.pendingBalls.push(ball);
      } else {
        sendBall(client, ball);
      }
    }
  });
};

module.exports = {
  initializeWebSocket,
  broadcastBall
};
