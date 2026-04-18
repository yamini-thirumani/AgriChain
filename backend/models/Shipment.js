const mongoose = require("mongoose");

const checkpointSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["picked_up", "in_transit", "delivered"],
      required: true,
    },
    note: {
      type: String,
      trim: true,
    },
    photoUrl: {
      type: String,
      trim: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const shipmentSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    transporterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    pickupAddress: {
      type: String,
      required: true,
      trim: true,
    },
    deliveryAddress: {
      type: String,
      required: true,
      trim: true,
    },
    checkpoints: {
      type: [checkpointSchema],
      default: [],
    },
    currentStatus: {
      type: String,
      enum: ["pending", "assigned", "picked_up", "in_transit", "delivered"],
      default: "pending",
    },
    qrCodeUrl: {
      type: String,
      trim: true,
    },
    qrId: {
      type: String,
      unique: true,
      sparse: true,
    },
    estimatedDelivery: {
      type: Date,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Shipment", shipmentSchema);
