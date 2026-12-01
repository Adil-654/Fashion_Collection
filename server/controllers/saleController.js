const mongoose = require("mongoose");

const Product = require("../models/Product");
const Sale = require("../models/Sale");
const InventoryTransaction = require("../models/InventoryTransaction");

// ==========================================
// GENERATE SALE NUMBER
// ==========================================

const generateSaleNumber = () => {
  return `SALE-${Date.now()}`;
};

// ==========================================
// CREATE SALE
// ==========================================

const createSale = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const {
      items,
      discount = 0,
      paymentMethod,
    } = req.body;

    // ----------------------------------------
    // BASIC VALIDATION
    // ----------------------------------------

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Cart is empty",
      });
    }

    if (!paymentMethod) {
      return res.status(400).json({
        success: false,
        message: "Payment method is required",
      });
    }

    session.startTransaction();

    const saleItems = [];

    let subtotal = 0;

    // ==========================================
    // VALIDATE EACH ITEM
    // ==========================================

    for (const item of items) {
      if (
        !item.productId ||
        !item.variantId ||
        !item.quantity
      ) {
        throw new Error("Invalid cart item");
      }

      // ----------------------------------------
      // EACH PHYSICAL UNIT = QUANTITY 1
      // ----------------------------------------

      if (Number(item.quantity) !== 1) {
        throw new Error(
          "Each selected unit can only be sold once"
        );
      }

      // ----------------------------------------
      // FIND PRODUCT
      // ----------------------------------------

      const product = await Product.findById(
        item.productId
      ).session(session);

      if (!product) {
        throw new Error("Product not found");
      }

      // ----------------------------------------
      // ACTIVE CHECK
      // ----------------------------------------

      if (!product.isActive) {
        throw new Error(
          `${product.name} is inactive`
        );
      }

      // ----------------------------------------
      // FIND EXACT VARIANT
      // ----------------------------------------

      const variant = product.variants.id(
        item.variantId
      );

      if (!variant) {
        throw new Error(
          "Selected product unit was not found"
        );
      }

      // ----------------------------------------
      // CHECK VARIANT STATUS
      // ----------------------------------------

      if (variant.status !== "AVAILABLE") {
        throw new Error(
          `${variant.color} / ${variant.size} is already sold`
        );
      }

      // ----------------------------------------
      // CHECK PRODUCT STOCK
      // ----------------------------------------

      if (product.quantity <= 0) {
        throw new Error(
          `${product.name} is out of stock`
        );
      }

      // ----------------------------------------
      // CALCULATE
      // ----------------------------------------

      const quantity = 1;

      const itemSubtotal =
        Number(product.sellingPrice) *
        quantity;

      const itemProfit =
        Number(product.sellingPrice) -
        Number(product.purchasePrice);

      subtotal += itemSubtotal;

      // ----------------------------------------
      // CREATE SALE ITEM
      // ----------------------------------------

      saleItems.push({
        product: product._id,

        variantId: variant._id,

        color: variant.color,

        size: variant.size,

        name: product.name,

        sku: product.sku,

        quantity,

        purchasePrice:
          Number(product.purchasePrice),

        sellingPrice:
          Number(product.sellingPrice),

        discount: 0,

        profit: itemProfit,
      });
    }

    // ==========================================
    // DISCOUNT
    // ==========================================

    const discountAmount =
      Number(discount) || 0;

    if (discountAmount < 0) {
      throw new Error(
        "Discount cannot be negative"
      );
    }

    if (discountAmount > subtotal) {
      throw new Error(
        "Discount cannot exceed subtotal"
      );
    }

    // ==========================================
    // DISTRIBUTE DISCOUNT
    // ==========================================

    let remainingDiscount =
      discountAmount;

    saleItems.forEach((item, index) => {
      const itemSubtotal =
        Number(item.sellingPrice) *
        Number(item.quantity);

      let itemDiscount = 0;

      if (subtotal > 0) {
        if (
          index ===
          saleItems.length - 1
        ) {
          itemDiscount =
            remainingDiscount;
        } else {
          itemDiscount =
            (itemSubtotal /
              subtotal) *
            discountAmount;

          itemDiscount =
            Math.round(
              itemDiscount * 100
            ) / 100;

          remainingDiscount -=
            itemDiscount;
        }
      }

      item.discount =
        itemDiscount;

      item.profit =
        itemSubtotal -
        itemDiscount -
        Number(item.purchasePrice) *
          Number(item.quantity);
    });

    // ==========================================
    // TOTAL
    // ==========================================

    const totalAmount =
      subtotal -
      discountAmount;

    const totalProfit =
      saleItems.reduce(
        (sum, item) =>
          sum +
          Number(item.profit),
        0
      );

    // ==========================================
    // CREATE SALE
    // ==========================================

    const [sale] =
      await Sale.create(
        [
          {
            saleNumber:
              generateSaleNumber(),

            items: saleItems,

            subtotal,

            discount:
              discountAmount,

            totalAmount,

            totalProfit,

            paymentMethod,
          },
        ],
        {
          session,
        }
      );

    // ==========================================
    // MARK EXACT VARIANTS AS SOLD
    // ==========================================

    for (const item of saleItems) {
      const product =
        await Product.findById(
          item.product
        ).session(session);

      if (!product) {
        throw new Error(
          "Product not found while updating stock"
        );
      }

      const variant =
        product.variants.id(
          item.variantId
        );

      if (!variant) {
        throw new Error(
          "Selected unit no longer exists"
        );
      }

      // ----------------------------------------
      // DOUBLE CHECK STATUS
      // ----------------------------------------

      if (variant.status !== "AVAILABLE") {
        throw new Error(
          `${variant.color} / ${variant.size} is already sold`
        );
      }

      // ----------------------------------------
      // STOCK
      // ----------------------------------------

      const previousStock =
        product.quantity;

      if (previousStock <= 0) {
        throw new Error(
          `${product.name} has no available stock`
        );
      }

      // ----------------------------------------
      // MARK UNIT SOLD
      // ----------------------------------------

      variant.status = "SOLD";

      // ----------------------------------------
      // DECREASE PRODUCT STOCK
      // ----------------------------------------

      product.quantity =
        product.quantity - 1;

      if (product.quantity < 0) {
        throw new Error(
          "Stock cannot become negative"
        );
      }

      await product.save({
        session,
      });

      // ========================================
      // INVENTORY TRANSACTION
      // ========================================

      await InventoryTransaction.create(
        [
          {
            product:
              product._id,

            type: "SALE",

            quantity: -1,

            previousStock,

            newStock:
              product.quantity,

            unitPurchasePrice:
              product.purchasePrice,

            totalPurchaseCost:
              product.purchasePrice,

            referenceId:
              sale._id,

            note:
              `Sale ${sale.saleNumber} - ${variant.color} / ${variant.size}`,
          },
        ],
        {
          session,
        }
      );
    }

    // ==========================================
    // COMMIT
    // ==========================================

    await session.commitTransaction();

    return res.status(201).json({
      success: true,
      message:
        "Sale completed successfully",
      sale,
    });
  } catch (error) {
    await session.abortTransaction();

    console.error(
      "CREATE SALE ERROR:",
      error
    );

    return res.status(400).json({
      success: false,
      message:
        error.message ||
        "Failed to complete sale",
    });
  } finally {
    session.endSession();
  }
};

// ==========================================
// GET ALL SALES
// ==========================================

const getSales = async (req, res) => {
  try {
    const sales =
      await Sale.find()
        .populate("items.product")
        .sort({
          createdAt: -1,
        });

    return res.status(200).json({
      success: true,
      sales,
    });
  } catch (error) {
    console.error(
      "GET SALES ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Failed to fetch sales",
      error: error.message,
    });
  }
};

// ==========================================
// GET SALE BY ID
// ==========================================

const getSaleById = async (
  req,
  res
) => {
  try {
    const sale =
      await Sale.findById(
        req.params.id
      ).populate(
        "items.product"
      );

    if (!sale) {
      return res.status(404).json({
        success: false,
        message:
          "Sale not found",
      });
    }

    return res.status(200).json({
      success: true,
      sale,
    });
  } catch (error) {
    console.error(
      "GET SALE BY ID ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Failed to fetch sale",
      error: error.message,
    });
  }
};

module.exports = {
  createSale,
  getSales,
  getSaleById,
};