
const express = require("express");
const Ball = require("../models/ball");

const router = express.Router();

// GET /:id/balls?since=0
router.get("/:id/balls", async (req, res) => {
  try {
    const { id } = req.params;

    const since = Number(req.query.since) || 0;

    const balls = await Ball.find({
      matchId: id,
      seq: { $gt: since }
    }).sort({ seq: 1 });

    res.status(200).json(balls);

  } catch (error) {
    console.error("Get Balls Error:", error.message);

    res.status(500).json({
      message: "Failed to fetch ball history"
    });
  }
});

module.exports = router;
