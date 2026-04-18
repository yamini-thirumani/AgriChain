const express = require("express");
const verifyToken = require("../middleware/auth");
const requireRole = require("../middleware/role");
const {
  placeOrder,
  getMyOrders,
  acceptOrder,
  rejectOrder,
  rateFarmer,
  raiseDispute,
} = require("../controllers/orderController");

const router = express.Router();

router.post("/", verifyToken, requireRole("retailer"), placeOrder);
router.get("/my", verifyToken, requireRole("farmer", "retailer"), getMyOrders);
router.patch("/:id/accept", verifyToken, requireRole("farmer"), acceptOrder);
router.patch("/:id/reject", verifyToken, requireRole("farmer"), rejectOrder);
router.post("/:id/rate", verifyToken, requireRole("retailer"), rateFarmer);
router.post("/:id/dispute", verifyToken, requireRole("retailer"), raiseDispute);

module.exports = router;
