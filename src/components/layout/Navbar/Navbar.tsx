
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../../features/auth/hooks/useAuth";
import "./Navbar.css";

const navigationItems = [
  { label: "الرئيسية", path: "/dashboard" },
  { label: "السفن", path: "/vessels" },
  { label: "الحاويات", path: "/containers" },
  { label: "الأرصفة", path: "/berths" },
  { label: "الموظفين", path: "/employees" },
];

export default function Navbar() {
  const { user, logout, isLoading } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const fullName = user
    ? `${user.firstName} ${user.lastName}`.trim()
    : "المستخدم";

  return (
    <header className="navbar">
      <div className="navbar__brand">
        <span className="navbar__logo">⚓</span>

        <div className="navbar__brand-text">
          <strong>نظام إدارة الموانئ الذكي</strong>
          <small>SMART PORT MANAGEMENT</small>
        </div>
      </div>

      <nav className="navbar__links" aria-label="القائمة الرئيسية">
        {navigationItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `navbar__link ${isActive ? "navbar__link--active" : ""}`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="navbar__actions">
        <button
          type="button"
          className="navbar__icon-button"
          aria-label="الإشعارات"
          title="الإشعارات"
        >
          ♧
        </button>

        <div className="navbar__profile">
          <span className="navbar__avatar">
            {user?.firstName?.charAt(0) || "م"}
          </span>

          <div className="navbar__user-info">
            <strong>{fullName}</strong>
            <small>{user?.role || "مستخدم"}</small>
          </div>
        </div>

        <button
          type="button"
          className="navbar__logout"
          onClick={handleLogout}
          disabled={isLoading}
        >
          {isLoading ? "جاري الخروج..." : "تسجيل الخروج"}
        </button>
      </div>
    </header>
  );
}
