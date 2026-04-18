const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    actor: {
      type: String,
      required: true,
      trim: true,
    },
    role: {
      type: String,
      enum: ["farmer", "transporter", "retailer", "system"],
      required: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
    },
    photoUrl: {
      type: String,
      trim: true,
    },
  },
  { _id: false }
);

const traceLogSchema = new mongoose.Schema(
  {
    shipmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shipment",
      required: true,
    },
    events: {
      type: [eventSchema],
      default: [],
    },
  },
  { timestamps: false }
);

module.exports = mongoose.model("TraceLog", traceLogSchema);
