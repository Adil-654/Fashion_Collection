import { useEffect, useRef, useState } from "react";

import {
  Search,
  ScanLine,
  Trash2,
  ShoppingCart,
  X,
  Banknote,
  Smartphone,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  Palette,
  Ruler,
} from "lucide-react";

import { Html5Qrcode } from "html5-qrcode";

import api from "../services/api";

import "./scan-and-sell.css";

function ScanAndSell() {
  // ==========================================
  // SEARCH
  // ==========================================

  const [search, setSearch] = useState("");
  const [products, setProducts] = useState([]);

  // ==========================================
  // CART
  // ==========================================

  const [cart, setCart] = useState([]);

  // ==========================================
  // BILL
  // ==========================================

  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] =
    useState("CASH");

  // ==========================================
  // LOADING / MESSAGE
  // ==========================================

  const [loading, setLoading] = useState(false);

  const [message, setMessage] =
    useState("");

  const [messageType, setMessageType] =
    useState("success");

  // ==========================================
  // QR SCANNER
  // ==========================================

  const [scannerOpen, setScannerOpen] =
    useState(false);

  const [scannerLoading, setScannerLoading] =
    useState(false);

  // ==========================================
  // VARIANT SELECTOR
  // ==========================================

  const [variantSelectorOpen, setVariantSelectorOpen] =
    useState(false);

  const [selectedProduct, setSelectedProduct] =
    useState(null);

  const [availableVariants, setAvailableVariants] =
    useState([]);

  const [selectedColor, setSelectedColor] =
    useState("");

  const [selectedSize, setSelectedSize] =
    useState("");

  // ==========================================
  // REFS
  // ==========================================

  const scannerRef = useRef(null);

  const scannerRunningRef =
    useRef(false);

  const scanLockRef =
    useRef(false);

  // ==========================================
  // MESSAGE
  // ==========================================

  const showMessage = (
    text,
    type = "success"
  ) => {
    setMessage(text);
    setMessageType(type);
  };

  // ==========================================
  // SEARCH PRODUCTS
  // ==========================================

  const searchProducts = async (value) => {
    setSearch(value);

    if (!value.trim()) {
      setProducts([]);
      return;
    }

    try {
      const response =
        await api.get(
          `/products?search=${encodeURIComponent(
            value
          )}`
        );

      setProducts(
        response.data.products || []
      );
    } catch (error) {
      console.error(
        "Product search failed:",
        error
      );

      setProducts([]);

      showMessage(
        "Unable to search products.",
        "error"
      );
    }
  };

  // ==========================================
  // GET AVAILABLE VARIANTS
  // ==========================================

  const getAvailableVariants = (
    product
  ) => {
    return (product.variants || []).filter(
      (variant) =>
        variant.status === "AVAILABLE"
    );
  };

  // ==========================================
  // CHECK IF SAREE
  // ==========================================

  const isSaree =
    selectedProduct?.category
      ?.trim()
      .toLowerCase() === "saree";

  // ==========================================
  // OPEN VARIANT SELECTOR
  // ==========================================

  // ==========================================
// OPEN VARIANT SELECTOR
// ==========================================

const openVariantSelector = async (
  product,
  variants = []
) => {
  try {
    // ----------------------------------------
    // CLEAR OLD MESSAGE
    // ----------------------------------------

    setMessage("");

    // ----------------------------------------
    // FIRST USE VARIANTS ALREADY AVAILABLE
    // ----------------------------------------

    let productVariants = Array.isArray(
      variants
    )
      ? variants
      : [];

    // ----------------------------------------
    // IF SEARCH API DID NOT RETURN VARIANTS,
    // FETCH FULL PRODUCT DETAILS
    // ----------------------------------------

    if (
      productVariants.length === 0 &&
      Number(product.quantity || 0) > 0
    ) {
      const response =
        await api.get(
          `/products/${product._id}`
        );

      const fullProduct =
        response.data.product;

      if (fullProduct) {
        product = fullProduct;

        productVariants =
          Array.isArray(
            fullProduct.variants
          )
            ? fullProduct.variants
            : [];
      }
    }

    // ----------------------------------------
    // GET AVAILABLE VARIANTS
    // ----------------------------------------

    const available =
      productVariants.filter(
        (variant) =>
          String(
            variant.status || ""
          ).toUpperCase() ===
          "AVAILABLE"
      );

    // ----------------------------------------
    // REAL STOCK CHECK
    // ----------------------------------------

    if (
      available.length === 0
    ) {
      showMessage(
        "This product is out of stock.",
        "error"
      );

      return;
    }

    // ----------------------------------------
    // PRODUCT IS AVAILABLE
    // CLEAR OLD ERROR
    // ----------------------------------------

    setMessage("");

    setSelectedProduct(
      product
    );

    setAvailableVariants(
      available
    );

    setSelectedColor("");

    setSelectedSize("");

    setVariantSelectorOpen(
      true
    );
  } catch (error) {
    console.error(
      "Failed to load product variants:",
      error
    );

    showMessage(
      error.response?.data?.message ||
        "Unable to load product details.",
      "error"
    );
  }
};

  // ==========================================
  // CLOSE VARIANT SELECTOR
  // ==========================================

  const closeVariantSelector = () => {
    setVariantSelectorOpen(false);

    setSelectedProduct(null);

    setAvailableVariants([]);

    setSelectedColor("");

    setSelectedSize("");
  };

  // ==========================================
  // AVAILABLE COLORS
  // ==========================================

  const availableColors = [
    ...new Set(
      availableVariants.map(
        (variant) =>
          variant.color
      )
    ),
  ];

  // ==========================================
  // AVAILABLE SIZES
  // ==========================================

  const availableSizes = [
    ...new Set(
      availableVariants
        .filter(
          (variant) =>
            variant.color ===
            selectedColor
        )
        .map(
          (variant) =>
            variant.size
        )
        .filter(Boolean)
    ),
  ];

  // ==========================================
  // ADD SELECTED VARIANT TO CART
  // ==========================================

  const addSelectedVariantToCart = () => {
    if (!selectedProduct) {
      showMessage(
        "Product information is missing.",
        "error"
      );

      return;
    }

    // ----------------------------------------
    // COLOR REQUIRED FOR ALL PRODUCTS
    // ----------------------------------------

    if (!selectedColor) {
      showMessage(
        "Please select a color.",
        "error"
      );

      return;
    }

    // ----------------------------------------
    // SIZE REQUIRED ONLY FOR NON-SAREE
    // ----------------------------------------

    if (
      !isSaree &&
      !selectedSize
    ) {
      showMessage(
        "Please select a size.",
        "error"
      );

      return;
    }

    // ----------------------------------------
    // FIND EXACT PHYSICAL UNIT
    // ----------------------------------------

    let variant;

    if (isSaree) {
      // --------------------------------------
      // SAREE
      // Color is enough to identify the unit.
      // --------------------------------------

      variant =
        availableVariants.find(
          (item) =>
            item.color ===
            selectedColor &&
            item.status ===
              "AVAILABLE"
        );
    } else {
      // --------------------------------------
      // OTHER CATEGORIES
      // Color + Size identify the unit.
      // --------------------------------------

      variant =
        availableVariants.find(
          (item) =>
            item.color ===
              selectedColor &&
            item.size ===
              selectedSize &&
            item.status ===
              "AVAILABLE"
        );
    }

    if (!variant) {
      showMessage(
        isSaree
          ? "Selected color is not available."
          : "Selected color and size is not available.",
        "error"
      );

      return;
    }

    // ----------------------------------------
    // PREVENT SAME PHYSICAL UNIT TWICE
    // ----------------------------------------

    const alreadyInCart =
      cart.some(
        (item) =>
          item.variantId ===
          variant._id
      );

    if (alreadyInCart) {
      showMessage(
        "This exact unit is already in the cart.",
        "error"
      );

      return;
    }

    // ----------------------------------------
    // CREATE CART ITEM
    // ----------------------------------------

    const cartItem = {
      _id:
        selectedProduct._id,

      productId:
        selectedProduct._id,

      variantId:
        variant._id,

      name:
        selectedProduct.name,

      sku:
        selectedProduct.sku,

      category:
        selectedProduct.category,

      color:
        variant.color,

      // Saree has no size
      size:
        isSaree
          ? null
          : variant.size,

      sellingPrice:
        Number(
          selectedProduct.sellingPrice
        ),

      purchasePrice:
        Number(
          selectedProduct.purchasePrice
        ),

      cartQuantity: 1,
    };

    setCart((prevCart) => [
      ...prevCart,
      cartItem,
    ]);

    setSearch("");

    setProducts([]);

    closeVariantSelector();

    // ----------------------------------------
    // SUCCESS MESSAGE
    // ----------------------------------------

    showMessage(
      isSaree
        ? `${selectedProduct.name} — ${variant.color} added to cart.`
        : `${selectedProduct.name} — ${variant.color} / ${variant.size} added to cart.`,
      "success"
    );
  };

  // ==========================================
  // REMOVE FROM CART
  // ==========================================

  const removeFromCart = (
    variantId
  ) => {
    setCart((prevCart) =>
      prevCart.filter(
        (item) =>
          item.variantId !==
          variantId
      )
    );
  };

  // ==========================================
  // QR SCANNER
  // ==========================================

  const stopScanner = async () => {
    if (
      scannerRef.current &&
      scannerRunningRef.current
    ) {
      try {
        await scannerRef.current.stop();

        await scannerRef.current.clear();
      } catch (error) {
        console.error(
          "Scanner stop error:",
          error
        );
      }
    }

    scannerRunningRef.current =
      false;

    scanLockRef.current =
      false;

    scannerRef.current =
      null;

    setScannerLoading(false);
  };

  // ==========================================
  // CLOSE SCANNER
  // ==========================================

  const closeScanner = async () => {
    await stopScanner();

    setScannerOpen(false);
  };

  // ==========================================
  // HANDLE QR SCAN
  // ==========================================

  const handleQRScan = async (
    decodedText
  ) => {
    if (
      scanLockRef.current
    ) {
      return;
    }

    scanLockRef.current =
      true;

    setScannerLoading(true);

    try {
      // --------------------------------------
      // VALIDATE QR
      // --------------------------------------

      if (
        !decodedText.startsWith(
          "PRODUCT:"
        )
      ) {
        showMessage(
          "Invalid product QR code.",
          "error"
        );

        scanLockRef.current =
          false;

        setScannerLoading(false);

        return;
      }

      // --------------------------------------
      // API
      // --------------------------------------

      const response =
        await api.post(
          "/scan/product",
          {
            qrData:
              decodedText,
          }
        );

      const product =
        response.data.product;

      const variants =
        response.data
          .availableVariants ||
        [];

      // --------------------------------------
      // PRODUCT CHECK
      // --------------------------------------

      if (!product) {
        showMessage(
          "Product not found.",
          "error"
        );

        scanLockRef.current =
          false;

        setScannerLoading(false);

        return;
      }

      // --------------------------------------
      // STOCK CHECK
      // --------------------------------------

      if (
        variants.length === 0
      ) {
        showMessage(
          "This product is out of stock.",
          "error"
        );

        await stopScanner();

        setScannerOpen(false);

        return;
      }

      // --------------------------------------
      // OPEN VARIANT SELECTOR
      // --------------------------------------

      openVariantSelector(
        product,
        variants
      );

      // --------------------------------------
      // STOP CAMERA
      // --------------------------------------

      await stopScanner();

      setScannerOpen(false);
    } catch (error) {
      console.error(
        "QR scan error:",
        error
      );

      showMessage(
        error.response?.data
          ?.message ||
          "Failed to scan product.",
        "error"
      );

      scanLockRef.current =
        false;

      setScannerLoading(false);
    }
  };

  // ==========================================
  // START SCANNER
  // ==========================================

  const startScanner = async () => {
    if (scannerOpen) {
      return;
    }

    setScannerOpen(true);

    setScannerLoading(true);

    scanLockRef.current =
      false;

    setTimeout(
      async () => {
        try {
          const scanner =
            new Html5Qrcode(
              "qr-reader"
            );

          scannerRef.current =
            scanner;

          const cameras =
            await Html5Qrcode.getCameras();

          if (
            !cameras ||
            cameras.length === 0
          ) {
            throw new Error(
              "No camera found on this device."
            );
          }

          const cameraId =
            cameras[0].id;

          await scanner.start(
            cameraId,
            {
              fps: 10,

              qrbox: {
                width: 250,
                height: 250,
              },
            },

            async (
              decodedText
            ) => {
              await handleQRScan(
                decodedText
              );
            },

            () => {}
          );

          scannerRunningRef.current =
            true;

          setScannerLoading(false);
        } catch (error) {
          console.error(
            "Camera scanner error:",
            error
          );

          setScannerLoading(false);

          showMessage(
            error.message ||
              "Unable to start camera. Please allow camera permission.",
            "error"
          );
        }
      },
      120
    );
  };

  // ==========================================
  // CLEANUP
  // ==========================================

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  // ==========================================
  // BILL CALCULATION
  // ==========================================

  const subtotal =
    cart.reduce(
      (total, item) =>
        total +
        Number(
          item.sellingPrice
        ),
      0
    );

  const discountAmount =
    Math.min(
      Math.max(
        Number(
          discount
        ) || 0,
        0
      ),
      subtotal
    );

  const total =
    subtotal -
    discountAmount;

  // ==========================================
  // COMPLETE CASH SALE
  // ==========================================

  const completeCashSale =
    async () => {
      if (
        cart.length ===
        0
      ) {
        showMessage(
          "Cart is empty.",
          "error"
        );

        return;
      }

      if (
        paymentMethod !==
        "CASH"
      ) {
        return;
      }

      try {
        setLoading(true);

        setMessage("");

        // ------------------------------------
        // SEND EXACT VARIANT IDs
        // ------------------------------------

        const response =
          await api.post(
            "/sales",
            {
              items:
                cart.map(
                  (item) => ({
                    productId:
                      item.productId,

                    variantId:
                      item.variantId,

                    quantity: 1,
                  })
                ),

              discount:
                discountAmount,

              paymentMethod:
                "CASH",
            }
          );

        // ------------------------------------
        // SUCCESS
        // ------------------------------------

        showMessage(
          `Cash collected successfully — Sale ${response.data.sale.saleNumber}`,
          "success"
        );

        setCart([]);

        setDiscount(0);

        setSearch("");

        setProducts([]);
      } catch (error) {
        console.error(
          "Cash sale error:",
          error
        );

        showMessage(
          error.response?.data
            ?.message ||
            "Failed to complete cash sale.",
          "error"
        );
      } finally {
        setLoading(false);
      }
    };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="page-content scan-sell-page">

      {/* ======================================
          PAGE HEADER
      ====================================== */}

      <div className="page-header scan-sell-header">

        <div>

          <div className="breadcrumb">
            POINT OF SALE
          </div>

          <h1>
            Scan & Sell
          </h1>

          <p className="page-description">
            Scan a product QR or search your
            inventory to create a sale.
          </p>

        </div>

        <div className="pos-live-status">
          <span className="live-dot" />
          Ready to sell
        </div>

      </div>

      {/* ======================================
          ALERT
      ====================================== */}

      {message && (
        <div
          className={`pos-alert ${messageType}`}
        >

          {messageType ===
          "success" ? (
            <CheckCircle2
              size={18}
            />
          ) : (
            <AlertCircle
              size={18}
            />
          )}

          <span>
            {message}
          </span>

          <button
            type="button"
            className="pos-alert-close"
            onClick={() =>
              setMessage("")
            }
          >
            <X size={16} />
          </button>

        </div>
      )}

      {/* ======================================
          POS LAYOUT
      ====================================== */}

      <div className="pos-layout">

        {/* ====================================
            LEFT
        ==================================== */}

        <div className="pos-products">

          {/* ==================================
              SEARCH CARD
          ================================== */}

          <div className="pos-search-card">

            <div className="pos-search-header">

              <div>

                <span className="pos-section-kicker">
                  PRODUCT SEARCH
                </span>

                <h2>
                  Find a product
                </h2>

                <p>
                  Search by name, SKU or scan
                  the QR attached to the product.
                </p>

              </div>

              <button
                type="button"
                className="scan-button"
                onClick={
                  startScanner
                }
              >
                <ScanLine
                  size={18}
                />

                Scan QR
              </button>

            </div>

            {/* SEARCH INPUT */}

            <div className="search-wrapper">

              <Search
                size={20}
              />

              <input
                type="text"
                placeholder="Search product name, SKU or category..."
                value={search}
                onChange={(e) =>
                  searchProducts(
                    e.target.value
                  )
                }
              />

              <span className="search-shortcut">
                ⌕
              </span>

            </div>

            {/* SEARCH RESULTS */}

            {products.length >
              0 && (
              <div className="search-results">

                {products.map(
                  (product) => (
                    <button
                      type="button"
                      key={
                        product._id
                      }
                      className="search-result-item"
                      onClick={() =>
                        openVariantSelector(
                          product,
                          getAvailableVariants(
                            product
                          )
                        )
                      }
                    >

                      <div className="search-result-product">

                        <div className="result-product-icon">
                          {product.name
                            ?.charAt(
                              0
                            )
                            ?.toUpperCase() ||
                            "P"}
                        </div>

                        <div>

                          <strong>
                            {
                              product.name
                            }
                          </strong>

                          <span>
                            {
                              product.sku
                            }
                            {" · "}
                            {
                              product.category
                            }
                          </span>

                        </div>

                      </div>

                      <div className="search-result-price">

                        <strong>
                          ₹
                          {Number(
                            product.sellingPrice
                          ).toLocaleString(
                            "en-IN"
                          )}
                        </strong>

                        <span
                          className={
                            product.quantity <=
                            5
                              ? "low-stock-text"
                              : ""
                          }
                        >
                          {
                            product.quantity
                          }{" "}
                          in stock
                        </span>

                      </div>

                    </button>
                  )
                )}

              </div>
            )}

          </div>

          {/* ==================================
              CART
          ================================== */}

          <div className="pos-cart-card">

            <div className="cart-header">

              <div>

                <span className="pos-section-kicker">
                  CURRENT ORDER
                </span>

                <h2>
                  Shopping cart
                </h2>

                <p>
                  {cart.length ===
                  0
                    ? "No products added yet"
                    : `${cart.length} product${
                        cart.length !==
                        1
                          ? "s"
                          : ""
                      } in this order`}
                </p>

              </div>

              <div className="cart-count">

                <ShoppingCart
                  size={16}
                />

                <span>
                  {
                    cart.length
                  }
                </span>

              </div>

            </div>

            {/* EMPTY CART */}

            {cart.length ===
            0 ? (
              <div className="empty-state">

                <div className="empty-cart-icon">
                  <ShoppingCart
                    size={30}
                  />
                </div>

                <h3>
                  Your cart is empty
                </h3>

                <p>
                  Search for a product or
                  scan its QR code to add it
                  to the order.
                </p>

              </div>
            ) : (

              /* CART LIST */

              <div className="cart-list">

                {cart.map(
                  (item) => (
                    <div
                      className="cart-item"
                      key={
                        item.variantId
                      }
                    >

                      {/* PRODUCT */}

                      <div className="cart-product-info">

                        <div className="cart-product-icon">
                          {item.name
                            ?.charAt(
                              0
                            )
                            ?.toUpperCase() ||
                            "P"}
                        </div>

                        <div className="cart-product-copy">

                          <h3>
                            {
                              item.name
                            }
                          </h3>

                          <p>

                            {
                              item.sku
                            }

                            <span>
                              ·
                            </span>

                            <span className="cart-variant-text">

                              {
                                item.color
                              }

                              {!(
                                item.category
                                  ?.trim()
                                  .toLowerCase() ===
                                "saree"
                              ) && (
                                <>
                                  {" / "}
                                  {
                                    item.size
                                  }
                                </>
                              )}

                            </span>

                            <span>
                              ·
                            </span>

                            ₹
                            {Number(
                              item.sellingPrice
                            ).toLocaleString(
                              "en-IN"
                            )}

                          </p>

                        </div>

                      </div>

                      {/* UNIT */}

                      <div className="cart-unit-badge">

                        <span>
                          1 unit
                        </span>

                      </div>

                      {/* TOTAL */}

                      <div className="cart-item-total">

                        <strong>
                          ₹
                          {Number(
                            item.sellingPrice
                          ).toLocaleString(
                            "en-IN"
                          )}
                        </strong>

                        <span>

                          {
                            item.color
                          }

                          {!(
                            item.category
                              ?.trim()
                              .toLowerCase() ===
                            "saree"
                          ) && (
                            <>
                              {" / "}
                              {
                                item.size
                              }
                            </>
                          )}

                        </span>

                      </div>

                      {/* DELETE */}

                      <button
                        type="button"
                        className="delete-cart-item"
                        aria-label="Remove product"
                        onClick={() =>
                          removeFromCart(
                            item.variantId
                          )
                        }
                      >
                        <Trash2
                          size={17}
                        />
                      </button>

                    </div>
                  )
                )}

              </div>
            )}

          </div>

        </div>

        {/* ====================================
            RIGHT BILL
        ==================================== */}

        <aside className="pos-summary">

          <div className="bill-card">

            <div className="bill-header">

              <div>

                <span className="pos-section-kicker">
                  CHECKOUT
                </span>

                <h2>
                  Bill summary
                </h2>

              </div>

              <span className="bill-status">
                Draft
              </span>

            </div>

            <div className="bill-body">

              {/* SUBTOTAL */}

              <div className="bill-row">

                <span>
                  Subtotal
                </span>

                <strong>
                  ₹
                  {subtotal.toLocaleString(
                    "en-IN"
                  )}
                </strong>

              </div>

              {/* DISCOUNT */}

              <div className="discount-section">

                <label htmlFor="discount">
                  Discount
                </label>

                <div className="discount-input">

                  <span>
                    ₹
                  </span>

                  <input
                    id="discount"
                    type="number"
                    min="0"
                    max={
                      subtotal
                    }
                    value={
                      discount
                    }
                    onChange={(
                      e
                    ) =>
                      setDiscount(
                        e.target
                          .value
                      )
                    }
                    placeholder="0"
                  />

                </div>

              </div>

              {/* TOTAL */}

              <div className="total-row">

                <div>

                  <span>
                    Total payable
                  </span>

                  <small>
                    Including all discounts
                  </small>

                </div>

                <strong>
                  ₹
                  {total.toLocaleString(
                    "en-IN"
                  )}
                </strong>

              </div>

              {/* PAYMENT */}

              <div className="payment-section">

                <label>
                  Payment method
                </label>

                <div className="payment-options">

                  {[
                    {
                      value:
                        "CASH",
                      label:
                        "Cash",
                      icon:
                        Banknote,
                    },

                    {
                      value:
                        "UPI",
                      label:
                        "UPI",
                      icon:
                        Smartphone,
                    },

                    {
                      value:
                        "CARD",
                      label:
                        "Card",
                      icon:
                        CreditCard,
                    },
                  ].map(
                    ({
                      value,
                      label,
                      icon: Icon,
                    }) => (
                      <button
                        type="button"
                        key={
                          value
                        }
                        className={
                          paymentMethod ===
                          value
                            ? "payment-option active"
                            : "payment-option"
                        }
                        onClick={() =>
                          setPaymentMethod(
                            value
                          )
                        }
                      >

                        <Icon
                          size={18}
                        />

                        <span>
                          {
                            label
                          }
                        </span>

                      </button>
                    )
                  )}

                </div>

              </div>

              {/* PAYMENT ACTION */}

              {paymentMethod ===
              "CASH" ? (
                <button
                  type="button"
                  className="complete-sale-button"
                  disabled={
                    loading ||
                    cart.length ===
                      0
                  }
                  onClick={
                    completeCashSale
                  }
                >

                  {loading ? (
                    <>
                      <span className="button-spinner" />

                      Processing cash sale...
                    </>
                  ) : (
                    <>
                      <Banknote
                        size={19}
                      />

                      Cash Collected

                      <span>
                        ₹
                        {total.toLocaleString(
                          "en-IN"
                        )}
                      </span>
                    </>
                  )}

                </button>
              ) : (
                <button
                  type="button"
                  className="complete-sale-button payment-disabled-button"
                  disabled
                >

                  {paymentMethod ===
                  "UPI" ? (
                    <>
                      <Smartphone
                        size={19}
                      />

                      UPI payment coming soon
                    </>
                  ) : (
                    <>
                      <CreditCard
                        size={19}
                      />

                      Card payment coming soon
                    </>
                  )}

                </button>
              )}

              <p className="checkout-note">

                {paymentMethod ===
                "CASH"
                  ? "Click “Cash Collected” only after the customer has paid the cash."
                  : paymentMethod ===
                    "UPI"
                  ? "UPI / QR payment will be connected after the cash flow is working."
                  : "Razorpay/card payment will be connected after the cash flow is working."}

              </p>

            </div>
          </div>

        </aside>

      </div>

      {/* ======================================
          QR SCANNER MODAL
      ====================================== */}

      {scannerOpen && (
        <div className="qr-modal-overlay">

          <div className="qr-modal">

            <div className="qr-modal-header">

              <div>

                <span className="pos-section-kicker">
                  PRODUCT IDENTIFICATION
                </span>

                <h2>
                  Scan product QR
                </h2>

                <p>
                  Hold the QR code inside
                  the camera frame.
                </p>

              </div>

              <button
                type="button"
                className="qr-close-button"
                onClick={
                  closeScanner
                }
                aria-label="Close scanner"
              >
                <X size={20} />
              </button>

            </div>

            <div className="qr-camera-shell">

              <div
                id="qr-reader"
                className="qr-reader"
              />

              <div className="scanner-corner top-left" />
              <div className="scanner-corner top-right" />
              <div className="scanner-corner bottom-left" />
              <div className="scanner-corner bottom-right" />

            </div>

            {scannerLoading && (
              <div className="scanner-status">

                <span className="button-spinner" />

                Starting camera...

              </div>
            )}

            <div className="scanner-help">

              <ScanLine
                size={18}
              />

              <div>

                <strong>
                  Keep the QR code steady
                </strong>

                <span>
                  Use good lighting and
                  keep the complete QR
                  code visible.
                </span>

              </div>

            </div>

          </div>

        </div>
      )}

      {/* ======================================
          VARIANT SELECTOR MODAL
      ====================================== */}

      {variantSelectorOpen &&
        selectedProduct && (
          <div className="variant-modal-overlay">

            <div className="variant-modal">

              {/* HEADER */}

              <div className="variant-modal-header">

                <div>

                  <span className="pos-section-kicker">
                    PRODUCT VARIANT
                  </span>

                  <h2>
                    Select Variant
                  </h2>

                  <p>
                    {isSaree
                      ? "Choose the available color."
                      : "Choose the available color and size."}
                  </p>

                </div>

                <button
                  type="button"
                  className="variant-modal-close"
                  onClick={
                    closeVariantSelector
                  }
                >
                  <X size={20} />
                </button>

              </div>

              {/* PRODUCT SUMMARY */}

              <div className="variant-product-summary">

                <div className="variant-product-icon">

                  {selectedProduct.name
                    ?.charAt(
                      0
                    )
                    ?.toUpperCase() ||
                    "P"}

                </div>

                <div>

                  <h3>
                    {
                      selectedProduct.name
                    }
                  </h3>

                  <p>
                    {
                      selectedProduct.sku
                    }
                    {" · "}
                    {
                      selectedProduct.category
                    }
                  </p>

                </div>

                <div className="variant-product-price">

                  ₹
                  {Number(
                    selectedProduct.sellingPrice
                  ).toLocaleString(
                    "en-IN"
                  )}

                </div>

              </div>

              {/* COLOR */}

              <div className="variant-field">

                <label>

                  <Palette
                    size={16}
                  />

                  Color

                </label>

                <div className="select-wrapper">

                  <select
                    value={
                      selectedColor
                    }
                    onChange={(
                      e
                    ) => {

                      setSelectedColor(
                        e.target
                          .value
                      );

                      setSelectedSize(
                        ""
                      );

                    }}
                  >

                    <option value="">
                      Select Color
                    </option>

                    {availableColors.map(
                      (
                        color
                      ) => (
                        <option
                          key={
                            color
                          }
                          value={
                            color
                          }
                        >
                          {
                            color
                          }
                        </option>
                      )
                    )}

                  </select>

                  <ChevronDown
                    size={18}
                  />

                </div>

              </div>

              {/* =================================
                  SIZE
                  ONLY FOR NON-SAREE
              ================================= */}

              {!isSaree && (
                <div className="variant-field">

                  <label>

                    <Ruler
                      size={16}
                    />

                    Size

                  </label>

                  <div className="select-wrapper">

                    <select
                      value={
                        selectedSize
                      }
                      onChange={(
                        e
                      ) =>
                        setSelectedSize(
                          e.target
                            .value
                        )
                      }
                      disabled={
                        !selectedColor
                      }
                    >

                      <option value="">
                        {selectedColor
                          ? "Select Size"
                          : "Select color first"}
                      </option>

                      {availableSizes.map(
                        (
                          size
                        ) => (
                          <option
                            key={
                              size
                            }
                            value={
                              size
                            }
                          >
                            {
                              size
                            }
                          </option>
                        )
                      )}

                    </select>

                    <ChevronDown
                      size={18}
                    />

                  </div>

                </div>
              )}

              {/* =================================
                  SELECTED VARIANT
              ================================= */}

              {selectedColor &&
                (isSaree ||
                  selectedSize) && (
                  <div className="selected-variant-preview">

                    <div>

                      <span>
                        Selected unit
                      </span>

                      <strong>

                        {
                          selectedColor
                        }

                        {!isSaree && (
                          <>
                            {" / "}
                            {
                              selectedSize
                            }
                          </>
                        )}

                      </strong>

                    </div>

                    <CheckCircle2
                      size={20}
                    />

                  </div>
                )}

              {/* =================================
                  ACTIONS
              ================================= */}

              <div className="variant-modal-actions">

                <button
                  type="button"
                  className="variant-cancel-button"
                  onClick={
                    closeVariantSelector
                  }
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="variant-add-button"
                  disabled={
                    !selectedColor ||
                    (!isSaree &&
                      !selectedSize)
                  }
                  onClick={
                    addSelectedVariantToCart
                  }
                >

                  <ShoppingCart
                    size={18}
                  />

                  Add to Cart

                </button>

              </div>

            </div>

          </div>
        )}

    </div>
  );
}

export default ScanAndSell;