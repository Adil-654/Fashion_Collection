const Product = require("../models/Product");

const scanProduct = async (req, res) => {
  try {
    const { qrData } = req.body;

    if (!qrData) {
      return res.status(400).json({
        success: false,
        message: "QR data is required",
      });
    }

    if (!qrData.startsWith("PRODUCT:")) {
      return res.status(400).json({
        success: false,
        message: "Invalid product QR code",
      });
    }

    const productId = qrData.replace("PRODUCT:", "");

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (!product.isActive) {
      return res.status(400).json({
        success: false,
        message: "This product is inactive",
      });
    }

    return res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to scan product",
      error: error.message,
    });
  }
};

module.exports = {
  scanProduct,
};