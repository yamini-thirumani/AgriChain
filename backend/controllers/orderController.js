const Order = require("../models/Order");
const Crop = require("../models/Crop");
const Shipment = require("../models/Shipment");
const TraceLog = require("../models/TraceLog");
const User = require("../models/User");
const generateQR = require("../utils/generateQR");

const placeOrder = async (req, res) => {
  try {
    const { cropId, quantity } = req.body;

    if (!cropId || !quantity) {
      return res.status(400).json({ message: "cropId and quantity are required" });
    }

    const crop = await Crop.findById(cropId);
    if (!crop) {
      return res.status(404).json({ message: "Crop not found" });
    }
    if (crop.status !== "available") {
      return res.status(400).json({ message: "Crop is not available for ordering" });
    }

    const totalPrice = crop.pricePerUnit * Number(quantity);
    const order = await Order.create({
      cropId: crop._id,
      retailerId: req.user.id,
      farmerId: crop.farmerId,
      quantity: Number(quantity),
      totalPrice,
      status: "pending",
    });

    crop.status = "ordered";
    await crop.save();

    const io = req.app.get("io");
    if (io) {
      io.to(String(crop.farmerId)).emit("order:placed", {
        orderId: order._id,
        cropName: crop.name,
        retailerName: req.user.name,
        quantity: Number(quantity),
      });
    }

    return res.status(201).json(order);
  } catch (error) {
    return res.status(500).json({ message: "Failed to place order", error: error.message });
  }
};

const getMyOrders = async (req, res) => {
  try {
    const query = req.user.role === "farmer" ? { farmerId: req.user.id } : { retailerId: req.user.id };
    const orders = await Order.find(query)
      .populate("cropId", "name type imageUrl harvestDate unit pricePerUnit")
      .populate("retailerId", "name location")
      .populate("farmerId", "name location")
      .sort({ createdAt: -1 })
      .lean();

    const orderIds = orders.map((order) => order._id);
    const shipments = await Shipment.find({ orderId: { $in: orderIds } })
      .select("_id orderId qrId qrCodeUrl currentStatus estimatedDelivery")
      .lean();
    const shipmentByOrderId = {};
    shipments.forEach((shipment) => {
      shipmentByOrderId[String(shipment.orderId)] = shipment;
    });

    const enriched = orders.map((order) => ({
      ...order,
      shipment: shipmentByOrderId[String(order._id)] || null,
    }));

    return res.status(200).json(enriched);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch orders", error: error.message });
  }
};

const acceptOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate("cropId", "name");
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    if (String(order.farmerId) !== String(req.user.id)) {
      return res.status(403).json({ message: "Forbidden: this order is not assigned to this farmer" });
    }
    if (order.status !== "pending") {
      return res.status(400).json({ message: "Only pending orders can be accepted" });
    }

    order.status = "accepted";
    await order.save();

    const farmer = await User.findById(req.user.id).lean();
    const district = farmer?.location?.district || "";
    const state = farmer?.location?.state || "";
    const pickupAddress = `${district}, ${state}`;

    const shipment = await Shipment.create({
      orderId: order._id,
      transporterId: null,
      pickupAddress,
      deliveryAddress: "To be confirmed by retailer",
      currentStatus: "pending",
      checkpoints: [],
    });

    const qrData = await generateQR(shipment._id);
    shipment.qrId = qrData.qrId;
    shipment.qrCodeUrl = qrData.qrCodeUrl;
    await shipment.save();

    await TraceLog.create({
      shipmentId: shipment._id,
      events: [
        {
          actor: req.user.name,
          role: "farmer",
          action: "Order accepted by farmer. Shipment created.",
          timestamp: new Date(),
          note: "",
        },
      ],
    });

    const io = req.app.get("io");
    if (io) {
      io.to(String(order.retailerId)).emit("order:accepted", {
        orderId: order._id,
        shipmentId: shipment._id,
        farmerName: req.user.name,
        cropName: order.cropId?.name || "",
      });
    }

    return res.status(200).json({ order, shipment });
  } catch (error) {
    return res.status(500).json({ message: "Failed to accept order", error: error.message });
  }
};

const rejectOrder = async (req, res) => {
  try {
    const { reason } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    if (String(order.farmerId) !== String(req.user.id)) {
      return res.status(403).json({ message: "Forbidden: this order is not assigned to this farmer" });
    }
    if (order.status !== "pending") {
      return res.status(400).json({ message: "Only pending orders can be rejected" });
    }

    order.status = "rejected";
    order.rejectionReason = reason || "";
    await order.save();
    await Crop.findByIdAndUpdate(order.cropId, { status: "available" });

    const io = req.app.get("io");
    if (io) {
      io.to(String(order.retailerId)).emit("order:rejected", {
        orderId: order._id,
        reason: reason || "",
      });
    }

    return res.status(200).json(order);
  } catch (error) {
    return res.status(500).json({ message: "Failed to reject order", error: error.message });
  }
};

const rateFarmer = async (req, res) => {
  try {
    const { rating, qualityRating, accuracyRating, packagingRating } = req.body;

    const q = Number(qualityRating);
    const a = Number(accuracyRating);
    const p = Number(packagingRating);
    if (![q, a, p].every((value) => Number.isFinite(value) && value >= 1 && value <= 5)) {
      return res.status(400).json({ message: "qualityRating, accuracyRating and packagingRating must be 1–5" });
    }

    const providedSubRatings = [q, a, p];
    const overallRating =
      rating !== undefined && rating !== null && Number(rating) >= 1 && Number(rating) <= 5
        ? Number(rating)
        : providedSubRatings.reduce((sum, value) => sum + value, 0) / providedSubRatings.length;

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    if (String(order.retailerId) !== String(req.user.id)) {
      return res.status(403).json({ message: "Forbidden: this order is not assigned to this retailer" });
    }
    if (order.status !== "delivered") {
      return res.status(400).json({ message: "Only delivered orders can be rated" });
    }
    if (order.retailerRatings?.submittedAt) {
      return res.status(400).json({ message: "This order has already been rated" });
    }

    const farmer = await User.findById(order.farmerId);
    if (!farmer) {
      return res.status(404).json({ message: "Farmer not found" });
    }

    const oldScore = farmer.ratingScore || 0;
    const oldCount = farmer.ratingCount || 0;
    const newScore = (oldScore * oldCount + overallRating) / (oldCount + 1);
    const newCount = oldCount + 1;
    farmer.ratingScore = newScore;
    farmer.ratingCount = newCount;
    await farmer.save();

    order.retailerRatings = {
      qualityRating: q,
      accuracyRating: a,
      packagingRating: p,
      submittedAt: new Date(),
    };
    await order.save();

    return res.status(200).json({ message: "Rating submitted", newScore, order });
  } catch (error) {
    return res.status(500).json({ message: "Failed to submit rating", error: error.message });
  }
};

const raiseDispute = async (req, res) => {
  try {
    const { note } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    if (String(order.retailerId) !== String(req.user.id)) {
      return res.status(403).json({ message: "Forbidden: this order is not assigned to this retailer" });
    }

    order.qualityDispute = {
      raised: true,
      note: note || "",
      raisedAt: new Date(),
    };
    await order.save();

    const shipment = await Shipment.findOne({ orderId: order._id }).lean();
    if (shipment) {
      await TraceLog.findOneAndUpdate(
        { shipmentId: shipment._id },
        {
          $push: {
            events: {
              actor: req.user.name,
              role: "retailer",
              action: "Quality dispute raised by retailer.",
              note: note || "",
              timestamp: new Date(),
            },
          },
        },
        { new: true }
      );
    }

    return res.status(200).json(order);
  } catch (error) {
    return res.status(500).json({ message: "Failed to raise dispute", error: error.message });
  }
};

module.exports = {
  placeOrder,
  getMyOrders,
  acceptOrder,
  rejectOrder,
  rateFarmer,
  raiseDispute,
};
