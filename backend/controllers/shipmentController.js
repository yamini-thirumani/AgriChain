const mongoose = require("mongoose");
const Shipment = require("../models/Shipment");
const Order = require("../models/Order");
const Crop = require("../models/Crop");
const TraceLog = require("../models/TraceLog");
const freshnessScore = require("../utils/freshnessScore");

const getShipmentById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid shipment id" });
    }

    const shipment = await Shipment.findById(id)
      .populate({
        path: "orderId",
        populate: [
          {
            path: "cropId",
            select: "name type harvestDate imageUrl pricePerUnit unit description",
          },
          { path: "farmerId", select: "name location" },
          { path: "retailerId", select: "name location" },
        ],
      })
      .populate("transporterId", "name vehicleDetails")
      .lean();

    if (!shipment) {
      return res.status(404).json({ message: "Shipment not found" });
    }

    const uid = String(req.user.id);
    const order = shipment.orderId;
    if (!order) {
      return res.status(404).json({ message: "Order not found for shipment" });
    }
    const farmerId = order.farmerId?._id ? String(order.farmerId._id) : String(order.farmerId);
    const retailerId = order.retailerId?._id ? String(order.retailerId._id) : String(order.retailerId);

    if (req.user.role === "retailer" && retailerId !== uid) {
      return res.status(403).json({ message: "Forbidden: this shipment is not yours" });
    }
    if (req.user.role === "farmer" && farmerId !== uid) {
      return res.status(403).json({ message: "Forbidden: this shipment is not yours" });
    }
    if (req.user.role === "transporter") {
      const transporterId = shipment.transporterId?._id
        ? String(shipment.transporterId._id)
        : String(shipment.transporterId || "");
      if (!transporterId || transporterId !== uid) {
        return res.status(403).json({ message: "Forbidden: this shipment is not assigned to you" });
      }
    }

    const harvestDate = order.cropId?.harvestDate;
    const cropFreshness = harvestDate ? freshnessScore(harvestDate) : 0;

    return res.status(200).json({ ...shipment, cropFreshness });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch shipment", error: error.message });
  }
};

const getMyShipments = async (req, res) => {
  try {
    const shipments = await Shipment.find({ transporterId: req.user.id })
      .populate({
        path: "orderId",
        select: "quantity totalPrice cropId farmerId retailerId",
        populate: [
          { path: "cropId", select: "name type unit" },
          { path: "farmerId", select: "name location" },
          { path: "retailerId", select: "name location" },
        ],
      })
      .sort({ updatedAt: -1 })
      .lean();

    return res.status(200).json(shipments);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch your shipments", error: error.message });
  }
};

const getAvailableShipments = async (req, res) => {
  try {
    const shipments = await Shipment.find({ currentStatus: "pending" })
      .populate({
        path: "orderId",
        select: "quantity totalPrice cropId farmerId retailerId",
        populate: [
          { path: "cropId", select: "name type" },
          { path: "farmerId", select: "name location" },
          { path: "retailerId", select: "name location" },
        ],
      })
      .lean();

    return res.status(200).json(shipments);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch available shipments", error: error.message });
  }
};

const acceptShipment = async (req, res) => {
  try {
    const shipment = await Shipment.findById(req.params.id).populate("orderId", "cropId farmerId retailerId");
    if (!shipment) {
      return res.status(404).json({ message: "Shipment not found" });
    }
    if (shipment.currentStatus !== "pending") {
      return res.status(400).json({ message: "Only pending shipments can be accepted" });
    }

    shipment.transporterId = req.user.id;
    shipment.currentStatus = "assigned";
    await shipment.save();

    await Order.findByIdAndUpdate(shipment.orderId._id, { status: "in_transit" });
    await Crop.findByIdAndUpdate(shipment.orderId.cropId, { status: "in_transit" });

    await TraceLog.findOneAndUpdate(
      { shipmentId: shipment._id },
      {
        $push: {
          events: {
            actor: req.user.name,
            role: "transporter",
            action: "Delivery accepted by transporter.",
            timestamp: new Date(),
          },
        },
      },
      { new: true }
    );

    const io = req.app.get("io");
    if (io) {
      const payload = { shipmentId: shipment._id, transporterName: req.user.name };
      io.to(String(shipment.orderId.farmerId)).emit("delivery:assigned", payload);
      io.to(String(shipment.orderId.retailerId)).emit("delivery:assigned", payload);
    }

    return res.status(200).json(shipment);
  } catch (error) {
    return res.status(500).json({ message: "Failed to accept shipment", error: error.message });
  }
};

const addShipmentCheckpoint = async (req, res) => {
  try {
    const { status, note } = req.body;
    const allowedStatuses = ["picked_up", "in_transit", "delivered"];
    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid checkpoint status" });
    }

    const shipment = await Shipment.findById(req.params.id).populate("orderId", "cropId farmerId retailerId");
    if (!shipment) {
      return res.status(404).json({ message: "Shipment not found" });
    }
    if (String(shipment.transporterId) !== String(req.user.id)) {
      return res.status(403).json({ message: "Forbidden: this shipment is not assigned to this transporter" });
    }

    const photoUrl = req.file ? `/uploads/${req.file.filename}` : undefined;
    const checkpoint = {
      status,
      note: note || "",
      photoUrl,
      timestamp: new Date(),
    };
    shipment.checkpoints.push(checkpoint);
    shipment.currentStatus = status;
    await shipment.save();

    if (status === "delivered") {
      await Order.findByIdAndUpdate(shipment.orderId._id, { status: "delivered" });
      await Crop.findByIdAndUpdate(shipment.orderId.cropId, { status: "delivered" });
    }

    await TraceLog.findOneAndUpdate(
      { shipmentId: shipment._id },
      {
        $push: {
          events: {
            actor: req.user.name,
            role: "transporter",
            action: `Checkpoint: ${status}`,
            note: note || "",
            photoUrl,
            timestamp: new Date(),
          },
        },
      },
      { new: true }
    );

    const io = req.app.get("io");
    if (io) {
      const payload = {
        shipmentId: shipment._id,
        status,
        note: note || "",
        timestamp: checkpoint.timestamp,
      };
      io.to(String(shipment.orderId.retailerId)).emit("delivery:update", payload);
      io.to(String(shipment.orderId.farmerId)).emit("delivery:update", payload);
      if (shipment.transporterId) {
        io.to(String(shipment.transporterId)).emit("delivery:update", payload);
      }
      if (status === "delivered") {
        io.to(String(shipment.orderId.retailerId)).emit("delivery:done", payload);
        io.to(String(shipment.orderId.farmerId)).emit("delivery:done", payload);
        if (shipment.transporterId) {
          io.to(String(shipment.transporterId)).emit("delivery:done", payload);
        }
      }
    }

    return res.status(200).json(shipment);
  } catch (error) {
    return res.status(500).json({ message: "Failed to add shipment checkpoint", error: error.message });
  }
};

const confirmDelivery = async (req, res) => {
  try {
    const shipment = await Shipment.findById(req.params.id).populate({
      path: "orderId",
      select: "retailerId",
    });
    if (!shipment) {
      return res.status(404).json({ message: "Shipment not found" });
    }
    if (!shipment.orderId || String(shipment.orderId.retailerId) !== String(req.user.id)) {
      return res.status(403).json({ message: "Forbidden: this shipment is not assigned to this retailer" });
    }

    await TraceLog.findOneAndUpdate(
      { shipmentId: shipment._id },
      {
        $push: {
          events: {
            actor: req.user.name,
            role: "retailer",
            action: "Delivery confirmed by retailer.",
            timestamp: new Date(),
          },
        },
      },
      { new: true }
    );

    return res.status(200).json({ message: "Delivery confirmed" });
  } catch (error) {
    return res.status(500).json({ message: "Failed to confirm delivery", error: error.message });
  }
};

module.exports = {
  getShipmentById,
  getMyShipments,
  getAvailableShipments,
  acceptShipment,
  addShipmentCheckpoint,
  confirmDelivery,
};
