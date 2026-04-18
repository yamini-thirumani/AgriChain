const Shipment = require("../models/Shipment");
const TraceLog = require("../models/TraceLog");
const Order = require("../models/Order");
const freshnessScore = require("../utils/freshnessScore");

const getTraceByQrId = async (req, res) => {
  try {
    const shipment = await Shipment.findOne({ qrId: req.params.qrId })
      .populate({
        path: "orderId",
        populate: [
          {
            path: "cropId",
            select: "name type harvestDate description imageUrl pricePerUnit",
          },
          {
            path: "farmerId",
            select: "name location ratingScore ratingCount",
          },
          {
            path: "retailerId",
            select: "name location",
          },
        ],
      })
      .populate("transporterId", "name")
      .lean();

    if (!shipment) {
      return res.status(404).json({ message: "Invalid QR code" });
    }

    const traceLog = await TraceLog.findOne({ shipmentId: shipment._id }).lean();
    const crop = shipment.orderId?.cropId || null;
    const farmer = shipment.orderId?.farmerId || null;
    const retailer = shipment.orderId?.retailerId || null;
    const transporter = shipment.transporterId || null;
    const freshness = crop?.harvestDate ? freshnessScore(crop.harvestDate) : 0;

    let farmerOrdersFulfilled = 0;
    if (farmer?._id) {
      farmerOrdersFulfilled = await Order.countDocuments({
        farmerId: farmer._id,
        status: "delivered",
      });
    }

    return res.status(200).json({
      shipment,
      traceLog,
      crop,
      farmer,
      retailer,
      transporter,
      freshnessScore: freshness,
      farmerOrdersFulfilled,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch trace data", error: error.message });
  }
};

module.exports = {
  getTraceByQrId,
};
