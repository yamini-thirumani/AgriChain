const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["farmer", "retailer", "transporter", "consumer"],
      required: true,
    },
    location: {
      district: {
        type: String,
        trim: true,
      },
      state: {
        type: String,
        trim: true,
      },
    },
    vehicleDetails: {
      type: String,
      trim: true,
    },
    serviceRegion: {
      type: String,
      trim: true,
    },
    ratingScore: {
      type: Number,
      default: 0,
    },
    ratingCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
