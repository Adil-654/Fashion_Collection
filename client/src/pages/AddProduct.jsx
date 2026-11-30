import { useState } from "react";

import {
  ArrowLeft,
  Save,
  Package,
  QrCode,
  CheckCircle,
} from "lucide-react";

import { Link, useNavigate } from "react-router-dom";

import api from "../services/api";

function AddProduct() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [createdProduct, setCreatedProduct] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    sku: "",
    category: "",
    brand: "",
    design: "",
    color: "",
    size: "",
    purchasePrice: "",
    sellingPrice: "",
    quantity: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);

    try {
      const response = await api.post("/products", {
        ...formData,
        purchasePrice: Number(formData.purchasePrice),
        sellingPrice: Number(formData.sellingPrice),
        quantity: Number(formData.quantity),
      });

      const product =
        response.data.product || response.data;

      setCreatedProduct(product);
    } catch (error) {
      console.error("Failed to create product:", error);

      alert(
        error.response?.data?.message ||
          "Failed to create product"
      );
    } finally {
      setLoading(false);
    }
  };

  if (createdProduct) {
    return (
      <div>
        <div className="page-header">
          <div>
            <p className="breadcrumb">Products / New Product</p>

            <h1>Product Created</h1>

            <p className="page-description">
              Your product has been added successfully.
            </p>
          </div>
        </div>

        <div className="success-card">
          <div className="success-icon">
            <CheckCircle size={32} />
          </div>

          <h2>{createdProduct.name}</h2>

          <p>
            Product <strong>{createdProduct.sku}</strong> has been
            added to your inventory.
          </p>

          {createdProduct.qrCode && (
            <div className="qr-preview">
              <img
                src={createdProduct.qrCode}
                alt="Product QR Code"
              />

              <div>
                <h3>Product QR Code</h3>

                <p>
                  Attach this QR code to all units of this product.
                </p>

                <button
                  className="btn btn-primary"
                  onClick={() => {
                    const link = document.createElement("a");

                    link.href = createdProduct.qrCode;
                    link.download = `${createdProduct.sku}-qr.png`;

                    link.click();
                  }}
                >
                  <QrCode size={18} />
                  Download QR
                </button>
              </div>
            </div>
          )}

          <div className="success-actions">
            <Link to="/products" className="btn btn-secondary">
              View Products
            </Link>

            <button
              className="btn btn-primary"
              onClick={() => {
                setCreatedProduct(null);

                setFormData({
                  name: "",
                  sku: "",
                  category: "",
                  brand: "",
                  design: "",
                  color: "",
                  size: "",
                  purchasePrice: "",
                  sellingPrice: "",
                  quantity: "",
                });
              }}
            >
              Add Another Product
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/products" className="back-link">
            <ArrowLeft size={17} />
            Back to Products
          </Link>

          <h1>Add Product</h1>

          <p className="page-description">
            Add a new product to your clothing inventory.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-card">
            <div className="form-card-header">
              <div className="form-section-icon">
                <Package size={20} />
              </div>

              <div>
                <h2>Product Information</h2>

                <p>
                  Basic information about your product.
                </p>
              </div>
            </div>

            <div className="form-fields">
              <div className="field full">
                <label>Product Name *</label>

                <input
                  type="text"
                  name="name"
                  placeholder="e.g. Kayaan Saree"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="field">
                <label>SKU *</label>

                <input
                  type="text"
                  name="sku"
                  placeholder="e.g. KAY-103"
                  value={formData.sku}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="field">
                <label>Category *</label>

                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select category</option>
                  <option value="Saree">Saree</option>
                  <option value="Kurti">Kurti</option>
                  <option value="Shirt">Shirt</option>
                  <option value="Pant">Pant</option>
                  <option value="Lehenga">Lehenga</option>
                  <option value="Suit">Suit</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="field">
                <label>Brand</label>

                <input
                  type="text"
                  name="brand"
                  placeholder="e.g. Kayaan"
                  value={formData.brand}
                  onChange={handleChange}
                />
              </div>

              <div className="field">
                <label>Design / Variety</label>

                <input
                  type="text"
                  name="design"
                  placeholder="e.g. K-103"
                  value={formData.design}
                  onChange={handleChange}
                />
              </div>

              <div className="field">
                <label>Color</label>

                <input
                  type="text"
                  name="color"
                  placeholder="e.g. Royal Blue"
                  value={formData.color}
                  onChange={handleChange}
                />
              </div>

              <div className="field">
                <label>Size</label>

                <input
                  type="text"
                  name="size"
                  placeholder="e.g. Free Size"
                  value={formData.size}
                  onChange={handleChange}
                />
              </div>
            </div>
          </div>

          <div className="form-card">
            <div className="form-card-header">
              <div className="form-section-icon">
                <QrCode size={20} />
              </div>

              <div>
                <h2>Pricing & Inventory</h2>

                <p>
                  Set pricing and available stock.
                </p>
              </div>
            </div>

            <div className="form-fields">
              <div className="field">
                <label>Purchase Price *</label>

                <div className="input-prefix">
                  <span>₹</span>

                  <input
                    type="number"
                    name="purchasePrice"
                    placeholder="0"
                    min="0"
                    value={formData.purchasePrice}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="field">
                <label>Selling Price *</label>

                <div className="input-prefix">
                  <span>₹</span>

                  <input
                    type="number"
                    name="sellingPrice"
                    placeholder="0"
                    min="0"
                    value={formData.sellingPrice}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="field full">
                <label>Opening Quantity *</label>

                <input
                  type="number"
                  name="quantity"
                  placeholder="Enter available quantity"
                  min="0"
                  value={formData.quantity}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="qr-info">
              <QrCode size={20} />

              <div>
                <strong>QR Code will be generated automatically</strong>

                <p>
                  The same QR can be attached to every unit of this
                  SKU.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="form-actions">
          <Link to="/products" className="btn btn-secondary">
            Cancel
          </Link>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
          >
            <Save size={18} />

            {loading ? "Creating Product..." : "Create Product"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default AddProduct;