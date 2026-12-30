const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema(
  {
    // only groups have a name, a direct chat shows the other person's name
    name: {
      type: String,
      trim: true,
      maxlength: 80,
      default: "",
    },

    isGroup: {
      type: Boolean,
      default: false,
    },

    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "employees",
      },
    ],

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "employees",
      required: true,
    },

    // the two sorted member ids, so two people can only have one direct chat
    directKey: {
      type: String,
    },

    lastMessage: {
      text: String,
      sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "employees",
      },
      createdAt: Date,
    },

    // employee id -> when they last opened the conversation
    readAt: {
      type: Map,
      of: Date,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

conversationSchema.index({ members: 1, updatedAt: -1 });
conversationSchema.index(
  { directKey: 1 },
  { unique: true, partialFilterExpression: { directKey: { $type: "string" } } }
);

const Conversation = mongoose.model("conversations", conversationSchema);

module.exports = Conversation;
