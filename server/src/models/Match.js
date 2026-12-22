
const mongoose = require("mongoose");

const matchSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      unique: true
    },

    teamA: {
      type: String,
      required: true
    },

    teamB: {
      type: String,
      required: true
    },

    status: {
      type: String,
      enum: ["upcoming", "live", "completed"],
      default: "upcoming"
    },

    innings: {
      type: Number,
      default: 1
    },

    runs: {
      type: Number,
      default: 0
    },

    wickets: {
      type: Number,
      default: 0
    },

    legalBalls: {
      type: Number,
      default: 0
    },

    runRate: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

const Match = mongoose.model("Match", matchSchema);

module.exports = Match;
