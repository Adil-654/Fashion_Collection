const Product = require("../models/Product");

const scanProduct = async (req, res) => {
  try {
    const { qrData } = req.body;

    // ==========================================
    // VALIDATE QR DATA
    // ==========================================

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

    // ==========================================
    // GET PRODUCT ID
    // ==========================================

    const productId = qrData
      .replace("PRODUCT:", "")
      .trim();

    const product =
      await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    // ==========================================
    // ACTIVE CHECK
    // ==========================================

    if (!product.isActive) {
      return res.status(400).json({
        success: false,
        message: "This product is inactive",
      });
    }

    // ==========================================
    // ONLY AVAILABLE VARIANTS
    // ==========================================

    const availableVariants =
      product.variants.filter(
        (variant) =>
          variant.status === "AVAILABLE"
      );

    // ==========================================
    // OUT OF STOCK
    // ==========================================

    if (
      availableVariants.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "All units of this product are already sold",
      });
    }

    // ==========================================
    // CHECK CATEGORY
    // ==========================================

    const isSaree =
      product.category
        .trim()
        .toLowerCase() === "saree";

    // ==========================================
    // UNIQUE AVAILABLE COLORS
    // ==========================================

    const availableColors = [
      ...new Set(
        availableVariants.map(
          (variant) =>
            variant.color
        )
      ),
    ];

    // ==========================================
    // RESPONSE
    // ==========================================

    return res.status(200).json({
      success: true,

      product: {
        _id: product._id,
        name: product.name,
        sku: product.sku,
        category: product.category,

        // Frontend can use this to decide
        // whether size selection is required.
        isSaree,

        sellingPrice:
          product.sellingPrice,

        purchasePrice:
          product.purchasePrice,

        quantity:
          product.quantity,

        image:
          product.image,
      },

      availableVariants,

      availableColors,
    });
  } catch (error) {
    console.error(
      "SCAN PRODUCT ERROR:",
      error
    );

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