const mongoose = require("mongoose");

const cropSchema = new mongoose.Schema(
  {
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ["vegetable", "fruit", "grain", "spice", "other"],
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
    },
    unit: {
      type: String,
      enum: ["kg", "quintal", "tonne"],
      required: true,
    },
    pricePerUnit: {
      type: Number,
      required: true,
    },
    harvestDate: {
      type: Date,
      required: true,
    },
    description: {
      type: String,
      trim: true,
    },
    imageUrl: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ["available", "ordered", "in_transit", "delivered"],
      default: "available",
    },
    freshnessScore: {
      type: Number,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Crop", cropSchema);
