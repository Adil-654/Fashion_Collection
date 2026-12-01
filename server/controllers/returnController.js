const mongoose = require("mongoose");

const Sale = require("../models/Sale");
const Product = require("../models/Product");
const Return = require("../models/Return");
const InventoryTransaction = require("../models/InventoryTransaction");

// ==========================================
// GENERATE RETURN NUMBER
// ==========================================

const generateReturnNumber = () => {
  return `RET-${Date.now()}`;
};

// ==========================================
// CREATE RETURN
// ==========================================

const createReturn = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const {
      saleId,
      items,
      reason = "",
    } = req.body;

    // ========================================
    // BASIC VALIDATION
    // ========================================

    if (!saleId) {
      return res.status(400).json({
        success: false,
        message: "Sale ID is required",
      });
    }

    if (
      !items ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Return items are required",
      });
    }

    // ========================================
    // START TRANSACTION
    // ========================================

    session.startTransaction();

    // ========================================
    // FIND SALE
    // ========================================

    const sale =
      await Sale.findById(saleId).session(
        session
      );

    if (!sale) {
      throw new Error("Sale not found");
    }

    if (sale.status === "RETURNED") {
      throw new Error(
        "This sale has already been fully returned"
      );
    }

    // ========================================
    // PREVENT DUPLICATE SALE ITEM
    // IN SAME RETURN REQUEST
    // ========================================

    const processedSaleItems =
      new Set();

    const returnItems = [];

    const inventoryUpdates = [];

    let totalRefund = 0;
    let totalProfitReversed = 0;

    // ========================================
    // PROCESS EACH RETURN ITEM
    // ========================================

    for (const requestedItem of items) {
      // --------------------------------------
      // VALIDATE ITEM ID
      // --------------------------------------

      if (!requestedItem.itemId) {
        throw new Error(
          "Return item ID is required"
        );
      }

      // --------------------------------------
      // PREVENT DUPLICATE ITEM
      // --------------------------------------

      const itemId =
        String(
          requestedItem.itemId
        );

      if (
        processedSaleItems.has(
          itemId
        )
      ) {
        throw new Error(
          "The same sale item cannot be returned twice in one request"
        );
      }

      processedSaleItems.add(
        itemId
      );

      // --------------------------------------
      // FIND SALE ITEM
      // --------------------------------------

      const saleItem =
        sale.items.id(
          requestedItem.itemId
        );

      if (!saleItem) {
        throw new Error(
          "Sale item not found"
        );
      }

      // --------------------------------------
      // RETURN QUANTITY
      // --------------------------------------

      const returnQuantity =
        Number(
          requestedItem.quantity
        );

      if (
        !returnQuantity ||
        returnQuantity < 1
      ) {
        throw new Error(
          "Invalid return quantity"
        );
      }

      // ======================================
      // IMPORTANT
      // EACH SALE ITEM REPRESENTS
      // ONE PHYSICAL UNIT
      // ======================================

      if (
        Number(saleItem.quantity) !== 1
      ) {
        throw new Error(
          `${saleItem.name} has invalid physical unit quantity`
        );
      }

      if (returnQuantity !== 1) {
        throw new Error(
          `${saleItem.name} can only be returned as 1 physical unit`
        );
      }

      // --------------------------------------
      // CHECK ALREADY RETURNED
      // --------------------------------------

      const alreadyReturned =
        Number(
          saleItem.returnedQuantity ||
            0
        );

      const availableToReturn =
        Number(
          saleItem.quantity
        ) -
        alreadyReturned;

      if (
        returnQuantity >
        availableToReturn
      ) {
        throw new Error(
          `Only ${availableToReturn} item(s) can be returned for ${saleItem.name}`
        );
      }

      // ======================================
      // FIND PRODUCT
      // ======================================

      const product =
        await Product.findById(
          saleItem.product
        ).session(session);

      if (!product) {
        throw new Error(
          `Product ${saleItem.name} no longer exists`
        );
      }

      // ======================================
      // FIND EXACT VARIANT
      // ======================================

      const variant =
        product.variants.id(
          saleItem.variantId
        );

      if (!variant) {
        throw new Error(
          `Returned unit for ${saleItem.name} was not found`
        );
      }

      // ======================================
      // VARIANT MUST CURRENTLY BE SOLD
      // ======================================

      if (
        variant.status !== "SOLD"
      ) {
        throw new Error(
          `${saleItem.name} - ${variant.color}${
            variant.size
              ? ` / ${variant.size}`
              : ""
          } is not currently marked as SOLD`
        );
      }

      // ======================================
      // CALCULATE REFUND
      // ======================================

      const refundAmount =
        Number(
          saleItem.sellingPrice
        ) *
        returnQuantity;

      // ======================================
      // CALCULATE PROFIT REVERSAL
      // ======================================

      const profitReversed =
        (
          Number(
            saleItem.sellingPrice
          ) -
          Number(
            saleItem.purchasePrice
          )
        ) *
        returnQuantity;

      totalRefund +=
        refundAmount;

      totalProfitReversed +=
        profitReversed;

      // ======================================
      // SAVE RETURN ITEM
      // ======================================

      returnItems.push({
        product:
          saleItem.product,

        variantId:
          saleItem.variantId,

        name:
          saleItem.name,

        sku:
          saleItem.sku,

        quantity:
          returnQuantity,

        sellingPrice:
          Number(
            saleItem.sellingPrice
          ),

        purchasePrice:
          Number(
            saleItem.purchasePrice
          ),

        refundAmount,

        profitReversed,
      });

      // ======================================
      // UPDATE SALE RETURNED QUANTITY
      // ======================================

      saleItem.returnedQuantity =
        alreadyReturned +
        returnQuantity;

      // ======================================
      // IMPORTANT:
      // RETURN PHYSICAL UNIT
      // SOLD -> AVAILABLE
      // ======================================

      variant.status =
        "AVAILABLE";

      // ======================================
      // RESTORE PRODUCT STOCK
      // ======================================

      const previousStock =
        Number(
          product.quantity
        );

      product.quantity =
        previousStock +
        returnQuantity;

      // ======================================
      // SAVE PRODUCT
      // ======================================

      await product.save({
        session,
      });

      // ======================================
      // STORE INVENTORY UPDATE
      // ======================================

      inventoryUpdates.push({
        productId:
          product._id,

        quantity:
          returnQuantity,

        previousStock,

        newStock:
          product.quantity,

        purchasePrice:
          Number(
            product.purchasePrice
          ),

        color:
          variant.color,

        size:
          variant.size || null,
      });
    }

    // ========================================
    // CREATE RETURN RECORD
    // ========================================

    const [returnRecord] =
      await Return.create(
        [
          {
            returnNumber:
              generateReturnNumber(),

            sale:
              sale._id,

            items:
              returnItems,

            totalRefund,

            totalProfitReversed,

            reason:
              String(reason || "").trim(),
          },
        ],
        {
          session,
        }
      );

    // ========================================
    // CREATE INVENTORY TRANSACTIONS
    // ========================================

    for (
      const update of inventoryUpdates
    ) {
      await InventoryTransaction.create(
        [
          {
            product:
              update.productId,

            type:
              "RETURN",

            quantity:
              update.quantity,

            previousStock:
              update.previousStock,

            newStock:
              update.newStock,

            unitPurchasePrice:
              update.purchasePrice,

            totalPurchaseCost:
              update.purchasePrice *
              update.quantity,

            referenceId:
              returnRecord._id,

            note:
              `Return ${returnRecord.returnNumber} - ${update.color}${
                update.size
                  ? ` / ${update.size}`
                  : ""
              }`,
          },
        ],
        {
          session,
        }
      );
    }

    // ========================================
    // CHECK FULL RETURN
    // ========================================

    const allItemsReturned =
      sale.items.every(
        (item) =>
          Number(
            item.returnedQuantity ||
              0
          ) >=
          Number(
            item.quantity
          )
      );

    // ========================================
    // UPDATE SALE STATUS
    // ========================================

    sale.status =
      allItemsReturned
        ? "RETURNED"
        : "PARTIAL_RETURN";

    // ========================================
    // SAVE SALE
    // ========================================

    await sale.save({
      session,
    });

    // ========================================
    // COMMIT TRANSACTION
    // ========================================

    await session.commitTransaction();

    // ========================================
    // SUCCESS
    // ========================================

    return res.status(201).json({
      success: true,

      message:
        "Return completed successfully",

      return:
        returnRecord,
    });
  } catch (error) {
    // ========================================
    // ROLLBACK EVERYTHING
    // ========================================

    await session.abortTransaction();

    console.error(
      "CREATE RETURN ERROR:",
      error
    );

    return res.status(400).json({
      success: false,

      message:
        error.message ||
        "Failed to process return",
    });
  } finally {
    await session.endSession();
  }
};

// ==========================================
// GET ALL RETURNS
// ==========================================

const getReturns = async (
  req,
  res
) => {
  try {
    const returns =
      await Return.find()
        .populate(
          "sale",
          "saleNumber createdAt"
        )
        .populate(
          "items.product",
          "name sku"
        )
        .sort({
          createdAt: -1,
        });

    return res.status(200).json({
      success: true,
      returns,
    });
  } catch (error) {
    console.error(
      "GET RETURNS ERROR:",
      error
    );

    return res.status(500).json({
      success: false,

      message:
        "Failed to fetch returns",

      error:
        error.message,
    });
  }
};

// ==========================================
// GET RETURN BY ID
// ==========================================

const getReturnById = async (
  req,
  res
) => {
  try {
    const returnRecord =
      await Return.findById(
        req.params.id
      )
        .populate(
          "sale",
          "saleNumber createdAt"
        )
        .populate(
          "items.product",
          "name sku"
        );

    if (!returnRecord) {
      return res.status(404).json({
        success: false,
        message:
          "Return not found",
      });
    }

    return res.status(200).json({
      success: true,

      return:
        returnRecord,
    });
  } catch (error) {
    console.error(
      "GET RETURN BY ID ERROR:",
      error
    );

    return res.status(500).json({
      success: false,

      message:
        "Failed to fetch return",

      error:
        error.message,
    });
  }
};

module.exports = {
  createReturn,
  getReturns,
  getReturnById,
};