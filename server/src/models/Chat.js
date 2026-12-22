const mongoose = require("mongoose");

const chatSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      index: true
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    userName: {
      type: String,
      required: true
    },

    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    },

    isModerated: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

const Chat = mongoose.model("Chat", chatSchema);

module.exports = Chat;