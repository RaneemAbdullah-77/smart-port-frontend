import { Button, Modal, StatusBadge } from '../../../components/common'
import { resolveOptionLabel } from '../../../shared/dynamic-table'
import type { FilterMeta } from '../../../shared/dynamic-table'
import {
  formatArabicDateTime,
  formatJoiningDateDisplay,
  getAvatarToneFromSeed,
  getEmployeeDisplayName,
  getEmployeeInitials,
  getGlyphForDepartmentCode,
  getShiftBadgeTone,
  getStatusVisualMeta,
} from '../utils/employeeMeta'
import DepartmentGlyphIcon from './DepartmentGlyphIcon'
import type { EmployeeRecord } from '../types/employee.types'
import './EmployeeModals.css'

type EmployeeDetailsModalProps = {
  isOpen: boolean
  employee: EmployeeRecord | null
  filtersMeta: FilterMeta[]
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  onClose: () => void
  onEdit: (employee: EmployeeRecord) => void
  onDelete: (employee: EmployeeRecord) => void
}

export default function EmployeeDetailsModal({
  isOpen,
  employee,
  filtersMeta,
  loading = false,
  error = null,
  onRetry,
  onClose,
  onEdit,
  onDelete,
}: EmployeeDetailsModalProps) {
  if (!isOpen) {
    return null
  }

  const departmentLabel = employee
    ? resolveOptionLabel(
        'departmentId',
        employee.departmentId,
        filtersMeta,
      ) ?? (employee.departmentId != null
        ? `ID: ${employee.departmentId}`
        : '—')
    : '—'

  const jobTitleLabel = employee
    ? resolveOptionLabel(
        'jobTitleId',
        employee.jobTitleId,
        filtersMeta,
      ) ?? (employee.jobTitleId != null
        ? `ID: ${employee.jobTitleId}`
        : '—')
    : '—'

  const shiftLabel = employee
    ? resolveOptionLabel(
        'shiftId',
        employee.shiftId,
        filtersMeta,
      ) ?? null
    : null

  const employeeStatusLabel = employee
    ? resolveOptionLabel(
        'employeeStatusId',
        employee.employeeStatusId,
        filtersMeta,
      )
    : null

  const accountStatusLabel = employee
    ? resolveOptionLabel(
        'accountStatus',
        employee.accountStatus,
        filtersMeta,
      )
    : null

  const employeeStatusMeta = getStatusVisualMeta(
    employee?.employeeStatusId != null
      ? String(employee.employeeStatusId)
      : null,
    employeeStatusLabel,
  )

  const accountStatusMeta = getStatusVisualMeta(
    employee?.accountStatus ?? null,
    accountStatusLabel,
  )

  const initials = getEmployeeInitials(
    employee?.firstName,
    employee?.lastName,
  )

  const avatarTone = getAvatarToneFromSeed(
    String(employee?.departmentId ?? employee?.userId ?? ''),
  )

  // Backend returns departmentId, not departmentCode.
  const deptGlyph = getGlyphForDepartmentCode(null)

  const shiftTone = getShiftBadgeTone(shiftLabel ?? '')

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="تفاصيل ملف الموظف"
      size="lg"
    >
      <div className="emp-modal-content">
        {loading && !employee && (
          <div className="emp-modal-loading" role="status">
            <span className="emp-modal-spinner" aria-hidden="true" />
            <span>جارٍ تحميل تفاصيل الموظف...</span>
          </div>
        )}

        {error && (
          <div className="emp-alert-error" role="alert">
            <div className="emp-alert-error__body">
              <span>{error}</span>
            </div>
            {onRetry && (
              <Button variant="secondary" size="sm" onClick={onRetry}>
                إعادة المحاولة
              </Button>
            )}
          </div>
        )}

        {employee && (
          <>
            <div className="emp-details-hero">
              <div className="emp-details-hero__identity">
                <div className="emp-avatar-composite emp-avatar-composite--lg">
                  <span
                    className={`emp-avatar emp-avatar--lg emp-avatar--${avatarTone}`}
                    aria-hidden="true"
                  >
                    {initials}
                  </span>
                  <span className="emp-avatar-dept-badge" aria-hidden="true">
                    <DepartmentGlyphIcon glyph={deptGlyph} size={14} />
                  </span>
                </div>

                <div className="emp-details-hero__meta">
                  <div className="emp-details-hero__name-row">
                    <h3 className="emp-details-hero__name">
                      {getEmployeeDisplayName(employee)}
                    </h3>
                    {employee.employeeNumber && (
                      <span className="emp-code-pill">
                        {employee.employeeNumber}
                      </span>
                    )}
                  </div>
                  <p className="emp-details-hero__uuid">{employee.userId}</p>
                </div>
              </div>

              <div className="emp-details-hero__badges">
                <div className="emp-status-labeled">
                  <span className="emp-status-labeled__caption">
                    الحالة الوظيفية
                  </span>
                  <span
                    className={`emp-status-wrap emp-status-wrap--${employeeStatusMeta.toneClass}`}
                  >
                    <StatusBadge
                      status={employeeStatusMeta.badgeStatus}
                      label={employeeStatusMeta.label}
                    />
                  </span>
                </div>

                <div className="emp-status-labeled">
                  <span className="emp-status-labeled__caption">
                    حالة الحساب
                  </span>
                  <span
                    className={`emp-status-wrap emp-status-wrap--${accountStatusMeta.toneClass}`}
                  >
                    <StatusBadge
                      status={accountStatusMeta.badgeStatus}
                      label={accountStatusMeta.label}
                    />
                  </span>
                </div>
              </div>
            </div>

            {loading && (
              <div className="emp-readonly-strip" role="status">
                <span>جارٍ مزامنة أحدث بيانات السجل من الخادم...</span>
              </div>
            )}

            <div className="emp-details-grid">
              <div className="emp-detail-item emp-detail-item--full">
                <span className="emp-detail-item__label">
                  معرّف المستخدم (userId)
                </span>
                <span className="emp-detail-item__value emp-detail-item__value--ltr emp-detail-item__value--mono">
                  {employee.userId}
                </span>
              </div>

              <div className="emp-detail-item">
                <span className="emp-detail-item__label">الاسم الأول</span>
                <span className="emp-detail-item__value">
                  {employee.firstName || '—'}
                </span>
              </div>

              <div className="emp-detail-item">
                <span className="emp-detail-item__label">اسم العائلة</span>
                <span className="emp-detail-item__value">
                  {employee.lastName || '—'}
                </span>
              </div>

              <div className="emp-detail-item">
                <span className="emp-detail-item__label">الرقم الوظيفي</span>
                <span className="emp-detail-item__value emp-detail-item__value--ltr">
                  {employee.employeeNumber || '—'}
                </span>
              </div>

              <div className="emp-detail-item">
                <span className="emp-detail-item__label">تاريخ الالتحاق</span>
                <span className="emp-detail-item__value emp-detail-item__value--ltr">
                  {formatJoiningDateDisplay(employee.joiningDate)}
                </span>
              </div>

              <div className="emp-detail-item">
                <span className="emp-detail-item__label">القسم</span>
                <span className="emp-detail-item__value">{departmentLabel}</span>
              </div>

              <div className="emp-detail-item">
                <span className="emp-detail-item__label">المسمى الوظيفي</span>
                <span className="emp-detail-item__value">{jobTitleLabel}</span>
              </div>

              <div className="emp-detail-item">
                <span className="emp-detail-item__label">الوردية</span>
                <span className="emp-detail-item__value">
                  {shiftLabel ? (
                    <span
                      className={`emp-shift-badge emp-shift-badge--${shiftTone}`}
                    >
                      {shiftLabel}
                    </span>
                  ) : (
                    '—'
                  )}
                </span>
              </div>

              <div className="emp-detail-item">
                <span className="emp-detail-item__label">رقم الإصدار</span>
                <span className="emp-detail-item__value">
                  {employee.version !== null && employee.version !== undefined
                    ? String(employee.version)
                    : '—'}
                </span>
              </div>

              <div className="emp-detail-item">
                <span className="emp-detail-item__label">الحالة الوظيفية</span>
                <span className="emp-detail-item__value">
                  {employeeStatusMeta.label}
                </span>
              </div>

              <div className="emp-detail-item">
                <span className="emp-detail-item__label">حالة الحساب</span>
                <span className="emp-detail-item__value">
                  {accountStatusMeta.label}
                </span>
              </div>

              <div className="emp-detail-item">
                <span className="emp-detail-item__label">رقم الهاتف</span>
                <span
                  className={
                    employee.phone
                      ? 'emp-detail-item__value emp-detail-item__value--ltr'
                      : 'emp-detail-item__value'
                  }
                >
                  {employee.phone || '—'}
                </span>
              </div>

              <div className="emp-detail-item">
                <span className="emp-detail-item__label">هاتف بديل</span>
                <span
                  className={
                    employee.alternatePhone
                      ? 'emp-detail-item__value emp-detail-item__value--ltr'
                      : 'emp-detail-item__value'
                  }
                >
                  {employee.alternatePhone || '—'}
                </span>
              </div>

              <div className="emp-detail-item">
                <span className="emp-detail-item__label">تاريخ الإنشاء</span>
                <span className="emp-detail-item__value">
                  {formatArabicDateTime(employee.createdAt)}
                </span>
              </div>

              <div className="emp-detail-item">
                <span className="emp-detail-item__label">آخر تحديث</span>
                <span className="emp-detail-item__value">
                  {formatArabicDateTime(employee.updatedAt)}
                </span>
              </div>
            </div>

            <div className="emp-modal-footer">
              <div className="emp-modal-footer__group">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onEdit(employee)}
                >
                  تعديل البيانات
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => onDelete(employee)}
                >
                  حذف السجل
                </Button>
              </div>

              <Button variant="ghost" size="sm" onClick={onClose}>
                إغلاق
              </Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}
