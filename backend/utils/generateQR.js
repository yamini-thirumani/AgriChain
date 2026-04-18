const path = require("path");
const QRCode = require("qrcode");

const generateQR = async (shipmentId) => {
  const qrId = String(shipmentId);
  const fileName = `${qrId}.png`;
  const outputPath = path.join(__dirname, "..", "uploads", fileName);
  const traceUrl = `https://agrichain.app/trace/${qrId}`;

  await QRCode.toFile(outputPath, traceUrl);

  return {
    qrCodeUrl: `/uploads/${fileName}`,
    qrId,
  };
};

module.exports = generateQR;
