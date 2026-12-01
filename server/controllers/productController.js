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
      purchasePrice,
      sellingPrice,
      quantity,
      variants,
      image,
    } = req.body;

    // ==========================================
    // REQUIRED FIELDS
    // ==========================================

    if (
      !name ||
      !sku ||
      !category ||
      purchasePrice === undefined ||
      sellingPrice === undefined ||
      quantity === undefined
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Name, SKU, category, purchase price, selling price and quantity are required",
      });
    }

    const normalizedSKU =
      sku.trim().toUpperCase();

    const normalizedCategory =
      category.trim();

    // ==========================================
    // CHECK DUPLICATE SKU
    // ==========================================

    const existingProduct =
      await Product.findOne({
        sku: normalizedSKU,
      });

    if (existingProduct) {
      return res.status(409).json({
        success: false,
        message:
          "A product with this SKU already exists",
      });
    }

    // ==========================================
    // VALIDATE QUANTITY
    // ==========================================

    const productQuantity =
      Number(quantity);

    if (
      !Number.isInteger(
        productQuantity
      ) ||
      productQuantity < 1
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Quantity must be at least 1",
      });
    }

    // ==========================================
    // VALIDATE VARIANTS
    // ==========================================

    if (!Array.isArray(variants)) {
      return res.status(400).json({
        success: false,
        message:
          "Unit details are required",
      });
    }

    if (
      variants.length !==
      productQuantity
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Number of unit details must match the quantity",
      });
    }

    const isSaree =
      normalizedCategory.toLowerCase() ===
      "saree";

    const processedVariants = [];

    for (
      let i = 0;
      i < variants.length;
      i++
    ) {
      const color =
        variants[i]?.color?.trim();

      const size =
        variants[i]?.size?.trim();

      // ========================================
      // COLOR REQUIRED
      // ========================================

      if (!color) {
        return res.status(400).json({
          success: false,
          message:
            `Color is required for Unit ${
              i + 1
            }`,
        });
      }

      // ========================================
      // SAREE
      // ========================================

      if (isSaree) {
        processedVariants.push({
          color,
          size: null,
          status: "AVAILABLE",
        });

        continue;
      }

      // ========================================
      // OTHER CATEGORIES
      // ========================================

      if (!size) {
        return res.status(400).json({
          success: false,
          message:
            `Color and size are required for Unit ${
              i + 1
            }`,
        });
      }

      processedVariants.push({
        color,
        size,
        status: "AVAILABLE",
      });
    }

    // ==========================================
    // CREATE PRODUCT
    // ==========================================

    const product =
      new Product({
        name: name.trim(),

        sku: normalizedSKU,

        category:
          normalizedCategory,

        purchasePrice:
          Number(
            purchasePrice
          ),

        sellingPrice:
          Number(
            sellingPrice
          ),

        quantity:
          productQuantity,

        variants:
          processedVariants,

        image:
          image || null,
      });

    // ==========================================
    // GENERATE QR
    // ==========================================

    const qrData =
      `PRODUCT:${product._id}`;

    const qrCode =
      await generateQRCode(
        qrData
      );

    product.qrCode =
      qrCode;

    await product.save();

    return res.status(201).json({
      success: true,
      message:
        "Product created successfully",
      product,
    });
  } catch (error) {
    console.error(
      "CREATE PRODUCT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Failed to create product",
      error: error.message,
    });
  }
};


// ==========================================
// GET ALL ACTIVE PRODUCTS
// ==========================================

const getProducts = async (
  req,
  res
) => {
  try {
    const { search } =
      req.query;

    const filter = {
      isActive: true,
    };

    if (
      search &&
      search.trim()
    ) {
      const searchValue =
        search.trim();

      filter.$or = [
        {
          name: {
            $regex:
              searchValue,
            $options: "i",
          },
        },
        {
          sku: {
            $regex:
              searchValue,
            $options: "i",
          },
        },
        {
          category: {
            $regex:
              searchValue,
            $options: "i",
          },
        },
      ];
    }

    const products =
      await Product.find(
        filter
      ).sort({
        createdAt: -1,
      });

    return res.status(200).json({
      success: true,
      count:
        products.length,
      products,
    });
  } catch (error) {
    console.error(
      "GET PRODUCTS ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Failed to fetch products",
      error: error.message,
    });
  }
};


// ==========================================
// GET SINGLE PRODUCT
// ==========================================

const getProductById =
  async (req, res) => {
    try {
      const product =
        await Product.findOne({
          _id: req.params.id,
          isActive: true,
        });

      if (!product) {
        return res.status(404).json({
          success: false,
          message:
            "Product not found",
        });
      }

      return res.status(200).json({
        success: true,
        product,
      });
    } catch (error) {
      console.error(
        "GET PRODUCT ERROR:",
        error
      );

      return res.status(500).json({
        success: false,
        message:
          "Failed to fetch product",
        error: error.message,
      });
    }
  };


// ==========================================
// UPDATE PRODUCT
// ==========================================

const updateProduct =
  async (req, res) => {
    try {
      const product =
        await Product.findOne({
          _id: req.params.id,
          isActive: true,
        });

      if (!product) {
        return res.status(404).json({
          success: false,
          message:
            "Product not found",
        });
      }

      const {
        name,
        sku,
        category,
        purchasePrice,
        sellingPrice,
        variants,
        image,
      } = req.body;

      // ==========================================
      // EFFECTIVE CATEGORY
      // ==========================================

      let effectiveCategory =
        product.category;

      if (
        category !== undefined
      ) {
        if (
          !category.trim()
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Category is required",
          });
        }

        effectiveCategory =
          category.trim();
      }

      const isSaree =
        effectiveCategory.toLowerCase() ===
        "saree";

      // ==========================================
      // BASIC FIELDS
      // ==========================================

      if (
        name !== undefined
      ) {
        if (
          !name.trim()
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Product name is required",
          });
        }

        product.name =
          name.trim();
      }

      if (
        category !== undefined
      ) {
        product.category =
          effectiveCategory;
      }

      // ==========================================
      // SKU
      // ==========================================

      if (
        sku !== undefined
      ) {
        const normalizedSKU =
          sku.trim().toUpperCase();

        if (
          !normalizedSKU
        ) {
          return res.status(400).json({
            success: false,
            message:
              "SKU is required",
          });
        }

        const duplicateSKU =
          await Product.findOne({
            sku:
              normalizedSKU,
            _id: {
              $ne:
                product._id,
            },
          });

        if (duplicateSKU) {
          return res.status(409).json({
            success: false,
            message:
              "Another product already uses this SKU",
          });
        }

        product.sku =
          normalizedSKU;
      }

      // ==========================================
      // PURCHASE PRICE
      // ==========================================

      if (
        purchasePrice !==
        undefined
      ) {
        const price =
          Number(
            purchasePrice
          );

        if (
          !Number.isFinite(
            price
          ) ||
          price < 0
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Purchase price must be a valid positive number",
          });
        }

        product.purchasePrice =
          price;
      }

      // ==========================================
      // SELLING PRICE
      // ==========================================

      if (
        sellingPrice !==
        undefined
      ) {
        const price =
          Number(
            sellingPrice
          );

        if (
          !Number.isFinite(
            price
          ) ||
          price < 0
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Selling price must be a valid positive number",
          });
        }

        product.sellingPrice =
          price;
      }

      // ==========================================
      // IMAGE
      // ==========================================

      if (
        image !== undefined
      ) {
        product.image =
          image || null;
      }

      // ==========================================
      // VARIANTS
      // ==========================================

      if (
        variants !== undefined
      ) {
        if (
          !Array.isArray(
            variants
          )
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Unit details must be an array",
          });
        }

        if (
          variants.length <
          1
        ) {
          return res.status(400).json({
            success: false,
            message:
              "At least one unit is required",
          });
        }

        const existingVariants =
          product.variants;

        const existingVariantMap =
          new Map();

        existingVariants.forEach(
          (variant) => {
            existingVariantMap.set(
              variant._id.toString(),
              variant
            );
          }
        );

        const incomingVariantIds =
          new Set();

        const updatedVariants =
          [];

        // ========================================
        // PROCESS VARIANTS
        // ========================================

        for (
          let i = 0;
          i <
          variants.length;
          i++
        ) {
          const incoming =
            variants[i];

          const color =
            incoming?.color?.trim();

          const size =
            incoming?.size?.trim();

          if (!color) {
            return res.status(400).json({
              success: false,
              message:
                `Color is required for Unit ${
                  i + 1
                }`,
            });
          }

          // ======================================
          // SAREE
          // ======================================

          if (
            isSaree
          ) {
            if (
              incoming._id
            ) {
              const existing =
                existingVariantMap.get(
                  incoming._id.toString()
                );

              if (
                !existing
              ) {
                return res.status(400).json({
                  success: false,
                  message:
                    `Invalid variant ID for Unit ${
                      i + 1
                    }`,
                });
              }

              const variantId =
                existing._id.toString();

              if (
                incomingVariantIds.has(
                  variantId
                )
              ) {
                return res.status(400).json({
                  success: false,
                  message:
                    "Duplicate unit detected",
                });
              }

              incomingVariantIds.add(
                variantId
              );

              updatedVariants.push({
                _id:
                  existing._id,

                color,

                size:
                  null,

                status:
                  existing.status,
              });
            } else {
              updatedVariants.push({
                color,

                size:
                  null,

                status:
                  "AVAILABLE",
              });
            }

            continue;
          }

          // ======================================
          // NON-SAREE
          // ======================================

          if (!size) {
            return res.status(400).json({
              success: false,
              message:
                `Color and size are required for Unit ${
                  i + 1
                }`,
            });
          }

          if (
            incoming._id
          ) {
            const existing =
              existingVariantMap.get(
                incoming._id.toString()
              );

            if (
              !existing
            ) {
              return res.status(400).json({
                success: false,
                message:
                  `Invalid variant ID for Unit ${
                    i + 1
                  }`,
              });
            }

            const variantId =
              existing._id.toString();

            if (
              incomingVariantIds.has(
                variantId
              )
            ) {
              return res.status(400).json({
                success: false,
                message:
                  "Duplicate unit detected",
              });
            }

            incomingVariantIds.add(
              variantId
            );

            updatedVariants.push({
              _id:
                existing._id,

              color,

              size,

              status:
                existing.status,
            });
          } else {
            updatedVariants.push({
              color,

              size,

              status:
                "AVAILABLE",
            });
          }
        }

        // ==========================================
        // SOLD UNITS CANNOT BE REMOVED
        // ==========================================

        for (
          const existing of
            existingVariants
        ) {
          if (
            existing.status ===
            "SOLD"
          ) {
            const stillExists =
              incomingVariantIds.has(
                existing._id.toString()
              );

            if (
              !stillExists
            ) {
              return res.status(400).json({
                success: false,
                message:
                  `Sold unit ${existing.color}${
                    existing.size
                      ? ` / ${existing.size}`
                      : ""
                  } cannot be removed`,
              });
            }
          }
        }

        // ==========================================
        // SAVE VARIANTS
        // ==========================================

        product.variants =
          updatedVariants;

        // ==========================================
        // IMPORTANT:
        // QUANTITY = AVAILABLE UNITS
        // ==========================================

        product.quantity =
          updatedVariants.filter(
            (variant) =>
              variant.status ===
              "AVAILABLE"
          ).length;
      }

      // ==========================================
      // SAVE
      // ==========================================

      await product.save();

      return res.status(200).json({
        success: true,
        message:
          "Product updated successfully",
        product,
      });
    } catch (error) {
      console.error(
        "UPDATE PRODUCT ERROR:",
        error
      );

      return res.status(500).json({
        success: false,
        message:
          "Failed to update product",
        error:
          error.message,
      });
    }
  };


// ==========================================
// DELETE PRODUCT
// ==========================================

const deleteProduct =
  async (req, res) => {
    try {
      const product =
        await Product.findById(
          req.params.id
        );

      if (!product) {
        return res.status(404).json({
          success: false,
          message:
            "Product not found",
        });
      }

      await Product.findByIdAndDelete(
        req.params.id
      );

      return res.status(200).json({
        success: true,
        message:
          "Product permanently deleted",
      });
    } catch (error) {
      console.error(
        "DELETE PRODUCT ERROR:",
        error
      );

      return res.status(500).json({
        success: false,
        message:
          "Failed to delete product",
        error:
          error.message,
      });
    }
  };


// ==========================================
// GET PRODUCT QR
// ==========================================

const getProductQR =
  async (req, res) => {
    try {
      const product =
        await Product.findOne({
          _id:
            req.params.id,
          isActive: true,
        });

      if (!product) {
        return res.status(404).json({
          success: false,
          message:
            "Product not found",
        });
      }

      if (
        !product.qrCode
      ) {
        const qrData =
          `PRODUCT:${product._id}`;

        product.qrCode =
          await generateQRCode(
            qrData
          );

        await product.save();
      }

      return res.status(200).json({
        success: true,
        qrCode:
          product.qrCode,
      });
    } catch (error) {
      console.error(
        "GET PRODUCT QR ERROR:",
        error
      );

      return res.status(500).json({
        success: false,
        message:
          "Failed to generate product QR",
        error:
          error.message,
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