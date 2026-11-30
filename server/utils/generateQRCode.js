const QRCode = require("qrcode");

const generateQRCode = async (data) => {
  try {
    const qrCode = await QRCode.toDataURL(data, {
      errorCorrectionLevel: "H",
      width: 300,
      margin: 2,
    });

    return qrCode;
  } catch (error) {
    throw new Error("Failed to generate QR code");
  }
};

module.exports = generateQRCode;