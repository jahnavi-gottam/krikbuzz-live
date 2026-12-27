
const { broadcastChat } = require("../websocket/matchSocket");
const express = require("express");
const router = express.Router();

const Chat = require("../models/Chat");
const Match = require("../models/Match");
const User = require("../models/User");
const protect = require("../middleware/authmiddleware");
const { moderateChatMessage } = require("../services/aiService");

// Store message timestamps for each user
const messageTracker = new Map();

// Rate limiting: maximum 5 messages in 10 seconds
const checkRateLimit = (userId) => {
  const now = Date.now();
  const windowMs = 10 * 1000;
  const maxMessages = 5;

  const timestamps = messageTracker.get(userId) || [];

  const recentMessages = timestamps.filter(
    (timestamp) => now - timestamp < windowMs
  );

  if (recentMessages.length >= maxMessages) {
    messageTracker.set(userId, recentMessages);
    return false;
  }

  recentMessages.push(now);
  messageTracker.set(userId, recentMessages);

  return true;
};

// Get chat history
router.get("/:id/chat", protect, async (req, res) => {
  try {
    const matchId = req.params.id;

    const match = await Match.findOne({ matchId });

    if (!match) {
      return res.status(404).json({
        message: "Match not found"
      });
    }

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
    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        message: "Message cannot be empty"
      });
    }

    const cleanText = text.trim();

    if (cleanText.length > 500) {
      return res.status(400).json({
        message: "Message cannot exceed 500 characters"
      });
    }

    // Check rate limit before calling AI
    if (!checkRateLimit(userId)) {
      return res.status(429).json({
        message: "Too many messages. Please wait 10 seconds."
      });
    }

    // Check whether match exists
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

    // AI chat moderation using Gemini
    let moderation;

    try {
      moderation = await moderateChatMessage(cleanText);
    } catch (error) {
      console.error("AI Moderation Error:", error.message);

      return res.status(503).json({
        message: "Chat moderation is temporarily unavailable. Please try again."
      });
    }

    // Reject inappropriate messages
    if (!moderation.allowed) {
      return res.status(422).json({
        message: moderation.reason || "Your message was rejected by chat moderation."
      });
    }

    // Save approved message
    const chat = await Chat.create({
      matchId,
      userId,
      userName: user.name,
      text: cleanText,
      isModerated: true
    });

    console.log("CHAT SAVED:", chat.text);

    // Broadcast approved message to WebSocket clients
    broadcastChat(chat);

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
