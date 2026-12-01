const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);   // fixes querySrv ECONNREFUSED
dns.setDefaultResultOrder("ipv4first");   // optional, can keep

const dotenv = require("dotenv");
dotenv.config();                           // load env before anything else

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const scanRoutes = require("./routes/scanRoutes");
const productRoutes = require("./routes/productRoutes");
const saleRoutes = require("./routes/saleRoutes");
const inventoryRoutes = require("./routes/inventoryRoutes");
const returnRoutes = require("./routes/returnRoutes");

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