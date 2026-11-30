const express = require("express");

const {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getProductQR,
} = require("../controllers/productController");

const router = express.Router();


// Create
router.post("/", createProduct);


// Get all
router.get("/", getProducts);


// Get one
router.get("/:id", getProductById);


// Update
router.put("/:id", updateProduct);


// Delete
router.delete("/:id", deleteProduct);


// QR
router.get("/:id/qr", getProductQR);


module.exports = router;