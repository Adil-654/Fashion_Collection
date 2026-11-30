const express = require("express");

const {
  createReturn,
  getReturns,
  getReturnById,
} = require("../controllers/returnController");

const router = express.Router();

router.post("/", createReturn);
router.get("/", getReturns);
router.get("/:id", getReturnById);

module.exports = router;