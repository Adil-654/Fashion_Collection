import { useEffect, useState } from "react";

import {
  ArrowLeft,
  Package,
  QrCode,
  Edit,
} from "lucide-react";

import { Link, useParams } from "react-router-dom";

import api from "../services/api";

function ProductDetails() {
  const { id } = useParams();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const response = await api.get(`/products/${id}`);

        setProduct(
          response.data.product || response.data
        );
      } catch (error) {
        console.error("Failed to fetch product:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  if (loading) {
    return (
      <div className="table-state">
        <div className="loader"></div>
        <p>Loading product...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="table-state">
        <h3>Product not found</h3>

        <Link to="/products" className="btn btn-primary">
          Back to Products
        </Link>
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

          <h1>{product.name}</h1>

          <p className="page-description">
            Product details and inventory information.
          </p>
        </div>

        <button className="btn btn-secondary">
          <Edit size={17} />
          Edit Product
        </button>
      </div>

      <div className="product-details-grid">
        <div className="details-card product-overview">
          <div className="large-product-image">
            {product.image ? (
              <img src={product.image} alt={product.name} />
            ) : (
              <Package size={55} />
            )}
          </div>

          <div className="product-main-info">
            <span className="category-label">
              {product.category}
            </span>

            <h2>{product.name}</h2>

            <p className="product-brand">
              {product.brand || "No brand"}
            </p>

            <div className="product-meta">
              <div>
                <span>SKU</span>
                <strong>{product.sku}</strong>
              </div>

              <div>
                <span>Stock</span>
                <strong>{product.quantity}</strong>
              </div>

              <div>
                <span>Color</span>
                <strong>{product.color || "-"}</strong>
              </div>

              <div>
                <span>Size</span>
                <strong>{product.size || "-"}</strong>
              </div>
            </div>
          </div>
        </div>

        <div className="details-card">
          <div className="card-header">
            <div>
              <h2>Pricing</h2>
              <p>Current product pricing</p>
            </div>
          </div>

          <div className="pricing-list">
            <div>
              <span>Purchase Price</span>

              <strong>
                ₹
                {Number(product.purchasePrice).toLocaleString(
                  "en-IN"
                )}
              </strong>
            </div>

            <div>
              <span>Selling Price</span>

              <strong className="selling-price">
                ₹
                {Number(product.sellingPrice).toLocaleString(
                  "en-IN"
                )}
              </strong>
            </div>

            <div className="profit-preview">
              <span>Current Profit / Unit</span>

              <strong>
                ₹
                {(
                  product.sellingPrice -
                  product.purchasePrice
                ).toLocaleString("en-IN")}
              </strong>
            </div>
          </div>
        </div>

        <div className="details-card qr-card">
          <div className="card-header">
            <div>
              <h2>Product QR</h2>

              <p>
                Scan this QR to identify the product.
              </p>
            </div>

            <QrCode size={22} />
          </div>

          {product.qrCode && (
            <div className="product-qr">
              <img
                src={product.qrCode}
                alt="Product QR"
              />

              <button
                className="btn btn-secondary"
                onClick={() => {
                  const link = document.createElement("a");

                  link.href = product.qrCode;
                  link.download = `${product.sku}-qr.png`;

                  link.click();
                }}
              >
                Download QR
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ProductDetails;