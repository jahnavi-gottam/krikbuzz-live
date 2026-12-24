
const WebSocket = require("ws");
const Ball = require("../models/ball");

let wss;

// Send a WebSocket event
const sendEvent = (ws, type, data) => {
  if (ws.readyState !== WebSocket.OPEN) {
    console.log(`${type}: Client is not connected`);
    return;
  }

  const message = JSON.stringify({ type, data });

  ws.send(message, (error) => {
    if (error) {
      console.error(`${type} send error:`, error.message);
    } else {
      console.log(`${type} event sent successfully`);
    }
  });
};

// Send ball event
const sendBall = (ws, ball) => {
  sendEvent(ws, "ball", ball);
};

// Send chat event
const sendChat = (ws, chat) => {
  console.log("Inside sendChat:", chat.text);
  sendEvent(ws, "chat", chat);
};

// Initialize WebSocket server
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

      ws.matchId = matchId;
      ws.isReplaying = true;
      ws.pendingBalls = [];
      ws.pendingChats = [];

      console.log("Client connected:", matchId);

      // Fetch missed balls
      const missedBalls = await Ball.find({
        matchId,
        seq: { $gt: since }
      }).sort({ seq: 1 }).lean();

      let lastSentSeq = since;

      for (const ball of missedBalls) {
        sendBall(ws, ball);
        lastSentSeq = Math.max(lastSentSeq, ball.seq);
      }

      // Send buffered balls in sequence order
      ws.pendingBalls.sort((a, b) => a.seq - b.seq);

      for (const ball of ws.pendingBalls) {
        if (ball.seq > lastSentSeq) {
          sendBall(ws, ball);
          lastSentSeq = ball.seq;
        }
      }

      // Send buffered chat messages
      for (const chat of ws.pendingChats) {
        sendChat(ws, chat);
      }

      ws.pendingBalls = [];
      ws.pendingChats = [];
      ws.isReplaying = false;

      console.log("Replay completed:", matchId);

    } catch (error) {
      console.error("WebSocket connection error:", error.message);
      ws.close(1011, "Server error");
    }
  });
};

// Broadcast ball to connected clients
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

// Broadcast chat to connected clients
const broadcastChat = (chat) => {
  console.log("Broadcasting chat:", chat.text);

  if (!wss) {
    console.log("WebSocket server not initialized");
    return;
  }

  wss.clients.forEach((client) => {
    if (
      client.readyState === WebSocket.OPEN &&
      client.matchId === chat.matchId
    ) {
      console.log("Matching WebSocket client found");
      console.log("Is client replaying?", client.isReplaying);

      if (client.isReplaying) {
        console.log("Chat added to pending queue");
        client.pendingChats.push(chat);
      } else {
        console.log("Sending chat immediately");
        sendChat(client, chat);
      }
    }
  });
};

module.exports = {
  initializeWebSocket,
  broadcastBall,
  broadcastChat
};
