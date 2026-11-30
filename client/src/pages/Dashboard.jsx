import {
  IndianRupee,
  TrendingUp,
  ShoppingBag,
  Package,
  ArrowUpRight,
  Plus,
  ScanLine,
} from "lucide-react";

import StatCard from "../components/StatCard";
import { Link } from "react-router-dom";

function Dashboard() {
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

      <div className="stats-grid">
        <StatCard
          title="Today's Sales"
          value="₹0"
          subtitle="No sales recorded yet"
          icon={IndianRupee}
        />

        <StatCard
          title="Today's Profit"
          value="₹0"
          subtitle="Profit will appear here"
          icon={TrendingUp}
        />

        <StatCard
          title="Products Sold"
          value="0"
          subtitle="Units sold today"
          icon={ShoppingBag}
        />

        <StatCard
          title="Total Inventory"
          value="0"
          subtitle="Products in stock"
          icon={Package}
        />
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-card large-card">
          <div className="card-header">
            <div>
              <h2>Sales Overview</h2>
              <p>Track your store's sales performance</p>
            </div>

            <button className="period-button">
              Last 7 days
            </button>
          </div>

          <div className="chart-placeholder">
            <div className="empty-chart">
              <TrendingUp size={34} />
              <h3>No sales data yet</h3>
              <p>
                Sales analytics will appear here once you start making sales.
              </p>
            </div>
          </div>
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
      </div>
    </div>
  );
}

export default Dashboard;