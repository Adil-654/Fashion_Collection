import { useEffect, useState } from "react";

import {
  ArrowLeft,
  Package,
  QrCode,
  Edit,
  CheckCircle,
  XCircle,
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

        const productData =
          response.data.product || response.data;

        console.log("PRODUCT DETAILS:", productData);

        setProduct(productData);
      } catch (error) {
        console.error(
          "Failed to fetch product:",
          error
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {
    return (
      <div className="table-state">
        <div className="loader"></div>
        <p>Loading product...</p>
      </div>
    );
  }

  // ==========================================
  // PRODUCT NOT FOUND
  // ==========================================

  if (!product) {
    return (
      <div className="table-state">
        <h3>Product not found</h3>

        <Link
          to="/products"
          className="btn btn-primary"
        >
          Back to Products
        </Link>
      </div>
    );
  }

  // ==========================================
  // CATEGORY
  // ==========================================

  const category = String(
    product.category || ""
  )
    .trim()
    .toLowerCase();

  const isSaree = category === "saree";

  // ==========================================
  // VARIANTS
  // ==========================================

  const variants = Array.isArray(
    product.variants
  )
    ? product.variants
    : [];

  // ==========================================
  // STOCK
  // ==========================================

  /*
    IMPORTANT:

    product.quantity is the source of truth
    for current available stock.

    Example:
    quantity = 4

    Even if variants are missing or their
    status is not correctly populated,
    available stock should still show 4.
  */

  const availableStock = Math.max(
    0,
    Number(product.quantity || 0)
  );

  // Sold units are calculated from SOLD variants.
  const soldUnits = variants.filter(
    (variant) =>
      String(variant.status || "")
        .toUpperCase() === "SOLD"
  ).length;

  /*
    Total units = available stock + sold units

    This is more reliable than variants.length
    because quantity represents available stock.
  */
  const totalUnits =
    availableStock + soldUnits;

  // ==========================================
  // PRICING
  // ==========================================

  const purchasePrice =
    Number(product.purchasePrice) || 0;

  const sellingPrice =
    Number(product.sellingPrice) || 0;

  const currentProfit =
    sellingPrice - purchasePrice;

  // ==========================================
  // DOWNLOAD QR
  // ==========================================

  const downloadQR = () => {
    if (!product.qrCode) {
      return;
    }

    const link =
      document.createElement("a");

    link.href = product.qrCode;

    link.download =
      `${product.sku}-qr.png`;

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div>

      {/* ====================================== */}
      {/* PAGE HEADER */}
      {/* ====================================== */}

      <div className="page-header">

        <div>

          <Link
            to="/products"
            className="back-link"
          >
            <ArrowLeft size={17} />
            Back to Products
          </Link>

          <h1>
            {product.name}
          </h1>

          <p className="page-description">
            Product details and inventory
            information.
          </p>

        </div>

        <Link
          to={`/products/${product._id}/edit`}
          className="btn btn-secondary"
        >
          <Edit size={17} />
          Edit Product
        </Link>

      </div>

      {/* ====================================== */}
      {/* MAIN GRID */}
      {/* ====================================== */}

      <div className="product-details-grid">

        {/* ==================================== */}
        {/* PRODUCT OVERVIEW */}
        {/* ==================================== */}

        <div className="details-card product-overview">

          <div className="large-product-image">

            {product.image ? (
              <img
                src={product.image}
                alt={product.name}
              />
            ) : (
              <Package size={55} />
            )}

          </div>

          <div className="product-main-info">

            <span className="category-label">
              {product.category}
            </span>

            <h2>
              {product.name}
            </h2>

            <p className="product-brand">
              SKU: {product.sku}
            </p>

            {/* PRODUCT META */}

            <div className="product-meta">

              <div>
                <span>
                  SKU
                </span>

                <strong>
                  {product.sku}
                </strong>
              </div>

              <div>
                <span>
                  Available Stock
                </span>

                <strong>
                  {availableStock}
                </strong>
              </div>

              <div>
                <span>
                  Total Units
                </span>

                <strong>
                  {totalUnits}
                </strong>
              </div>

              <div>
                <span>
                  Sold Units
                </span>

                <strong>
                  {soldUnits}
                </strong>
              </div>

            </div>

          </div>

        </div>

        {/* ==================================== */}
        {/* PRICING */}
        {/* ==================================== */}

        <div className="details-card">

          <div className="card-header">

            <div>
              <h2>
                Pricing
              </h2>

              <p>
                Current product pricing
              </p>
            </div>

          </div>

          <div className="pricing-list">

            <div>
              <span>
                Purchase Price
              </span>

              <strong>
                ₹
                {purchasePrice.toLocaleString(
                  "en-IN"
                )}
              </strong>
            </div>

            <div>
              <span>
                Selling Price
              </span>

              <strong className="selling-price">
                ₹
                {sellingPrice.toLocaleString(
                  "en-IN"
                )}
              </strong>
            </div>

            <div className="profit-preview">

              <span>
                Current Profit / Unit
              </span>

              <strong>
                ₹
                {currentProfit.toLocaleString(
                  "en-IN"
                )}
              </strong>

            </div>

          </div>

        </div>

        {/* ==================================== */}
        {/* QR CODE */}
        {/* ==================================== */}

        <div className="details-card qr-card">

          <div className="card-header">

            <div>

              <h2>
                Product QR
              </h2>

              <p>
                Scan this QR to identify
                the product.
              </p>

            </div>

            <QrCode size={22} />

          </div>

          {product.qrCode ? (

            <div className="product-qr">

              <img
                src={product.qrCode}
                alt="Product QR"
              />

              <button
                className="btn btn-secondary"
                onClick={downloadQR}
              >
                Download QR
              </button>

            </div>

          ) : (

            <div className="table-state">

              <p>
                QR code is not available.
              </p>

            </div>

          )}

        </div>

      </div>

      {/* ====================================== */}
      {/* PRODUCT UNITS */}
      {/* ====================================== */}

      <div
        className="details-card"
        style={{
          marginTop: "24px",
        }}
      >

        <div className="card-header">

          <div>

            <h2>
              Product Units
            </h2>

            <p>
              {isSaree
                ? "Color and status of each physical unit."
                : "Color, size and status of each physical unit."}
            </p>

          </div>

          <div>

            <strong>
              {availableStock} Available
            </strong>

          </div>

        </div>

        {/* ==================================== */}
        {/* NO VARIANT DETAILS */}
        {/* ==================================== */}

        {variants.length === 0 ? (

          <div className="table-state">

            <div className="empty-icon">
              <Package size={28} />
            </div>

            <h3>
              No unit details
            </h3>

            <p>
              {isSaree
                ? "No color information is available for this product."
                : "No color or size information is available for this product."}
            </p>

            {/* SHOW STOCK EVEN IF VARIANT DETAILS ARE MISSING */}

            {availableStock > 0 && (
              <div
                style={{
                  marginTop: "12px",
                  fontWeight: "600",
                  color: "#16803c",
                }}
              >
                {availableStock} units available
                in stock.
              </div>
            )}

          </div>

        ) : (

          <div className="table-wrapper">

            <table className="products-table">

              <thead>

                <tr>

                  <th>
                    UNIT
                  </th>

                  <th>
                    COLOR
                  </th>

                  {/* SIZE ONLY FOR NON-SAREE */}

                  {!isSaree && (
                    <th>
                      SIZE
                    </th>
                  )}

                  <th>
                    STATUS
                  </th>

                </tr>

              </thead>

             <tbody>

  {variants.length > 0 ? (

    [
      // AVAILABLE FIRST
      ...variants.filter(
        (variant) =>
          String(variant.status || "")
            .trim()
            .toUpperCase() === "AVAILABLE"
      ),

      // SOLD AFTER
      ...variants.filter(
        (variant) =>
          String(variant.status || "")
            .trim()
            .toUpperCase() === "SOLD"
      ),

      // Any unexpected status at the end
      ...variants.filter(
        (variant) => {
          const status =
            String(variant.status || "")
              .trim()
              .toUpperCase();

          return (
            status !== "AVAILABLE" &&
            status !== "SOLD"
          );
        }
      ),
    ].map((variant, index) => {

      const status =
        String(variant.status || "")
          .trim()
          .toUpperCase();

      const isSold = status === "SOLD";

      return (
        <tr
          key={
            variant._id ||
            index
          }
        >

          {/* UNIT */}

          <td>
            <strong>
              Unit {index + 1}
            </strong>
          </td>

          {/* COLOR */}

          <td>
            <span>
              {variant.color || "-"}
            </span>
          </td>

          {/* SIZE ONLY FOR NON-SAREE */}

          {!isSaree && (
            <td>
              <span>
                {variant.size || "-"}
              </span>
            </td>
          )}

          {/* STATUS */}

          <td>

            {isSold ? (

              <span
                className="stock-badge stock-danger"
              >
                <XCircle size={14} />
                Sold
              </span>

            ) : (

              <span
                className="stock-badge stock-success"
              >
                <CheckCircle size={14} />
                Available
              </span>

            )}

          </td>

        </tr>
      );

    })

  ) : (

    <tr>

      <td
        colSpan={isSaree ? 3 : 4}
        style={{
          textAlign: "center",
          padding: "30px",
        }}
      >
        No product units found.
      </td>

    </tr>

  )}

</tbody>

            </table>

          </div>

        )}

      </div>

    </div>
  );
}

export default ProductDetails;