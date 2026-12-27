
const express = require("express");
const Match = require("../models/Match");
const Ball = require("../models/ball");
const protect = require("../middleware/authmiddleware");
const { generateMatchAnswer } = require("../services/aiService");
const { startBallSimulator } = require("../services/ballSimulator");

const router = express.Router();

// GET /api/matches
router.get("/", async (req, res) => {
  try {
    const matches = await Match.find().sort({ createdAt: -1 });

    res.status(200).json(matches);
  } catch (error) {
    console.error("Get Matches Error:", error.message);

    res.status(500).json({
      message: "Failed to fetch matches"
    });
  }
});

// POST /api/matches/:id/ask
router.post("/:id/ask", protect, async (req, res) => {
  try {
    const { question } = req.body;

    if (!question || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        message: "Please enter a question."
      });
    }

    if (question.trim().length > 500) {
      return res.status(400).json({
        message: "Question must be 500 characters or less."
      });
    }

    const match = await Match.findOne({
      matchId: req.params.id
    });

    if (!match) {
      return res.status(404).json({
        message: "Match not found."
      });
    }

    // Fetch the latest 30 deliveries for match context
    const recentBalls = await Ball.find({
      matchId: req.params.id
    })
      .sort({ seq: -1 })
      .limit(30)
      .lean();

    // Restore chronological order
    recentBalls.reverse();

    const answer = await generateMatchAnswer(
      question.trim(),
      match,
      recentBalls
    );

    return res.status(200).json({
      answer
    });
  } catch (error) {
    console.error("Ask Match Route Error:", error.message);

    return res.status(500).json({
      message: "Unable to answer your question right now."
    });
  }
});

// POST /api/matches/:id/simulate
router.post("/:id/simulate", protect, async (req, res) => {
  try {
    // Only admins can start the simulator
    if (req.user.role !== "admin") {
      return res.status(403).json({
        message: "Access denied. Admin only."
      });
    }

    const match = await Match.findOne({
      matchId: req.params.id
    });

    if (!match) {
      return res.status(404).json({
        message: "Match not found."
      });
    }

    if (match.status !== "live") {
      return res.status(400).json({
        message: "Only live matches can be simulated."
      });
    }

    startBallSimulator();

    return res.status(200).json({
      message: "Match simulator started successfully."
    });
  } catch (error) {
    console.error("Start Simulator Error:", error.message);

    return res.status(500).json({
      message: "Unable to start match simulator."
    });
  }
});

module.exports = router;
