import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import type { ReactNode } from 'react'
import { Button, Modal, StatusBadge } from '../../../components/common'
import {
  createDefaultListQuery,
  DynamicDataTable,
  extractApiError,
  isRequestCanceledError,
  type ColumnMeta,
  type ListQuery,
  type ListResult,
} from '../../../shared/dynamic-table'
import IncomingNotificationFormModal from '../components/IncomingNotificationFormModal'
import NotificationDetailsModal from '../components/NotificationDetailsModal'
import NotificationsSubNav from '../components/NotificationsSubNav'
import {
  createIncomingNotification,
  deleteIncomingNotification,
  getIncomingNotificationById,
  getUnreadIncomingCount,
  isIncomingNotificationViewed,
  listIncomingNotifications,
  markAllIncomingNotificationsViewed,
  markIncomingNotificationViewed,
  subscribeNotificationsStore,
  updateIncomingNotification,
} from '../services/notificationsService'
import type {
  IncomingNotificationPayload,
  IncomingNotificationRecord,
} from '../types/notification.types'
import {
  formatIncomingDateTime,
  getNoticeStatusStyle,
} from '../utils/notificationFormatters'
import './NotificationsPages.css'

interface DetailFetchState {
  id: number
  record: IncomingNotificationRecord | null
  error: string | null
}

export default function IncomingNotificationsPage() {
  const [query, setQuery] = useState<ListQuery>(() =>
    createDefaultListQuery({
      page: 0,
      size: 10,
      sortBy: 'createdAt',
      direction: 'desc',
    }),
  )
  const [refreshCounter, setRefreshCounter] = useState(0)
  const [data, setData] =
    useState<ListResult<IncomingNotificationRecord> | null>(null)
  const [listError, setListError] = useState<string | null>(null)
  const [loadedRequestKey, setLoadedRequestKey] = useState<string>('')

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingNotice, setEditingNotice] =
    useState<IncomingNotificationRecord | null>(null)
  const [savingNotice, setSavingNotice] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [detailSeed, setDetailSeed] =
    useState<IncomingNotificationRecord | null>(null)
  const [detailFetch, setDetailFetch] = useState<DetailFetchState | null>(null)

  const [deleteTarget, setDeleteTarget] =
    useState<IncomingNotificationRecord | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null)
  const [showAllReadBadge, setShowAllReadBadge] = useState(false)
  const allReadTimerRef = useRef<number | null>(null)

  const unreadCount = useSyncExternalStore(
    subscribeNotificationsStore,
    getUnreadIncomingCount,
    getUnreadIncomingCount,
  )

  const requestKey = useMemo(
    () => `${JSON.stringify(query)}#${refreshCounter}`,
    [query, refreshCounter],
  )
  const loading = loadedRequestKey !== requestKey

  useEffect(() => {
    const controller = new AbortController()

    listIncomingNotifications(query, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return
        setData(result.data)
        setListError(null)
        setLoadedRequestKey(requestKey)
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || isRequestCanceledError(err)) return
        setListError(
          extractApiError(err, 'تعذر تحميل قائمة الإخطارات الواردة.'),
        )
        setLoadedRequestKey(requestKey)
      })

    return () => {
      controller.abort()
    }
  }, [query, requestKey])

  useEffect(() => {
    if (!detailSeed) return

    const targetId = detailSeed.incomingNotificationId
    const controller = new AbortController()

    getIncomingNotificationById(targetId, controller.signal)
      .then((fresh) => {
        if (controller.signal.aborted) return
        setDetailFetch({ id: targetId, record: fresh, error: null })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || isRequestCanceledError(err)) return
        setDetailFetch({
          id: targetId,
          record: null,
          error: extractApiError(err, 'تعذر جلب أحدث بيانات الإخطار الوارد.'),
        })
      })

    return () => {
      controller.abort()
    }
  }, [detailSeed])

  useEffect(() => {
    if (!feedbackMessage) return
    const timer = window.setTimeout(() => {
      setFeedbackMessage(null)
    }, 4000)
    return () => window.clearTimeout(timer)
  }, [feedbackMessage])

  useEffect(() => {
    return () => {
      if (allReadTimerRef.current !== null) {
        window.clearTimeout(allReadTimerRef.current)
        allReadTimerRef.current = null
      }
    }
  }, [])

  const clearAllReadTimer = useCallback(() => {
    if (allReadTimerRef.current !== null) {
      window.clearTimeout(allReadTimerRef.current)
      allReadTimerRef.current = null
    }
  }, [])

  const flashAllReadBadge = useCallback(() => {
    clearAllReadTimer()
    setShowAllReadBadge(true)
    allReadTimerRef.current = window.setTimeout(() => {
      setShowAllReadBadge(false)
      allReadTimerRef.current = null
    }, 3000)
  }, [clearAllReadTimer])

  const triggerRefresh = useCallback(() => {
    setRefreshCounter((prev) => prev + 1)
  }, [])

  const handleOpenDetails = useCallback(
    (row: IncomingNotificationRecord) => {
      const hadUnread = getUnreadIncomingCount() > 0
      markIncomingNotificationViewed(row.incomingNotificationId)
      if (hadUnread && getUnreadIncomingCount() === 0) {
        flashAllReadBadge()
      }
      setDetailSeed(row)
    },
    [flashAllReadBadge],
  )

  const handleCloseDetails = useCallback(() => {
    setDetailSeed(null)
    setDetailFetch(null)
  }, [])

  const handleOpenCreate = useCallback(() => {
    setEditingNotice(null)
    setFormError(null)
    setIsFormOpen(true)
  }, [])

  const handleOpenEdit = useCallback((row: IncomingNotificationRecord) => {
    setDetailSeed(null)
    setDetailFetch(null)
    setEditingNotice(row)
    setFormError(null)
    setIsFormOpen(true)
  }, [])

  const handleCloseForm = useCallback(() => {
    setIsFormOpen(false)
    setEditingNotice(null)
    setFormError(null)
  }, [])

  const handleSubmitForm = async (
    payload: IncomingNotificationPayload,
    editingId?: number,
  ) => {
    setSavingNotice(true)
    setFormError(null)
    try {
      if (editingId !== undefined) {
        const updated = await updateIncomingNotification(editingId, payload)
        setFeedbackMessage(
          `تم تحديث الإخطار الوارد ${updated.notificationNumber} بنجاح.`,
        )
        handleCloseForm()
        triggerRefresh()
      } else {
        const created = await createIncomingNotification(payload)
        clearAllReadTimer()
        setShowAllReadBadge(false)
        setFeedbackMessage(
          `تم إضافة الإخطار الوارد ${created.notificationNumber} بنجاح.`,
        )
        handleCloseForm()
        setQuery((prev) => ({ ...prev, page: 0 }))
        triggerRefresh()
      }
    } catch (err: unknown) {
      setFormError(extractApiError(err, 'تعذر حفظ بيانات الإخطار الوارد.'))
    } finally {
      setSavingNotice(false)
    }
  }

  const handleOpenDelete = useCallback((row: IncomingNotificationRecord) => {
    setDetailSeed(null)
    setDetailFetch(null)
    setDeleteError(null)
    setDeleteTarget(row)
  }, [])

  const handleCloseDelete = useCallback(() => {
    setDeleteTarget(null)
    setDeleteError(null)
  }, [])

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setDeleteError(null)
    try {
      const targetId = deleteTarget.incomingNotificationId
      const targetNumber = deleteTarget.notificationNumber
      await deleteIncomingNotification(targetId)
      setDeleteTarget(null)
      setFeedbackMessage(`تم حذف الإخطار الوارد ${targetNumber} بنجاح.`)
      if (data && data.items.length <= 1 && query.page > 0) {
        setQuery((prev) => ({ ...prev, page: Math.max(0, prev.page - 1) }))
      } else {
        triggerRefresh()
      }
    } catch (err: unknown) {
      setDeleteError(
        extractApiError(
          err,
          'تعذر حذف الإخطار الوارد (قد يكون مرتبطاً بسجل حالات سابق).',
        ),
      )
    } finally {
      setDeleting(false)
    }
  }

  const handleMarkAllViewed = () => {
    const hadUnread = getUnreadIncomingCount() > 0
    markAllIncomingNotificationsViewed()
    if (hadUnread && getUnreadIncomingCount() === 0) {
      flashAllReadBadge()
    }
    setFeedbackMessage('تم تحديد جميع الإخطارات الواردة كمقروءة.')
  }

  const renderCell = useCallback(
    (
      row: IncomingNotificationRecord,
      column: ColumnMeta,
      resolvedLabel: string | null,
    ): ReactNode | undefined => {
      switch (column.secondary_code) {
        case 'notificationNumber': {
          const viewed = isIncomingNotificationViewed(
            row.incomingNotificationId,
          )
          return (
            <div className="notif-code-with-dot">
              {!viewed && (
                <span
                  className="notif-unread-dot"
                  title="إخطار جديد"
                  aria-label="غير مقروء"
                />
              )}
              <span
                className={`notif-code-text notif-tabular ${
                  !viewed ? 'notif-code-text--unread' : ''
                }`}
              >
                <bdi>{row.notificationNumber}</bdi>
              </span>
            </div>
          )
        }

        case 'notificationType':
        case 'notificationTypeName': {
          const label =
            column.secondary_code === 'notificationTypeName'
              ? row.notificationTypeName || resolvedLabel || row.notificationType
              : resolvedLabel || row.notificationTypeName || row.notificationType
          return (
            <button
              type="button"
              className="notif-type-link"
              onClick={() => handleOpenDetails(row)}
            >
              {label}
            </button>
          )
        }

        case 'senderPartyId':
        case 'senderPartyName': {
          const label =
            column.secondary_code === 'senderPartyName'
              ? row.senderPartyName || resolvedLabel || `جهة #${row.senderPartyId}`
              : resolvedLabel || row.senderPartyName || `جهة #${row.senderPartyId}`
          return <span className="notif-party-text">{label}</span>
        }

        case 'voyageId':
          return (
            <span className="notif-visit-text notif-tabular">
              <bdi>{resolvedLabel ?? `#${row.voyageId}`}</bdi>
            </span>
          )

        case 'status':
        case 'statusName': {
          const label =
            column.secondary_code === 'statusName'
              ? row.statusName || resolvedLabel || row.status
              : resolvedLabel || row.statusName || row.status
          const style = getNoticeStatusStyle(row.status, label)
          return (
            <span
              className={`notif-status-pill notif-status-pill--${style.pillVariant}`}
            >
              <StatusBadge status={style.badgeStatus} label={label} />
            </span>
          )
        }

        case 'sentAt':
        case 'createdAt':
        case 'updatedAt': {
          const rawDate = row[column.secondary_code]
          return (
            <span className="notif-timestamp-text notif-tabular">
              <bdi>{formatIncomingDateTime(rawDate)}</bdi>
            </span>
          )
        }

        default:
          return undefined
      }
    },
    [handleOpenDetails],
  )

  const actionsColumn = useMemo(
    () => ({
      title: 'الإجراءات',
      render: (row: IncomingNotificationRecord) => (
        <div className="notif-icon-actions">
          <button
            type="button"
            className="notif-icon-btn notif-icon-btn--view"
            title="عرض التفاصيل"
            aria-label={`عرض تفاصيل الإخطار ${row.notificationNumber}`}
            onClick={() => handleOpenDetails(row)}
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
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>

          <button
            type="button"
            className="notif-icon-btn notif-icon-btn--edit"
            title="تعديل الإخطار"
            aria-label={`تعديل الإخطار ${row.notificationNumber}`}
            onClick={() => handleOpenEdit(row)}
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
              <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
            </svg>
          </button>

          <button
            type="button"
            className="notif-icon-btn notif-icon-btn--delete"
            title="حذف الإخطار"
            aria-label={`حذف الإخطار ${row.notificationNumber}`}
            onClick={() => handleOpenDelete(row)}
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
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              <line x1="10" y1="11" x2="10" y2="17" />
              <line x1="14" y1="11" x2="14" y2="17" />
            </svg>
          </button>
        </div>
      ),
    }),
    [handleOpenDelete, handleOpenDetails, handleOpenEdit],
  )

  const activeDetailRecord =
    detailSeed && detailFetch?.id === detailSeed.incomingNotificationId && detailFetch.record
      ? detailFetch.record
      : detailSeed
  const detailLoading =
    detailSeed !== null &&
    detailFetch?.id !== detailSeed.incomingNotificationId
  const detailError =
    detailSeed && detailFetch?.id === detailSeed.incomingNotificationId
      ? detailFetch.error
      : null

  return (
    <section className="notif-page notif-page--incoming" dir="rtl">
      <header className="notif-page__header">
        <div className="notif-page__title-block">
          <h1>الإخطارات الواردة</h1>
          <p>إدارة ومتابعة الإخطارات الواردة من الجهات الملاحية والرقابية</p>
        </div>

        <div className="notif-page__header-actions">
          <NotificationsSubNav />
        </div>
      </header>

      {feedbackMessage && (
        <div className="notif-feedback-banner" role="status">
          <span>{feedbackMessage}</span>
          <button
            type="button"
            className="notif-feedback-banner__close"
            aria-label="إخفاء التنبيه"
            onClick={() => setFeedbackMessage(null)}
          >
            ×
          </button>
        </div>
      )}

      <DynamicDataTable<IncomingNotificationRecord>
        data={data}
        rowKey="incomingNotificationId"
        query={query}
        onQueryChange={setQuery}
        loading={loading}
        error={listError}
        onRetry={triggerRefresh}
        searchPlaceholder="بحث برقم الإخطار، النوع، الجهة المرسلة..."
        emptyMessage="لا توجد إخطارات واردة مطابقة لمعايير البحث أو الفلترة الحالية"
        exportFilename="smart-port-incoming-notifications.csv"
        reportTitle="تقرير الإخطارات الواردة"
        reportSubtitle="سجل الإخطارات الرسمية الواردة من الجهات الملاحية والرقابية"
        primaryAction={
          <div className="notif-primary-actions">
            {unreadCount > 0 ? (
              <button
                type="button"
                className="notif-mark-all-btn"
                onClick={handleMarkAllViewed}
                aria-label={`تحديد الكل كمقروء (${unreadCount} غير مقروء)`}
              >
                <svg
                  className="notif-mark-all-btn__icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 6 7 17l-5-5" />
                  <path d="m22 10-7.5 7.5L13 16" />
                </svg>
                <span>تحديد الكل كمقروء</span>
                <span
                  className="notif-mark-all-btn__count notif-tabular"
                  aria-hidden="true"
                >
                  {unreadCount}
                </span>
              </button>
            ) : showAllReadBadge ? (
              <span
                className="notif-mark-all-btn notif-mark-all-btn--done notif-mark-all-btn--transient"
                role="status"
                aria-live="polite"
              >
                <svg
                  className="notif-mark-all-btn__icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 6 7 17l-5-5" />
                  <path d="m22 10-7.5 7.5L13 16" />
                </svg>
                <span>الكل مقروء</span>
              </span>
            ) : null}

            <Button variant="primary" onClick={handleOpenCreate}>
              <span aria-hidden="true">+</span>
              <span>إضافة إخطار وارد</span>
            </Button>
          </div>
        }
        renderCell={renderCell}
        actionsColumn={actionsColumn}
      />

      <IncomingNotificationFormModal
        isOpen={isFormOpen}
        onClose={handleCloseForm}
        onSubmit={handleSubmitForm}
        initialNotice={editingNotice}
        filters={data?.filters ?? []}
        submitting={savingNotice}
        submitError={formError}
      />

      <NotificationDetailsModal
        mode="incoming"
        isOpen={Boolean(detailSeed)}
        onClose={handleCloseDetails}
        notification={activeDetailRecord}
        filters={data?.filters ?? []}
        loading={detailLoading}
        error={detailError}
        onEdit={handleOpenEdit}
        onDelete={handleOpenDelete}
      />

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={handleCloseDelete}
        title="تأكيد حذف الإخطار الوارد"
        size="sm"
      >
        <div className="notif-confirm-modal" dir="rtl">
          {deleteError && (
            <div
              className="notif-alert-callout notif-alert-callout--danger"
              role="alert"
            >
              <strong>تعذر الحذف:</strong>
              <span>{deleteError}</span>
            </div>
          )}

          <p>
            هل أنت متأكد من حذف الإخطار الوارد{' '}
            <strong>
              <bdi>{deleteTarget?.notificationNumber}</bdi>
            </strong>
            ؟ قد يرفض الخادم الحذف إذا كان الإخطار مرتبطاً بسجل حالات سابق.
          </p>

          <div className="notif-confirm-modal__actions">
            <Button
              variant="secondary"
              size="sm"
              disabled={deleting}
              onClick={handleCloseDelete}
            >
              إلغاء
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={deleting}
              onClick={() => {
                void handleConfirmDelete()
              }}
            >
              حذف نهائياً
            </Button>
          </div>
        </div>
      </Modal>
    </section>
  )
}
