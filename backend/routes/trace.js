const express = require("express");
const { getTraceByQrId } = require("../controllers/traceController");

const router = express.Router();

router.get("/:qrId", getTraceByQrId);

module.exports = router;
