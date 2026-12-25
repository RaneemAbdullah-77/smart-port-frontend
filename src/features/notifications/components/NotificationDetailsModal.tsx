import { Button, Modal, StatusBadge } from '../../../components/common'
import {
  resolveOptionLabel,
  type FilterMeta,
} from '../../../shared/dynamic-table'
import type {
  IncomingNotificationRecord,
  OutgoingNotificationRecord,
} from '../types/notification.types'
import {
  extractBeneficiaryDisplay,
  formatIncomingDateTime,
  formatOutgoingDateTime,
  getBeneficiaryTone,
  getNoticeStatusStyle,
} from '../utils/notificationFormatters'

type NotificationDetailsModalProps =
  | {
      mode: 'incoming'
      isOpen: boolean
      onClose: () => void
      notification: IncomingNotificationRecord | null
      filters?: FilterMeta[]
      loading?: boolean
      error?: string | null
      onEdit?: (notification: IncomingNotificationRecord) => void
      onDelete?: (notification: IncomingNotificationRecord) => void
    }
  | {
      mode: 'outgoing'
      isOpen: boolean
      onClose: () => void
      notification: OutgoingNotificationRecord | null
      filters?: FilterMeta[]
      loading?: boolean
      error?: string | null
      onEdit?: (notification: OutgoingNotificationRecord) => void
      onDelete?: (notification: OutgoingNotificationRecord) => void
    }

export default function NotificationDetailsModal(
  props: NotificationDetailsModalProps,
) {
  const {
    isOpen,
    onClose,
    notification,
    filters = [],
    loading = false,
    error = null,
  } = props

  if (!isOpen) {
    return null
  }

  const modalTitle =
    props.mode === 'incoming'
      ? 'تفاصيل الإخطار الوارد'
      : 'تفاصيل الإخطار الصادر'

  if (!notification) {
    return (
      <Modal isOpen={isOpen} onClose={onClose} title={modalTitle} size="md">
        <div className="notif-details" dir="rtl">
          {loading && (
            <div className="notif-details__loading" role="status">
              <span className="notif-spinner" aria-hidden="true" />
              <span>جارٍ تحميل تفاصيل الإخطار...</span>
            </div>
          )}
          {error && (
            <div
              className="notif-alert-callout notif-alert-callout--danger"
              role="alert"
            >
              <strong>تعذر تحميل التفاصيل:</strong>
              <span>{error}</span>
            </div>
          )}
          <div className="notif-details__footer">
            <span />
            <Button variant="secondary" size="sm" onClick={onClose}>
              إغلاق
            </Button>
          </div>
        </div>
      </Modal>
    )
  }

  if (props.mode === 'incoming') {
    const item = props.notification
    if (!item) return null

    const typeLabel =
      item.notificationTypeName ||
      resolveOptionLabel('notificationType', item.notificationType, filters) ||
      item.notificationType
    const senderLabel =
      item.senderPartyName ||
      resolveOptionLabel('senderPartyId', item.senderPartyId, filters) ||
      `جهة #${item.senderPartyId}`
    const voyageLabel =
      resolveOptionLabel('voyageId', item.voyageId, filters) ||
      `رحلة #${item.voyageId}`
    const statusLabel =
      item.statusName ||
      resolveOptionLabel('status', item.status, filters) ||
      item.status
    const statusStyle = getNoticeStatusStyle(item.status, statusLabel)

    return (
      <Modal isOpen={isOpen} onClose={onClose} title={modalTitle} size="md">
        <div className="notif-details" dir="rtl">
          {error && (
            <div
              className="notif-alert-callout notif-alert-callout--danger"
              role="alert"
            >
              <strong>تنبيه:</strong>
              <span>{error}</span>
            </div>
          )}

          <div className="notif-details__badges">
            <span className="notif-code-chip">
              <bdi>{item.notificationNumber}</bdi>
            </span>

            <span
              className={`notif-status-pill notif-status-pill--${statusStyle.pillVariant}`}
            >
              <StatusBadge
                status={statusStyle.badgeStatus}
                label={statusLabel}
              />
            </span>

            {loading && (
              <span className="notif-details__syncing">جارٍ التحديث...</span>
            )}
          </div>

          <h3 className="notif-details__title">{typeLabel}</h3>

          <div className="notif-details__meta-grid">
            <div className="notif-details__meta-item">
              <span className="notif-details__meta-label">
                معرف الإخطار الوارد
              </span>
              <strong className="notif-tabular">
                <bdi>#{item.incomingNotificationId}</bdi>
              </strong>
              <span className="notif-details__meta-sub">
                رقم الإخطار: <bdi>{item.notificationNumber}</bdi>
              </span>
            </div>

            <div className="notif-details__meta-item">
              <span className="notif-details__meta-label">الجهة المرسلة</span>
              <strong>{senderLabel}</strong>
              <span className="notif-details__meta-sub notif-tabular">
                معرف الجهة: <bdi>#{item.senderPartyId}</bdi>
              </span>
            </div>

            <div className="notif-details__meta-item">
              <span className="notif-details__meta-label">الرحلة / الزيارة</span>
              <strong>{voyageLabel}</strong>
              <span className="notif-details__meta-sub notif-tabular">
                معرف الرحلة: <bdi>#{item.voyageId}</bdi>
              </span>
            </div>

            <div className="notif-details__meta-item">
              <span className="notif-details__meta-label">كود النوع والحالة</span>
              <strong className="notif-tabular">
                <bdi>{item.notificationType}</bdi>
              </strong>
              <span className="notif-details__meta-sub notif-tabular">
                كود الحالة: <bdi>{item.status}</bdi>
              </span>
            </div>

            <div className="notif-details__meta-item">
              <span className="notif-details__meta-label">
                تاريخ ووقت الإرسال
              </span>
              <strong className="notif-tabular">
                <bdi>{formatIncomingDateTime(item.sentAt)}</bdi>
              </strong>
              <span className="notif-details__meta-sub notif-tabular">
                الإنشاء: <bdi>{formatIncomingDateTime(item.createdAt)}</bdi>
              </span>
            </div>

            <div className="notif-details__meta-item">
              <span className="notif-details__meta-label">آخر تحديث</span>
              <strong className="notif-tabular">
                <bdi>{formatIncomingDateTime(item.updatedAt)}</bdi>
              </strong>
              <span className="notif-details__meta-sub">
                سجل الإخطارات الواردة
              </span>
            </div>
          </div>

          <div className="notif-details__footer">
            <div className="notif-details__footer-actions">
              {props.onEdit && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => props.onEdit?.(item)}
                >
                  تعديل الإخطار
                </Button>
              )}

              {props.onDelete && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => props.onDelete?.(item)}
                >
                  حذف الإخطار
                </Button>
              )}
            </div>

            <Button variant="secondary" size="sm" onClick={onClose}>
              إغلاق
            </Button>
          </div>
        </div>
      </Modal>
    )
  }

  const item = props.notification
  if (!item) return null

  const typeLabel =
    item.notificationTypeName ||
    resolveOptionLabel('notificationType', item.notificationType, filters) ||
    item.notificationType
  const voyageLabel =
    resolveOptionLabel('voyageId', item.voyageId, filters) ||
    `رحلة #${item.voyageId}`
  const statusLabel =
    item.statusName ||
    resolveOptionLabel('status', item.status, filters) ||
    item.status
  const statusStyle = getNoticeStatusStyle(item.status, statusLabel)

  const beneficiariesList = Array.isArray(item.beneficiaries)
    ? item.beneficiaries
        .map((entry) => extractBeneficiaryDisplay(entry))
        .filter((entry) => entry.label.length > 0)
    : []

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={modalTitle} size="md">
      <div className="notif-details" dir="rtl">
        {error && (
          <div
            className="notif-alert-callout notif-alert-callout--danger"
            role="alert"
          >
            <strong>تنبيه:</strong>
            <span>{error}</span>
          </div>
        )}

        <div className="notif-details__badges">
          <span className="notif-code-chip">
            <bdi>{item.notificationNumber}</bdi>
          </span>

          <span
            className={`notif-status-pill notif-status-pill--${statusStyle.pillVariant}`}
          >
            <StatusBadge
              status={statusStyle.badgeStatus}
              label={statusLabel}
            />
          </span>

          {loading && (
            <span className="notif-details__syncing">جارٍ التحديث...</span>
          )}
        </div>

        <h3 className="notif-details__title">{typeLabel}</h3>

        <div className="notif-details__recipients-box">
          <span className="notif-details__section-label">
            الجهات المستقبلة ({beneficiariesList.length})
          </span>
          {beneficiariesList.length === 0 ? (
            <span className="notif-details__meta-sub">
              لا توجد جهات مستقبلة مسجلة لهذا الإخطار.
            </span>
          ) : (
            <div className="notif-recipients-wrap">
              {beneficiariesList.map((beneficiary, index) => (
                <span
                  key={`${beneficiary.id ?? beneficiary.label}-${index}`}
                  className={`notif-recipient-badge notif-recipient-badge--${getBeneficiaryTone(
                    beneficiary.label,
                  )}`}
                >
                  {beneficiary.label}
                  {beneficiary.id !== null &&
                  !beneficiary.label.includes(`#${beneficiary.id}`) ? (
                    <span className="notif-recipient-badge__id">
                      {' '}
                      #{beneficiary.id}
                    </span>
                  ) : null}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="notif-details__meta-grid">
          <div className="notif-details__meta-item">
            <span className="notif-details__meta-label">
              معرف الإخطار الصادر
            </span>
            <strong className="notif-tabular">
              <bdi>#{item.outgoingNotificationId}</bdi>
            </strong>
            <span className="notif-details__meta-sub">
              رقم الإخطار: <bdi>{item.notificationNumber}</bdi>
            </span>
          </div>

          <div className="notif-details__meta-item">
            <span className="notif-details__meta-label">الرحلة</span>
            <strong>{voyageLabel}</strong>
            <span className="notif-details__meta-sub notif-tabular">
              معرف الرحلة: <bdi>#{item.voyageId}</bdi>
            </span>
          </div>

          <div className="notif-details__meta-item">
            <span className="notif-details__meta-label">تاريخ الإرسال</span>
            <strong className="notif-tabular">
              <bdi>{formatOutgoingDateTime(item.sentAt)}</bdi>
            </strong>
            <span className="notif-details__meta-sub notif-tabular">
              كود النوع: <bdi>{item.notificationType}</bdi>
            </span>
          </div>

          <div className="notif-details__meta-item">
            <span className="notif-details__meta-label">
              تاريخ الإنشاء والتحديث
            </span>
            <strong className="notif-tabular">
              <bdi>{formatOutgoingDateTime(item.createdAt)}</bdi>
            </strong>
            <span className="notif-details__meta-sub notif-tabular">
              التحديث: <bdi>{formatOutgoingDateTime(item.updatedAt)}</bdi>
            </span>
          </div>
        </div>

        <div className="notif-details__footer">
          <div className="notif-details__footer-actions">
            {props.onEdit && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => props.onEdit?.(item)}
              >
                تعديل الإخطار
              </Button>
            )}

            {props.onDelete && (
              <Button
                variant="danger"
                size="sm"
                onClick={() => props.onDelete?.(item)}
              >
                حذف الإخطار
              </Button>
            )}
          </div>

          <Button variant="secondary" size="sm" onClick={onClose}>
            إغلاق
          </Button>
        </div>
      </div>
    </Modal>
  )
}
