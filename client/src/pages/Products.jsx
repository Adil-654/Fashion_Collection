import { useEffect, useState } from "react";

import {
  Plus,
  Search,
  Package,
  MoreVertical,
  Eye,
  Edit,
  Trash2,
  X,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

import { Link } from "react-router-dom";

import api from "../services/api";

import "./products.css";

function Products() {
  const [products, setProducts] = useState([]);

  const [loading, setLoading] =
    useState(true);

  const [search, setSearch] =
    useState("");

  const [deletingId, setDeletingId] =
    useState(null);

  const [deleteProduct, setDeleteProduct] =
    useState(null);

  const [toast, setToast] =
    useState(null);

  // ==========================================
  // FETCH PRODUCTS
  // ==========================================

  const fetchProducts = async () => {
    try {
      setLoading(true);

      const response =
        await api.get("/products");

      setProducts(
        response.data.products ||
          response.data
      );
    } catch (error) {
      console.error(
        "Failed to fetch products:",
        error
      );

      showToast(
        "error",
        error.response?.data?.message ||
          "Failed to load products"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // ==========================================
  // TOAST
  // ==========================================

  const showToast = (
    type,
    message
  ) => {
    setToast({
      type,
      message,
    });

    setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  // ==========================================
  // DELETE MODAL
  // ==========================================

  const openDeleteModal = (
    product
  ) => {
    setDeleteProduct(product);
  };

  const closeDeleteModal = () => {
    if (deletingId) {
      return;
    }

    setDeleteProduct(null);
  };

  // ==========================================
  // DELETE PRODUCT
  // ==========================================

  const handleDelete = async () => {
    if (!deleteProduct) {
      return;
    }

    try {
      setDeletingId(
        deleteProduct._id
      );

      await api.delete(
        `/products/${deleteProduct._id}`
      );

      setProducts(
        (prevProducts) =>
          prevProducts.filter(
            (product) =>
              product._id !==
              deleteProduct._id
          )
      );

      setDeleteProduct(null);

      showToast(
        "success",
        `${deleteProduct.name} deleted successfully`
      );
    } catch (error) {
      console.error(
        "Failed to delete product:",
        error
      );

      showToast(
        "error",
        error.response?.data?.message ||
          "Failed to delete product"
      );
    } finally {
      setDeletingId(null);
    }
  };

  // ==========================================
  // SEARCH
  // ==========================================

  const searchText =
    search.trim().toLowerCase();

  const filteredProducts =
    products.filter((product) => {

      if (!searchText) {
        return true;
      }

      return (
        product.name
          ?.toLowerCase()
          .includes(searchText) ||

        product.sku
          ?.toLowerCase()
          .includes(searchText) ||

        product.category
          ?.toLowerCase()
          .includes(searchText) ||

        product.variants?.some(
          (variant) =>
            variant.color
              ?.toLowerCase()
              .includes(searchText) ||

            variant.size
              ?.toLowerCase()
              .includes(searchText)
        )
      );
    });

  // ==========================================
  // STOCK STATUS
  // ==========================================

  const getStockStatus = (
    quantity
  ) => {

    if (quantity === 0) {
      return {
        label: "Out of Stock",
        className:
          "stock-danger",
      };
    }

    if (quantity <= 5) {
      return {
        label: "Low Stock",
        className:
          "stock-warning",
      };
    }

    return {
      label: "In Stock",
      className:
        "stock-success",
    };
  };

  return (
    <div>

      {/* ====================================== */}
      {/* PAGE HEADER */}
      {/* ====================================== */}

      <div className="page-header">

        <div>

          <p className="breadcrumb">
            Inventory / Products
          </p>

          <h1>
            Products
          </h1>

          <p className="page-description">
            Manage your clothing products,
            pricing and inventory.
          </p>

        </div>

        <Link
          to="/products/add"
          className="btn btn-primary"
        >
          <Plus size={18} />
          Add Product
        </Link>

      </div>

      {/* ====================================== */}
      {/* PRODUCTS CARD */}
      {/* ====================================== */}

      <div className="products-card">

        {/* ==================================== */}
        {/* TOOLBAR */}
        {/* ==================================== */}

        <div className="products-toolbar">

          <div className="search-box">

            <Search size={18} />

            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={(e) =>
                setSearch(
                  e.target.value
                )
              }
            />

          </div>

          <div className="toolbar-info">
            {filteredProducts.length}{" "}
            products
          </div>

        </div>

        {/* ==================================== */}
        {/* LOADING */}
        {/* ==================================== */}

        {loading ? (

          <div className="table-state">

            <div className="loader"></div>

            <p>
              Loading products...
            </p>

          </div>

        ) : filteredProducts.length ===
          0 ? (

          /* ================================== */
          /* EMPTY */
          /* ================================== */

          <div className="table-state">

            <div className="empty-icon">
              <Package size={28} />
            </div>

            <h3>
              No products found
            </h3>

            <p>
              {search
                ? "Try changing your search."
                : "Start by adding your first product to the inventory."}
            </p>

            {!search && (
              <Link
                to="/products/add"
                className="btn btn-primary"
              >
                <Plus size={18} />
                Add Product
              </Link>
            )}

          </div>

        ) : (

          /* ================================== */
          /* TABLE */
          /* ================================== */

          <div className="table-wrapper">

            <table className="products-table">

              <thead>

                <tr>
                  <th>
                    PRODUCT
                  </th>

                  <th>
                    SKU
                  </th>

                  <th>
                    CATEGORY
                  </th>

                  <th>
                    SELLING PRICE
                  </th>

                  <th>
                    STOCK
                  </th>

                  <th>
                    STATUS
                  </th>

                  <th></th>
                </tr>

              </thead>

              <tbody>

                {filteredProducts.map(
                  (product) => {

                    const stock =
                      getStockStatus(
                        Number(
                          product.quantity
                        )
                      );

                    const isDeleting =
                      deletingId ===
                      product._id;

                    return (

                      <tr
                        key={
                          product._id
                        }
                      >

                        {/* PRODUCT */}

                        <td>

                          <div className="product-cell">

                            <div className="product-image">

                              {product.image ? (

                                <img
                                  src={
                                    product.image
                                  }
                                  alt={
                                    product.name
                                  }
                                />

                              ) : (

                                <Package
                                  size={21}
                                />

                              )}

                            </div>

                            <div>

                              <strong>
                                {
                                  product.name
                                }
                              </strong>

                              <span>
                                {product.category ||
                                  "No category"}
                              </span>

                            </div>

                          </div>

                        </td>

                        {/* SKU */}

                        <td>

                          <span className="sku">
                            {
                              product.sku
                            }
                          </span>

                        </td>

                        {/* CATEGORY */}

                        <td>
                          {
                            product.category
                          }
                        </td>

                        {/* PRICE */}

                        <td>

                          <strong>
                            ₹
                            {Number(
                              product.sellingPrice
                            ).toLocaleString(
                              "en-IN"
                            )}
                          </strong>

                        </td>

                        {/* STOCK */}

                        <td>

                          <strong>
                            {
                              product.quantity
                            }
                          </strong>

                        </td>

                        {/* STATUS */}

                        <td>

                          <span
                            className={`stock-badge ${stock.className}`}
                          >
                            {
                              stock.label
                            }
                          </span>

                        </td>

                        {/* ACTIONS */}

                        <td>

                          <div className="table-actions">

                            {/* VIEW */}

                            <Link
                              to={`/products/${product._id}`}
                              className="table-action"
                              title="View Product"
                            >
                              <Eye
                                size={17}
                              />
                            </Link>

                            {/* EDIT */}

                            <Link
                              to={`/products/${product._id}/edit`}
                              className="table-action"
                              title="Edit Product"
                            >
                              <Edit
                                size={17}
                              />
                            </Link>

                            {/* DELETE */}

                            <button
                              className="table-action danger"
                              title="Delete Product"
                              disabled={
                                isDeleting
                              }
                              onClick={() =>
                                openDeleteModal(
                                  product
                                )
                              }
                            >
                              <Trash2
                                size={17}
                              />
                            </button>

                            {/* MORE */}

                            <button
                              className="table-action"
                              title="More"
                              type="button"
                            >
                              <MoreVertical
                                size={17}
                              />
                            </button>

                          </div>

                        </td>

                      </tr>

                    );
                  }
                )}

              </tbody>

            </table>

          </div>
        )}

      </div>

      {/* ====================================== */}
      {/* DELETE MODAL */}
      {/* ====================================== */}

      {deleteProduct && (

        <div
          className="delete-overlay"
          onClick={
            closeDeleteModal
          }
        >

          <div
            className="delete-modal"
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            {/* CLOSE */}

            <button
              className="delete-close"
              onClick={
                closeDeleteModal
              }
              disabled={
                !!deletingId
              }
              aria-label="Close"
              type="button"
            >
              <X size={19} />
            </button>

            {/* ICON */}

            <div className="delete-icon">
              <Trash2 size={25} />
            </div>

            {/* CONTENT */}

            <h2>
              Delete Product?
            </h2>

            <p>
              Are you sure you want
              to delete{" "}
              <strong>
                {
                  deleteProduct.name
                }
              </strong>
              ?
            </p>

            {/* PRODUCT INFO */}

            <div className="delete-product-info">

              <div>
                <span>
                  SKU
                </span>

                <strong>
                  {
                    deleteProduct.sku
                  }
                </strong>
              </div>

              <div>
                <span>
                  Current Stock
                </span>

                <strong>
                  {
                    deleteProduct.quantity
                  }{" "}
                  units
                </strong>
              </div>

            </div>

            {/* WARNING */}

            <div className="delete-warning">

              <AlertCircle
                size={16}
              />

              <span>
                This product will be
                removed from active
                inventory. Existing
                sales history will
                remain preserved.
              </span>

            </div>

            {/* ACTIONS */}

            <div className="delete-actions">

              <button
                className="delete-cancel"
                onClick={
                  closeDeleteModal
                }
                disabled={
                  !!deletingId
                }
                type="button"
              >
                Cancel
              </button>

              <button
                className="delete-confirm"
                onClick={
                  handleDelete
                }
                disabled={
                  !!deletingId
                }
                type="button"
              >

                {deletingId ? (
                  <>
                    <span className="delete-spinner"></span>
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2
                      size={17}
                    />
                    Delete Product
                  </>
                )}

              </button>

            </div>

          </div>

        </div>
      )}

      {/* ====================================== */}
      {/* TOAST */}
      {/* ====================================== */}

      {toast && (

        <div
          className={`product-toast ${
            toast.type ===
            "success"
              ? "toast-success"
              : "toast-error"
          }`}
        >

          <div className="toast-icon">

            {toast.type ===
            "success" ? (
              <CheckCircle
                size={20}
              />
            ) : (
              <AlertCircle
                size={20}
              />
            )}

          </div>

          <div className="toast-content">

            <strong>
              {toast.type ===
              "success"
                ? "Success"
                : "Error"}
            </strong>

            <span>
              {
                toast.message
              }
            </span>

          </div>

          <button
            className="toast-close"
            onClick={() =>
              setToast(null)
            }
            type="button"
          >
            <X size={17} />
          </button>

        </div>

      )}

    </div>
  );
}

export default Products;