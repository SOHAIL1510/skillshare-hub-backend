const mongoose = require("mongoose");

const CATEGORIES = ["Programming", "Design", "Music", "Languages", "Business", "Fitness", "Cooking", "Other"];
const MODES = ["online", "in-person"];

const sessionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [100, "Title must be at most 100 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: { values: CATEGORIES, message: "Category must be one of: " + CATEGORIES.join(", ") },
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [2000, "Description must be at most 2000 characters"],
    },
    datetime: {
      type: Date,
      required: [true, "Date and time are required"],
    },
    durationMinutes: { type: Number, min: 15, max: 480, default: 60 },
    mode: {
      type: String,
      required: [true, "Mode is required"],
      enum: { values: MODES, message: "Mode must be online or in-person" },
    },
    location: { type: String, trim: true, maxlength: 200, default: "" },
    capacity: { type: Number, min: 1, max: 500, default: 20 },
    host: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    attendees: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

sessionSchema.index({ datetime: 1 });
sessionSchema.index({ title: "text", description: "text" });

sessionSchema.set("toJSON", {
  virtuals: true,
  transform: (doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

sessionSchema.virtual("spotsLeft").get(function spotsLeft() {
  return Math.max(0, this.capacity - (this.attendees?.length || 0));
});

module.exports = mongoose.model("Session", sessionSchema);
module.exports.CATEGORIES = CATEGORIES;
module.exports.MODES = MODES;
