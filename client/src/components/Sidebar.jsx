import {
  LayoutDashboard,
  Package,
  Boxes,
  ScanLine,
  ShoppingCart,
  RotateCcw,
  Truck,
  BarChart3,
  Users,
  Settings,
  LogOut,
  Shirt,
} from "lucide-react";

import { NavLink } from "react-router-dom";

const menuItems = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    path: "/",
  },
  {
    label: "Products",
    icon: Package,
    path: "/products",
  },
  {
    label: "Inventory",
    icon: Boxes,
    path: "/inventory",
  },
  {
    label: "Scan & Sell",
    icon: ScanLine,
    path: "/scan-sell",
  },
  {
    label: "Sales",
    icon: ShoppingCart,
    path: "/sales",
  },
  {
    label: "Returns",
    icon: RotateCcw,
    path: "/returns",
  },
  {
    label: "Suppliers",
    icon: Truck,
    path: "/suppliers",
  },
  {
    label: "Reports",
    icon: BarChart3,
    path: "/reports",
  },
  {
    label: "Users",
    icon: Users,
    path: "/users",
  },
];

const bottomItems = [
  {
    label: "Settings",
    icon: Settings,
    path: "/settings",
  },
];

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-logo">
          <Shirt size={23} />
        </div>

        <div>
          <h2>Fashion Collection</h2>
          <span>Retail Management</span>
        </div>
      </div>

      <div className="menu-section">
        <p className="menu-title">MAIN MENU</p>

        <nav>
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.label}
                to={item.path}
                className={({ isActive }) =>
                  `nav-item ${isActive ? "active" : ""}`
                }
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-bottom">
        {bottomItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.label}
              to={item.path}
              className={({ isActive }) =>
                `nav-item ${isActive ? "active" : ""}`
              }
            >
              <Icon size={19} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        <button className="logout-button">
          <LogOut size={19} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;