import { useState } from "react";

import {
  ArrowLeft,
  Save,
  Package,
  QrCode,
  CheckCircle,
} from "lucide-react";

import { Link } from "react-router-dom";
import "./add-product.css";
import api from "../services/api";

function AddProduct() {
  const [loading, setLoading] = useState(false);
  const [createdProduct, setCreatedProduct] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    sku: "",
    category: "",
    purchasePrice: "",
    sellingPrice: "",
    quantity: "",
  });

  const [variants, setVariants] = useState([]);

  // ==========================================
  // HANDLE BASIC INPUT
  // ==========================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Generate unit rows according to quantity
    if (name === "quantity") {
      const quantity = Number(value);

      if (quantity > 0) {
        setVariants((prev) => {
          const newVariants = [];

          for (let i = 0; i < quantity; i++) {
            newVariants.push({
              unitNumber: i + 1,
              color: prev[i]?.color || "",
              size: prev[i]?.size || "",
            });
          }

          return newVariants;
        });
      } else {
        setVariants([]);
      }
    }
  };

  // ==========================================
  // HANDLE VARIANT INPUT
  // ==========================================

  const handleVariantChange = (
    index,
    field,
    value
  ) => {
    setVariants((prev) => {
      const updated = [...prev];

      updated[index] = {
        ...updated[index],
        [field]: value,
      };

      return updated;
    });
  };

  // ==========================================
  // SUBMIT
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    const quantity = Number(formData.quantity);

    if (variants.length !== quantity) {
      alert(
        formData.category === "Saree"
          ? "Please add color for all units."
          : "Please add color and size for all units."
      );
      return;
    }

    const incompleteVariant = variants.find(
      (variant) => {
        const colorMissing =
          !variant.color.trim();

        const sizeMissing =
          formData.category !== "Saree" &&
          !variant.size.trim();

        return colorMissing || sizeMissing;
      }
    );

    if (incompleteVariant) {
      if (formData.category === "Saree") {
        alert(
          `Please enter color for Unit ${incompleteVariant.unitNumber}.`
        );
      } else {
        alert(
          `Please enter color and size for Unit ${incompleteVariant.unitNumber}.`
        );
      }

      return;
    }

    setLoading(true);

    try {
      const response = await api.post("/products", {
        name: formData.name.trim(),
        sku: formData.sku.trim(),
        category: formData.category,
        purchasePrice: Number(
          formData.purchasePrice
        ),
        sellingPrice: Number(
          formData.sellingPrice
        ),
        quantity,

        variants: variants.map((variant) => ({
          color: variant.color.trim(),

          size:
            formData.category === "Saree"
              ? null
              : variant.size.trim(),
        })),
      });

      const product =
        response.data.product ||
        response.data;

      setCreatedProduct(product);
    } catch (error) {
      console.error(
        "Failed to create product:",
        error
      );

      alert(
        error.response?.data?.message ||
          "Failed to create product"
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // RESET
  // ==========================================

  const resetForm = () => {
    setCreatedProduct(null);

    setFormData({
      name: "",
      sku: "",
      category: "",
      purchasePrice: "",
      sellingPrice: "",
      quantity: "",
    });

    setVariants([]);
  };

  // ==========================================
  // SUCCESS SCREEN
  // ==========================================

  if (createdProduct) {
    return (
      <div>
        <div className="page-header">
          <div>
            <p className="breadcrumb">
              Products / New Product
            </p>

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

          <h2>
            {createdProduct.name}
          </h2>

          <p>
            Product{" "}
            <strong>
              {createdProduct.sku}
            </strong>{" "}
            has been added to your inventory.
          </p>

          <div className="created-summary">
            <div>
              <span>Category</span>
              <strong>
                {createdProduct.category}
              </strong>
            </div>

            <div>
              <span>Quantity</span>
              <strong>
                {createdProduct.quantity} Units
              </strong>
            </div>
          </div>

          {createdProduct.qrCode && (
            <div className="qr-preview">
              <img
                src={createdProduct.qrCode}
                alt="Product QR Code"
              />

              <div>
                <h3>
                  Product QR Code
                </h3>

                <p>
                  Attach this QR code to all
                  units of this product.
                </p>

                <button
                  className="btn btn-primary"
                  onClick={() => {
                    const link =
                      document.createElement(
                        "a"
                      );

                    link.href =
                      createdProduct.qrCode;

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
            <Link
              to="/products"
              className="btn btn-secondary"
            >
              View Products
            </Link>

            <button
              className="btn btn-primary"
              onClick={resetForm}
            >
              Add Another Product
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // FORM
  // ==========================================

  const isSaree =
    formData.category === "Saree";

  return (
    <div className="add-product-page">

      <div className="page-header">
        <div>
          <Link
            to="/products"
            className="back-link"
          >
            <ArrowLeft size={17} />
            Back to Products
          </Link>

          <h1>Add Product</h1>

          <p className="page-description">
            Add a new product to your clothing
            inventory.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="add-product-form"
      >

        {/* ==================================
            PRODUCT INFORMATION
        ================================== */}

        <div className="form-grid">

          <div className="form-card">

            <div className="form-card-header">
              <div className="form-section-icon">
                <Package size={20} />
              </div>

              <div>
                <h2>
                  Product Information
                </h2>

                <p>
                  Basic information about your
                  product.
                </p>
              </div>
            </div>

            <div className="form-fields">

              <div className="field full">
                <label>
                  Product Name *
                </label>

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
                <label>
                  SKU *
                </label>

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
                <label>
                  Category *
                </label>

                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  required
                >
                  <option value="">
                    Select category
                  </option>

                  <option value="Saree">
                    Saree
                  </option>

                  <option value="Kurti">
                    Kurti
                  </option>

                  <option value="Shirt">
                    Shirt
                  </option>

                  <option value="Pant">
                    Pant
                  </option>

                  <option value="Lehenga">
                    Lehenga
                  </option>

                  <option value="Suit">
                    Suit
                  </option>

                  <option value="Other">
                    Other
                  </option>
                </select>
              </div>

            </div>
          </div>


          {/* ==================================
              PRICING & INVENTORY
          ================================== */}

          <div className="form-card">

            <div className="form-card-header">
              <div className="form-section-icon">
                <QrCode size={20} />
              </div>

              <div>
                <h2>
                  Pricing & Inventory
                </h2>

                <p>
                  Set pricing and available
                  stock.
                </p>
              </div>
            </div>

            <div className="form-fields">

              <div className="field">
                <label>
                  Purchase Price *
                </label>

                <div className="input-prefix">
                  <span>₹</span>

                  <input
                    type="number"
                    name="purchasePrice"
                    placeholder="0"
                    min="0"
                    value={
                      formData.purchasePrice
                    }
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="field">
                <label>
                  Selling Price *
                </label>

                <div className="input-prefix">
                  <span>₹</span>

                  <input
                    type="number"
                    name="sellingPrice"
                    placeholder="0"
                    min="0"
                    value={
                      formData.sellingPrice
                    }
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="field full">
                <label>
                  Quantity *
                </label>

                <input
                  type="number"
                  name="quantity"
                  placeholder="Enter quantity"
                  min="1"
                  value={formData.quantity}
                  onChange={handleChange}
                  required
                />

                <small className="field-hint">
                  Enter the total number of
                  units you received.
                </small>
              </div>

            </div>

            <div className="qr-info">
              <QrCode size={20} />

              <div>
                <strong>
                  QR Code will be generated
                  automatically
                </strong>

                <p>
                  The same QR code can be
                  attached to every unit of
                  this SKU.
                </p>
              </div>
            </div>

          </div>

        </div>


        {/* ==================================
            UNIT DETAILS
        ================================== */}

        {variants.length > 0 && (
          <div className="form-card unit-details-card">

            <div className="form-card-header">
              <div className="form-section-icon">
                <Package size={20} />
              </div>

              <div>
                <h2>
                  Unit Details
                </h2>

                <p>
                  {isSaree
                    ? "Enter color for each individual unit."
                    : "Enter color and size for each individual unit."}
                </p>
              </div>
            </div>

            <div className="unit-info-banner">
              <div>
                <strong>
                  {variants.length} units
                  created
                </strong>

                <span>
                  {isSaree
                    ? "Add the actual color of every piece."
                    : "Add the actual color and size of every piece."}
                </span>
              </div>
            </div>

            <div className="unit-table">

              <div
                className="unit-header"
                style={{
                  gridTemplateColumns: isSaree
                    ? "1fr 1fr"
                    : "1fr 1fr 1fr",
                }}
              >
                <div>
                  Unit
                </div>

                <div>
                  Color
                </div>

                {!isSaree && (
                  <div>
                    Size
                  </div>
                )}
              </div>

              {variants.map(
                (variant, index) => (
                  <div
                    className="unit-row"
                    key={index}
                    style={{
                      gridTemplateColumns: isSaree
                        ? "1fr 1fr"
                        : "1fr 1fr 1fr",
                    }}
                  >

                    <div className="unit-number">
                      <span>
                        {variant.unitNumber}
                      </span>

                      <div>
                        <strong>
                          Unit{" "}
                          {
                            variant.unitNumber
                          }
                        </strong>

                        <small>
                          SKU:{" "}
                          {formData.sku ||
                            "Not set"}
                        </small>
                      </div>
                    </div>

                    <div className="unit-field">
                      <label>
                        Color
                      </label>

                      <input
                        type="text"
                        placeholder="e.g. Royal Blue"
                        value={
                          variant.color
                        }
                        onChange={(e) =>
                          handleVariantChange(
                            index,
                            "color",
                            e.target.value
                          )
                        }
                        required
                      />
                    </div>

                    {!isSaree && (
                      <div className="unit-field">
                        <label>
                          Size
                        </label>

                        <input
                          type="text"
                          placeholder="e.g. M / XL / Free Size"
                          value={
                            variant.size
                          }
                          onChange={(e) =>
                            handleVariantChange(
                              index,
                              "size",
                              e.target.value
                            )
                          }
                        />
                      </div>
                    )}

                  </div>
                )
              )}

            </div>

          </div>
        )}


        {/* ==================================
            ACTIONS
        ================================== */}

        <div className="form-actions">

          <Link
            to="/products"
            className="btn btn-secondary"
          >
            Cancel
          </Link>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
          >
            <Save size={18} />

            {loading
              ? "Creating Product..."
              : "Create Product"}
          </button>

        </div>

      </form>

    </div>
  );
}

export default AddProduct;