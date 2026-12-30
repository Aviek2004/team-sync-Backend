const mongoose = require("mongoose");

const documentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    // the person the document belongs to
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "employees",
      required: true,
    },

    category: {
      type: String,
      enum: [
        "Employment",
        "Identity",
        "Payroll",
        "Personal",
        "Financial",
        "Legal",
        "Other",
      ],
      required: true,
    },

    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "employees",
      required: true,
    },

    // the file itself is in GridFS, see config/documentStorage.js
    fileId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    fileName: {
      type: String,
      required: true,
    },

    // extension in capitals, such as "PDF"
    type: {
      type: String,
      required: true,
    },

    size: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.fileId;
        return ret;
      },
    },
  }
);

documentSchema.index({ employee: 1, createdAt: -1 });

const Document = mongoose.model("documents", documentSchema);

module.exports = Document;
