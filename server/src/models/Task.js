const mongoose = require("mongoose");

const stages = ["Todo", "In Progress", "Done"];

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 800
    },
    stage: {
      type: String,
      enum: stages,
      default: "Todo"
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    }
  },
  { timestamps: true }
);

module.exports = {
  Task: mongoose.models.Task || mongoose.model("Task", taskSchema),
  stages
};
