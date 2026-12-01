
import { useEffect, useMemo, useState } from "react";

import {
  IndianRupee,
  TrendingUp,
  ShoppingBag,
  Package,
  ArrowUpRight,
  Plus,
  ScanLine,
  Receipt,
  RefreshCw,
} from "lucide-react";

import StatCard from "../components/StatCard";
import { Link } from "react-router-dom";
import api from "../services/api";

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

// Local date key: YYYY-MM-DD
const getDateKey = (date) => {
  const d = new Date(date);

  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

function Dashboard() {
  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError("");

      const [salesResponse, productsResponse] =
        await Promise.all([
          api.get("/sales"),
          api.get("/products"),
        ]);

      setSales(salesResponse.data.sales || []);
      setProducts(productsResponse.data.products || []);
    } catch (err) {
      console.error("DASHBOARD FETCH ERROR:", err);

      setError(
        err.response?.data?.message ||
          "Failed to load dashboard data"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Today's sales
  const todayStats = useMemo(() => {
    const today = getDateKey(new Date());

    const todaySales = sales.filter(
      (sale) => getDateKey(sale.createdAt) === today
    );

    const totalSales = todaySales.reduce(
      (sum, sale) =>
        sum + Number(sale.totalAmount || 0),
      0
    );

    const totalProfit = todaySales.reduce(
      (sum, sale) =>
        sum + Number(sale.totalProfit || 0),
      0
    );

    const productsSold = todaySales.reduce(
      (sum, sale) =>
        sum +
        (sale.items || []).reduce(
          (itemSum, item) =>
            itemSum + Number(item.quantity || 0),
          0
        ),
      0
    );

    return {
      totalSales,
      totalProfit,
      productsSold,
      bills: todaySales.length,
    };
  }, [sales]);

  // Total available stock
  const totalInventory = useMemo(() => {
    return products.reduce(
      (sum, product) =>
        sum + Number(product.quantity || 0),
      0
    );
  }, [products]);

  // Last 7 days sales chart
  const weeklySales = useMemo(() => {
    const result = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();

      date.setDate(date.getDate() - i);

      const dateKey = getDateKey(date);

      const daySales = sales.filter(
        (sale) =>
          getDateKey(sale.createdAt) === dateKey
      );

      const amount = daySales.reduce(
        (sum, sale) =>
          sum + Number(sale.totalAmount || 0),
        0
      );

      result.push({
        date: dateKey,
        day: date.toLocaleDateString("en-IN", {
          weekday: "short",
        }),
        amount,
      });
    }

    return result;
  }, [sales]);

  const maxWeeklySale = Math.max(
    ...weeklySales.map((day) => day.amount),
    1
  );

  // Latest 5 sales
  const recentSales = useMemo(() => {
    return [...sales]
      .sort(
        (a, b) =>
          new Date(b.createdAt) - new Date(a.createdAt)
      )
      .slice(0, 5);
  }, [sales]);

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="breadcrumb">Overview</p>
          <h1>Dashboard</h1>
          <p className="page-description">
            Welcome back. Here's what's happening in your store today.
          </p>
        </div>

        <div className="page-actions">
          <button
            className="btn"
            onClick={fetchDashboardData}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

          <Link to="/products/add" className="btn btn-primary">
            <Plus size={18} />
            Add Product
          </Link>

          <Link to="/scan-sell" className="btn btn-dark">
            <ScanLine size={18} />
            Scan & Sell
          </Link>
        </div>
      </div>

      {error && (
        <div
          style={{
            padding: "14px 18px",
            marginBottom: "20px",
            borderRadius: "10px",
            background: "#fff1f1",
            color: "#c62828",
            border: "1px solid #ffcaca",
          }}
        >
          {error}
        </div>
      )}

      <div className="stats-grid">
        <StatCard
          title="Today's Sales"
          value={
            loading
              ? "..."
              : formatCurrency(todayStats.totalSales)
          }
          subtitle={`${todayStats.bills} bills today`}
          icon={IndianRupee}
        />

        <StatCard
          title="Today's Profit"
          value={
            loading
              ? "..."
              : formatCurrency(todayStats.totalProfit)
          }
          subtitle="Profit earned today"
          icon={TrendingUp}
        />

        <StatCard
          title="Products Sold"
          value={
            loading ? "..." : todayStats.productsSold
          }
          subtitle="Units sold today"
          icon={ShoppingBag}
        />

        <StatCard
          title="Total Inventory"
          value={loading ? "..." : totalInventory}
          subtitle="Available units in stock"
          icon={Package}
        />
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-card large-card">
          <div className="card-header">
            <div>
              <h2>Sales Overview</h2>
              <p>Your sales performance over the last 7 days</p>
            </div>

            <span className="period-button">
              Last 7 days
            </span>
          </div>

          <div
            style={{
              padding: "25px 10px 10px",
              minHeight: "260px",
              display: "flex",
              alignItems: "flex-end",
              gap: "14px",
            }}
          >
            {loading ? (
              <p>Loading sales overview...</p>
            ) : (
              weeklySales.map((day) => {
                const barHeight =
                  day.amount > 0
                    ? Math.max(
                        (day.amount / maxWeeklySale) * 170,
                        8
                      )
                    : 4;

                return (
                  <div
                    key={day.date}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "flex-end",
                      gap: "10px",
                      height: "230px",
                    }}
                  >
                    <strong
                      style={{
                        fontSize: "11px",
                        color: "#555",
                        textAlign: "center",
                        wordBreak: "break-word",
                      }}
                    >
                      {day.amount > 0
                        ? formatCurrency(day.amount)
                        : ""}
                    </strong>

                    <div
                      title={`${day.day}: ${formatCurrency(day.amount)}`}
                      style={{
                        width: "100%",
                        maxWidth: "48px",
                        height: `${barHeight}px`,
                        minHeight: "4px",
                        borderRadius: "7px 7px 2px 2px",
                        background:
                          day.amount > 0
                            ? "#d62828"
                            : "#eeeeee",
                        transition: "height 0.3s ease",
                      }}
                    />

                    <span
                      style={{
                        fontSize: "12px",
                        color: "#777",
                      }}
                    >
                      {day.day}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {!loading &&
            weeklySales.every((day) => day.amount === 0) && (
              <p
                style={{
                  textAlign: "center",
                  color: "#888",
                  fontSize: "13px",
                  paddingBottom: "15px",
                }}
              >
                No sales recorded in the last 7 days.
              </p>
            )}
        </div>

        <div className="dashboard-card">
          <div className="card-header">
            <div>
              <h2>Quick Actions</h2>
              <p>Common store operations</p>
            </div>
          </div>

          <div className="quick-actions">
            <Link to="/products/add" className="quick-action">
              <div className="quick-icon">
                <Plus size={20} />
              </div>

              <div>
                <strong>Add Product</strong>
                <span>Add new inventory</span>
              </div>

              <ArrowUpRight size={18} />
            </Link>

            <Link to="/scan-sell" className="quick-action">
              <div className="quick-icon">
                <ScanLine size={20} />
              </div>

              <div>
                <strong>Scan & Sell</strong>
                <span>Start a new sale</span>
              </div>

              <ArrowUpRight size={18} />
            </Link>

            <Link to="/products" className="quick-action">
              <div className="quick-icon">
                <Package size={20} />
              </div>

              <div>
                <strong>View Products</strong>
                <span>Manage inventory</span>
              </div>

              <ArrowUpRight size={18} />
            </Link>
          </div>
        </div>
      </div>

      <div className="dashboard-card recent-card">
        <div className="card-header">
          <div>
            <h2>Recent Sales</h2>
            <p>Your latest transactions</p>
          </div>

          <Link to="/sales" className="view-all">
            View all
            <ArrowUpRight size={16} />
          </Link>
        </div>

        {loading ? (
          <div className="empty-state">
            <p>Loading recent sales...</p>
          </div>
        ) : recentSales.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <ShoppingBag size={25} />
            </div>

            <h3>No sales yet</h3>

            <p>
              Once you complete a sale, your recent transactions will appear
              here.
            </p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="sales-table">
              <thead>
                <tr>
                  <th>Sale Number</th>
                  <th>Date</th>
                  <th>Items</th>
                  <th>Payment</th>
                  <th>Total</th>
                  <th>Profit</th>
                </tr>
              </thead>

              <tbody>
                {recentSales.map((sale) => {
                  const profit = Number(sale.totalProfit || 0);

                  return (
                    <tr key={sale._id}>
                      <td>
                        <strong>{sale.saleNumber}</strong>
                      </td>

                      <td>{formatDate(sale.createdAt)}</td>

                      <td>
                        {(sale.items || []).reduce(
                          (sum, item) =>
                            sum + Number(item.quantity || 0),
                          0
                        )}
                      </td>

                      <td>{sale.paymentMethod}</td>

                      <td>
                        <strong>
                          {formatCurrency(sale.totalAmount)}
                        </strong>
                      </td>

                      <td>
                        <strong
                          style={{
                            color:
                              profit < 0 ? "#d71920" : "#16803c",
                          }}
                        >
                          {profit < 0 ? "-" : "+"}
                          {formatCurrency(Math.abs(profit))}
                        </strong>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
