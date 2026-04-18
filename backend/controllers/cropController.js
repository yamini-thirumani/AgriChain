const Crop = require("../models/Crop");
const freshnessScore = require("../utils/freshnessScore");

const createCrop = async (req, res) => {
  try {
    const { name, type, quantity, unit, pricePerUnit, harvestDate, description } = req.body;
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    if (!name || !type || !quantity || !unit || !pricePerUnit || !harvestDate) {
      return res.status(400).json({
        message: "name, type, quantity, unit, pricePerUnit and harvestDate are required",
      });
    }

    const crop = await Crop.create({
      farmerId: req.user.id,
      name,
      type,
      quantity,
      unit,
      pricePerUnit,
      harvestDate,
      description,
      imageUrl,
      freshnessScore: freshnessScore(harvestDate),
      status: "available",
    });

    return res.status(201).json(crop);
  } catch (error) {
    return res.status(500).json({ message: "Failed to create crop", error: error.message });
  }
};

const getAvailableCrops = async (req, res) => {
  try {
    const { type, maxPrice, minFreshness } = req.query;
    const query = { status: "available" };

    if (type) {
      query.type = type;
    }
    if (maxPrice) {
      query.pricePerUnit = { $lte: Number(maxPrice) };
    }

    const crops = await Crop.find(query)
      .populate("farmerId", "name location ratingScore ratingCount")
      .lean();

    let enriched = crops.map((crop) => {
      const currentFreshness = freshnessScore(crop.harvestDate);
      return {
        ...crop,
        freshnessScore: currentFreshness,
      };
    });

    if (minFreshness) {
      enriched = enriched.filter((crop) => crop.freshnessScore >= Number(minFreshness));
    }

    enriched.sort((a, b) => b.freshnessScore - a.freshnessScore);

    return res.status(200).json(enriched);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch crops", error: error.message });
  }
};

const getMyCrops = async (req, res) => {
  try {
    const crops = await Crop.find({ farmerId: req.user.id }).lean();
    return res.status(200).json(crops);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch farmer crops", error: error.message });
  }
};

const updateMyCropStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ["available", "ordered", "in_transit", "delivered"];

    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const crop = await Crop.findById(req.params.id);
    if (!crop) {
      return res.status(404).json({ message: "Crop not found" });
    }

    if (String(crop.farmerId) !== String(req.user.id)) {
      return res.status(403).json({ message: "Forbidden: crop does not belong to this farmer" });
    }

    crop.status = status;
    await crop.save();

    return res.status(200).json(crop);
  } catch (error) {
    return res.status(500).json({ message: "Failed to update crop status", error: error.message });
  }
};

const getMandiPriceByType = async (req, res) => {
  try {
    const { cropType } = req.params;
    const mandiData = {
      vegetable: 18,
      fruit: 45,
      grain: 22,
      spice: 120,
      other: 15,
    };

    if (!(cropType in mandiData)) {
      return res.status(400).json({ message: "Invalid crop type" });
    }

    return res.status(200).json({
      cropType,
      pricePerKg: mandiData[cropType],
      unit: "INR/kg",
      source: "AgriChain Market Data",
      date: new Date(),
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch mandi price", error: error.message });
  }
};

module.exports = {
  createCrop,
  getAvailableCrops,
  getMyCrops,
  updateMyCropStatus,
  getMandiPriceByType,
};
