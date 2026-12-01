const express = require("express");

const {
  createReturn,
  getReturns,
  getReturnById,
} = require("../controllers/returnController");

const router = express.Router();

// Create return
router.post("/", createReturn);

// Get all returns
router.get("/", getReturns);

// Get single return
router.get("/:id", getReturnById);

module.exports = router;