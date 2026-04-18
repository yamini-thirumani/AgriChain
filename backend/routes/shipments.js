const express = require("express");
const path = require("path");
const multer = require("multer");
const verifyToken = require("../middleware/auth");
const requireRole = require("../middleware/role");
const {
  getShipmentById,
  getMyShipments,
  getAvailableShipments,
  acceptShipment,
  addShipmentCheckpoint,
  confirmDelivery,
} = require("../controllers/shipmentController");

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "..", "uploads"));
  },
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname || "");
    cb(null, `checkpoint-${Date.now()}${extension}`);
  },
});

const upload = multer({ storage });

router.get("/available", verifyToken, requireRole("transporter"), getAvailableShipments);
router.get("/my", verifyToken, requireRole("transporter"), getMyShipments);
router.get("/:id", verifyToken, requireRole("retailer", "farmer", "transporter"), getShipmentById);
router.patch("/:id/accept", verifyToken, requireRole("transporter"), acceptShipment);
router.post(
  "/:id/checkpoint",
  verifyToken,
  requireRole("transporter"),
  upload.single("photo"),
  addShipmentCheckpoint
);
router.patch("/:id/confirm", verifyToken, requireRole("retailer"), confirmDelivery);

module.exports = router;
