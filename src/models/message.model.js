const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "conversations",
      required: true,
    },

    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "employees",
      required: true,
    },

    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
  },
  {
    timestamps: true,
  }
);

messageSchema.index({ conversation: 1, _id: -1 });

const Message = mongoose.model("messages", messageSchema);

module.exports = Message;
