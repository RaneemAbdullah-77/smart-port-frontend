import { useSyncExternalStore } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  getUnreadIncomingCount,
  subscribeNotificationsStore,
} from '../services/notificationsService'

export default function NotificationsSubNav() {
  const location = useLocation()
  const unreadCount = useSyncExternalStore(
    subscribeNotificationsStore,
    getUnreadIncomingCount,
    getUnreadIncomingCount,
  )

  const isPreviewMode = location.pathname.endsWith('-preview')
  const incomingPath = isPreviewMode
    ? '/notifications/incoming-preview'
    : '/notifications/incoming'
  const outgoingPath = isPreviewMode
    ? '/notifications/outgoing-preview'
    : '/notifications/outgoing'

  const isIncomingActive = location.pathname.includes('/notifications/incoming')
  const isOutgoingActive = location.pathname.includes('/notifications/outgoing')

  return (
    <nav
      className="notif-subnav"
      aria-label="التنقل بين الإخطارات الواردة والصادرة"
    >
      <div className="notif-subnav__track">
        <Link
          to={incomingPath}
          className={`notif-subnav__tab ${
            isIncomingActive ? 'notif-subnav__tab--active' : ''
          }`}
          aria-current={isIncomingActive ? 'page' : undefined}
        >
          <svg
            className="notif-subnav__icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
            <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
          </svg>
          <span>الإخطارات الواردة</span>
          <span
            className={`notif-subnav__badge ${
              unreadCount === 0 ? 'notif-subnav__badge--zero' : ''
            }`}
            aria-label={`${unreadCount} إخطار غير مقروء`}
          >
            {unreadCount}
          </span>
        </Link>

        <Link
          to={outgoingPath}
          className={`notif-subnav__tab ${
            isOutgoingActive ? 'notif-subnav__tab--active' : ''
          }`}
          aria-current={isOutgoingActive ? 'page' : undefined}
        >
          <svg
            className="notif-subnav__icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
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
    </nav>
  )
}
