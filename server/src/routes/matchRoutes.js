
const express = require("express");
const Match = require("../models/Match");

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

module.exports = router;
