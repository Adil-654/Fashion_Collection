import {
  Search,
  Bell,
  ChevronDown,
} from "lucide-react";

function Header() {
  return (
    <header className="header">
      <div className="header-search">
        <Search size={19} />

        <input
          type="text"
          placeholder="Search products, sales, customers..."
        />

        <span className="search-shortcut">⌘ K</span>
      </div>

      <div className="header-right">
        <button className="icon-button">
          <Bell size={20} />
          <span className="notification-dot"></span>
        </button>

        <div className="user-profile">
          <div className="avatar">AD</div>

          <div className="user-info">
            <strong>Admin</strong>
            <span>Administrator</span>
          </div>

          <ChevronDown size={17} />
        </div>
      </div>
    </header>
  );
}

export default Header;