const express = require("express");

const {
  scanProduct,
} = require("../controllers/scanController");

const router = express.Router();

router.post(
  "/product",
  scanProduct
);

module.exports = router;