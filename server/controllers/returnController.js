const mongoose = require("mongoose");

const Sale = require("../models/Sale");
const Product = require("../models/Product");
const Return = require("../models/Return");
const InventoryTransaction = require("../models/InventoryTransaction");

const generateReturnNumber = () => {
  return `RET-${Date.now()}`;
};

const createReturn = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const {
      saleId,
      items,
      reason = "",
    } = req.body;

    if (!saleId) {
      return res.status(400).json({
        success: false,
        message: "Sale ID is required",
      });
    }

    if (!items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Return items are required",
      });
    }

    session.startTransaction();

    const sale = await Sale.findById(saleId).session(session);

    if (!sale) {
      throw new Error("Sale not found");
    }

    if (sale.status === "RETURNED") {
      throw new Error("This sale has already been fully returned");
    }

    const returnItems = [];

    let totalRefund = 0;
    let totalProfitReversed = 0;

    for (const requestedItem of items) {
      const saleItem = sale.items.id
        ? sale.items.id(requestedItem.itemId)
        : null;

      if (!saleItem) {
        throw new Error("Sale item not found");
      }

      const returnQuantity = Number(requestedItem.quantity);

      if (!returnQuantity || returnQuantity < 1) {
        throw new Error("Invalid return quantity");
      }

      const alreadyReturned =
        Number(saleItem.returnedQuantity || 0);

      const availableToReturn =
        Number(saleItem.quantity) - alreadyReturned;

      if (returnQuantity > availableToReturn) {
        throw new Error(
          `Only ${availableToReturn} item(s) can be returned for ${saleItem.name}`
        );
      }

      const refundAmount =
        Number(saleItem.sellingPrice) *
        returnQuantity;

      const profitReversed =
        (Number(saleItem.sellingPrice) -
          Number(saleItem.purchasePrice)) *
        returnQuantity;

      totalRefund += refundAmount;
      totalProfitReversed += profitReversed;

      returnItems.push({
        product: saleItem.product,
        name: saleItem.name,
        sku: saleItem.sku,
        quantity: returnQuantity,
        sellingPrice: saleItem.sellingPrice,
        purchasePrice: saleItem.purchasePrice,
        refundAmount,
        profitReversed,
      });

      saleItem.returnedQuantity =
        alreadyReturned + returnQuantity;
    }

    const [returnRecord] = await Return.create(
      [
        {
          returnNumber: generateReturnNumber(),
          sale: sale._id,
          items: returnItems,
          totalRefund,
          totalProfitReversed,
          reason,
        },
      ],
      {
        session,
      }
    );

    for (const item of returnItems) {
      const product = await Product.findById(
        item.product
      ).session(session);

      if (!product) {
        throw new Error(
          `Product ${item.name} no longer exists`
        );
      }

      const previousStock = product.quantity;

      product.quantity += item.quantity;

      await product.save({ session });

      await InventoryTransaction.create(
        [
          {
            product: product._id,
            type: "RETURN",
            quantity: item.quantity,
            previousStock,
            newStock: product.quantity,
            referenceId: returnRecord._id,
            note: `Return ${returnRecord.returnNumber}`,
          },
        ],
        {
          session,
        }
      );
    }

    const allItemsReturned = sale.items.every(
      (item) =>
        Number(item.returnedQuantity || 0) >=
        Number(item.quantity)
    );

    sale.status = allItemsReturned
      ? "RETURNED"
      : "PARTIAL_RETURN";

    await sale.save({ session });

    await session.commitTransaction();

    return res.status(201).json({
      success: true,
      message: "Return completed successfully",
      return: returnRecord,
    });
  } catch (error) {
    await session.abortTransaction();

    return res.status(400).json({
      success: false,
      message:
        error.message || "Failed to process return",
    });
  } finally {
    session.endSession();
  }
};

const getReturns = async (req, res) => {
  try {
    const returns = await Return.find()
      .populate("sale", "saleNumber createdAt")
      .populate("items.product", "name sku")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      returns,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch returns",
      error: error.message,
    });
  }
};

const getReturnById = async (req, res) => {
  try {
    const returnRecord = await Return.findById(
      req.params.id
    )
      .populate("sale", "saleNumber createdAt")
      .populate("items.product", "name sku");

    if (!returnRecord) {
      return res.status(404).json({
        success: false,
        message: "Return not found",
      });
    }

    res.status(200).json({
      success: true,
      return: returnRecord,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch return",
      error: error.message,
    });
  }
};

module.exports = {
  createReturn,
  getReturns,
  getReturnById,
};