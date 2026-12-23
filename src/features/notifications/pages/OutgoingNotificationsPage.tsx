import { useCallback, useEffect, useMemo, useState } from 'react'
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
import CreateNotificationModal from '../components/CreateNotificationModal'
import NotificationDetailsModal from '../components/NotificationDetailsModal'
import NotificationsSubNav from '../components/NotificationsSubNav'
import {
  createOutgoingNotification,
  deleteOutgoingNotification,
  getOutgoingNotificationById,
  listOutgoingNotifications,
  updateOutgoingNotification,
} from '../services/notificationsService'
import type {
  OutgoingNotificationPayload,
  OutgoingNotificationRecord,
} from '../types/notification.types'
import {
  extractBeneficiaryDisplay,
  formatOutgoingDateTime,
  getBeneficiaryTone,
  getNoticeStatusStyle,
} from '../utils/notificationFormatters'
import './NotificationsPages.css'

interface DetailFetchState {
  id: number
  record: OutgoingNotificationRecord | null
  error: string | null
}

export default function OutgoingNotificationsPage() {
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
    useState<ListResult<OutgoingNotificationRecord> | null>(null)
  const [listError, setListError] = useState<string | null>(null)
  const [loadedRequestKey, setLoadedRequestKey] = useState<string>('')

  const [isComposerOpen, setIsComposerOpen] = useState(false)
  const [editingNotice, setEditingNotice] =
    useState<OutgoingNotificationRecord | null>(null)
  const [savingNotice, setSavingNotice] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [detailSeed, setDetailSeed] =
    useState<OutgoingNotificationRecord | null>(null)
  const [detailFetch, setDetailFetch] = useState<DetailFetchState | null>(null)

  const [deleteTarget, setDeleteTarget] =
    useState<OutgoingNotificationRecord | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null)

  const requestKey = useMemo(
    () => `${JSON.stringify(query)}#${refreshCounter}`,
    [query, refreshCounter],
  )
  const loading = loadedRequestKey !== requestKey

  useEffect(() => {
    const controller = new AbortController()

    listOutgoingNotifications(query, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return
        setData(result.data)
        setListError(null)
        setLoadedRequestKey(requestKey)
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || isRequestCanceledError(err)) return
        setListError(
          extractApiError(err, 'تعذر تحميل سجل الإخطارات الصادرة.'),
        )
        setLoadedRequestKey(requestKey)
      })

    return () => {
      controller.abort()
    }
  }, [query, requestKey])

  useEffect(() => {
    if (!detailSeed) return

    const targetId = detailSeed.outgoingNotificationId
    const controller = new AbortController()

    getOutgoingNotificationById(targetId, controller.signal)
      .then((fresh) => {
        if (controller.signal.aborted) return
        setDetailFetch({ id: targetId, record: fresh, error: null })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || isRequestCanceledError(err)) return
        setDetailFetch({
          id: targetId,
          record: null,
          error: extractApiError(err, 'تعذر جلب أحدث بيانات الإخطار الصادر.'),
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

  const triggerRefresh = useCallback(() => {
    setRefreshCounter((prev) => prev + 1)
  }, [])

  const handleOpenDetails = useCallback((row: OutgoingNotificationRecord) => {
    setDetailSeed(row)
  }, [])

  const handleCloseDetails = useCallback(() => {
    setDetailSeed(null)
    setDetailFetch(null)
  }, [])

  const handleOpenCreate = useCallback(() => {
    setEditingNotice(null)
    setFormError(null)
    setIsComposerOpen(true)
  }, [])

  const handleOpenEdit = useCallback((row: OutgoingNotificationRecord) => {
    setDetailSeed(null)
    setDetailFetch(null)
    setEditingNotice(row)
    setFormError(null)
    setIsComposerOpen(true)
  }, [])

  const handleCloseComposer = useCallback(() => {
    setIsComposerOpen(false)
    setEditingNotice(null)
    setFormError(null)
  }, [])

  const handleSaveNotice = async (
    payload: OutgoingNotificationPayload,
    editingId?: number,
  ) => {
    setSavingNotice(true)
    setFormError(null)
    try {
      if (editingId !== undefined) {
        const updated = await updateOutgoingNotification(editingId, payload)
        setFeedbackMessage(
          `تم تحديث الإخطار الصادر ${updated.notificationNumber} بنجاح.`,
        )
        handleCloseComposer()
        triggerRefresh()
      } else {
        const created = await createOutgoingNotification(payload)
        setFeedbackMessage(
          `تم إنشاء الإخطار الصادر ${created.notificationNumber} بنجاح.`,
        )
        handleCloseComposer()
        setQuery((prev) => ({ ...prev, page: 0 }))
        triggerRefresh()
      }
    } catch (err: unknown) {
      setFormError(extractApiError(err, 'تعذر حفظ بيانات الإخطار الصادر.'))
    } finally {
      setSavingNotice(false)
    }
  }

  const handleOpenDelete = useCallback((row: OutgoingNotificationRecord) => {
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
      const targetId = deleteTarget.outgoingNotificationId
      const targetNumber = deleteTarget.notificationNumber
      await deleteOutgoingNotification(targetId)
      setDeleteTarget(null)
      setFeedbackMessage(`تم حذف الإخطار الصادر ${targetNumber} من السجل.`)
      if (data && data.items.length <= 1 && query.page > 0) {
        setQuery((prev) => ({ ...prev, page: Math.max(0, prev.page - 1) }))
      } else {
        triggerRefresh()
      }
    } catch (err: unknown) {
      setDeleteError(extractApiError(err, 'تعذر حذف الإخطار الصادر.'))
    } finally {
      setDeleting(false)
    }
  }

  const existingBeneficiariesLists = useMemo(
    () =>
      (data?.items ?? [])
        .map((item) => item.beneficiaries)
        .filter((list): list is unknown[] => Array.isArray(list)),
    [data?.items],
  )

  const renderCell = useCallback(
    (
      row: OutgoingNotificationRecord,
      column: ColumnMeta,
      resolvedLabel: string | null,
    ): ReactNode | undefined => {
      switch (column.secondary_code) {
        case 'notificationNumber':
          return (
            <span className="notif-code-text notif-tabular">
              <bdi>{row.notificationNumber}</bdi>
            </span>
          )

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

        case 'beneficiaries': {
          const list = Array.isArray(row.beneficiaries)
            ? row.beneficiaries
                .map((entry) => extractBeneficiaryDisplay(entry))
                .filter((entry) => entry.label.length > 0)
            : []

          if (list.length === 0) {
            return <span className="notif-empty-dash">—</span>
          }

          const visible = list.slice(0, 2)
          const hidden = list.slice(2)

          return (
            <div className="notif-recipients-cell">
              {visible.map((entry, idx) => (
                <span
                  key={`${entry.id ?? entry.label}-${idx}`}
                  className={`notif-recipient-badge notif-recipient-badge--${getBeneficiaryTone(
                    entry.label,
                  )}`}
                >
                  {entry.label}
                </span>
              ))}
              {hidden.length > 0 && (
                <span
                  className="notif-recipient-overflow"
                  title={hidden.map((entry) => entry.label).join('، ')}
                >
                  <bdi>+{hidden.length}</bdi>
                </span>
              )}
            </div>
          )
        }

        case 'voyageId':
          return (
            <span className="notif-voyage-text notif-tabular">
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
              <bdi>{formatOutgoingDateTime(rawDate)}</bdi>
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
      render: (row: OutgoingNotificationRecord) => (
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
    detailSeed && detailFetch?.id === detailSeed.outgoingNotificationId && detailFetch.record
      ? detailFetch.record
      : detailSeed
  const detailLoading =
    detailSeed !== null &&
    detailFetch?.id !== detailSeed.outgoingNotificationId
  const detailError =
    detailSeed && detailFetch?.id === detailSeed.outgoingNotificationId
      ? detailFetch.error
      : null

  return (
    <section className="notif-page notif-page--outgoing" dir="rtl">
      <header className="notif-page__header">
        <div className="notif-page__title-block">
          <h1>سجل الإخطارات الصادرة</h1>
          <p>إدارة الإخطارات الصادرة للجهات المعنية ومتابعة حالتها</p>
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

      <DynamicDataTable<OutgoingNotificationRecord>
        data={data}
        rowKey="outgoingNotificationId"
        query={query}
        onQueryChange={setQuery}
        loading={loading}
        error={listError}
        onRetry={triggerRefresh}
        searchPlaceholder="بحث برقم الإخطار، النوع، أو المستقبل..."
        emptyMessage="لا توجد إخطارات صادرة مطابقة لمعايير البحث أو الفلترة الحالية"
        exportFilename="smart-port-outgoing-notifications.csv"
        reportTitle="سجل الإخطارات الصادرة"
        reportSubtitle="بيان رسمي بالإخطارات المرسلة والجهات المستقبلة وحالتها"
        primaryAction={
          <Button variant="primary" onClick={handleOpenCreate}>
            <span aria-hidden="true">+</span>
            <span>إنشاء إخطار جديد</span>
          </Button>
        }
        renderCell={renderCell}
        actionsColumn={actionsColumn}
      />

      <CreateNotificationModal
        isOpen={isComposerOpen}
        onClose={handleCloseComposer}
        onSubmit={handleSaveNotice}
        initialNotice={editingNotice}
        filters={data?.filters ?? []}
        existingBeneficiariesLists={existingBeneficiariesLists}
        submitting={savingNotice}
        submitError={formError}
      />

      <NotificationDetailsModal
        mode="outgoing"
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
        title="تأكيد حذف الإخطار الصادر"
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
            هل أنت متأكد من حذف الإخطار الصادر{' '}
            <strong>
              <bdi>{deleteTarget?.notificationNumber}</bdi>
            </strong>{' '}
            من السجل؟ لا يمكن التراجع عن هذا الإجراء.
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
