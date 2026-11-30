import { useEffect, useState } from "react";
import {
  Package,
  AlertTriangle,
  Search,
  ArrowDownToLine,
  ArrowUpFromLine,
} from "lucide-react";

import api from "../services/api";

function Inventory() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    try {
      const response = await api.get("/inventory");

      setProducts(response.data.products || []);
    } catch (error) {
      console.error("Failed to fetch inventory", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = products.filter((product) => {
    const value = search.toLowerCase();

    return (
      product.name.toLowerCase().includes(value) ||
      product.sku.toLowerCase().includes(value) ||
      product.category.toLowerCase().includes(value)
    );
  });

  const getStockStatus = (quantity) => {
    if (quantity === 0) {
      return {
        text: "Out of Stock",
        className: "status-danger",
      };
    }

    if (quantity <= 5) {
      return {
        text: "Low Stock",
        className: "status-warning",
      };
    }

    return {
      text: "In Stock",
      className: "status-success",
    };
  };

  const totalItems = products.reduce(
    (total, product) => total + product.quantity,
    0
  );

  const lowStock = products.filter(
    (product) =>
      product.quantity > 0 && product.quantity <= 5
  ).length;

  const outOfStock = products.filter(
    (product) => product.quantity === 0
  ).length;

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1>Inventory</h1>

          <p>
            Monitor stock levels and inventory movement
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <Package size={24} />
          </div>

          <div className="stat-content">
            <span>Total Stock</span>
            <h3>{totalItems}</h3>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon warning">
            <AlertTriangle size={24} />
          </div>

          <div className="stat-content">
            <span>Low Stock</span>
            <h3>{lowStock}</h3>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon danger">
            <Package size={24} />
          </div>

          <div className="stat-content">
            <span>Out of Stock</span>
            <h3>{outOfStock}</h3>
          </div>
        </div>
      </div>

      <div className="dashboard-card">
        <div className="table-toolbar">
          <div>
            <h2>Stock Overview</h2>
          </div>

          <div className="search-box">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search product, SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            <p>Loading inventory...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="empty-state">
            <Package size={42} />

            <h3>No inventory found</h3>

            <p>
              Products will appear here after they are added.
            </p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="products-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Purchase Price</th>
                  <th>Selling Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map((product) => {
                  const status = getStockStatus(
                    product.quantity
                  );

                  return (
                    <tr key={product._id}>
                      <td>
                        <strong>{product.name}</strong>
                      </td>

                      <td>{product.sku}</td>

                      <td>{product.category}</td>

                      <td>
                        ₹{product.purchasePrice.toLocaleString()}
                      </td>

                      <td>
                        ₹{product.sellingPrice.toLocaleString()}
                      </td>

                      <td>
                        <strong>{product.quantity}</strong>
                      </td>

                      <td>
                        <span
                          className={`status-badge ${status.className}`}
                        >
                          {status.text}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Inventory;