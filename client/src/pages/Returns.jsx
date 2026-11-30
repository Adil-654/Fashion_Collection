import { useEffect, useMemo, useState } from "react";
import {
  Search,
  RotateCcw,
  Receipt,
  IndianRupee,
  PackageCheck,
  X,
  CheckCircle2,
} from "lucide-react";

import api from "../services/api";
import "./returns.css";

const formatCurrency = (amount) => {
  return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
};

const formatDate = (date) => {
  if (!date) return "-";

  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function Returns() {
  const [sales, setSales] = useState([]);
  const [returns, setReturns] = useState([]);

  const [search, setSearch] = useState("");
  const [selectedSale, setSelectedSale] = useState(null);

  const [returnItems, setReturnItems] = useState({});
  const [reason, setReason] = useState("");

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);

      const [salesResponse, returnsResponse] =
        await Promise.all([
          api.get("/sales"),
          api.get("/returns"),
        ]);

      setSales(salesResponse.data.sales || []);
      setReturns(returnsResponse.data.returns || []);
    } catch (error) {
      console.error(error);
      setMessage({
        type: "error",
        text: "Failed to load returns data",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredSales = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return sales;

    return sales.filter((sale) => {
      return (
        sale.saleNumber?.toLowerCase().includes(value) ||
        sale.items?.some(
          (item) =>
            item.name?.toLowerCase().includes(value) ||
            item.sku?.toLowerCase().includes(value)
        )
      );
    });
  }, [sales, search]);

  const openReturn = (sale) => {
    const initial = {};

    sale.items.forEach((item) => {
      const available =
        Number(item.quantity || 0) -
        Number(item.returnedQuantity || 0);

      if (available > 0) {
        initial[item._id] = 0;
      }
    });

    setReturnItems(initial);
    setReason("");
    setMessage(null);
    setSelectedSale(sale);
  };

  const closeReturn = () => {
    if (processing) return;

    setSelectedSale(null);
    setReturnItems({});
    setReason("");
  };

  const updateReturnQuantity = (itemId, value, max) => {
    let quantity = Number(value);

    if (Number.isNaN(quantity)) {
      quantity = 0;
    }

    quantity = Math.max(
      0,
      Math.min(quantity, max)
    );

    setReturnItems((prev) => ({
      ...prev,
      [itemId]: quantity,
    }));
  };

  const selectedReturnItems = selectedSale
    ? selectedSale.items
        .filter((item) => Number(returnItems[item._id]) > 0)
        .map((item) => ({
          itemId: item._id,
          quantity: Number(returnItems[item._id]),
        }))
    : [];

  const refundTotal = selectedSale
    ? selectedSale.items.reduce((sum, item) => {
        const quantity =
          Number(returnItems[item._id]) || 0;

        return (
          sum +
          quantity * Number(item.sellingPrice || 0)
        );
      }, 0)
    : 0;

  const processReturn = async () => {
    if (!selectedSale) return;

    if (selectedReturnItems.length === 0) {
      setMessage({
        type: "error",
        text: "Select at least one item to return",
      });
      return;
    }

    try {
      setProcessing(true);
      setMessage(null);

      await api.post("/returns", {
        saleId: selectedSale._id,
        items: selectedReturnItems,
        reason,
      });

      setMessage({
        type: "success",
        text: "Return completed successfully",
      });

      await fetchData();

      setTimeout(() => {
        closeReturn();
      }, 700);
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error.response?.data?.message ||
          "Failed to process return",
      });
    } finally {
      setProcessing(false);
    }
  };

  const returnStats = useMemo(() => {
    const totalRefund = returns.reduce(
      (sum, item) =>
        sum + Number(item.totalRefund || 0),
      0
    );

    const itemsReturned = returns.reduce(
      (sum, item) =>
        sum +
        (item.items || []).reduce(
          (itemSum, product) =>
            itemSum + Number(product.quantity || 0),
          0
        ),
      0
    );

    return {
      count: returns.length,
      totalRefund,
      itemsReturned,
    };
  }, [returns]);

  return (
    <div className="returns-page">
      <div className="returns-header">
        <div>
          <div className="returns-kicker">
            <RotateCcw size={15} />
            RETURN MANAGEMENT
          </div>

          <h1>Returns</h1>

          <p>
            Process product returns and automatically restore
            inventory.
          </p>
        </div>
      </div>

      {message && !selectedSale && (
        <div
          className={`returns-alert ${message.type}`}
        >
          {message.type === "success" ? (
            <CheckCircle2 size={17} />
          ) : (
            <X size={17} />
          )}

          {message.text}
        </div>
      )}

      <div className="returns-stats">
        <div className="return-stat">
          <div className="return-stat-icon">
            <RotateCcw size={20} />
          </div>

          <div>
            <span>Total Returns</span>
            <strong>{returnStats.count}</strong>
          </div>
        </div>

        <div className="return-stat">
          <div className="return-stat-icon">
            <IndianRupee size={20} />
          </div>

          <div>
            <span>Total Refund</span>
            <strong>
              {formatCurrency(returnStats.totalRefund)}
            </strong>
          </div>
        </div>

        <div className="return-stat">
          <div className="return-stat-icon">
            <PackageCheck size={20} />
          </div>

          <div>
            <span>Items Returned</span>
            <strong>
              {returnStats.itemsReturned}
            </strong>
          </div>
        </div>
      </div>

      <div className="returns-card">
        <div className="returns-card-header">
          <div>
            <h2>Sales Available for Return</h2>
            <p>
              Find the original bill and select the items
              the customer wants to return.
            </p>
          </div>

          <div className="returns-search">
            <Search size={17} />

            <input
              placeholder="Search sale number, product or SKU..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
            />
          </div>
        </div>

        {loading ? (
          <div className="returns-loading">
            Loading sales...
          </div>
        ) : filteredSales.length === 0 ? (
          <div className="returns-empty">
            <Receipt size={30} />
            <h3>No sales found</h3>
            <p>
              Completed sales will appear here.
            </p>
          </div>
        ) : (
          <div className="returns-table-wrap">
            <table className="returns-table">
              <thead>
                <tr>
                  <th>SALE</th>
                  <th>DATE</th>
                  <th>ITEMS</th>
                  <th>TOTAL</th>
                  <th>STATUS</th>
                  <th></th>
                </tr>
              </thead>

              <tbody>
                {filteredSales.map((sale) => {
                  const hasReturnableItems =
                    sale.items?.some(
                      (item) =>
                        Number(item.quantity) >
                        Number(
                          item.returnedQuantity || 0
                        )
                    );

                  return (
                    <tr key={sale._id}>
                      <td>
                        <strong>
                          {sale.saleNumber}
                        </strong>
                      </td>

                      <td>
                        {formatDate(
                          sale.createdAt
                        )}
                      </td>

                      <td>
                        {sale.items?.reduce(
                          (sum, item) =>
                            sum +
                            Number(
                              item.quantity || 0
                            ),
                          0
                        )}
                      </td>

                      <td>
                        <strong>
                          {formatCurrency(
                            sale.totalAmount
                          )}
                        </strong>
                      </td>

                      <td>
                        <span
                          className={`return-sale-status ${String(
                            sale.status
                          ).toLowerCase()}`}
                        >
                          {sale.status}
                        </span>
                      </td>

                      <td>
                        <button
                          className="start-return-btn"
                          disabled={!hasReturnableItems}
                          onClick={() =>
                            openReturn(sale)
                          }
                        >
                          <RotateCcw size={15} />

                          {hasReturnableItems
                            ? "Start Return"
                            : "Fully Returned"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {returns.length > 0 && (
        <div className="returns-card previous-returns">
          <div className="returns-card-header">
            <div>
              <h2>Recent Returns</h2>
              <p>
                Previously processed customer returns.
              </p>
            </div>
          </div>

          <div className="returns-table-wrap">
            <table className="returns-table">
              <thead>
                <tr>
                  <th>RETURN</th>
                  <th>SALE</th>
                  <th>DATE</th>
                  <th>ITEMS</th>
                  <th>REFUND</th>
                  <th>REASON</th>
                </tr>
              </thead>

              <tbody>
                {returns.slice(0, 10).map((item) => (
                  <tr key={item._id}>
                    <td>
                      <strong>
                        {item.returnNumber}
                      </strong>
                    </td>

                    <td>
                      {item.sale?.saleNumber ||
                        "-"}
                    </td>

                    <td>
                      {formatDate(
                        item.createdAt
                      )}
                    </td>

                    <td>
                      {item.items?.reduce(
                        (sum, product) =>
                          sum +
                          Number(
                            product.quantity ||
                              0
                          ),
                        0
                      )}
                    </td>

                    <td className="refund-value">
                      {formatCurrency(
                        item.totalRefund
                      )}
                    </td>

                    <td>
                      {item.reason || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedSale && (
        <div className="return-modal-overlay">
          <div className="return-modal">
            <div className="return-modal-header">
              <div>
                <span>PROCESS RETURN</span>

                <h2>
                  {selectedSale.saleNumber}
                </h2>
              </div>

              <button
                className="return-close"
                onClick={closeReturn}
                disabled={processing}
              >
                <X size={20} />
              </button>
            </div>

            <div className="return-modal-info">
              <div>
                <span>Sale Date</span>
                <strong>
                  {formatDate(
                    selectedSale.createdAt
                  )}
                </strong>
              </div>

              <div>
                <span>Original Total</span>
                <strong>
                  {formatCurrency(
                    selectedSale.totalAmount
                  )}
                </strong>
              </div>
            </div>

            <div className="return-products">
              <h3>Select Products</h3>

              {selectedSale.items.map((item) => {
                const alreadyReturned =
                  Number(
                    item.returnedQuantity || 0
                  );

                const available =
                  Number(item.quantity) -
                  alreadyReturned;

                if (available <= 0) {
                  return (
                    <div
                      className="returned-product-row"
                      key={item._id}
                    >
                      <div>
                        <strong>
                          {item.name}
                        </strong>

                        <span>
                          {item.sku}
                        </span>
                      </div>

                      <span>
                        Fully returned
                      </span>
                    </div>
                  );
                }

                return (
                  <div
                    className="return-product-row"
                    key={item._id}
                  >
                    <div className="return-product-info">
                      <div className="return-product-icon">
                        <PackageCheck
                          size={18}
                        />
                      </div>

                      <div>
                        <strong>
                          {item.name}
                        </strong>

                        <span>
                          {item.sku}
                        </span>

                        <small>
                          ₹
                          {Number(
                            item.sellingPrice
                          ).toLocaleString(
                            "en-IN"
                          )}{" "}
                          · {available} available
                        </small>
                      </div>
                    </div>

                    <div className="return-qty">
                      <label>Return Qty</label>

                      <input
                        type="number"
                        min="0"
                        max={available}
                        value={
                          returnItems[
                            item._id
                          ] || 0
                        }
                        onChange={(e) =>
                          updateReturnQuantity(
                            item._id,
                            e.target.value,
                            available
                          )
                        }
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="return-reason">
              <label>
                Return Reason
              </label>

              <textarea
                rows="3"
                placeholder="Optional: Size issue, damaged, customer changed mind..."
                value={reason}
                onChange={(e) =>
                  setReason(e.target.value)
                }
              />
            </div>

            {message && (
              <div
                className={`returns-alert ${message.type}`}
              >
                {message.text}
              </div>
            )}

            <div className="return-bottom">
              <div>
                <span>Customer Refund</span>

                <strong>
                  {formatCurrency(
                    refundTotal
                  )}
                </strong>
              </div>

              <button
                className="process-return-btn"
                disabled={
                  processing ||
                  selectedReturnItems.length ===
                    0
                }
                onClick={processReturn}
              >
                {processing
                  ? "Processing..."
                  : "Complete Return"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Returns;