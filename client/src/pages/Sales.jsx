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
} from "lucide-react";

import api from "../services/api";
import "./sales.css";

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

function Sales() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [selectedSale, setSelectedSale] = useState(null);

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

  const filteredSales = useMemo(() => {
    return sales.filter((sale) => {
      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        !searchText ||
        sale.saleNumber?.toLowerCase().includes(searchText) ||
        sale.items?.some(
          (item) =>
            item.name?.toLowerCase().includes(searchText) ||
            item.sku?.toLowerCase().includes(searchText)
        );

      const matchesPayment =
        paymentFilter === "ALL" ||
        sale.paymentMethod === paymentFilter;

      return matchesSearch && matchesPayment;
    });
  }, [sales, search, paymentFilter]);

  const stats = useMemo(() => {
    const totalSales = filteredSales.reduce(
      (sum, sale) => sum + Number(sale.totalAmount || 0),
      0
    );

    const totalProfit = filteredSales.reduce(
      (sum, sale) => sum + Number(sale.totalProfit || 0),
      0
    );

    const productsSold = filteredSales.reduce(
      (sum, sale) =>
        sum +
        (sale.items || []).reduce(
          (itemSum, item) => itemSum + Number(item.quantity || 0),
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

  const clearFilters = () => {
    setSearch("");
    setPaymentFilter("ALL");
  };

  return (
    <div className="sales-page">
      <div className="sales-header">
        <div>
          <div className="sales-kicker">
            <Receipt size={15} />
            SALES MANAGEMENT
          </div>

          <h1>Sales History</h1>

          <p>
            Track completed bills, revenue, products sold and profit.
          </p>
        </div>

        <button className="sales-refresh-btn" onClick={fetchSales}>
          Refresh Sales
        </button>
      </div>

      <div className="sales-stats">
        <div className="sales-stat-card">
          <div className="sales-stat-icon">
            <Receipt size={21} />
          </div>

          <div>
            <span>Total Bills</span>
            <strong>{stats.bills}</strong>
          </div>
        </div>

        <div className="sales-stat-card">
          <div className="sales-stat-icon">
            <IndianRupee size={21} />
          </div>

          <div>
            <span>Total Sales</span>
            <strong>{formatCurrency(stats.totalSales)}</strong>
          </div>
        </div>

        <div className="sales-stat-card">
          <div className="sales-stat-icon">
            <TrendingUp size={21} />
          </div>

          <div>
            <span>Total Profit</span>
            <strong>{formatCurrency(stats.totalProfit)}</strong>
          </div>
        </div>

        <div className="sales-stat-card">
          <div className="sales-stat-icon">
            <ShoppingBag size={21} />
          </div>

          <div>
            <span>Products Sold</span>
            <strong>{stats.productsSold}</strong>
          </div>
        </div>
      </div>

      <div className="sales-content-card">
        <div className="sales-toolbar">
          <div className="sales-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search sale number, product or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="sales-filters">
            <button
              className={paymentFilter === "ALL" ? "active" : ""}
              onClick={() => setPaymentFilter("ALL")}
            >
              All
            </button>

            <button
              className={paymentFilter === "CASH" ? "active" : ""}
              onClick={() => setPaymentFilter("CASH")}
            >
              Cash
            </button>

            <button
              className={paymentFilter === "UPI" ? "active" : ""}
              onClick={() => setPaymentFilter("UPI")}
            >
              UPI
            </button>

            <button
              className={paymentFilter === "CARD" ? "active" : ""}
              onClick={() => setPaymentFilter("CARD")}
            >
              Card
            </button>
          </div>
        </div>

        {(search || paymentFilter !== "ALL") && (
          <div className="active-filter-bar">
            <span>
              Showing {filteredSales.length} of {sales.length} sales
            </span>

            <button onClick={clearFilters}>
              Clear filters
            </button>
          </div>
        )}

        {loading ? (
          <div className="sales-loading">
            <div className="sales-loader"></div>
            <p>Loading sales...</p>
          </div>
        ) : filteredSales.length === 0 ? (
          <div className="sales-empty">
            <div className="sales-empty-icon">
              <Receipt size={28} />
            </div>

            <h3>No sales found</h3>

            <p>
              {sales.length === 0
                ? "Completed sales will appear here."
                : "Try changing your search or payment filter."}
            </p>
          </div>
        ) : (
          <div className="sales-table-wrapper">
            <table className="sales-table">
              <thead>
                <tr>
                  <th>Sale</th>
                  <th>Date & Time</th>
                  <th>Items</th>
                  <th>Payment</th>
                  <th>Total</th>
                  <th>Profit</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>

              <tbody>
                {filteredSales.map((sale) => {
                  const PaymentIcon =
                    paymentConfig[sale.paymentMethod]?.icon ||
                    Receipt;

                  return (
                    <tr key={sale._id}>
                      <td>
                        <div className="sale-number">
                          {sale.saleNumber}
                        </div>
                      </td>

                      <td>
                        <div className="sale-date">
                          <CalendarDays size={15} />
                          {formatDate(sale.createdAt)}
                        </div>
                      </td>

                      <td>
                        <div className="sale-items">
                          <strong>
                            {sale.items?.reduce(
                              (sum, item) =>
                                sum + Number(item.quantity || 0),
                              0
                            )}
                          </strong>

                          <span>
                            {(sale.items || []).length === 1
                              ? "product"
                              : "products"}
                          </span>
                        </div>
                      </td>

                      <td>
                        <div className="payment-badge">
                          <PaymentIcon size={15} />
                          {paymentConfig[sale.paymentMethod]?.label ||
                            sale.paymentMethod}
                        </div>
                      </td>

                      <td>
                        <strong className="sale-total">
                          {formatCurrency(sale.totalAmount)}
                        </strong>
                      </td>

                      <td>
                        <span className="profit-value">
                          +{formatCurrency(sale.totalProfit)}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`sale-status ${String(
                            sale.status || "COMPLETED"
                          ).toLowerCase()}`}
                        >
                          {sale.status || "COMPLETED"}
                        </span>
                      </td>

                      <td>
                        <button
                          className="view-sale-btn"
                          onClick={() => setSelectedSale(sale)}
                        >
                          <Eye size={16} />
                          View
                          <ChevronRight size={15} />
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

      {selectedSale && (
        <div
          className="sale-modal-overlay"
          onClick={() => setSelectedSale(null)}
        >
          <div
            className="sale-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sale-modal-header">
              <div>
                <span>SALE DETAILS</span>
                <h2>{selectedSale.saleNumber}</h2>
              </div>

              <button
                className="modal-close-btn"
                onClick={() => setSelectedSale(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="sale-modal-meta">
              <div>
                <span>Date</span>
                <strong>
                  {formatDate(selectedSale.createdAt)}
                </strong>
              </div>

              <div>
                <span>Payment</span>
                <strong>
                  {paymentConfig[selectedSale.paymentMethod]?.label ||
                    selectedSale.paymentMethod}
                </strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{selectedSale.status || "COMPLETED"}</strong>
              </div>
            </div>

            <div className="sale-items-list">
              <div className="sale-items-title">
                <span>PRODUCT</span>
                <span>QTY</span>
                <span>SELLING</span>
                <span>PROFIT</span>
              </div>

              {(selectedSale.items || []).map((item, index) => (
                <div className="sale-detail-item" key={index}>
                  <div>
                    <strong>{item.name}</strong>
                    <span>{item.sku}</span>
                  </div>

                  <span>{item.quantity}</span>

                  <span>
                    {formatCurrency(
                      item.sellingPrice * item.quantity
                    )}
                  </span>

                  <span className="profit-value">
                    +{formatCurrency(item.profit)}
                  </span>
                </div>
              ))}
            </div>

            <div className="sale-summary">
              <div>
                <span>Subtotal</span>
                <strong>
                  {formatCurrency(selectedSale.subtotal)}
                </strong>
              </div>

              <div>
                <span>Discount</span>
                <strong>
                  -{formatCurrency(selectedSale.discount)}
                </strong>
              </div>

              <div className="final-total">
                <span>Total Paid</span>
                <strong>
                  {formatCurrency(selectedSale.totalAmount)}
                </strong>
              </div>

              <div className="final-profit">
                <span>Total Profit</span>
                <strong>
                  +{formatCurrency(selectedSale.totalProfit)}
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