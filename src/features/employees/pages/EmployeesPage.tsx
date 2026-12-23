import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Button, StatusBadge } from '../../../components/common'
import {
  DynamicDataTable,
  createDefaultListQuery,
  isRequestCanceledError,
} from '../../../shared/dynamic-table'
import type {
  ColumnMeta,
  ListQuery,
  ListResult,
} from '../../../shared/dynamic-table'
import DepartmentGlyphIcon from '../components/DepartmentGlyphIcon'
import EmployeeConfirmModal from '../components/EmployeeConfirmModal'
import EmployeeDetailsModal from '../components/EmployeeDetailsModal'
import EmployeeFormModal from '../components/EmployeeFormModal'
import {
  deleteEmployee,
  getEmployeeById,
  inviteEmployee,
  listEmployees,
  updateEmployee,
} from '../services/employeesService'
import {
  formatJoiningDateDisplay,
  getAvatarToneFromSeed,
  getEmployeeDisplayName,
  getEmployeeInitials,
  getFilterOptions,
  getGlyphForDepartmentCode,
  getShiftBadgeTone,
  getStatusVisualMeta,
} from '../utils/employeeMeta'
import type {
  EmployeeRecord,
  InviteEmployeePayload,
  InviteEmployeeResult,
  UpdateEmployeePayload,
} from '../types/employee.types'
import './EmployeesPage.css'

interface ToastBanner {
  id: number
  type: 'success' | 'error' | 'info'
  message: string
}

const INITIAL_QUERY: ListQuery = createDefaultListQuery({
  page: 0,
  size: 10,
  sortBy: 'createdAt',
  direction: 'desc',
  search: '',
  filters: {},
})

const EXPORT_FILENAME = 'alexandria-port-employees'

export default function EmployeesPage() {
  // Dynamic table query state (0-based page per Smart_Port_API_Documentation.md)
  const [query, setQuery] = useState<ListQuery>(INITIAL_QUERY)
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [refreshTick, setRefreshTick] = useState(0)

  // Dynamic list result state
  const [listData, setListData] = useState<ListResult<EmployeeRecord> | null>(
    null,
  )
  const [isLoading, setIsLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)

  // Feedback toast state
  const [toast, setToast] = useState<ToastBanner | null>(null)

  // Invite / Edit modal state
  const [formModalOpen, setFormModalOpen] = useState(false)
  const [formMode, setFormMode] = useState<'invite' | 'edit'>('invite')
  const [editingUserId, setEditingUserId] = useState<string | null>(null)
  const [editingEmployee, setEditingEmployee] = useState<EmployeeRecord | null>(
    null,
  )
  const [editingLoading, setEditingLoading] = useState(false)
  const [editingLoadError, setEditingLoadError] = useState<string | null>(null)
  const [formSubmitting, setFormSubmitting] = useState(false)
  const [formServerError, setFormServerError] = useState<string | null>(null)
  const [invitationResult, setInvitationResult] =
    useState<InviteEmployeeResult | null>(null)

  // Details modal state (`GET /api/employees/{id}`)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [detailsUserId, setDetailsUserId] = useState<string | null>(null)
  const [detailsEmployee, setDetailsEmployee] = useState<EmployeeRecord | null>(
    null,
  )
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [detailsError, setDetailsError] = useState<string | null>(null)

  // Delete confirmation modal state (`DELETE /api/employees/{id}`)
  const [deletingEmployee, setDeletingEmployee] =
    useState<EmployeeRecord | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const detailAbortRef = useRef<AbortController | null>(null)
  const editAbortRef = useRef<AbortController | null>(null)

  const showToast = useCallback(
    (type: ToastBanner['type'], message: string) => {
      setToast({
        id: Date.now(),
        type,
        message,
      })
    },
    [],
  )

  useEffect(() => {
    if (!toast) return

    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current))
    }, 5500)

    return () => {
      window.clearTimeout(timer)
    }
  }, [toast])

  // Debounce non-empty search text (empty search is cleared immediately in handleQueryChange)
  useEffect(() => {
    const trimmed = query.search.trim()
    if (!trimmed) {
      return
    }

    const timer = window.setTimeout(() => {
      setDebouncedSearch(trimmed)
    }, 180)

    return () => {
      window.clearTimeout(timer)
    }
  }, [query.search])

  // Abort any in-flight detail/edit requests on unmount
  useEffect(
    () => () => {
      detailAbortRef.current?.abort()
      editAbortRef.current?.abort()
    },
    [],
  )

  const effectiveQuery = useMemo<ListQuery>(
    () => ({
      page: query.page,
      size: query.size,
      sortBy: query.sortBy,
      direction: query.direction,
      search: debouncedSearch,
      filters: query.filters,
    }),
    [
      query.page,
      query.size,
      query.sortBy,
      query.direction,
      debouncedSearch,
      query.filters,
    ],
  )

  // Fetch dynamic list with AbortController cancellation
  useEffect(() => {
    const controller = new AbortController()
    let active = true

    const loadList = async () => {
      setIsLoading(true)
      setListError(null)

      try {
        const response = await listEmployees(effectiveQuery, controller.signal)
        if (!active || controller.signal.aborted) {
          return
        }

        setListData(response.data)

        if (response.data.paging.page !== effectiveQuery.page) {
          setQuery((prev) => ({
            ...prev,
            page: response.data.paging.page,
          }))
        }
      } catch (err: unknown) {
        if (!active || controller.signal.aborted || isRequestCanceledError(err)) {
          return
        }

        const message =
          err instanceof Error
            ? err.message
            : 'تعذر تحميل قائمة الموظفين، يرجى إعادة المحاولة.'
        setListError(message)
      } finally {
        if (active && !controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    void loadList()

    return () => {
      active = false
      controller.abort()
    }
  }, [effectiveQuery, refreshTick])

  const triggerRefresh = useCallback(() => {
    setRefreshTick((tick) => tick + 1)
  }, [])

  const handleQueryChange = useCallback(
    (updater: (prev: ListQuery) => ListQuery) => {
      setQuery((prev) => {
        const next = updater(prev)
        if (!next.search.trim()) {
          setDebouncedSearch('')
        }
        return next
      })
    },
    [],
  )

  const filtersMeta = useMemo(
    () => listData?.filters ?? [],
    [listData?.filters],
  )

  const employeeStatusOptions = useMemo(
    () => getFilterOptions(filtersMeta, 'employeeStatus'),
    [filtersMeta],
  )

  const shiftOptions = useMemo(
    () => getFilterOptions(filtersMeta, 'shift'),
    [filtersMeta],
  )

  const activeEmployeeStatusFilter = query.filters.employeeStatus ?? ''
  const activeShiftFilter = query.filters.shift ?? ''

  const hasActiveQueryFilters = useMemo(() => {
    if (query.search.trim().length > 0) {
      return true
    }
    return Object.values(query.filters).some((value) => value.trim().length > 0)
  }, [query.filters, query.search])

  const handleQuickStatusFilter = (statusCode: string) => {
    handleQueryChange((prev) => {
      const nextFilters = { ...prev.filters }
      if (!statusCode || prev.filters.employeeStatus === statusCode) {
        delete nextFilters.employeeStatus
      } else {
        nextFilters.employeeStatus = statusCode
      }

      return {
        ...prev,
        page: 0,
        filters: nextFilters,
      }
    })
  }

  const handleQuickShiftFilter = (shiftCode: string) => {
    handleQueryChange((prev) => {
      const nextFilters = { ...prev.filters }
      if (!shiftCode || prev.filters.shift === shiftCode) {
        delete nextFilters.shift
      } else {
        nextFilters.shift = shiftCode
      }

      return {
        ...prev,
        page: 0,
        filters: nextFilters,
      }
    })
  }

  // Details modal loader (`GET /api/employees/{id}`)
  const loadEmployeeDetails = useCallback(
    async (userId: string, fallbackRow?: EmployeeRecord | null) => {
      detailAbortRef.current?.abort()
      const controller = new AbortController()
      detailAbortRef.current = controller

      setDetailsOpen(true)
      setDetailsUserId(userId)
      if (fallbackRow !== undefined) {
        setDetailsEmployee(fallbackRow)
      }
      setDetailsLoading(true)
      setDetailsError(null)

      try {
        const response = await getEmployeeById(
          userId,
          fallbackRow,
          controller.signal,
        )
        if (controller.signal.aborted) {
          return
        }
        setDetailsEmployee(response.employee)
      } catch (err: unknown) {
        if (controller.signal.aborted || isRequestCanceledError(err)) {
          return
        }
        const message =
          err instanceof Error
            ? err.message
            : 'تعذر تحميل تفاصيل الموظف من الخادم.'
        setDetailsError(message)
      } finally {
        if (!controller.signal.aborted) {
          setDetailsLoading(false)
        }
      }
    },
    [],
  )

  const closeDetailsModal = () => {
    detailAbortRef.current?.abort()
    setDetailsOpen(false)
    setDetailsUserId(null)
    setDetailsEmployee(null)
    setDetailsError(null)
    setDetailsLoading(false)
  }

  // Edit modal loader (`GET /api/employees/{id}` before `PUT /api/employees/{id}`)
  const loadEmployeeForEdit = useCallback(
    async (userId: string, fallbackRow?: EmployeeRecord | null) => {
      detailAbortRef.current?.abort()
      setDetailsOpen(false)

      editAbortRef.current?.abort()
      const controller = new AbortController()
      editAbortRef.current = controller

      setFormMode('edit')
      setFormModalOpen(true)
      setEditingUserId(userId)
      setEditingEmployee(fallbackRow ?? null)
      setEditingLoading(true)
      setEditingLoadError(null)
      setFormServerError(null)
      setInvitationResult(null)

      try {
        const response = await getEmployeeById(
          userId,
          fallbackRow,
          controller.signal,
        )
        if (controller.signal.aborted) {
          return
        }
        setEditingEmployee(response.employee)
      } catch (err: unknown) {
        if (controller.signal.aborted || isRequestCanceledError(err)) {
          return
        }
        const message =
          err instanceof Error
            ? err.message
            : 'تعذر تحميل بيانات الموظف للتعديل.'
        setEditingLoadError(message)
      } finally {
        if (!controller.signal.aborted) {
          setEditingLoading(false)
        }
      }
    },
    [],
  )

  const openInviteModal = () => {
    editAbortRef.current?.abort()
    setFormMode('invite')
    setEditingUserId(null)
    setEditingEmployee(null)
    setEditingLoading(false)
    setEditingLoadError(null)
    setFormServerError(null)
    setInvitationResult(null)
    setFormModalOpen(true)
  }

  const closeFormModal = () => {
    if (formSubmitting) return
    editAbortRef.current?.abort()
    setFormModalOpen(false)
    setEditingUserId(null)
    setEditingEmployee(null)
    setEditingLoadError(null)
    setFormServerError(null)
    setInvitationResult(null)
  }

  const handleInviteSubmit = async (payload: InviteEmployeePayload) => {
    setFormSubmitting(true)
    setFormServerError(null)

    try {
      const response = await inviteEmployee(payload)
      setInvitationResult(response.invitation)
      setQuery((prev) => ({ ...prev, page: 0 }))
      triggerRefresh()
      showToast('success', response.message)
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'تعذر إرسال دعوة الموظف، يرجى المحاولة مجدداً.'
      setFormServerError(message)
    } finally {
      setFormSubmitting(false)
    }
  }

  const handleEditSubmit = async (payload: UpdateEmployeePayload) => {
    if (!editingUserId) return

    setFormSubmitting(true)
    setFormServerError(null)

    try {
      const response = await updateEmployee(editingUserId, payload)
      setFormModalOpen(false)
      setEditingUserId(null)
      setEditingEmployee(null)
      triggerRefresh()
      showToast('success', response.message)
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'تعذر تحديث بيانات الموظف، يرجى المحاولة مجدداً.'
      setFormServerError(message)
    } finally {
      setFormSubmitting(false)
    }
  }

  const openDeleteModal = useCallback((employee: EmployeeRecord) => {
    detailAbortRef.current?.abort()
    setDetailsOpen(false)
    setDeleteError(null)
    setDeletingEmployee(employee)
  }, [])

  const closeDeleteModal = () => {
    if (deleteLoading) return
    setDeletingEmployee(null)
    setDeleteError(null)
  }

  const handleConfirmDelete = async () => {
    if (!deletingEmployee) return

    setDeleteLoading(true)
    setDeleteError(null)

    try {
      const response = await deleteEmployee(deletingEmployee.userId)
      setDeletingEmployee(null)
      triggerRefresh()
      showToast('info', response.message)
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'تعذر حذف سجل الموظف، يرجى المحاولة مرة أخرى.'
      setDeleteError(message)
    } finally {
      setDeleteLoading(false)
    }
  }

  // Keep original unmodified EmployeeRecord instances keyed by userId for Details/Edit/Delete modals
  const rawEmployeesById = useMemo(() => {
    const map = new Map<string, EmployeeRecord>()
    for (const item of listData?.items ?? []) {
      map.set(item.userId, item)
    }
    return map
  }, [listData])

  // Frontend-only display merge: combine public firstName + lastName into a single "الموظف" column
  const displayData = useMemo<ListResult<EmployeeRecord> | null>(() => {
    if (!listData) {
      return null
    }

    const hasPublicFirstName = listData.meta_data.some(
      (col) => col.secondary_code === 'firstName' && col.is_public === 1,
    )
    const hasPublicLastName = listData.meta_data.some(
      (col) => col.secondary_code === 'lastName' && col.is_public === 1,
    )

    if (!hasPublicFirstName || !hasPublicLastName) {
      return listData
    }

    return {
      ...listData,
      meta_data: listData.meta_data.map((col) => {
        if (col.secondary_code === 'firstName') {
          return { ...col, name: 'الموظف' }
        }
        if (col.secondary_code === 'lastName') {
          return { ...col, is_public: 0 as const }
        }
        return col
      }),
      items: listData.items.map((item) => ({
        ...item,
        firstName: [item.firstName, item.lastName]
          .filter(
            (part): part is string =>
              typeof part === 'string' && part.trim().length > 0,
          )
          .map((part) => part.trim())
          .join(' '),
      })),
    }
  }, [listData])

  // Optional Figma cell enhancer ONLY for known secondary_code fields present in backend meta_data
  const renderEmployeeCell = useCallback(
    (
      row: EmployeeRecord,
      column: ColumnMeta,
      resolvedLabel: string | null,
    ): ReactNode | undefined => {
      const rawValue = row[column.secondary_code]

      switch (column.secondary_code) {
        case 'firstName': {
          const raw = rawEmployeesById.get(row.userId) ?? row
          const initials = getEmployeeInitials(raw.firstName, raw.lastName)
          const tone = getAvatarToneFromSeed(raw.department ?? raw.userId)
          const glyph = getGlyphForDepartmentCode(raw.department)
          const fullName = `${raw.firstName || ''} ${raw.lastName || ''}`.trim()
          const text =
            fullName ||
            (typeof rawValue === 'string' && rawValue.trim().length > 0
              ? rawValue.trim()
              : '—')

          return (
            <div className="employees-person-cell">
              <div className="emp-avatar-composite">
                <span
                  className={`emp-avatar emp-avatar--sm emp-avatar--${tone}`}
                  aria-hidden="true"
                >
                  {initials}
                </span>
                <span className="emp-avatar-dept-badge" aria-hidden="true">
                  <DepartmentGlyphIcon glyph={glyph} size={17} />
                </span>
              </div>

              <button
                type="button"
                className="employees-person-cell__name-btn"
                onClick={() => void loadEmployeeDetails(raw.userId, raw)}
              >
                {text}
              </button>
            </div>
          )
        }

        case 'employeeNumber': {
          if (rawValue === null || rawValue === undefined || rawValue === '') {
            return undefined
          }
          return (
            <span className="employees-code-cell">{String(rawValue)}</span>
          )
        }

        case 'shift': {
          if (rawValue === null || rawValue === undefined || rawValue === '') {
            return undefined
          }
          const rawStr = String(rawValue)
          const tone = getShiftBadgeTone(rawStr)
          return (
            <span className={`emp-shift-badge emp-shift-badge--${tone}`}>
              {resolvedLabel ?? rawStr}
            </span>
          )
        }

        case 'employeeStatus':
        case 'accountStatus': {
          if (rawValue === null || rawValue === undefined || rawValue === '') {
            return undefined
          }
          const meta = getStatusVisualMeta(String(rawValue), resolvedLabel)
          return (
            <span
              className={`emp-status-wrap emp-status-wrap--${meta.toneClass}`}
            >
              <StatusBadge status={meta.badgeStatus} label={meta.label} />
            </span>
          )
        }

        case 'phone':
        case 'alternatePhone': {
          if (rawValue === null || rawValue === undefined || rawValue === '') {
            return undefined
          }
          return (
            <span className="employees-phone-cell">{String(rawValue)}</span>
          )
        }

        case 'joiningDate': {
          if (rawValue === null || rawValue === undefined || rawValue === '') {
            return undefined
          }
          return (
            <span className="employees-date-cell">
              {formatJoiningDateDisplay(String(rawValue))}
            </span>
          )
        }

        default:
          return undefined
      }
    },
    [loadEmployeeDetails, rawEmployeesById],
  )

  const actionsColumn = useMemo(
    () => ({
      title: 'الإجراءات',
      render: (employee: EmployeeRecord) => {
        const raw = rawEmployeesById.get(employee.userId) ?? employee
        const displayName = getEmployeeDisplayName(raw)
        return (
          <div className="employees-icon-actions">
            <button
              type="button"
              className="employees-icon-btn employees-icon-btn--view"
              aria-label={`عرض تفاصيل ${displayName}`}
              title="عرض التفاصيل"
              onClick={() => void loadEmployeeDetails(raw.userId, raw)}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </button>

            <button
              type="button"
              className="employees-icon-btn employees-icon-btn--edit"
              aria-label={`تعديل بيانات ${displayName}`}
              title="تعديل"
              onClick={() => void loadEmployeeForEdit(raw.userId, raw)}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                <path d="m15 5 4 4" />
              </svg>
            </button>

            <button
              type="button"
              className="employees-icon-btn employees-icon-btn--delete"
              aria-label={`حذف ${displayName}`}
              title="حذف"
              onClick={() => openDeleteModal(raw)}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 6h18" />
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
            </button>
          </div>
        )
      },
    }),
    [loadEmployeeDetails, loadEmployeeForEdit, openDeleteModal, rawEmployeesById],
  )

  return (
    <section className="employees-page" dir="rtl" aria-label="إدارة الموظفين">
      {toast && (
        <div
          className={`employees-toast employees-toast--${toast.type}`}
          role="status"
          aria-live="polite"
        >
          <div className="employees-toast__body">
            <span aria-hidden="true">
              {toast.type === 'success' ? (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              ) : toast.type === 'error' ? (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              ) : (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="16" x2="12" y2="12" />
                  <line x1="12" y1="8" x2="12.01" y2="8" />
                </svg>
              )}
            </span>
            <span>{toast.message}</span>
          </div>

          <button
            type="button"
            className="employees-toast__close"
            onClick={() => setToast(null)}
            aria-label="إغلاق الإشعار"
          >
            ×
          </button>
        </div>
      )}

      {(employeeStatusOptions.length > 0 || shiftOptions.length > 0) && (
        <div className="employees-subbar">
          <div className="employees-quick-filters">
            {employeeStatusOptions.length > 0 && (
              <div
                className="employees-status-chips"
                role="group"
                aria-label="تصفية سريعة حسب الحالة الوظيفية"
              >
                <button
                  type="button"
                  className={`employees-status-chip ${
                    !activeEmployeeStatusFilter
                      ? 'employees-status-chip--active'
                      : ''
                  }`}
                  aria-pressed={!activeEmployeeStatusFilter}
                  onClick={() => handleQuickStatusFilter('')}
                >
                  <span>الكل</span>
                </button>

                {employeeStatusOptions.map((option) => {
                  const isActive = activeEmployeeStatusFilter === option.value
                  const meta = getStatusVisualMeta(option.value, option.label)
                  return (
                    <button
                      key={option.value}
                      type="button"
                      className={`employees-status-chip ${
                        isActive ? 'employees-status-chip--active' : ''
                      }`}
                      aria-pressed={isActive}
                      onClick={() => handleQuickStatusFilter(option.value)}
                    >
                      <span
                        className={`employees-status-chip__dot employees-status-chip__dot--${meta.toneClass}`}
                        aria-hidden="true"
                      />
                      <span>{option.label}</span>
                    </button>
                  )
                })}
              </div>
            )}

            {employeeStatusOptions.length > 0 && shiftOptions.length > 0 && (
              <span
                className="employees-quick-filters__divider"
                aria-hidden="true"
              />
            )}

            {shiftOptions.length > 0 && (
              <div
                className="employees-status-chips"
                role="group"
                aria-label="تصفية سريعة حسب الوردية"
              >
                <button
                  type="button"
                  className={`employees-status-chip ${
                    !activeShiftFilter ? 'employees-status-chip--active' : ''
                  }`}
                  aria-pressed={!activeShiftFilter}
                  onClick={() => handleQuickShiftFilter('')}
                >
                  <span>كل الورديات</span>
                </button>

                {shiftOptions.map((option) => {
                  const isActive = activeShiftFilter === option.value
                  const shiftTone = getShiftBadgeTone(option.value)
                  return (
                    <button
                      key={option.value}
                      type="button"
                      className={`employees-status-chip ${
                        isActive ? 'employees-status-chip--active' : ''
                      }`}
                      aria-pressed={isActive}
                      onClick={() => handleQuickShiftFilter(option.value)}
                    >
                      <span
                        className={`employees-status-chip__dot employees-status-chip__dot--shift-${shiftTone}`}
                        aria-hidden="true"
                      />
                      <span>{option.label}</span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      <DynamicDataTable<EmployeeRecord>
        data={displayData}
        rowKey="userId"
        query={query}
        onQueryChange={handleQueryChange}
        loading={isLoading}
        error={listError}
        onRetry={triggerRefresh}
        searchPlaceholder="بحث عن موظف: الاسم، الكود..."
        emptyMessage={
          hasActiveQueryFilters
            ? 'لا يوجد موظفون مطابقون لمعايير البحث أو الفلاتر الحالية.'
            : 'لا يوجد موظفون مسجلون في النظام حالياً.'
        }
        emptyColumnsMessage="لا توجد أعمدة مهيأة للعرض حالياً."
        exportFilename={EXPORT_FILENAME}
        reportTitle="كشف الموظفين المسجلين"
        reportSubtitle="بيان رسمي ببيانات الموظفين والأقسام والورديات والحالة الوظيفية"
        renderCell={renderEmployeeCell}
        actionsColumn={actionsColumn}
        primaryAction={
          <Button variant="primary" onClick={openInviteModal}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            إضافة موظف جديد
          </Button>
        }
      />

      <div className="employees-decorative-wave" aria-hidden="true" />

      <EmployeeFormModal
        isOpen={formModalOpen}
        mode={formMode}
        employee={editingEmployee}
        filtersMeta={filtersMeta}
        loadingEmployee={editingLoading}
        loadError={editingLoadError}
        submitting={formSubmitting}
        serverError={formServerError}
        invitationResult={invitationResult}
        onRetryLoad={
          editingUserId
            ? () => void loadEmployeeForEdit(editingUserId, editingEmployee)
            : undefined
        }
        onClose={closeFormModal}
        onInviteSubmit={handleInviteSubmit}
        onEditSubmit={handleEditSubmit}
        onResetInvitation={() => {
          setInvitationResult(null)
          setFormServerError(null)
        }}
        onEditInvitedUser={(userId) => void loadEmployeeForEdit(userId)}
      />

      <EmployeeDetailsModal
        isOpen={detailsOpen}
        employee={detailsEmployee}
        filtersMeta={filtersMeta}
        loading={detailsLoading}
        error={detailsError}
        onRetry={
          detailsUserId
            ? () => void loadEmployeeDetails(detailsUserId, detailsEmployee)
            : undefined
        }
        onClose={closeDetailsModal}
        onEdit={(employee) =>
          void loadEmployeeForEdit(employee.userId, employee)
        }
        onDelete={openDeleteModal}
      />

      <EmployeeConfirmModal
        isOpen={Boolean(deletingEmployee)}
        employee={deletingEmployee}
        loading={deleteLoading}
        error={deleteError}
        onClose={closeDeleteModal}
        onConfirm={handleConfirmDelete}
      />
    </section>
  )
}
