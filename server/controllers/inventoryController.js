const mongoose = require("mongoose");

const Product = require("../models/Product");
const InventoryTransaction = require("../models/InventoryTransaction");


// ==========================================
// GET CURRENT INVENTORY
// ==========================================

const getInventory = async (req, res) => {
  try {
    const products = await Product.find({
      isActive: true,
    })
      .populate("supplier", "name phone")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch inventory",
      error: error.message,
    });
  }
};


// ==========================================
// STOCK IN
// ==========================================

const stockIn = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const {
      productId,
      quantity,
      purchasePrice,
      note = "",
    } = req.body;

    // Validation
    if (!productId) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required",
      });
    }

    const stockQuantity = Number(quantity);

    if (
      !Number.isInteger(stockQuantity) ||
      stockQuantity <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a positive whole number",
      });
    }

    if (
      purchasePrice !== undefined &&
      purchasePrice !== null &&
      Number(purchasePrice) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Purchase price cannot be negative",
      });
    }

    session.startTransaction();

    // Find product
    const product = await Product.findById(productId).session(
      session
    );

    if (!product) {
      throw new Error("Product not found");
    }

    if (!product.isActive) {
      throw new Error("Cannot add stock to an inactive product");
    }

    const previousStock = product.quantity;

    // Optional purchase price update
    if (
      purchasePrice !== undefined &&
      purchasePrice !== null
    ) {
      product.purchasePrice = Number(purchasePrice);
    }

    // Increase stock
    product.quantity += stockQuantity;

    await product.save({
      session,
    });

    const unitPurchasePrice =
      purchasePrice !== undefined &&
      purchasePrice !== null
        ? Number(purchasePrice)
        : Number(product.purchasePrice);

    const totalPurchaseCost =
      unitPurchasePrice * stockQuantity;

    // Create inventory transaction
    const [transaction] =
      await InventoryTransaction.create(
        [
          {
            product: product._id,
            type: "STOCK_IN",
            quantity: stockQuantity,
            previousStock,
            newStock: product.quantity,
            unitPurchasePrice,
            totalPurchaseCost,
            note:
              note ||
              `Stock added for ${product.name}`,
          },
        ],
        {
          session,
        }
      );

    await session.commitTransaction();

    return res.status(201).json({
      success: true,
      message: "Stock added successfully",
      product,
      transaction,
    });
  } catch (error) {
    await session.abortTransaction();

    return res.status(400).json({
      success: false,
      message:
        error.message || "Failed to add stock",
    });
  } finally {
    session.endSession();
  }
};


// ==========================================
// GET INVENTORY TRANSACTIONS
// ==========================================

const getInventoryTransactions = async (
  req,
  res
) => {
  try {
    const transactions =
      await InventoryTransaction.find()
        .populate("product", "name sku")
        .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: transactions.length,
      transactions,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message:
        "Failed to fetch inventory transactions",
      error: error.message,
    });
  }
};


module.exports = {
  getInventory,
  stockIn,
  getInventoryTransactions,
};