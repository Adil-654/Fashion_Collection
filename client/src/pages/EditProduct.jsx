import { useEffect, useState } from "react";

import {
  ArrowLeft,
  Save,
  Package,
  QrCode,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

import {
  Link,
  useParams,
} from "react-router-dom";

import api from "../services/api";
import "./add-product.css";

function EditProduct() {
  const { id } = useParams();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    sku: "",
    category: "",
    purchasePrice: "",
    sellingPrice: "",
  });

  const [variants, setVariants] = useState([]);

  // ==========================================
  // CHECK CATEGORY
  // ==========================================

  const isSaree =
    formData.category === "Saree";

  // ==========================================
  // FETCH PRODUCT
  // ==========================================

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(
          `/products/${id}`
        );

        const product =
          response.data.product ||
          response.data;

        setFormData({
          name: product.name || "",
          sku: product.sku || "",
          category: product.category || "",
          purchasePrice:
            product.purchasePrice ?? "",
          sellingPrice:
            product.sellingPrice ?? "",
        });

        setVariants(
          (product.variants || []).map(
            (variant, index) => ({
              _id: variant._id,
              unitNumber: index + 1,
              color: variant.color || "",
              size: variant.size || "",
              status:
                variant.status || "AVAILABLE",
            })
          )
        );
      } catch (error) {
        console.error(
          "Failed to fetch product:",
          error
        );

        setError(
          error.response?.data?.message ||
            "Failed to load product"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  // ==========================================
  // BASIC INPUT
  // ==========================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // If category changes to Saree,
    // clear size because Saree doesn't use size.
    if (
      name === "category" &&
      value === "Saree"
    ) {
      setVariants((prev) =>
        prev.map((variant) => ({
          ...variant,
          size: "",
        }))
      );
    }
  };

  // ==========================================
  // VARIANT INPUT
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
  // ADD NEW UNIT
  // ==========================================

  const addNewUnit = () => {
    setVariants((prev) => [
      ...prev,
      {
        unitNumber: prev.length + 1,
        color: "",
        size: "",
        status: "AVAILABLE",
      },
    ]);
  };

  // ==========================================
  // REMOVE UNIT
  // ==========================================

  const removeUnit = (index) => {
    const variant = variants[index];

    if (variant.status === "SOLD") {
      setError(
        "A sold unit cannot be removed from the product."
      );
      return;
    }

    setVariants((prev) => {
      const updated = prev.filter(
        (_, i) => i !== index
      );

      return updated.map((item, i) => ({
        ...item,
        unitNumber: i + 1,
      }));
    });

    setError("");
  };

  // ==========================================
  // VALIDATION
  // ==========================================

  const validateForm = () => {
    if (!formData.name.trim()) {
      return "Product name is required.";
    }

    if (!formData.sku.trim()) {
      return "SKU is required.";
    }

    if (!formData.category) {
      return "Category is required.";
    }

    if (
      formData.purchasePrice === "" ||
      Number(formData.purchasePrice) < 0
    ) {
      return "Enter a valid purchase price.";
    }

    if (
      formData.sellingPrice === "" ||
      Number(formData.sellingPrice) < 0
    ) {
      return "Enter a valid selling price.";
    }

    if (variants.length === 0) {
      return "At least one unit is required.";
    }

    for (let i = 0; i < variants.length; i++) {
      if (!variants[i].color.trim()) {
        return `Color is required for Unit ${
          i + 1
        }.`;
      }

      // Size is required only for non-Saree products
      if (
        !isSaree &&
        !variants[i].size.trim()
      ) {
        return `Size is required for Unit ${
          i + 1
        }.`;
      }
    }

    return null;
  };

  // ==========================================
  // SAVE
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const validationError =
      validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setSaving(true);

      const payload = {
        name: formData.name.trim(),
        sku: formData.sku.trim(),
        category: formData.category,
        purchasePrice: Number(
          formData.purchasePrice
        ),
        sellingPrice: Number(
          formData.sellingPrice
        ),

        variants: variants.map(
          (variant) => ({
            ...(variant._id
              ? { _id: variant._id }
              : {}),

            color: variant.color.trim(),

            size: isSaree
              ? null
              : variant.size.trim(),
          })
        ),
      };

      const response = await api.put(
        `/products/${id}`,
        payload
      );

      const updatedProduct =
        response.data.product ||
        response.data;

      setSuccess(
        "Product updated successfully."
      );

      setVariants(
        (updatedProduct.variants ||
          []).map((variant, index) => ({
            _id: variant._id,
            unitNumber: index + 1,
            color: variant.color || "",
            size: variant.size || "",
            status:
              variant.status ||
              "AVAILABLE",
          }))
      );

      setFormData({
        name:
          updatedProduct.name || "",
        sku:
          updatedProduct.sku || "",
        category:
          updatedProduct.category || "",
        purchasePrice:
          updatedProduct.purchasePrice ??
          "",
        sellingPrice:
          updatedProduct.sellingPrice ??
          "",
      });

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } catch (error) {
      console.error(
        "Failed to update product:",
        error
      );

      setError(
        error.response?.data?.message ||
          "Failed to update product."
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {
    return (
      <div className="table-state">
        <div className="loader"></div>

        <p>
          Loading product...
        </p>
      </div>
    );
  }

  // ==========================================
  // ERROR
  // ==========================================

  if (error && !formData.name) {
    return (
      <div className="table-state">
        <div className="empty-icon">
          <AlertCircle size={28} />
        </div>

        <h3>
          Unable to load product
        </h3>

        <p>{error}</p>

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
  // FORM
  // ==========================================

  return (
    <div className="add-product-page">

      {/* PAGE HEADER */}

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
            Edit Product
          </h1>

          <p className="page-description">
            Update product information,
            pricing and unit details.
          </p>

        </div>

      </div>

      {/* ERROR */}

      {error && (
        <div
          className="edit-alert edit-alert-error"
        >
          <AlertCircle size={18} />

          <span>{error}</span>

          <button
            onClick={() =>
              setError("")
            }
          >
            ×
          </button>
        </div>
      )}

      {/* SUCCESS */}

      {success && (
        <div
          className="edit-alert edit-alert-success"
        >
          <CheckCircle size={18} />

          <span>{success}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="add-product-form"
      >

        {/* ==================================
            BASIC INFORMATION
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
                  Update basic product
                  information.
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
                  value={
                    formData.name
                  }
                  onChange={
                    handleChange
                  }
                  placeholder="e.g. Kayaan Saree"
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
                  value={
                    formData.sku
                  }
                  onChange={
                    handleChange
                  }
                  placeholder="e.g. KAY-103"
                  required
                />

              </div>

              <div className="field">

                <label>
                  Category *
                </label>

                <select
                  name="category"
                  value={
                    formData.category
                  }
                  onChange={
                    handleChange
                  }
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
              PRICING
          ================================== */}

          <div className="form-card">

            <div className="form-card-header">

              <div className="form-section-icon">
                <QrCode size={20} />
              </div>

              <div>
                <h2>
                  Pricing
                </h2>

                <p>
                  Update product pricing.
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
                    min="0"
                    value={
                      formData.purchasePrice
                    }
                    onChange={
                      handleChange
                    }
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
                    min="0"
                    value={
                      formData.sellingPrice
                    }
                    onChange={
                      handleChange
                    }
                    required
                  />

                </div>

              </div>

              <div className="field full">

                <label>
                  Current Available Stock
                </label>

                <input
                  type="text"
                  value={
                    variants.filter(
                      (variant) =>
                        variant.status !==
                        "SOLD"
                    ).length
                  }
                  disabled
                />

                <small className="field-hint">
                  Available stock is calculated
                  automatically from unit status.
                </small>

              </div>

            </div>

          </div>

        </div>

        {/* ==================================
            UNIT DETAILS
        ================================== */}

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
                  ? "Manage color for each physical unit."
                  : "Manage color and size for each physical unit."}
              </p>

            </div>

          </div>

          {/* UNIT INFO */}

          <div className="unit-info-banner">

            <div>

              <strong>
                {variants.length} total units
              </strong>

              <span>
                {
                  variants.filter(
                    (variant) =>
                      variant.status !==
                      "SOLD"
                  ).length
                } available ·{" "}
                {
                  variants.filter(
                    (variant) =>
                      variant.status ===
                      "SOLD"
                  ).length
                } sold
              </span>

            </div>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={
                addNewUnit
              }
            >
              + Add Unit
            </button>

          </div>

          {/* UNIT TABLE */}

          {variants.length > 0 ? (
            <div className="unit-table">

              {/* HEADER */}

              <div
                className="unit-header"
                style={{
                  gridTemplateColumns:
                    isSaree
                      ? "1fr 1fr 1fr 1fr"
                      : "1fr 1fr 1fr 1fr 1fr",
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

                <div>
                  Status
                </div>

                <div>
                  Action
                </div>

              </div>

              {variants.map(
                (
                  variant,
                  index
                ) => {

                  const isSold =
                    variant.status ===
                    "SOLD";

                  return (
                    <div
                      className="edit-unit-row"
                      key={
                        variant._id ||
                        `new-${index}`
                      }
                      style={{
                        gridTemplateColumns:
                          isSaree
                            ? "1fr 1fr 1fr 1fr"
                            : "1fr 1fr 1fr 1fr 1fr",
                      }}
                    >

                      {/* UNIT */}

                      <div className="unit-number">

                        <span>
                          {
                            variant.unitNumber
                          }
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
                            {
                              formData.sku ||
                              "Not set"
                            }
                          </small>

                        </div>

                      </div>

                      {/* COLOR */}

                      <div className="unit-field">

                        <label>
                          Color
                        </label>

                        <input
                          type="text"
                          value={
                            variant.color
                          }
                          disabled={
                            isSold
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

                      {/* SIZE */}

                      {!isSaree && (
                        <div className="unit-field">

                          <label>
                            Size
                          </label>

                          <input
                            type="text"
                            value={
                              variant.size
                            }
                            disabled={
                              isSold
                            }
                            onChange={(e) =>
                              handleVariantChange(
                                index,
                                "size",
                                e.target.value
                              )
                            }
                            required
                          />

                        </div>
                      )}

                      {/* STATUS */}

                      <div>

                        <span
                          className={
                            isSold
                              ? "unit-status sold"
                              : "unit-status available"
                          }
                        >
                          {isSold
                            ? "SOLD"
                            : "AVAILABLE"}
                        </span>

                      </div>

                      {/* ACTION */}

                      <div>

                        {isSold ? (
                          <span className="unit-locked">
                            Locked
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="unit-remove"
                            onClick={() =>
                              removeUnit(
                                index
                              )
                            }
                          >
                            Remove
                          </button>
                        )}

                      </div>

                    </div>
                  );
                }
              )}

            </div>
          ) : (
            <div className="variant-empty">

              <Package size={25} />

              <p>
                No units available.
              </p>

              <button
                type="button"
                className="btn btn-primary"
                onClick={
                  addNewUnit
                }
              >
                Add First Unit
              </button>

            </div>
          )}

        </div>

        {/* ==================================
            QR INFORMATION
        ================================== */}

        <div className="form-card">

          <div className="qr-info">

            <QrCode size={20} />

            <div>

              <strong>
                Existing QR Code will remain
                unchanged
              </strong>

              <p>
                Editing this product does not
                generate a new QR code. The
                existing QR continues to identify
                this SKU.
              </p>

            </div>

          </div>

        </div>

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
            disabled={saving}
          >

            <Save size={18} />

            {saving
              ? "Saving Changes..."
              : "Save Changes"}

          </button>

        </div>

      </form>

    </div>
  );
}

export default EditProduct;