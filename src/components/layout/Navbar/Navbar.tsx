import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../../features/auth/hooks/useAuth";
import {
  getRecentIncomingSummaries,
  getUnreadIncomingCount,
  subscribeNotificationsStore,
  type NotificationSummaryItem,
} from "../../../features/notifications/services/notificationsService";
import "./Navbar.css";

interface NavigationItem {
  label: string;
  path: string;
  previewPath?: string;
}

type NavbarPopoverId =
  | "contact"
  | "profile"
  | "info"
  | "notifications"
  | "settings"
  | null;

const navigationItems: NavigationItem[] = [
  { label: "الرئيسية", path: "/dashboard", previewPath: "/dashboard-preview" },
  { label: "السفن", path: "/vessels" },
  { label: "الحاويات", path: "/containers" },
  { label: "الموظفون", path: "/employees", previewPath: "/employees-preview" },
  { label: "الأرصفة", path: "/berths" },
];

const PRIORITY_LABELS: Record<NotificationSummaryItem["priority"], string> = {
  urgent: "عاجل",
  high: "مرتفعة",
  medium: "متوسطة",
  low: "منخفضة",
};

function formatNotificationTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  const diffMs = Date.now() - date.getTime();
  if (diffMs < 60_000) {
    return "الآن";
  }

  const diffMinutes = Math.floor(diffMs / 60_000);
  if (diffMinutes < 60) {
    if (diffMinutes === 1) return "منذ دقيقة";
    if (diffMinutes === 2) return "منذ دقيقتين";
    if (diffMinutes <= 10) return `منذ ${diffMinutes} دقائق`;
    return `منذ ${diffMinutes} دقيقة`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    if (diffHours === 1) return "منذ ساعة";
    if (diffHours === 2) return "منذ ساعتين";
    if (diffHours <= 10) return `منذ ${diffHours} ساعات`;
    return `منذ ${diffHours} ساعة`;
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "أمس";
  if (diffDays === 2) return "منذ يومين";
  if (diffDays < 7) return `منذ ${diffDays} أيام`;

  return new Intl.DateTimeFormat("ar-EG", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default function Navbar() {
  const { user, logout, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const currentRoute = `${location.pathname}${location.search}`;
  const [activePopover, setActivePopover] = useState<NavbarPopoverId>(null);
  const [lastRoute, setLastRoute] = useState(currentRoute);
  const [unreadCount, setUnreadCount] = useState<number>(() =>
    getUnreadIncomingCount()
  );
  const [recentNotifications, setRecentNotifications] = useState<
    NotificationSummaryItem[]
  >(() => getRecentIncomingSummaries(4));

  if (lastRoute !== currentRoute) {
    setLastRoute(currentRoute);
    if (activePopover !== null) {
      setActivePopover(null);
    }
  }

  const triggerRefs = useRef<
    Partial<Record<Exclude<NavbarPopoverId, null>, HTMLButtonElement | null>>
  >({});

  const isPreviewMode = location.pathname.endsWith("-preview");
  const isNotificationsRoute = location.pathname.startsWith("/notifications");
  const employeesPath = isPreviewMode ? "/employees-preview" : "/employees";
  const incomingNotificationsPath = isPreviewMode
    ? "/notifications/incoming-preview"
    : "/notifications/incoming";
  const outgoingNotificationsPath = isPreviewMode
    ? "/notifications/outgoing-preview"
    : "/notifications/outgoing";

  useEffect(() => {
    const syncNotifications = () => {
      setUnreadCount(getUnreadIncomingCount());
      setRecentNotifications(getRecentIncomingSummaries(4));
    };

    const unsubscribe = subscribeNotificationsStore(syncNotifications);
    window.addEventListener("storage", syncNotifications);

    return () => {
      unsubscribe();
      window.removeEventListener("storage", syncNotifications);
    };
  }, []);

  useEffect(() => {
    if (activePopover === null) {
      return;
    }

    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest("[data-navbar-popover-root]")) {
        setActivePopover(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        const trigger = triggerRefs.current[activePopover];
        setActivePopover(null);
        trigger?.focus();
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [activePopover]);

  const handleTogglePopover = (popoverId: Exclude<NavbarPopoverId, null>) => {
    const nextPopover = activePopover === popoverId ? null : popoverId;
    if (nextPopover === "notifications") {
      setUnreadCount(getUnreadIncomingCount());
      setRecentNotifications(getRecentIncomingSummaries(4));
    }
    setActivePopover(nextPopover);
  };

  const handleClosePopover = () => {
    setActivePopover(null);
  };

  const handleNotificationItemClick = () => {
    setActivePopover(null);
    navigate(incomingNotificationsPath);
  };

  const handleLogout = async () => {
    setActivePopover(null);
    await logout();
    navigate("/login", { replace: true });
  };

  const displayName = user
    ? `${user.firstName} ${user.lastName}`.trim() || "المدير: أحمد مصطفى"
    : "المدير: أحمد مصطفى";
  const displayRole = user?.role || "غرفة التحكم الرئيسية";
  const displayEmail = user?.email || "ops-control@alexport.gov.eg";
  const avatarInitial = user?.firstName?.charAt(0) || "أ";

  return (
    <header className="navbar">
      {/* Right side (RTL start): Alexandria International Port Brand */}
      <div className="navbar__brand">
        <span className="navbar__logo" aria-hidden="true">
          <svg
            className="navbar__logo-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="5" r="2.2" />
            <line x1="12" y1="7.2" x2="12" y2="20" />
            <line x1="8" y1="11" x2="16" y2="11" />
            <path d="M5 13a7 7 0 0 0 14 0" />
            <polyline points="3.5 14.5 5 13 6.5 14.5" />
            <polyline points="17.5 14.5 19 13 20.5 14.5" />
          </svg>
        </span>

        <div className="navbar__brand-text">
          <strong>إدارة ميناء الإسكندرية الدولي</strong>
          <small>ALEXANDRIA INTERNATIONAL PORT</small>
        </div>
      </div>

      {/* Center: Pure Typography Nav Links */}
      <nav className="navbar__links" aria-label="القائمة الرئيسية">
        {navigationItems.map((item) => {
          const targetPath =
            isPreviewMode && item.previewPath ? item.previewPath : item.path;

          return (
            <NavLink
              key={item.path}
              to={targetPath}
              onClick={handleClosePopover}
              className={({ isActive }) =>
                `navbar__link ${isActive ? "navbar__link--active" : ""}`
              }
            >
              {item.label}
            </NavLink>
          );
        })}

        <div className="navbar__nav-popover-wrap" data-navbar-popover-root="contact">
          <button
            ref={(el) => {
              triggerRefs.current.contact = el;
            }}
            type="button"
            className={`navbar__link navbar__link--button ${
              activePopover === "contact" ? "navbar__link--open" : ""
            }`}
            aria-haspopup="dialog"
            aria-expanded={activePopover === "contact"}
            aria-controls="navbar-contact-popover"
            onClick={() => handleTogglePopover("contact")}
          >
            تواصل معنا
          </button>

          {activePopover === "contact" && (
            <section
              id="navbar-contact-popover"
              className="navbar__popover navbar__popover--contact"
              role="dialog"
              aria-label="معلومات التواصل وغرفة التحكم"
            >
              <header className="navbar__popover-header">
                <div className="navbar__popover-heading">
                  <strong>غرفة التحكم والتواصل</strong>
                  <span className="navbar__popover-count">متاح 24/7</span>
                </div>
              </header>

              <div className="navbar__popover-body">
                <p className="navbar__popover-desc">
                  للتنسيق التشغيلي الفوري أو الإبلاغ عن طوارئ الأرصفة والحاويات، تواصل مع مركز العمليات البحرية:
                </p>

                <dl className="navbar__info-list">
                  <div className="navbar__info-row">
                    <dt>خط العمليات الساخن</dt>
                    <dd dir="ltr">+20 3 4800999</dd>
                  </div>
                  <div className="navbar__info-row">
                    <dt>قناة الاتصال البحري</dt>
                    <dd dir="ltr">VHF Ch. 16 / 12</dd>
                  </div>
                  <div className="navbar__info-row">
                    <dt>البريد التشغيلي</dt>
                    <dd dir="ltr">ops@alexport.gov.eg</dd>
                  </div>
                  <div className="navbar__info-row">
                    <dt>الموقع</dt>
                    <dd>باب 10 — ميناء الإسكندرية الدولي</dd>
                  </div>
                </dl>
              </div>
            </section>
          )}
        </div>
      </nav>

      {/* Left side (RTL end): Profile + Vertical Divider + 3 Circular Utility Buttons */}
      <div className="navbar__actions">
        {/* User Profile Trigger + Popover */}
        <div className="navbar__popover-anchor" data-navbar-popover-root="profile">
          <button
            ref={(el) => {
              triggerRefs.current.profile = el;
            }}
            type="button"
            className={`navbar__profile-trigger ${
              activePopover === "profile" ? "navbar__profile-trigger--active" : ""
            }`}
            aria-label="حساب المستخدم"
            aria-haspopup="dialog"
            aria-expanded={activePopover === "profile"}
            aria-controls="navbar-profile-popover"
            onClick={() => handleTogglePopover("profile")}
          >
            <span className="navbar__avatar" aria-hidden="true">
              {avatarInitial}
            </span>

            <span className="navbar__user-info">
              <strong>{displayName}</strong>
              <small>{displayRole}</small>
            </span>
          </button>

          {activePopover === "profile" && (
            <section
              id="navbar-profile-popover"
              className="navbar__popover navbar__popover--compact"
              role="dialog"
              aria-label="تفاصيل الحساب"
            >
              <div className="navbar__profile-card">
                <span className="navbar__avatar navbar__avatar--lg" aria-hidden="true">
                  {avatarInitial}
                </span>
                <div className="navbar__profile-card-meta">
                  <strong>{displayName}</strong>
                  <span>{displayRole}</span>
                  <small dir="ltr">{displayEmail}</small>
                </div>
              </div>

              <div className="navbar__popover-menu-footer">
                <button
                  type="button"
                  className="navbar__popover-logout-btn"
                  onClick={handleLogout}
                  disabled={isLoading}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  <span>{isLoading ? "جاري الخروج..." : "تسجيل الخروج"}</span>
                </button>
              </div>
            </section>
          )}
        </div>

        <span className="navbar__divider" aria-hidden="true" />

        {/* 3 Circular Utility Buttons in exact RTL order: Info -> Bell -> Settings */}
        <div className="navbar__utility-group">
          {/* 1. Info (i inside circle) */}
          <div className="navbar__popover-anchor" data-navbar-popover-root="info">
            <button
              ref={(el) => {
                triggerRefs.current.info = el;
              }}
              type="button"
              className={`navbar__icon-button ${
                activePopover === "info" ? "navbar__icon-button--active" : ""
              }`}
              aria-label="معلومات النظام"
              aria-haspopup="dialog"
              aria-expanded={activePopover === "info"}
              aria-controls="navbar-info-popover"
              title="معلومات النظام"
              onClick={() => handleTogglePopover("info")}
            >
              <svg
                className="navbar__utility-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9.25" />
                <line x1="12" y1="16" x2="12" y2="11.5" />
                <circle cx="12" cy="8.2" r="0.9" fill="currentColor" stroke="none" />
              </svg>
            </button>

            {activePopover === "info" && (
              <section
                id="navbar-info-popover"
                className="navbar__popover navbar__popover--info"
                role="dialog"
                aria-label="معلومات النظام"
              >
                <header className="navbar__popover-header">
                  <div className="navbar__popover-heading">
                    <strong>نظام إدارة ميناء الإسكندرية الذكي</strong>
                    <span className="navbar__popover-count">v2.4</span>
                  </div>
                </header>

                <div className="navbar__popover-body">
                  <p className="navbar__popover-desc">
                    منصة تشغيلية متكاملة لمتابعة حركة السفن، ساحة الحاويات، إدارة الموظفين، وسجل الإخطارات الرسمية.
                  </p>

                  <dl className="navbar__info-list">
                    <div className="navbar__info-row">
                      <dt>حالة الخدمة</dt>
                      <dd className="navbar__status-online">يعمل بكفاءة</dd>
                    </div>
                    <div className="navbar__info-row">
                      <dt>الدعم الفني</dt>
                      <dd dir="ltr">support@alexport.gov.eg</dd>
                    </div>
                    <div className="navbar__info-row">
                      <dt>تحويلة الدعم</dt>
                      <dd dir="ltr">Ext. 1044</dd>
                    </div>
                  </dl>
                </div>
              </section>
            )}
          </div>

          {/* 2. Notifications Bell + Orange Dot */}
          <div
            className="navbar__popover-anchor"
            data-navbar-popover-root="notifications"
          >
            <button
              ref={(el) => {
                triggerRefs.current.notifications = el;
              }}
              type="button"
              className={`navbar__icon-button ${
                isNotificationsRoute ? "navbar__icon-button--route-active" : ""
              } ${
                activePopover === "notifications"
                  ? "navbar__icon-button--active"
                  : ""
              }`}
              aria-label={
                unreadCount > 0
                  ? `الإخطارات (${unreadCount} غير مقروءة)`
                  : "الإخطارات"
              }
              aria-haspopup="dialog"
              aria-expanded={activePopover === "notifications"}
              aria-controls="navbar-notifications-popover"
              title="الإخطارات"
              onClick={() => handleTogglePopover("notifications")}
            >
              <svg
                className="navbar__utility-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.17V11a6 6 0 1 0-12 0v3.17a2 2 0 0 1-.6 1.43L4 17h5" />
                <path d="M9.5 17a2.5 2.5 0 0 0 5 0" />
              </svg>

              {unreadCount > 0 && (
                <span className="navbar__notif-dot" aria-hidden="true" />
              )}
            </button>

            {activePopover === "notifications" && (
              <section
                id="navbar-notifications-popover"
                className="navbar__popover navbar__popover--notifications"
                role="dialog"
                aria-label="الإخطارات السريعة"
              >
                <header className="navbar__popover-header">
                  <div className="navbar__popover-heading">
                    <strong>آخر الإخطارات</strong>
                    <span
                      className={`navbar__popover-count ${
                        unreadCount === 0 ? "navbar__popover-count--zero" : ""
                      }`}
                    >
                      {unreadCount > 0
                        ? `${unreadCount} غير مقروءة`
                        : "الكل مقروء"}
                    </span>
                  </div>
                </header>

                <div className="navbar__popover-list">
                  {recentNotifications.length === 0 ? (
                    <div className="navbar__popover-empty">
                      <p>لا توجد إخطارات واردة حالياً</p>
                      <small>
                        ستظهر الإخطارات التشغيلية الجديدة هنا فور وصولها
                      </small>
                    </div>
                  ) : (
                    recentNotifications.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`navbar__popover-item navbar__popover-item--priority-${
                          item.priority
                        } ${
                          !item.isRead ? "navbar__popover-item--unread" : ""
                        }`}
                        onClick={handleNotificationItemClick}
                      >
                        <div className="navbar__popover-item-top">
                          <span
                            className={`navbar__popover-dot ${
                              !item.isRead
                                ? `navbar__popover-dot--unread navbar__popover-dot--${item.priority}`
                                : ""
                            }`}
                            aria-hidden="true"
                          />
                          <span className="navbar__popover-item-title">
                            {item.title}
                          </span>
                          <span
                            className={`navbar__popover-priority navbar__popover-priority--${item.priority}`}
                          >
                            {PRIORITY_LABELS[item.priority]}
                          </span>
                        </div>

                        <p className="navbar__popover-item-summary">
                          {item.summary}
                        </p>

                        <span className="navbar__popover-item-time">
                          {formatNotificationTime(item.createdAt)}
                        </span>
                      </button>
                    ))
                  )}
                </div>

                <footer className="navbar__popover-footer">
                  <Link
                    to={incomingNotificationsPath}
                    className="navbar__popover-footer-link navbar__popover-footer-link--primary"
                    onClick={handleClosePopover}
                  >
                    الإخطارات الواردة
                  </Link>
                  <Link
                    to={outgoingNotificationsPath}
                    className="navbar__popover-footer-link navbar__popover-footer-link--secondary"
                    onClick={handleClosePopover}
                  >
                    سجل الإخطارات الصادرة
                  </Link>
                </footer>
              </section>
            )}
          </div>

          {/* 3. Settings Gear */}
          <div
            className="navbar__popover-anchor"
            data-navbar-popover-root="settings"
          >
            <button
              ref={(el) => {
                triggerRefs.current.settings = el;
              }}
              type="button"
              className={`navbar__icon-button ${
                activePopover === "settings" ? "navbar__icon-button--active" : ""
              }`}
              aria-label="الإعدادات والوصول السريع"
              aria-haspopup="dialog"
              aria-expanded={activePopover === "settings"}
              aria-controls="navbar-settings-popover"
              title="الإعدادات"
              onClick={() => handleTogglePopover("settings")}
            >
              <svg
                className="navbar__utility-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.85"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
              </svg>
            </button>

            {activePopover === "settings" && (
              <section
                id="navbar-settings-popover"
                className="navbar__popover navbar__popover--compact"
                role="dialog"
                aria-label="الإعدادات والوصول السريع"
              >
                <header className="navbar__popover-header">
                  <div className="navbar__popover-heading">
                    <strong>الإعدادات والوصول السريع</strong>
                  </div>
                </header>

                <div className="navbar__settings-menu">
                  <Link
                    to={employeesPath}
                    className="navbar__settings-item"
                    onClick={handleClosePopover}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                    <span>إدارة الموظفين</span>
                  </Link>

                  <Link
                    to={incomingNotificationsPath}
                    className="navbar__settings-item"
                    onClick={handleClosePopover}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
                      <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11Z" />
                    </svg>
                    <span>الإخطارات الواردة</span>
                    {unreadCount > 0 && (
                      <span className="navbar__settings-badge">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}
                  </Link>

                  <Link
                    to={outgoingNotificationsPath}
                    className="navbar__settings-item"
                    onClick={handleClosePopover}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <line x1="22" y1="2" x2="11" y2="13" />
                      <polygon points="22 2 15 22 11 13 2 9 22 2" />
                    </svg>
                    <span>سجل الإخطارات الصادرة</span>
                  </Link>
                </div>

                <div className="navbar__popover-menu-footer">
                  <button
                    type="button"
                    className="navbar__popover-logout-btn"
                    onClick={handleLogout}
                    disabled={isLoading}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                    <span>{isLoading ? "جاري الخروج..." : "تسجيل الخروج"}</span>
                  </button>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
