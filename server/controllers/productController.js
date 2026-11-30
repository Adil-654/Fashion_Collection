const Product = require("../models/Product");
const generateQRCode = require("../utils/generateQRCode");


// ==========================================
// CREATE PRODUCT
// ==========================================

const createProduct = async (req, res) => {
  try {
    const {
      name,
      sku,
      category,
      brand,
      design,
      color,
      size,
      purchasePrice,
      sellingPrice,
      quantity,
      supplier,
      image,
    } = req.body;

    // Required fields
    if (
      !name ||
      !sku ||
      !category ||
      purchasePrice === undefined ||
      sellingPrice === undefined
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Name, SKU, category, purchase price and selling price are required",
      });
    }

    const normalizedSKU = sku.trim().toUpperCase();

    // Check duplicate SKU
    const existingProduct = await Product.findOne({
      sku: normalizedSKU,
    });

    if (existingProduct) {
      return res.status(409).json({
        success: false,
        message: "A product with this SKU already exists",
      });
    }

    const product = new Product({
      name: name.trim(),
      sku: normalizedSKU,
      category: category.trim(),
      brand: brand?.trim() || "",
      design: design?.trim() || "",
      color: color?.trim() || "",
      size: size?.trim() || "",
      purchasePrice: Number(purchasePrice),
      sellingPrice: Number(sellingPrice),
      quantity: Number(quantity) || 0,
      supplier: supplier || null,
      image: image || null,
    });

    // QR contains only product ID
    const qrData = `PRODUCT:${product._id}`;

    const qrCode = await generateQRCode(qrData);

    product.qrCode = qrCode;

    await product.save();

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      product,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to create product",
      error: error.message,
    });
  }
};


// ==========================================
// GET ALL ACTIVE PRODUCTS
// ==========================================

const getProducts = async (req, res) => {
  try {
    const { search } = req.query;

    const filter = {
      isActive: true,
    };

    if (search && search.trim()) {
      const searchValue = search.trim();

      filter.$or = [
        {
          name: {
            $regex: searchValue,
            $options: "i",
          },
        },
        {
          sku: {
            $regex: searchValue,
            $options: "i",
          },
        },
        {
          category: {
            $regex: searchValue,
            $options: "i",
          },
        },
        {
          brand: {
            $regex: searchValue,
            $options: "i",
          },
        },
      ];
    }

    const products = await Product.find(filter)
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
      message: "Failed to fetch products",
      error: error.message,
    });
  }
};


// ==========================================
// GET SINGLE PRODUCT
// ==========================================

const getProductById = async (req, res) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      isActive: true,
    }).populate("supplier", "name phone");

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch product",
      error: error.message,
    });
  }
};


// ==========================================
// UPDATE PRODUCT
// ==========================================

const updateProduct = async (req, res) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      isActive: true,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const {
      name,
      sku,
      category,
      brand,
      design,
      color,
      size,
      purchasePrice,
      sellingPrice,
      supplier,
      image,
    } = req.body;

    // SKU change validation
    if (sku !== undefined) {
      const normalizedSKU = sku.trim().toUpperCase();

      const duplicateSKU = await Product.findOne({
        sku: normalizedSKU,
        _id: {
          $ne: product._id,
        },
      });

      if (duplicateSKU) {
        return res.status(409).json({
          success: false,
          message: "Another product already uses this SKU",
        });
      }

      product.sku = normalizedSKU;
    }

    if (name !== undefined) {
      product.name = name.trim();
    }

    if (category !== undefined) {
      product.category = category.trim();
    }

    if (brand !== undefined) {
      product.brand = brand.trim();
    }

    if (design !== undefined) {
      product.design = design.trim();
    }

    if (color !== undefined) {
      product.color = color.trim();
    }

    if (size !== undefined) {
      product.size = size.trim();
    }

    if (purchasePrice !== undefined) {
      const price = Number(purchasePrice);

      if (price < 0) {
        return res.status(400).json({
          success: false,
          message: "Purchase price cannot be negative",
        });
      }

      product.purchasePrice = price;
    }

    if (sellingPrice !== undefined) {
      const price = Number(sellingPrice);

      if (price < 0) {
        return res.status(400).json({
          success: false,
          message: "Selling price cannot be negative",
        });
      }

      product.sellingPrice = price;
    }

    if (supplier !== undefined) {
      product.supplier = supplier || null;
    }

    if (image !== undefined) {
      product.image = image || null;
    }

    await product.save();

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update product",
      error: error.message,
    });
  }
};


// ==========================================
// DELETE PRODUCT - SOFT DELETE
// ==========================================

const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(
      req.params.id
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (!product.isActive) {
      return res.status(400).json({
        success: false,
        message: "Product is already deleted",
      });
    }

    product.isActive = false;

    await product.save();

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete product",
      error: error.message,
    });
  }
};


// ==========================================
// GET PRODUCT QR
// ==========================================

const getProductQR = async (req, res) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      isActive: true,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (!product.qrCode) {
      const qrData = `PRODUCT:${product._id}`;

      product.qrCode =
        await generateQRCode(qrData);

      await product.save();
    }

    return res.status(200).json({
      success: true,
      qrCode: product.qrCode,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to generate product QR",
      error: error.message,
    });
  }
};


module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getProductQR,
};