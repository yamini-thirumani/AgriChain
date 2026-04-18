const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    cropId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Crop",
      required: true,
    },
    retailerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
    },
    totalPrice: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "in_transit", "delivered"],
      default: "pending",
    },
    rejectionReason: {
      type: String,
      trim: true,
    },
    qualityDispute: {
      raised: {
        type: Boolean,
        default: false,
      },
      note: {
        type: String,
        trim: true,
      },
      raisedAt: {
        type: Date,
      },
    },
    retailerRatings: {
      qualityRating: { type: Number, min: 1, max: 5 },
      accuracyRating: { type: Number, min: 1, max: 5 },
      packagingRating: { type: Number, min: 1, max: 5 },
      submittedAt: { type: Date },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Order", orderSchema);
