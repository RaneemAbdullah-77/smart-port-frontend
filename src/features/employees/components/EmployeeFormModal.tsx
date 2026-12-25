import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Button,
  Input,
  Modal,
  Select,
  StatusBadge,
} from '../../../components/common'
import type { SelectOption } from '../../../components/common'
import { resolveOptionLabel } from '../../../shared/dynamic-table'
import type { FilterMeta } from '../../../shared/dynamic-table'
import {
  getFilterOptions,
  getInvitationStatusMeta,
  getStatusVisualMeta,
  toDateInputValue,
} from '../utils/employeeMeta'
import type {
  EmployeeRecord,
  InviteEmployeePayload,
  InviteEmployeeResult,
  UpdateEmployeePayload,
} from '../types/employee.types'
import './EmployeeModals.css'

type EmployeeFormModalProps = {
  isOpen: boolean
  mode: 'invite' | 'edit'
  employee?: EmployeeRecord | null
  filtersMeta: FilterMeta[]
  loadingEmployee?: boolean
  loadError?: string | null
  submitting: boolean
  serverError?: string | null
  invitationResult?: InviteEmployeeResult | null
  onRetryLoad?: () => void
  onClose: () => void
  onInviteSubmit: (payload: InviteEmployeePayload) => Promise<void>
  onEditSubmit: (payload: UpdateEmployeePayload) => Promise<void>
  onResetInvitation?: () => void
  onEditInvitedUser?: (userId: string) => void
}

interface InviteFormValues {
  firstName: string
  lastName: string
  email: string
}

type InviteFormErrors = Partial<Record<keyof InviteFormValues, string>>

interface EditFormValues {
  firstName: string
  lastName: string
  employeeNumber: string
  departmentId: string
  jobTitleId: string
  shiftId: string
  employeeStatusId: string
  phone: string
  alternatePhone: string
  joiningDate: string
}

type EditFormErrors = Partial<Record<keyof EditFormValues, string>>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const DATE_YMD_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const PHONE_PATTERN = /^[+\d][\d\s()-]{6,20}$/


function buildSelectOptionsWithCurrent(
  filtersMeta: FilterMeta[],
  field: string,
  currentValue: string,
  currentLabel?: string | null,
): SelectOption[] {
  const dynamicOptions = getFilterOptions(filtersMeta, field)

  const mapped: SelectOption[] = dynamicOptions.map((option) => ({
    value: option.value,
    label: option.label,
  }))

  const trimmedCurrent = currentValue.trim()

  if (
    trimmedCurrent &&
    !mapped.some((option) => String(option.value) === trimmedCurrent)
  ) {
    mapped.unshift({
      value: trimmedCurrent,
      label: currentLabel?.trim() || 'القيمة الحالية',
    })
  }

  return mapped
}

type DynamicLookupFieldProps = {
  name: string
  label: string
  placeholder: string
  value: string
  options: SelectOption[]
  error?: string
  disabled: boolean
  onChange: (value: string) => void
}


function DynamicLookupField({
  name,
  label,
  placeholder,
  value,
  options,
  error,
  disabled,
  onChange,
}: DynamicLookupFieldProps) {
  return (
    <Select
      name={name}
      label={label}
      placeholder={
        options.length > 0 ? placeholder : 'الخيارات غير متاحة، أعد تحميل البيانات'
      }
      options={options}
      value={options.length > 0 ? value : ''}
      onChange={(event) => onChange(event.target.value)}
      error={error}
      disabled={disabled || options.length === 0}
    />
  )
}


type InviteFormBodyProps = {
  submitting: boolean
  serverError?: string | null
  invitationResult?: InviteEmployeeResult | null
  onClose: () => void
  onInviteSubmit: (payload: InviteEmployeePayload) => Promise<void>
  onResetInvitation?: () => void
  onEditInvitedUser?: (userId: string) => void
}

function InviteFormBody({
  submitting,
  serverError,
  invitationResult,
  onClose,
  onInviteSubmit,
  onResetInvitation,
  onEditInvitedUser,
}: InviteFormBodyProps) {
  const [values, setValues] = useState<InviteFormValues>({
    firstName: '',
    lastName: '',
    email: '',
  })
  const [errors, setErrors] = useState<InviteFormErrors>({})

  const updateField = <K extends keyof InviteFormValues>(
    field: K,
    value: InviteFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const validate = (): InviteFormErrors => {
    const nextErrors: InviteFormErrors = {}
    const trimmedFirst = values.firstName.trim()
    const trimmedLast = values.lastName.trim()
    const trimmedEmail = values.email.trim()

    if (!trimmedFirst) {
      nextErrors.firstName = 'الاسم الأول مطلوب'
    } else if (trimmedFirst.length > 100) {
      nextErrors.firstName = 'الاسم الأول يجب ألا يتجاوز 100 حرف'
    }

    if (!trimmedLast) {
      nextErrors.lastName = 'اسم العائلة مطلوب'
    } else if (trimmedLast.length > 100) {
      nextErrors.lastName = 'اسم العائلة يجب ألا يتجاوز 100 حرف'
    }

    if (!trimmedEmail) {
      nextErrors.email = 'البريد الإلكتروني مطلوب'
    } else if (trimmedEmail.length > 255) {
      nextErrors.email = 'البريد الإلكتروني يجب ألا يتجاوز 255 حرفاً'
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'يرجى إدخال صيغة بريد إلكتروني صحيحة'
    }

    return nextErrors
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const validationErrors = validate()
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    await onInviteSubmit({
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      email: values.email.trim().toLowerCase(),
    })
  }

  if (invitationResult) {
    const statusMeta = getInvitationStatusMeta(invitationResult.status)

    return (
      <div className="emp-modal-content">
        <div className="emp-invite-success-card" role="status">
          <div className="emp-invite-success-card__head">
            <span className="emp-invite-success-card__icon" aria-hidden="true">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </span>
            <div>
              <h3>تم إنشاء دعوة الموظف بنجاح</h3>
              <p>
                {invitationResult.message ||
                  'تم تسجيل الدعوة وإرسال رابط تعيين كلمة المرور إلى البريد الإلكتروني. يمكنك استكمال بيانات الملف الوظيفي عبر «تعديل».'}
              </p>
            </div>
          </div>

          <div className="emp-invite-success-card__meta">
            <div className="emp-detail-item">
              <span className="emp-detail-item__label">
                معرّف المستخدم (userId)
              </span>
              <span className="emp-detail-item__value emp-detail-item__value--ltr emp-detail-item__value--mono">
                {invitationResult.userId}
              </span>
            </div>

            <div className="emp-detail-item">
              <span className="emp-detail-item__label">
                حالة الدعوة (Invitation Status)
              </span>
              <span className="emp-detail-item__value">
                <span
                  className={`emp-status-wrap emp-status-wrap--${statusMeta.toneClass}`}
                >
                  <StatusBadge
                    status={statusMeta.badgeStatus}
                    label={statusMeta.label}
                  />
                </span>
              </span>
            </div>
          </div>
        </div>

        <div className="emp-modal-footer">
          <div className="emp-modal-footer__group">
            {onEditInvitedUser && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => onEditInvitedUser(invitationResult.userId)}
              >
                تعديل الملف الوظيفي الآن
              </Button>
            )}

            {onResetInvitation && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setValues({ firstName: '', lastName: '', email: '' })
                  setErrors({})
                  onResetInvitation()
                }}
              >
                دعوة موظف آخر
              </Button>
            )}
          </div>

          <Button variant="ghost" size="sm" onClick={onClose}>
            إغلاق
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="emp-modal-content">
      <div className="emp-info-callout" role="note">
        <span className="emp-info-callout__icon" aria-hidden="true">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="2" y="4" width="20" height="16" rx="2" />
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
          </svg>
        </span>
        <div>
          <strong>دعوة موظف جديد (POST /api/employees)</strong>
          <p>
            يُرسل هذا النموذج الاسم الأول واسم العائلة والبريد الإلكتروني فقط
            لإنشاء الدعوة وتعيين كلمة المرور. لاستكمال بيانات الملف الوظيفي
            (القسم، المسمى الوظيفي، الوردية، الهاتف، وتاريخ الالتحاق) استخدم
            إجراء «تعديل» بعد إنشاء الدعوة.
          </p>
        </div>
      </div>

      {serverError && (
        <div className="emp-alert-error" role="alert">
          <div className="emp-alert-error__body">
            <span className="emp-alert-error__icon" aria-hidden="true">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </span>
            <span>{serverError}</span>
          </div>
        </div>
      )}

      <form className="emp-form" onSubmit={handleSubmit} noValidate>
        <div className="emp-form__grid">
          <Input
            name="invite-first-name"
            label="الاسم الأول *"
            placeholder="مثال: خالد"
            value={values.firstName}
            onChange={(event) => updateField('firstName', event.target.value)}
            error={errors.firstName}
            maxLength={100}
            disabled={submitting}
            autoFocus
          />

          <Input
            name="invite-last-name"
            label="اسم العائلة *"
            placeholder="مثال: الصافي"
            value={values.lastName}
            onChange={(event) => updateField('lastName', event.target.value)}
            error={errors.lastName}
            maxLength={100}
            disabled={submitting}
          />

          <div className="emp-form__full">
            <Input
              name="invite-email"
              type="email"
              label="البريد الإلكتروني الوظيفي *"
              placeholder="name@alexport.gov.eg"
              value={values.email}
              onChange={(event) => updateField('email', event.target.value)}
              error={errors.email}
              hint="يُستخدم لاستقبال رابط تعيين كلمة المرور وتسجيل الدخول"
              maxLength={255}
              className="emp-input--ltr"
              disabled={submitting}
            />
          </div>
        </div>

        <div className="emp-modal-footer emp-modal-footer--end">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary" loading={submitting}>
            إرسال الدعوة
          </Button>
        </div>
      </form>
    </div>
  )
}

function getInitialEditValues(employee: EmployeeRecord): EditFormValues {
  return {
    firstName: employee.firstName ?? '',
    lastName: employee.lastName ?? '',
    employeeNumber: employee.employeeNumber ?? '',
    departmentId: String(employee.departmentId ?? ''),
    jobTitleId: String(employee.jobTitleId ?? ''),
    shiftId: String(employee.shiftId ?? ''),
    employeeStatusId: String(employee.employeeStatusId ?? ''),
    phone: employee.phone ?? '',
    alternatePhone: employee.alternatePhone ?? '',
    joiningDate: toDateInputValue(employee.joiningDate),
  }
}

type EditFormBodyProps = {
  employee: EmployeeRecord
  filtersMeta: FilterMeta[]
  submitting: boolean
  serverError?: string | null
  onClose: () => void
  onEditSubmit: (payload: UpdateEmployeePayload) => Promise<void>
}

function EditFormBody({
  employee,
  filtersMeta,
  submitting,
  serverError,
  onClose,
  onEditSubmit,
}: EditFormBodyProps) {
  const [values, setValues] = useState<EditFormValues>(() =>
    getInitialEditValues(employee),
  )
  const [errors, setErrors] = useState<EditFormErrors>({})

  const departmentOptions = useMemo(
  () =>
    buildSelectOptionsWithCurrent(
      filtersMeta,
      'departmentId',
      values.departmentId,
      employee.departmentNameAr,
    ),
  [filtersMeta, values.departmentId, employee.departmentNameAr],
)

const jobTitleOptions = useMemo(
  () =>
    buildSelectOptionsWithCurrent(
      filtersMeta,
      'jobTitleId',
      values.jobTitleId,
      employee.jobTitleNameAr,
    ),
  [filtersMeta, values.jobTitleId, employee.jobTitleNameAr],
)

const shiftOptions = useMemo(
  () =>
    buildSelectOptionsWithCurrent(
      filtersMeta,
      'shiftId',
      values.shiftId,
      employee.shiftNameAr,
    ),
  [filtersMeta, values.shiftId, employee.shiftNameAr],
)

const employeeStatusOptions = useMemo(
  () =>
    buildSelectOptionsWithCurrent(
      filtersMeta,
      'employeeStatusId',
      values.employeeStatusId,
      employee.employeeStatusNameAr,
    ),
  [filtersMeta, values.employeeStatusId, employee.employeeStatusNameAr],
)

  const accountStatusLabel = resolveOptionLabel(
    'accountStatus',
    employee.accountStatus,
    filtersMeta,
  )
  const accountStatusMeta = getStatusVisualMeta(
    employee.accountStatus,
    accountStatusLabel,
  )

  const updateField = <K extends keyof EditFormValues>(
    field: K,
    value: EditFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const validate = (): EditFormErrors => {
    const nextErrors: EditFormErrors = {}

    if (values.firstName.trim().length > 100) {
      nextErrors.firstName = 'الاسم الأول يجب ألا يتجاوز 100 حرف'
    }

    if (values.lastName.trim().length > 100) {
      nextErrors.lastName = 'اسم العائلة يجب ألا يتجاوز 100 حرف'
    }

    if (values.phone.trim() && !PHONE_PATTERN.test(values.phone.trim())) {
      nextErrors.phone = 'يرجى إدخال رقم هاتف صحيح'
    }

    if (
      values.alternatePhone.trim() &&
      !PHONE_PATTERN.test(values.alternatePhone.trim())
    ) {
      nextErrors.alternatePhone = 'يرجى إدخال رقم هاتف بديل صحيح'
    }

    if (
      values.joiningDate.trim() &&
      !DATE_YMD_PATTERN.test(values.joiningDate.trim())
    ) {
      nextErrors.joiningDate = 'صيغة التاريخ يجب أن تكون YYYY-MM-DD'
    }

    return nextErrors
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const validationErrors = validate()
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    // Complete editable object per Section 9.4 (NEVER send userId or accountStatus)
    const payload: UpdateEmployeePayload = {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      employeeNumber: values.employeeNumber.trim(),
      departmentId: values.departmentId.trim() ? Number(values.departmentId) : null,
      jobTitleId: values.jobTitleId.trim() ? Number(values.jobTitleId) : null,
      shiftId: values.shiftId.trim() ? Number(values.shiftId) : null,
      employeeStatusId: values.employeeStatusId.trim() ? Number(values.employeeStatusId) : null,
      phone: values.phone.trim(),
      alternatePhone: values.alternatePhone.trim(),
      joiningDate: values.joiningDate.trim(),
    }

    await onEditSubmit(payload)
  }

  return (
    <div className="emp-modal-content">
      <div className="emp-readonly-strip">
        <span className="emp-readonly-strip__item">
          <span>معرّف المستخدم:</span>
          <span className="emp-readonly-strip__code">{employee.userId}</span>
        </span>
        <span className="emp-readonly-strip__item">
          <span>حالة الحساب (للقراءة فقط):</span>
          <span
            className={`emp-status-wrap emp-status-wrap--${accountStatusMeta.toneClass}`}
          >
            <StatusBadge
              status={accountStatusMeta.badgeStatus}
              label={accountStatusMeta.label}
            />
          </span>
        </span>
      </div>

      {serverError && (
        <div className="emp-alert-error" role="alert">
          <div className="emp-alert-error__body">
            <span className="emp-alert-error__icon" aria-hidden="true">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </span>
            <span>{serverError}</span>
          </div>
        </div>
      )}

      <form className="emp-form" onSubmit={handleSubmit} noValidate>
        <div className="emp-form__grid">
          <Input
            name="edit-first-name"
            label="الاسم الأول"
            placeholder="الاسم الأول"
            value={values.firstName}
            onChange={(event) => updateField('firstName', event.target.value)}
            error={errors.firstName}
            maxLength={100}
            disabled={submitting}
            autoFocus
          />

          <Input
            name="edit-last-name"
            label="اسم العائلة"
            placeholder="اسم العائلة"
            value={values.lastName}
            onChange={(event) => updateField('lastName', event.target.value)}
            error={errors.lastName}
            maxLength={100}
            disabled={submitting}
          />

          <Input
            name="edit-employee-number"
            label="الرقم الوظيفي"
            placeholder="مثال: P00101"
            value={values.employeeNumber}
            onChange={(event) =>
              updateField('employeeNumber', event.target.value)
            }
            error={errors.employeeNumber}
            className="emp-input--ltr"
            disabled={submitting}
          />

          <Input
            name="edit-joining-date"
            type="date"
            label="تاريخ الالتحاق"
            value={values.joiningDate}
            onChange={(event) => updateField('joiningDate', event.target.value)}
            error={errors.joiningDate}
            className="emp-input--ltr"
            disabled={submitting}
          />

          <DynamicLookupField
            name="edit-department"
            label="القسم"
            placeholder="اختر القسم"
            value={values.departmentId}
            options={departmentOptions}
            error={errors.departmentId}
            disabled={submitting}
            onChange={(nextValue) => updateField('departmentId', nextValue)}
          />

          <DynamicLookupField
            name="edit-job-title"
            label="المسمى الوظيفي"
            placeholder="اختر المسمى الوظيفي"
            value={values.jobTitleId}
            options={jobTitleOptions}
            error={errors.jobTitleId}
            disabled={submitting}
            onChange={(nextValue) => updateField('jobTitleId', nextValue)}
          />

          <DynamicLookupField
            name="edit-shift"
            label="الوردية"
            placeholder="اختر الوردية"
            value={values.shiftId}
            options={shiftOptions}
            error={errors.shiftId}
            disabled={submitting}
            onChange={(nextValue) => updateField('shiftId', nextValue)}
          />

          <DynamicLookupField
            name="edit-employee-status"
            label="الحالة الوظيفية"
            placeholder="اختر الحالة الوظيفية"
            value={values.employeeStatusId}
            options={employeeStatusOptions}
            error={errors.employeeStatusId}
            disabled={submitting}
            onChange={(nextValue) => updateField('employeeStatusId', nextValue)}
          />

          <Input
            name="edit-phone"
            type="tel"
            label="رقم الهاتف"
            placeholder="012-3457891"
            value={values.phone}
            onChange={(event) => updateField('phone', event.target.value)}
            error={errors.phone}
            className="emp-input--ltr"
            disabled={submitting}
          />

          <Input
            name="edit-alternate-phone"
            type="tel"
            label="هاتف بديل"
            placeholder="010-0000000"
            value={values.alternatePhone}
            onChange={(event) =>
              updateField('alternatePhone', event.target.value)
            }
            error={errors.alternatePhone}
            className="emp-input--ltr"
            disabled={submitting}
          />
        </div>

        <div className="emp-modal-footer emp-modal-footer--end">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary" loading={submitting}>
            حفظ التعديلات
          </Button>
        </div>
      </form>
    </div>
  )
}

export default function EmployeeFormModal({
  isOpen,
  mode,
  employee,
  filtersMeta,
  loadingEmployee = false,
  loadError = null,
  submitting,
  serverError,
  invitationResult,
  onRetryLoad,
  onClose,
  onInviteSubmit,
  onEditSubmit,
  onResetInvitation,
  onEditInvitedUser,
}: EmployeeFormModalProps) {
  const modalTitle =
    mode === 'invite' ? 'دعوة موظف جديد' : 'تعديل بيانات الموظف'

  return (
    <Modal
      isOpen={isOpen}
      onClose={submitting ? () => undefined : onClose}
      title={modalTitle}
      size="md"
    >
      {isOpen && mode === 'invite' && (
        <InviteFormBody
          key="invite-employee-form"
          submitting={submitting}
          serverError={serverError}
          invitationResult={invitationResult}
          onClose={onClose}
          onInviteSubmit={onInviteSubmit}
          onResetInvitation={onResetInvitation}
          onEditInvitedUser={onEditInvitedUser}
        />
      )}

      {isOpen && mode === 'edit' && (
        <>
          {loadingEmployee && (
            <div className="emp-modal-loading" role="status">
              <span className="emp-modal-spinner" aria-hidden="true" />
              <span>جارٍ تحميل أحدث بيانات الموظف...</span>
            </div>
          )}

          {!loadingEmployee && loadError && (
            <div className="emp-modal-content">
              <div className="emp-alert-error" role="alert">
                <div className="emp-alert-error__body">
                  <span>{loadError}</span>
                </div>
                {onRetryLoad && (
                  <Button variant="secondary" size="sm" onClick={onRetryLoad}>
                    إعادة المحاولة
                  </Button>
                )}
              </div>
              <div className="emp-modal-footer emp-modal-footer--end">
                <Button variant="secondary" onClick={onClose}>
                  إغلاق
                </Button>
              </div>
            </div>
          )}

          {!loadingEmployee && !loadError && employee && (
            <EditFormBody
              key={`${employee.userId}-${employee.updatedAt ?? employee.version ?? 'init'}`}
              employee={employee}
              filtersMeta={filtersMeta}
              submitting={submitting}
              serverError={serverError}
              onClose={onClose}
              onEditSubmit={onEditSubmit}
            />
          )}
        </>
      )}
    </Modal>
  )
}
