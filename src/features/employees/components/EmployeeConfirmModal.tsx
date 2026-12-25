import { Button, Modal } from '../../../components/common'
import {
  getAvatarToneFromSeed,
  getEmployeeDisplayName,
  getEmployeeInitials,
  getGlyphForDepartmentCode,
} from '../utils/employeeMeta'
import DepartmentGlyphIcon from './DepartmentGlyphIcon'
import type { EmployeeRecord } from '../types/employee.types'
import './EmployeeModals.css'

type EmployeeConfirmModalProps = {
  isOpen: boolean
  employee: EmployeeRecord | null
  loading: boolean
  error?: string | null
  onClose: () => void
  onConfirm: () => Promise<void>
}

export default function EmployeeConfirmModal({
  isOpen,
  employee,
  loading,
  error,
  onClose,
  onConfirm,
}: EmployeeConfirmModalProps) {
  if (!employee) {
    return null
  }

  const displayName = getEmployeeDisplayName(employee)
  const initials = getEmployeeInitials(employee.firstName, employee.lastName)
  const avatarTone = getAvatarToneFromSeed(
    String(employee.departmentId ?? employee.userId),
  )
  // Backend returns departmentId, not departmentCode.
  const deptGlyph = getGlyphForDepartmentCode(null)

  return (
    <Modal
      isOpen={isOpen}
      onClose={loading ? () => undefined : onClose}
      title="تأكيد حذف سجل الموظف"
      size="sm"
    >
      <div className="emp-modal-content">
        <div className="emp-confirm-head">
          <span
            className="emp-confirm-icon emp-confirm-icon--danger"
            aria-hidden="true"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </span>
          <p className="emp-confirm-message">
            هل أنت متأكد من حذف سجل «{displayName}»؟ لا يمكن التراجع عن هذا
            الإجراء بعد التنفيذ.
          </p>
        </div>

        <div className="emp-confirm-target">
          <div className="emp-avatar-composite">
            <span
              className={`emp-avatar emp-avatar--sm emp-avatar--${avatarTone}`}
              aria-hidden="true"
            >
              {initials}
            </span>
            <span className="emp-avatar-dept-badge" aria-hidden="true">
              <DepartmentGlyphIcon glyph={deptGlyph} size={11} />
            </span>
          </div>
          <div className="emp-confirm-target__info">
            <strong>
              {displayName}
              {employee.employeeNumber ? ` (${employee.employeeNumber})` : ''}
            </strong>
            <span>{employee.userId}</span>
          </div>
        </div>

        {error && (
          <div className="emp-alert-error" role="alert">
            <div className="emp-alert-error__body">
              <span>{error}</span>
            </div>
          </div>
        )}

        <div className="emp-modal-footer emp-modal-footer--end">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            إلغاء
          </Button>
          <Button
            variant="danger"
            loading={loading}
            onClick={() => void onConfirm()}
          >
            حذف نهائي
          </Button>
        </div>
      </div>
    </Modal>
  )
}
