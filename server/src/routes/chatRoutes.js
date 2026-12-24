
const { broadcastChat } = require("../websocket/matchSocket");
const express = require("express");
const router = express.Router();

const Chat = require("../models/Chat");
const Match = require("../models/Match");
const User = require("../models/User");
const protect = require("../middleware/authmiddleware");

// Store message timestamps for each user
const messageTracker = new Map();

// Rate limiting function
const checkRateLimit = (userId) => {
  const now = Date.now();
  const windowMs = 10 * 1000;
  const maxMessages = 5;

  const timestamps = messageTracker.get(userId) || [];

  // Keep only messages from the last 10 seconds
  const recentMessages = timestamps.filter(
    (timestamp) => now - timestamp < windowMs
  );

  console.log("Recent messages:", recentMessages.length);

  // Reject if user has already sent 5 messages
  if (recentMessages.length >= maxMessages) {
    messageTracker.set(userId, recentMessages);
    return false;
  }

  // Record current message timestamp
  recentMessages.push(now);
  messageTracker.set(userId, recentMessages);

  return true;
};

// Get chat history
router.get("/:id/chat", protect, async (req, res) => {
  try {
    const matchId = req.params.id;

    // Check whether match exists
    const match = await Match.findOne({ matchId });

    if (!match) {
      return res.status(404).json({
        message: "Match not found"
      });
    }

    // Fetch latest 50 messages
    const messages = await Chat.find({ matchId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return res.status(200).json({
      matchId,
      messages: messages.reverse()
    });

  } catch (error) {
    console.error("Get Chat Error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch chat messages"
    });
  }
});

// Send a chat message
router.post("/:id/chat", protect, async (req, res) => {
  try {
    const { text } = req.body;
    const matchId = req.params.id;
    const userId = req.user.id;

    // Validate message
    if (!text || !text.trim()) {
      return res.status(400).json({
        message: "Message cannot be empty"
      });
    }

    if (text.trim().length > 500) {
      return res.status(400).json({
        message: "Message cannot exceed 500 characters"
      });
    }

    // Check rate limit
    console.log("Rate limit checking user:", userId);

    if (!checkRateLimit(userId)) {
      return res.status(429).json({
        message: "Too many messages. Please wait 10 seconds."
      });
    }

    // Check match
    const match = await Match.findOne({ matchId });

    if (!match) {
      return res.status(404).json({
        message: "Match not found"
      });
    }

    // Get logged-in user
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    // Save message
    const chat = await Chat.create({
      matchId,
      userId,
      userName: user.name,
      text: text.trim()
    });

    console.log("CHAT SAVED:", chat.text);

    // Broadcast message to connected WebSocket clients
    broadcastChat(chat);

    console.log("BROADCAST FUNCTION CALLED");

    return res.status(201).json({
      message: "Chat message sent successfully",
      chat
    });

  } catch (error) {
    console.error("Chat Error:", error.message);

    return res.status(500).json({
      message: "Unable to send chat message"
    });
  }
});

module.exports = router;
