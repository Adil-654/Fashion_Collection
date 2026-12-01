import { BrowserRouter, Routes, Route } from "react-router-dom";

import DashboardLayout from "./layouts/DashboardLayout";

import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import AddProduct from "./pages/AddProduct";
import ProductDetails from "./pages/ProductDetails";
import Inventory from "./pages/Inventory";
import ScanAndSell from "./pages/ScanAndSell";
import Sales from "./pages/Sales";
import Returns from "./pages/Returns";
import EditProduct from "./pages/EditProduct";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DashboardLayout />}>
          <Route index element={<Dashboard />} />

          <Route path="products" element={<Products />} />
          <Route path="products/add" element={<AddProduct />} />
          <Route path="products/:id" element={<ProductDetails />} />

          <Route path="inventory" element={<Inventory />} />

          <Route path="scan-sell" element={<ScanAndSell />} />

          <Route path="sales" element={<Sales />} />

          <Route path="returns" element={<Returns />} />

          <Route
  path="/products/:id/edit"
  element={<EditProduct />}
/>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;