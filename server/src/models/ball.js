const mongoose = require("mongoose");

const ballSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      index: true
    },

    innings: {
      type: Number,
      required: true
    },

    seq: {
      type: Number,
      required: true
    },

    over: {
      type: Number,
      required: true
    },

    ball: {
      type: Number,
      required: true
    },

    batsman: {
      type: String,
      required: true
    },

    bowler: {
      type: String,
      required: true
    },

    runs: {
      type: Number,
      default: 0
    },

    extras: {
      type: Number,
      default: 0
    },

    wickets: {
      type: Number,
      default: 0
    },

    isLegal: {
      type: Boolean,
      default: true
    },

    commentary: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

// Every sequence number must be unique within a match
ballSchema.index(
  { matchId: 1, seq: 1 },
  { unique: true }
);

const Ball =
  mongoose.models.Ball || mongoose.model("Ball", ballSchema);

module.exports = Ball;