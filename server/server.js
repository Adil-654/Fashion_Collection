const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const scanRoutes = require("./routes/scanRoutes");
const connectDB = require("./config/db");
const productRoutes = require("./routes/productRoutes");
const saleRoutes = require("./routes/saleRoutes");
const inventoryRoutes = require("./routes/inventoryRoutes");
const returnRoutes = require("./routes/returnRoutes");
dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());


connectDB();
app.use("/api/products", productRoutes);
app.use("/api/scan", scanRoutes);
app.use("/api/sales", saleRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/returns", returnRoutes);


app.get("/", (req, res) => {
  res.json({
    message: "Clothing Shop Management API is running",
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});