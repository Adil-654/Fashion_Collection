const mongoose = require("mongoose");

const Product = require("../models/Product");
const Sale = require("../models/Sale");
const InventoryTransaction = require("../models/InventoryTransaction");

const generateSaleNumber = () => {
  return `SALE-${Date.now()}`;
};

const createSale = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const {
      items,
      discount = 0,
      paymentMethod,
    } = req.body;

    if (!items || items.length === 0) {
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
    let grossProfit = 0;

    for (const item of items) {
      if (!item.productId || !item.quantity || item.quantity < 1) {
        throw new Error("Invalid cart item");
      }

      const product = await Product.findById(item.productId).session(
        session
      );

      if (!product) {
        throw new Error("Product not found");
      }

      if (!product.isActive) {
        throw new Error(`${product.name} is inactive`);
      }

      if (product.quantity < item.quantity) {
        throw new Error(
          `${product.name} has only ${product.quantity} item(s) available`
        );
      }

      const quantity = Number(item.quantity);

      const itemSubtotal =
        Number(product.sellingPrice) * quantity;

      const itemProfit =
        (Number(product.sellingPrice) -
          Number(product.purchasePrice)) *
        quantity;

      subtotal += itemSubtotal;
      grossProfit += itemProfit;

      saleItems.push({
        product: product._id,
        name: product.name,
        sku: product.sku,
        quantity,
        purchasePrice: product.purchasePrice,
        sellingPrice: product.sellingPrice,
        discount: 0,
        profit: itemProfit,
      });
    }

    const discountAmount = Number(discount) || 0;

    if (discountAmount < 0) {
      throw new Error("Discount cannot be negative");
    }

    if (discountAmount > subtotal) {
      throw new Error("Discount cannot exceed subtotal");
    }

    /*
      Distribute the bill discount proportionally
      across all sale items.
    */
    let remainingDiscount = discountAmount;

    saleItems.forEach((item, index) => {
      const itemSubtotal =
        Number(item.sellingPrice) * Number(item.quantity);

      let itemDiscount = 0;

      if (subtotal > 0) {
        if (index === saleItems.length - 1) {
          itemDiscount = remainingDiscount;
        } else {
          itemDiscount =
            (itemSubtotal / subtotal) * discountAmount;

          itemDiscount =
            Math.round(itemDiscount * 100) / 100;

          remainingDiscount -= itemDiscount;
        }
      }

      item.discount = itemDiscount;

      /*
        Profit after allocating this item's share
        of the bill-level discount.
      */
      item.profit =
        itemSubtotal -
        itemDiscount -
        Number(item.purchasePrice) * Number(item.quantity);
    });

    const totalAmount = subtotal - discountAmount;

    const totalProfit = saleItems.reduce(
      (sum, item) => sum + Number(item.profit),
      0
    );

    const [sale] = await Sale.create(
      [
        {
          saleNumber: generateSaleNumber(),
          items: saleItems,
          subtotal,
          discount: discountAmount,
          totalAmount,
          totalProfit,
          paymentMethod,
        },
      ],
      {
        session,
      }
    );

    for (const item of saleItems) {
      const product = await Product.findById(item.product).session(
        session
      );

      const previousStock = product.quantity;

      product.quantity -= item.quantity;

      await product.save({ session });

      await InventoryTransaction.create(
        [
          {
            product: product._id,
            type: "SALE",
            quantity: -item.quantity,
            previousStock,
            newStock: product.quantity,
            referenceId: sale._id,
            note: `Sale ${sale.saleNumber}`,
          },
        ],
        {
          session,
        }
      );
    }

    await session.commitTransaction();

    return res.status(201).json({
      success: true,
      message: "Sale completed successfully",
      sale,
    });
  } catch (error) {
    await session.abortTransaction();

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to complete sale",
    });
  } finally {
    session.endSession();
  }
};

const getSales = async (req, res) => {
  try {
    const sales = await Sale.find()
      .populate("items.product")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      sales,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch sales",
      error: error.message,
    });
  }
};

const getSaleById = async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id)
      .populate("items.product");

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: "Sale not found",
      });
    }

    res.status(200).json({
      success: true,
      sale,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch sale",
      error: error.message,
    });
  }
};

module.exports = {
  createSale,
  getSales,
  getSaleById,
};