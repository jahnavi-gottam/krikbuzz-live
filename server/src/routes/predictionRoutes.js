
const express = require("express");
const router = express.Router();

const Prediction = require("../models/Prediction");
const Match = require("../models/Match");
const Ball = require("../models/ball");
const protect = require("../middleware/authmiddleware");

// Submit a prediction
router.post("/:id/prediction", protect, async (req, res) => {
  try {
    const { innings, over, bucket } = req.body;
    const matchId = req.params.id;
    const userId = req.user.id;

    // Validate input
    if (
      !Number.isInteger(innings) ||
      innings < 1 ||
      !Number.isInteger(over) ||
      over < 0 ||
      !["0-5", "6-10", "11+"].includes(bucket)
    ) {
      return res.status(400).json({
        message: "Invalid prediction details"
      });
    }

    // Check whether the match exists
    const match = await Match.findOne({ matchId });

    if (!match) {
      return res.status(404).json({
        message: "Match not found"
      });
    }

    // Only allow predictions for the current innings
    if (match.status !== "live" || match.innings !== innings) {
      return res.status(403).json({
        message: "Predictions are not available for this innings"
      });
    }

    // Check whether the target over has already started
    const existingBall = await Ball.findOne({
      matchId,
      innings,
      over
    });

    if (existingBall) {
      return res.status(403).json({
        message: "Prediction locked. This over has already started."
      });
    }

    // Check whether the user already predicted this over
    const existingPrediction = await Prediction.findOne({
      matchId,
      userId,
      innings,
      over
    });

    if (existingPrediction) {
      return res.status(409).json({
        message: "You have already predicted this over"
      });
    }

    // Save prediction
    const prediction = await Prediction.create({
      matchId,
      userId,
      innings,
      over,
      bucket
    });

    res.status(201).json({
      message: "Prediction submitted successfully",
      prediction
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Prediction already exists for this over"
      });
    }

    console.error("Prediction Error:", error.message);

    res.status(500).json({
      message: "Server error while submitting prediction"
    });
  }
});

// Get leaderboard
router.get("/:id/leaderboard", async (req, res) => {
  try {
    const matchId = req.params.id;

    const predictions = await Prediction.find({ matchId })
      .populate("userId", "name email");

    const leaderboardMap = {};

    for (const prediction of predictions) {
      if (!prediction.userId) continue;

      const userId = prediction.userId._id.toString();

      if (!leaderboardMap[userId]) {
        leaderboardMap[userId] = {
          userId,
          name: prediction.userId.name,
          points: 0
        };
      }

      leaderboardMap[userId].points += prediction.points;
    }

    const leaderboard = Object.values(leaderboardMap)
      .sort((a, b) => b.points - a.points)
      .map((user, index) => ({
        rank: index + 1,
        ...user
      }));

    res.status(200).json({
      matchId,
      leaderboard
    });

  } catch (error) {
    console.error("Leaderboard Error:", error.message);

    res.status(500).json({
      message: "Unable to fetch leaderboard"
    });
  }
});

module.exports = router;
