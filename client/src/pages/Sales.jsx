import { useEffect, useMemo, useState } from "react";

import {
  Search,
  Receipt,
  CalendarDays,
  IndianRupee,
  TrendingUp,
  ShoppingBag,
  Eye,
  X,
  CreditCard,
  Smartphone,
  Banknote,
  ChevronRight,
  Check,
  AlertCircle,
} from "lucide-react";

import api from "../services/api";
import "./sales.css";

const formatCurrency = (amount) => {
  return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
};

const formatProfit = (amount) => {
  const value = Number(amount || 0);

  if (value < 0) {
    return `-₹${Math.abs(value).toLocaleString("en-IN")}`;
  }

  return `+₹${value.toLocaleString("en-IN")}`;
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

const formatShortDate = (date) => {
  if (!date) return "-";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const paymentConfig = {
  CASH: {
    label: "Cash",
    icon: Banknote,
  },
  UPI: {
    label: "UPI",
    icon: Smartphone,
  },
  CARD: {
    label: "Card",
    icon: CreditCard,
  },
  OTHER: {
    label: "Other",
    icon: Receipt,
  },
};

const getLocalDate = (date) => {
  const d = new Date(date);

  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getToday = () => {
  return getLocalDate(new Date());
};

const getYesterday = () => {
  const date = new Date();
  date.setDate(date.getDate() - 1);

  return getLocalDate(date);
};

const getDateBeforeDays = (days) => {
  const date = new Date();
  date.setDate(date.getDate() - days);

  return getLocalDate(date);
};

const getStartOfMonth = () => {
  const date = new Date(
    new Date().getFullYear(),
    new Date().getMonth(),
    1
  );

  return getLocalDate(date);
};

function Sales() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("ALL");

  const [selectedSale, setSelectedSale] = useState(null);

  // TOTAL / DATE
  const [viewMode, setViewMode] = useState("TOTAL");

  // Date range
  const [fromDate, setFromDate] = useState(getToday());
  const [toDate, setToDate] = useState(getToday());

  // Applied date range
  const [appliedFromDate, setAppliedFromDate] = useState(getToday());
  const [appliedToDate, setAppliedToDate] = useState(getToday());

  const [dateError, setDateError] = useState("");

  const fetchSales = async () => {
    try {
      setLoading(true);

      const response = await api.get("/sales");

      setSales(response.data.sales || []);
    } catch (error) {
      console.error("Failed to fetch sales:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSales();
  }, []);

  /*
    DATE RANGE FILTER
  */
  const dateFilteredSales = useMemo(() => {
    if (viewMode === "TOTAL") {
      return sales;
    }

    return sales.filter((sale) => {
      const saleDate = getLocalDate(sale.createdAt);

      if (
        appliedFromDate &&
        saleDate < appliedFromDate
      ) {
        return false;
      }

      if (
        appliedToDate &&
        saleDate > appliedToDate
      ) {
        return false;
      }

      return true;
    });
  }, [
    sales,
    viewMode,
    appliedFromDate,
    appliedToDate,
  ]);

  /*
    SEARCH + PAYMENT FILTER
  */
  const filteredSales = useMemo(() => {
    return dateFilteredSales.filter((sale) => {
      const searchText = search
        .toLowerCase()
        .trim();

      const matchesSearch =
        !searchText ||
        sale.saleNumber
          ?.toLowerCase()
          .includes(searchText) ||
        sale.items?.some(
          (item) =>
            item.name
              ?.toLowerCase()
              .includes(searchText) ||
            item.sku
              ?.toLowerCase()
              .includes(searchText)
        );

      const matchesPayment =
        paymentFilter === "ALL" ||
        sale.paymentMethod === paymentFilter;

      return (
        matchesSearch &&
        matchesPayment
      );
    });
  }, [
    dateFilteredSales,
    search,
    paymentFilter,
  ]);

  /*
    STATS
  */
  const stats = useMemo(() => {
    const totalSales =
      filteredSales.reduce(
        (sum, sale) =>
          sum +
          Number(
            sale.totalAmount || 0
          ),
        0
      );

    const totalProfit =
      filteredSales.reduce(
        (sum, sale) =>
          sum +
          Number(
            sale.totalProfit || 0
          ),
        0
      );

    const productsSold =
      filteredSales.reduce(
        (sum, sale) =>
          sum +
          (sale.items || []).reduce(
            (itemSum, item) =>
              itemSum +
              Number(
                item.quantity || 0
              ),
            0
          ),
        0
      );

    return {
      bills: filteredSales.length,
      totalSales,
      totalProfit,
      productsSold,
    };
  }, [filteredSales]);

  /*
    CLEAR SEARCH + PAYMENT FILTER
  */
  const clearFilters = () => {
    setSearch("");
    setPaymentFilter("ALL");
  };

  /*
    CHANGE TOTAL / DATE WISE
  */
  const handleViewModeChange = (mode) => {
    setViewMode(mode);

    if (mode === "DATE") {
      const today = getToday();

      setFromDate(today);
      setToDate(today);

      setAppliedFromDate(today);
      setAppliedToDate(today);

      setDateError("");
    }
  };

  /*
    APPLY DATE RANGE
  */
  const applyDateRange = () => {
    if (!fromDate || !toDate) {
      setDateError(
        "Please select both From and To dates."
      );
      return;
    }

    if (fromDate > toDate) {
      setDateError(
        "From date cannot be greater than To date."
      );
      return;
    }

    setDateError("");

    setAppliedFromDate(fromDate);
    setAppliedToDate(toDate);
  };

  /*
    QUICK DATE RANGE
  */
  const applyQuickRange = (type) => {
    let start = "";
    let end = getToday();

    if (type === "TODAY") {
      start = getToday();
      end = getToday();
    }

    if (type === "YESTERDAY") {
      start = getYesterday();
      end = getYesterday();
    }

    if (type === "LAST_7_DAYS") {
      start = getDateBeforeDays(6);
      end = getToday();
    }

    if (type === "THIS_MONTH") {
      start = getStartOfMonth();
      end = getToday();
    }

    setFromDate(start);
    setToDate(end);

    setAppliedFromDate(start);
    setAppliedToDate(end);

    setDateError("");
  };

  /*
    DATE RANGE DISPLAY
  */
  const dateRangeText = useMemo(() => {
    if (viewMode !== "DATE") {
      return "";
    }

    if (
      appliedFromDate === appliedToDate
    ) {
      return formatShortDate(
        appliedFromDate
      );
    }

    return `${formatShortDate(
      appliedFromDate
    )} - ${formatShortDate(
      appliedToDate
    )}`;
  }, [
    viewMode,
    appliedFromDate,
    appliedToDate,
  ]);

  return (
    <div className="sales-page">

      {/* HEADER */}
      <div className="sales-header">
        <div>
          <div className="sales-kicker">
            <Receipt size={15} />
            SALES MANAGEMENT
          </div>

          <h1>Sales History</h1>

          <p>
            Track completed bills, revenue,
            products sold and profit.
          </p>
        </div>

        <button
          className="sales-refresh-btn"
          onClick={fetchSales}
        >
          Refresh Sales
        </button>
      </div>

      {/* TOTAL / DATE WISE CONTROL */}
      <div className="sales-view-control">

        <div className="sales-view-left">

          <span className="sales-view-label">
            View Sales
          </span>

          <div className="sales-view-tabs">

            <button
              className={
                viewMode === "TOTAL"
                  ? "active"
                  : ""
              }
              onClick={() =>
                handleViewModeChange(
                  "TOTAL"
                )
              }
            >
              <Receipt size={16} />
              Total
            </button>

            <button
              className={
                viewMode === "DATE"
                  ? "active"
                  : ""
              }
              onClick={() =>
                handleViewModeChange(
                  "DATE"
                )
              }
            >
              <CalendarDays size={16} />
              Date Wise
            </button>

          </div>

        </div>

        {/* DATE RANGE */}
        {viewMode === "DATE" && (
          <div className="sales-date-range">

            <div className="sales-date-input">

              <label>
                From
              </label>

              <div>
                <CalendarDays size={16} />

                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => {
                    setFromDate(
                      e.target.value
                    );
                    setDateError("");
                  }}
                />
              </div>

            </div>

            <div className="sales-date-input">

              <label>
                To
              </label>

              <div>
                <CalendarDays size={16} />

                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => {
                    setToDate(
                      e.target.value
                    );
                    setDateError("");
                  }}
                />
              </div>

            </div>

            <button
              className="apply-date-btn"
              onClick={
                applyDateRange
              }
            >
              <Check size={16} />
              Apply
            </button>

          </div>
        )}

      </div>

      {/* QUICK DATE FILTERS */}
      {viewMode === "DATE" && (
        <div className="quick-date-filter">

          <span>
            Quick Range
          </span>

          <button
            onClick={() =>
              applyQuickRange(
                "TODAY"
              )
            }
          >
            Today
          </button>

          <button
            onClick={() =>
              applyQuickRange(
                "YESTERDAY"
              )
            }
          >
            Yesterday
          </button>

          <button
            onClick={() =>
              applyQuickRange(
                "LAST_7_DAYS"
              )
            }
          >
            Last 7 Days
          </button>

          <button
            onClick={() =>
              applyQuickRange(
                "THIS_MONTH"
              )
            }
          >
            This Month
          </button>

        </div>
      )}

      {/* DATE ERROR */}
      {viewMode === "DATE" &&
        dateError && (
          <div className="date-error">

            <AlertCircle size={17} />

            <span>
              {dateError}
            </span>

          </div>
        )}

      {/* SELECTED DATE RANGE INFO */}
      {viewMode === "DATE" && (
        <div className="selected-date-banner">

          <div>

            <CalendarDays size={18} />

            <span>
              Showing sales from{" "}
              <strong>
                {dateRangeText}
              </strong>
            </span>

          </div>

          <button
            onClick={() =>
              applyQuickRange(
                "TODAY"
              )
            }
          >
            Today
          </button>

        </div>
      )}

      {/* STATS */}
      <div className="sales-stats">

        {/* BILLS */}
        <div className="sales-stat-card">

          <div className="sales-stat-icon">
            <Receipt size={21} />
          </div>

          <div>

            <span>
              {viewMode === "DATE"
                ? "Bills"
                : "Total Bills"}
            </span>

            <strong>
              {stats.bills}
            </strong>

          </div>

        </div>

        {/* SALES */}
        <div className="sales-stat-card">

          <div className="sales-stat-icon">
            <IndianRupee size={21} />
          </div>

          <div>

            <span>
              {viewMode === "DATE"
                ? "Sales"
                : "Total Sales"}
            </span>

            <strong>
              {formatCurrency(
                stats.totalSales
              )}
            </strong>

          </div>

        </div>

        {/* PROFIT */}
        <div className="sales-stat-card">

          <div className="sales-stat-icon">
            <TrendingUp size={21} />
          </div>

          <div>

            <span>
              {viewMode === "DATE"
                ? "Profit"
                : "Total Profit"}
            </span>

            <strong
              className={
                stats.totalProfit <
                0
                  ? "negative"
                  : "positive"
              }
            >
              {formatProfit(
                stats.totalProfit
              )}
            </strong>

          </div>

        </div>

        {/* PRODUCTS SOLD */}
        <div className="sales-stat-card">

          <div className="sales-stat-icon">
            <ShoppingBag size={21} />
          </div>

          <div>

            <span>
              Products Sold
            </span>

            <strong>
              {stats.productsSold}
            </strong>

          </div>

        </div>

      </div>

      {/* CONTENT */}
      <div className="sales-content-card">

        {/* TOOLBAR */}
        <div className="sales-toolbar">

          <div className="sales-search">

            <Search size={18} />

            <input
              type="text"
              placeholder="Search sale number, product or SKU..."
              value={search}
              onChange={(e) =>
                setSearch(
                  e.target.value
                )
              }
            />

          </div>

          <div className="sales-filters">

            <button
              className={
                paymentFilter ===
                "ALL"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setPaymentFilter(
                  "ALL"
                )
              }
            >
              All
            </button>

            <button
              className={
                paymentFilter ===
                "CASH"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setPaymentFilter(
                  "CASH"
                )
              }
            >
              Cash
            </button>

            <button
              className={
                paymentFilter ===
                "UPI"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setPaymentFilter(
                  "UPI"
                )
              }
            >
              UPI
            </button>

            <button
              className={
                paymentFilter ===
                "CARD"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setPaymentFilter(
                  "CARD"
                )
              }
            >
              Card
            </button>

          </div>

        </div>

        {/* FILTER INFO */}
        {(search ||
          paymentFilter !==
            "ALL" ||
          viewMode === "DATE") && (
          <div className="active-filter-bar">

            <span>
              Showing{" "}
              <strong>
                {filteredSales.length}
              </strong>{" "}
              of{" "}
              {dateFilteredSales.length}{" "}
              sales
            </span>

            <button
              onClick={
                clearFilters
              }
            >
              Clear filters
            </button>

          </div>
        )}

        {/* LOADING */}
        {loading ? (
          <div className="sales-loading">

            <div className="sales-loader"></div>

            <p>
              Loading sales...
            </p>

          </div>

        ) : filteredSales.length ===
          0 ? (

          <div className="sales-empty">

            <div className="sales-empty-icon">
              <Receipt size={28} />
            </div>

            <h3>
              No sales found
            </h3>

            <p>
              {sales.length === 0
                ? "Completed sales will appear here."
                : viewMode ===
                  "DATE"
                ? `There are no sales between ${formatShortDate(
                    appliedFromDate
                  )} and ${formatShortDate(
                    appliedToDate
                  )}.`
                : "Try changing your search or payment filter."}
            </p>

          </div>

        ) : (

          <div className="sales-table-wrapper">

            <table className="sales-table">

              <thead>

                <tr>
                  <th>
                    Sale
                  </th>

                  <th>
                    Date & Time
                  </th>

                  <th>
                    Items
                  </th>

                  <th>
                    Payment
                  </th>

                  <th>
                    Total
                  </th>

                  <th>
                    Profit
                  </th>

                  <th>
                    Status
                  </th>

                  <th></th>
                </tr>

              </thead>

              <tbody>

                {filteredSales.map(
                  (sale) => {

                    const PaymentIcon =
                      paymentConfig[
                        sale.paymentMethod
                      ]?.icon ||
                      Receipt;

                    return (
                      <tr
                        key={
                          sale._id
                        }
                      >

                        {/* SALE */}
                        <td>

                          <div className="sale-number">
                            {
                              sale.saleNumber
                            }
                          </div>

                        </td>

                        {/* DATE */}
                        <td>

                          <div className="sale-date">

                            <CalendarDays
                              size={
                                15
                              }
                            />

                            {formatDate(
                              sale.createdAt
                            )}

                          </div>

                        </td>

                        {/* ITEMS */}
                        <td>

                          <div className="sale-items">

                            <strong>
                              {(
                                sale.items ||
                                []
                              ).reduce(
                                (
                                  sum,
                                  item
                                ) =>
                                  sum +
                                  Number(
                                    item.quantity ||
                                      0
                                  ),
                                0
                              )}
                            </strong>

                            <span>
                              {(
                                sale.items ||
                                []
                              ).length ===
                              1
                                ? "product"
                                : "products"}
                            </span>

                          </div>

                        </td>

                        {/* PAYMENT */}
                        <td>

                          <div className="payment-badge">

                            <PaymentIcon
                              size={
                                15
                              }
                            />

                            {paymentConfig[
                              sale.paymentMethod
                            ]?.label ||
                              sale.paymentMethod}

                          </div>

                        </td>

                        {/* TOTAL */}
                        <td>

                          <strong className="sale-total">
                            {formatCurrency(
                              sale.totalAmount
                            )}
                          </strong>

                        </td>

                        {/* PROFIT */}
                        <td>

                          <span
                            className={`profit-value ${
                              Number(
                                sale.totalProfit ||
                                  0
                              ) < 0
                                ? "negative"
                                : "positive"
                            }`}
                          >
                            {formatProfit(
                              sale.totalProfit
                            )}
                          </span>

                        </td>

                        {/* STATUS */}
                        <td>

                          <span
                            className={`sale-status ${String(
                              sale.status ||
                                "COMPLETED"
                            ).toLowerCase()}`}
                          >
                            {sale.status ||
                              "COMPLETED"}
                          </span>

                        </td>

                        {/* VIEW */}
                        <td>

                          <button
                            className="view-sale-btn"
                            onClick={() =>
                              setSelectedSale(
                                sale
                              )
                            }
                          >

                            <Eye
                              size={
                                16
                              }
                            />

                            View

                            <ChevronRight
                              size={
                                15
                              }
                            />

                          </button>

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

      {/* SALE DETAIL MODAL */}
      {selectedSale && (
        <div
          className="sale-modal-overlay"
          onClick={() =>
            setSelectedSale(
              null
            )
          }
        >

          <div
            className="sale-modal"
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            {/* MODAL HEADER */}
            <div className="sale-modal-header">

              <div>

                <span>
                  SALE DETAILS
                </span>

                <h2>
                  {
                    selectedSale.saleNumber
                  }
                </h2>

              </div>

              <button
                className="modal-close-btn"
                onClick={() =>
                  setSelectedSale(
                    null
                  )
                }
              >
                <X size={20} />
              </button>

            </div>

            {/* META */}
            <div className="sale-modal-meta">

              <div>

                <span>
                  Date
                </span>

                <strong>
                  {formatDate(
                    selectedSale.createdAt
                  )}
                </strong>

              </div>

              <div>

                <span>
                  Payment
                </span>

                <strong>
                  {paymentConfig[
                    selectedSale.paymentMethod
                  ]?.label ||
                    selectedSale.paymentMethod}
                </strong>

              </div>

              <div>

                <span>
                  Status
                </span>

                <strong>
                  {selectedSale.status ||
                    "COMPLETED"}
                </strong>

              </div>

            </div>

            {/* ITEMS */}
            <div className="sale-items-list">

              <div className="sale-items-title">

                <span>
                  PRODUCT
                </span>

                <span>
                  QTY
                </span>

                <span>
                  SELLING
                </span>

                <span>
                  PROFIT
                </span>

              </div>

              {(selectedSale.items ||
                []).map(
                (
                  item,
                  index
                ) => (

                  <div
                    className="sale-detail-item"
                    key={
                      index
                    }
                  >

                    <div>

                      <strong>
                        {
                          item.name
                        }
                      </strong>

                      <span>
                        {
                          item.sku
                        }
                      </span>

                    </div>

                    <span>
                      {
                        item.quantity
                      }
                    </span>

                    <span>
                      {formatCurrency(
                        Number(
                          item.sellingPrice ||
                            0
                        ) *
                          Number(
                            item.quantity ||
                              0
                          )
                      )}
                    </span>

                    <span
                      className={`profit-value ${
                        Number(
                          item.profit ||
                            0
                        ) < 0
                          ? "negative"
                          : "positive"
                      }`}
                    >
                      {formatProfit(
                        item.profit
                      )}
                    </span>

                  </div>

                )
              )}

            </div>

            {/* SUMMARY */}
            <div className="sale-summary">

              <div>

                <span>
                  Subtotal
                </span>

                <strong>
                  {formatCurrency(
                    selectedSale.subtotal
                  )}
                </strong>

              </div>

              <div>

                <span>
                  Discount
                </span>

                <strong>
                  -
                  {formatCurrency(
                    selectedSale.discount
                  )}
                </strong>

              </div>

              <div className="final-total">

                <span>
                  Total Paid
                </span>

                <strong>
                  {formatCurrency(
                    selectedSale.totalAmount
                  )}
                </strong>

              </div>

              <div className="final-profit">

                <span>
                  Total Profit
                </span>

                <strong
                  className={
                    Number(
                      selectedSale.totalProfit ||
                        0
                    ) < 0
                      ? "negative"
                      : "positive"
                  }
                >
                  {formatProfit(
                    selectedSale.totalProfit
                  )}
                </strong>

              </div>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}

export default Sales;