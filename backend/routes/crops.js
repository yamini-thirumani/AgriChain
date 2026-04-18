const express = require("express");
const path = require("path");
const multer = require("multer");
const verifyToken = require("../middleware/auth");
const requireRole = require("../middleware/role");
const {
  createCrop,
  getAvailableCrops,
  getMyCrops,
  updateMyCropStatus,
  getMandiPriceByType,
} = require("../controllers/cropController");

const router = express.Router();
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "..", "uploads"));
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});
const upload = multer({ storage });

router.post("/", verifyToken, requireRole("farmer"), upload.single("image"), createCrop);
router.get("/", verifyToken, requireRole("retailer"), getAvailableCrops);
router.get("/my", verifyToken, requireRole("farmer"), getMyCrops);
router.patch("/:id/status", verifyToken, requireRole("farmer"), updateMyCropStatus);
router.get("/:cropType", verifyToken, requireRole("farmer"), getMandiPriceByType);

module.exports = router;
