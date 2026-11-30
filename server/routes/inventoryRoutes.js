const express = require("express");

const {
  getInventory,
  stockIn,
  getInventoryTransactions,
} = require("../controllers/inventoryController");

const router = express.Router();


// Get current inventory
router.get("/", getInventory);


// Add stock
router.post("/stock-in", stockIn);


// Inventory transaction history
router.get(
  "/transactions",
  getInventoryTransactions
);


module.exports = router;