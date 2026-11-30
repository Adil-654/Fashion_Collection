import { useEffect, useRef, useState } from "react";
import {
  Search,
  ScanLine,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  X,
  Banknote,
  Smartphone,
  CreditCard,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Html5Qrcode } from "html5-qrcode";
import api from "../services/api";
import "./scan-and-sell.css";

function ScanAndSell() {
  const [search, setSearch] = useState("");
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerLoading, setScannerLoading] = useState(false);

  const scannerRef = useRef(null);
  const scannerRunningRef = useRef(false);
  const scanLockRef = useRef(false);

  // ----------------------------------------
  // MESSAGE
  // ----------------------------------------

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  // ----------------------------------------
  // SEARCH PRODUCTS
  // ----------------------------------------

  const searchProducts = async (value) => {
    setSearch(value);

    if (!value.trim()) {
      setProducts([]);
      return;
    }

    try {
      const response = await api.get(
        `/products?search=${encodeURIComponent(value)}`
      );

      setProducts(response.data.products || []);
    } catch (error) {
      console.error("Product search failed:", error);
      setProducts([]);
      showMessage("Unable to search products.", "error");
    }
  };

  // ----------------------------------------
  // ADD PRODUCT TO CART
  // ----------------------------------------

  const addToCart = (product) => {
    setMessage("");

    if (product.quantity <= 0) {
      showMessage("Product is out of stock.", "error");
      return;
    }

    const existing = cart.find((item) => item._id === product._id);

    if (existing) {
      if (existing.cartQuantity >= product.quantity) {
        showMessage("Available stock limit reached.", "error");
        return;
      }

      setCart(
        cart.map((item) =>
          item._id === product._id
            ? {
                ...item,
                cartQuantity: item.cartQuantity + 1,
              }
            : item
        )
      );
    } else {
      setCart([
        ...cart,
        {
          ...product,
          cartQuantity: 1,
        },
      ]);
    }

    setSearch("");
    setProducts([]);
  };

  // ----------------------------------------
  // QUANTITY
  // ----------------------------------------

  const increaseQuantity = (id) => {
    setCart(
      cart.map((item) => {
        if (item._id !== id) return item;

        if (item.cartQuantity >= item.quantity) {
          showMessage("Available stock limit reached.", "error");
          return item;
        }

        return {
          ...item,
          cartQuantity: item.cartQuantity + 1,
        };
      })
    );
  };

  const decreaseQuantity = (id) => {
    setCart(
      cart
        .map((item) =>
          item._id === id
            ? {
                ...item,
                cartQuantity: item.cartQuantity - 1,
              }
            : item
        )
        .filter((item) => item.cartQuantity > 0)
    );
  };

  const removeFromCart = (id) => {
    setCart(cart.filter((item) => item._id !== id));
  };

  // ----------------------------------------
  // QR SCANNER
  // ----------------------------------------

  const stopScanner = async () => {
    if (scannerRef.current && scannerRunningRef.current) {
      try {
        await scannerRef.current.stop();
        await scannerRef.current.clear();
      } catch (error) {
        console.error("Scanner stop error:", error);
      }
    }

    scannerRunningRef.current = false;
    scanLockRef.current = false;
    scannerRef.current = null;
    setScannerLoading(false);
  };

  const closeScanner = async () => {
    await stopScanner();
    setScannerOpen(false);
  };

  const handleQRScan = async (decodedText) => {
    if (scanLockRef.current) return;

    scanLockRef.current = true;
    setScannerLoading(true);

    try {
      if (!decodedText.startsWith("PRODUCT:")) {
        showMessage("Invalid product QR code.", "error");
        scanLockRef.current = false;
        setScannerLoading(false);
        return;
      }

      const response = await api.post("/scan/product", {
        qrData: decodedText,
      });

      const product = response.data.product;

      if (!product) {
        showMessage("Product not found.", "error");
        scanLockRef.current = false;
        setScannerLoading(false);
        return;
      }

      addToCart(product);

      await stopScanner();
      setScannerOpen(false);

      showMessage(`${product.name} added to cart.`, "success");
    } catch (error) {
      showMessage(
        error.response?.data?.message || "Failed to scan product.",
        "error"
      );
      scanLockRef.current = false;
      setScannerLoading(false);
    }
  };

  const startScanner = async () => {
    if (scannerOpen) return;

    setScannerOpen(true);
    setScannerLoading(true);
    scanLockRef.current = false;

    setTimeout(async () => {
      try {
        const scanner = new Html5Qrcode("qr-reader");
        scannerRef.current = scanner;

        const cameras = await Html5Qrcode.getCameras();

        if (!cameras || cameras.length === 0) {
          throw new Error("No camera found on this device.");
        }

        const cameraId = cameras[0].id;

        await scanner.start(
          cameraId,
          {
            fps: 10,
            qrbox: {
              width: 250,
              height: 250,
            },
          },
          async (decodedText) => {
            await handleQRScan(decodedText);
          },
          () => {}
        );

        scannerRunningRef.current = true;
        setScannerLoading(false);
      } catch (error) {
        console.error("Camera scanner error:", error);

        setScannerLoading(false);
        showMessage(
          error.message ||
            "Unable to start camera. Please allow camera permission.",
          "error"
        );
      }
    }, 120);
  };

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  // ----------------------------------------
  // BILL
  // ----------------------------------------

  const subtotal = cart.reduce(
    (total, item) =>
      total + item.sellingPrice * item.cartQuantity,
    0
  );

  const discountAmount = Math.min(
    Math.max(Number(discount) || 0, 0),
    subtotal
  );

  const total = subtotal - discountAmount;

  // ----------------------------------------
  // COMPLETE SALE
  // ----------------------------------------

  const completeSale = async () => {
    if (cart.length === 0) {
      showMessage("Cart is empty.", "error");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const response = await api.post("/sales", {
        items: cart.map((item) => ({
          productId: item._id,
          quantity: item.cartQuantity,
        })),
        discount: discountAmount,
        paymentMethod,
      });

      showMessage(
        `Sale completed successfully — ${response.data.sale.saleNumber}`,
        "success"
      );

      setCart([]);
      setDiscount(0);
      setSearch("");
      setProducts([]);
    } catch (error) {
      showMessage(
        error.response?.data?.message || "Failed to complete sale.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-content scan-sell-page">
      <div className="page-header scan-sell-header">
        <div>
          <div className="breadcrumb">POINT OF SALE</div>
          <h1>Scan & Sell</h1>
          <p className="page-description">
            Scan a product QR or search your inventory to create a sale.
          </p>
        </div>

        <div className="pos-live-status">
          <span className="live-dot" />
          Ready to sell
        </div>
      </div>

      {message && (
        <div className={`pos-alert ${messageType}`}>
          {messageType === "success" ? (
            <CheckCircle2 size={18} />
          ) : (
            <AlertCircle size={18} />
          )}
          <span>{message}</span>
          <button
            type="button"
            className="pos-alert-close"
            onClick={() => setMessage("")}
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="pos-layout">
        {/* LEFT */}
        <div className="pos-products">
          <div className="pos-search-card">
            <div className="pos-search-header">
              <div>
                <span className="pos-section-kicker">PRODUCT SEARCH</span>
                <h2>Find a product</h2>
                <p>
                  Search by name, SKU or scan the QR attached to the product.
                </p>
              </div>

              <button
                type="button"
                className="scan-button"
                onClick={startScanner}
              >
                <ScanLine size={18} />
                Scan QR
              </button>
            </div>

            <div className="search-wrapper">
              <Search size={20} />
              <input
                type="text"
                placeholder="Search product name, SKU or category..."
                value={search}
                onChange={(e) => searchProducts(e.target.value)}
              />
              <span className="search-shortcut">⌕</span>
            </div>

            {products.length > 0 && (
              <div className="search-results">
                {products.map((product) => (
                  <button
                    type="button"
                    key={product._id}
                    className="search-result-item"
                    onClick={() => addToCart(product)}
                  >
                    <div className="search-result-product">
                      <div className="result-product-icon">
                        {product.name?.charAt(0)?.toUpperCase() || "P"}
                      </div>

                      <div>
                        <strong>{product.name}</strong>
                        <span>
                          {product.sku} · {product.category}
                        </span>
                      </div>
                    </div>

                    <div className="search-result-price">
                      <strong>
                        ₹{product.sellingPrice.toLocaleString("en-IN")}
                      </strong>
                      <span
                        className={
                          product.quantity <= 5
                            ? "low-stock-text"
                            : ""
                        }
                      >
                        {product.quantity} in stock
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pos-cart-card">
            <div className="cart-header">
              <div>
                <span className="pos-section-kicker">CURRENT ORDER</span>
                <h2>Shopping cart</h2>
                <p>
                  {cart.length === 0
                    ? "No products added yet"
                    : `${cart.length} product${
                        cart.length !== 1 ? "s" : ""
                      } in this order`}
                </p>
              </div>

              <div className="cart-count">
                <ShoppingCart size={16} />
                <span>{cart.length}</span>
              </div>
            </div>

            {cart.length === 0 ? (
              <div className="empty-state">
                <div className="empty-cart-icon">
                  <ShoppingCart size={30} />
                </div>
                <h3>Your cart is empty</h3>
                <p>
                  Search for a product or scan its QR code to add it to the
                  order.
                </p>
              </div>
            ) : (
              <div className="cart-list">
                {cart.map((item) => (
                  <div className="cart-item" key={item._id}>
                    <div className="cart-product-info">
                      <div className="cart-product-icon">
                        {item.name?.charAt(0)?.toUpperCase() || "P"}
                      </div>

                      <div className="cart-product-copy">
                        <h3>{item.name}</h3>
                        <p>
                          {item.sku}
                          <span>·</span> ₹
                          {item.sellingPrice.toLocaleString("en-IN")} / unit
                        </p>
                      </div>
                    </div>

                    <div className="quantity-control">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => decreaseQuantity(item._id)}
                      >
                        <Minus size={15} />
                      </button>

                      <span>{item.cartQuantity}</span>

                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => increaseQuantity(item._id)}
                      >
                        <Plus size={15} />
                      </button>
                    </div>

                    <div className="cart-item-total">
                      <strong>
                        ₹
                        {(
                          item.sellingPrice * item.cartQuantity
                        ).toLocaleString("en-IN")}
                      </strong>
                      <span>
                        {item.cartQuantity} × ₹
                        {item.sellingPrice.toLocaleString("en-IN")}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="delete-cart-item"
                      aria-label="Remove product"
                      onClick={() => removeFromCart(item._id)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT BILL */}
        <aside className="pos-summary">
          <div className="bill-card">
            <div className="bill-header">
              <div>
                <span className="pos-section-kicker">CHECKOUT</span>
                <h2>Bill summary</h2>
              </div>
              <span className="bill-status">Draft</span>
            </div>

            <div className="bill-body">
              <div className="bill-row">
                <span>Subtotal</span>
                <strong>
                  ₹{subtotal.toLocaleString("en-IN")}
                </strong>
              </div>

              <div className="discount-section">
                <label htmlFor="discount">Discount</label>

                <div className="discount-input">
                  <span>₹</span>
                  <input
                    id="discount"
                    type="number"
                    min="0"
                    max={subtotal}
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="total-row">
                <div>
                  <span>Total payable</span>
                  <small>Including all discounts</small>
                </div>
                <strong>
                  ₹{total.toLocaleString("en-IN")}
                </strong>
              </div>

              <div className="payment-section">
                <label>Payment method</label>

                <div className="payment-options">
                  {[
                    { value: "CASH", label: "Cash", icon: Banknote },
                    { value: "UPI", label: "UPI", icon: Smartphone },
                    { value: "CARD", label: "Card", icon: CreditCard },
                  ].map(({ value, label, icon: Icon }) => (
                    <button
                      type="button"
                      key={value}
                      className={
                        paymentMethod === value
                          ? "payment-option active"
                          : "payment-option"
                      }
                      onClick={() => setPaymentMethod(value)}
                    >
                      <Icon size={18} />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                className="complete-sale-button"
                disabled={loading || cart.length === 0}
                onClick={completeSale}
              >
                {loading ? (
                  <>
                    <span className="button-spinner" />
                    Processing sale...
                  </>
                ) : (
                  <>
                    Complete Sale
                    <span>₹{total.toLocaleString("en-IN")}</span>
                  </>
                )}
              </button>

              <p className="checkout-note">
                Stock will be deducted automatically after successful payment.
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* QR SCANNER MODAL */}
      {scannerOpen && (
        <div className="qr-modal-overlay">
          <div className="qr-modal">
            <div className="qr-modal-header">
              <div>
                <span className="pos-section-kicker">PRODUCT IDENTIFICATION</span>
                <h2>Scan product QR</h2>
                <p>
                  Hold the QR code inside the camera frame.
                </p>
              </div>

              <button
                type="button"
                className="qr-close-button"
                onClick={closeScanner}
                aria-label="Close scanner"
              >
                <X size={20} />
              </button>
            </div>

            <div className="qr-camera-shell">
              <div id="qr-reader" className="qr-reader" />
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
              <ScanLine size={18} />
              <div>
                <strong>Keep the QR code steady</strong>
                <span>
                  Use good lighting and keep the complete QR code visible.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ScanAndSell;
