import type { FormEvent } from 'react'
import { useMemo, useState } from 'react'
import { Button, Input, Modal, Select } from '../../../components/common'
import type { SelectOption } from '../../../components/common'
import {
  formatIsoWithLocalOffset,
  type FilterMeta,
} from '../../../shared/dynamic-table'
import type {
  IncomingNotificationPayload,
  IncomingNotificationRecord,
} from '../types/notification.types'
import {
  findFilterOptions,
  toDateTimeLocalInputValue,
} from '../utils/notificationFormatters'

interface IncomingNotificationFormModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (
    payload: IncomingNotificationPayload,
    editingId?: number,
  ) => Promise<void>
  initialNotice?: IncomingNotificationRecord | null
  filters: FilterMeta[]
  submitting?: boolean
  submitError?: string | null
}

interface IncomingFormErrors {
  notificationNumber?: string
  notificationType?: string
  senderPartyId?: string
  voyageId?: string
  status?: string
  sentAt?: string
}

function ensureOptionPresent(
  options: SelectOption[],
  currentValue: string,
  fallbackLabel?: string | null,
): SelectOption[] {
  if (!currentValue || options.some((opt) => opt.value === currentValue)) {
    return options
  }
  return [
    { value: currentValue, label: fallbackLabel || currentValue },
    ...options,
  ]
}

interface FormBodyProps {
  onClose: () => void
  onSubmit: (
    payload: IncomingNotificationPayload,
    editingId?: number,
  ) => Promise<void>
  initialNotice?: IncomingNotificationRecord | null
  filters: FilterMeta[]
  submitting: boolean
  submitError: string | null
}

function IncomingNotificationFormBody({
  onClose,
  onSubmit,
  initialNotice,
  filters,
  submitting,
  submitError,
}: FormBodyProps) {
  const isEditing = Boolean(initialNotice)

  const typeOptions = useMemo(() => {
    const raw = findFilterOptions(filters, ['notificationType', 'type']).map(
      (opt) => ({ value: opt.value, label: opt.label }),
    )
    return ensureOptionPresent(
      raw,
      initialNotice?.notificationType ?? '',
      initialNotice?.notificationTypeName,
    )
  }, [filters, initialNotice])

  const senderPartyOptions = useMemo(() => {
    const raw = findFilterOptions(filters, [
      'senderPartyId',
      'senderParty',
      'partyId',
    ]).map((opt) => ({ value: opt.value, label: opt.label }))
    return ensureOptionPresent(
      raw,
      initialNotice ? String(initialNotice.senderPartyId) : '',
      initialNotice?.senderPartyName
        ? `${initialNotice.senderPartyName} (#${initialNotice.senderPartyId})`
        : initialNotice
          ? `جهة #${initialNotice.senderPartyId}`
          : null,
    )
  }, [filters, initialNotice])

  const voyageOptions = useMemo(() => {
    const raw = findFilterOptions(filters, ['voyageId', 'voyage']).map(
      (opt) => ({ value: opt.value, label: opt.label }),
    )
    return ensureOptionPresent(
      raw,
      initialNotice ? String(initialNotice.voyageId) : '',
      initialNotice ? `رحلة #${initialNotice.voyageId}` : null,
    )
  }, [filters, initialNotice])

  const statusOptions = useMemo(() => {
    const raw = findFilterOptions(filters, ['status', 'notificationStatus']).map(
      (opt) => ({ value: opt.value, label: opt.label }),
    )
    return ensureOptionPresent(
      raw,
      initialNotice?.status ?? '',
      initialNotice?.statusName,
    )
  }, [filters, initialNotice])

  const [notificationNumber, setNotificationNumber] = useState<string>(
    initialNotice?.notificationNumber ?? '',
  )
  const [notificationType, setNotificationType] = useState<string>(
    initialNotice?.notificationType ?? typeOptions[0]?.value ?? '',
  )
  const [senderPartyId, setSenderPartyId] = useState<string>(
    initialNotice
      ? String(initialNotice.senderPartyId)
      : senderPartyOptions[0]?.value ?? '',
  )
  const [voyageId, setVoyageId] = useState<string>(
    initialNotice
      ? String(initialNotice.voyageId)
      : voyageOptions[0]?.value ?? '',
  )
  const [status, setStatus] = useState<string>(
    initialNotice?.status ?? statusOptions[0]?.value ?? '',
  )
  const [sentAt, setSentAt] = useState<string>(() =>
    toDateTimeLocalInputValue(initialNotice?.sentAt),
  )
  const [errors, setErrors] = useState<IncomingFormErrors>({})

  const validate = (): IncomingFormErrors => {
    const next: IncomingFormErrors = {}
    const trimmedNumber = notificationNumber.trim()

    if (!trimmedNumber) {
      next.notificationNumber = 'يرجى إدخال رقم الإخطار.'
    } else if (trimmedNumber.length > 50) {
      next.notificationNumber = 'الحد الأقصى لرقم الإخطار هو 50 حرفاً.'
    }

    if (!notificationType.trim()) {
      next.notificationType = 'يرجى تحديد نوع الإخطار.'
    }

    const parsedParty = Number(senderPartyId)
    if (
      !senderPartyId.trim() ||
      !Number.isInteger(parsedParty) ||
      parsedParty <= 0
    ) {
      next.senderPartyId = 'يرجى إدخال معرف جهة مرسلة صحيح (رقم موجب).'
    }

    const parsedVoyage = Number(voyageId)
    if (
      !voyageId.trim() ||
      !Number.isInteger(parsedVoyage) ||
      parsedVoyage <= 0
    ) {
      next.voyageId = 'يرجى إدخال معرف رحلة صحيح (رقم موجب).'
    }

    if (!status.trim()) {
      next.status = 'يرجى تحديد حالة الإخطار.'
    }

    if (!sentAt.trim()) {
      next.sentAt = 'يرجى تحديد تاريخ ووقت الإرسال.'
    }

    return next
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const validationErrors = validate()
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    const payload: IncomingNotificationPayload = {
      notificationNumber: notificationNumber.trim(),
      notificationType: notificationType.trim(),
      senderPartyId: Number.parseInt(senderPartyId.trim(), 10),
      voyageId: Number.parseInt(voyageId.trim(), 10),
      status: status.trim(),
      sentAt: formatIsoWithLocalOffset(sentAt),
    }

    await onSubmit(payload, initialNotice?.incomingNotificationId)
  }

  return (
    <form
      className="notif-composer"
      dir="rtl"
      onSubmit={handleSubmit}
      noValidate
    >
      {submitError && (
        <div
          className="notif-alert-callout notif-alert-callout--danger"
          role="alert"
        >
          <strong>تعذر حفظ الإخطار:</strong>
          <span>{submitError}</span>
        </div>
      )}

      <div className="notif-composer__grid-2">
        <Input
          name="incoming-notification-number"
          label="رقم الإخطار *"
          placeholder="مثال: IN-2026-015"
          maxLength={50}
          value={notificationNumber}
          error={errors.notificationNumber}
          onChange={(event) => {
            setNotificationNumber(event.target.value)
            if (errors.notificationNumber) {
              setErrors((prev) => ({ ...prev, notificationNumber: undefined }))
            }
          }}
        />

        {typeOptions.length > 0 ? (
          <Select
            name="incoming-notification-type"
            label="نوع الإخطار *"
            placeholder="اختر نوع الإخطار..."
            options={typeOptions}
            value={notificationType}
            error={errors.notificationType}
            onChange={(event) => {
              setNotificationType(event.target.value)
              if (errors.notificationType) {
                setErrors((prev) => ({ ...prev, notificationType: undefined }))
              }
            }}
          />
        ) : (
          <Input
            name="incoming-notification-type"
            label="نوع الإخطار (الكود) *"
            placeholder="أدخل كود نوع الإخطار"
            value={notificationType}
            error={errors.notificationType}
            onChange={(event) => {
              setNotificationType(event.target.value)
              if (errors.notificationType) {
                setErrors((prev) => ({ ...prev, notificationType: undefined }))
              }
            }}
          />
        )}
      </div>

      <div className="notif-composer__grid-2">
        {senderPartyOptions.length > 0 ? (
          <Select
            name="incoming-sender-party-id"
            label="الجهة المرسلة *"
            placeholder="اختر الجهة المرسلة..."
            options={senderPartyOptions}
            value={senderPartyId}
            error={errors.senderPartyId}
            onChange={(event) => {
              setSenderPartyId(event.target.value)
              if (errors.senderPartyId) {
                setErrors((prev) => ({ ...prev, senderPartyId: undefined }))
              }
            }}
          />
        ) : (
          <Input
            name="incoming-sender-party-id"
            type="number"
            min={1}
            step={1}
            label="معرف الجهة المرسلة (Party ID) *"
            placeholder="مثال: 1"
            value={senderPartyId}
            error={errors.senderPartyId}
            onChange={(event) => {
              setSenderPartyId(event.target.value)
              if (errors.senderPartyId) {
                setErrors((prev) => ({ ...prev, senderPartyId: undefined }))
              }
            }}
          />
        )}

        {voyageOptions.length > 0 ? (
          <Select
            name="incoming-voyage-id"
            label="الرحلة / الزيارة *"
            placeholder="اختر الرحلة..."
            options={voyageOptions}
            value={voyageId}
            error={errors.voyageId}
            onChange={(event) => {
              setVoyageId(event.target.value)
              if (errors.voyageId) {
                setErrors((prev) => ({ ...prev, voyageId: undefined }))
              }
            }}
          />
        ) : (
          <Input
            name="incoming-voyage-id"
            type="number"
            min={1}
            step={1}
            label="معرف الرحلة (Voyage ID) *"
            placeholder="مثال: 101"
            value={voyageId}
            error={errors.voyageId}
            onChange={(event) => {
              setVoyageId(event.target.value)
              if (errors.voyageId) {
                setErrors((prev) => ({ ...prev, voyageId: undefined }))
              }
            }}
          />
        )}
      </div>

      <div className="notif-composer__grid-2">
        {statusOptions.length > 0 ? (
          <Select
            name="incoming-status"
            label="الحالة *"
            placeholder="اختر الحالة..."
            options={statusOptions}
            value={status}
            error={errors.status}
            onChange={(event) => {
              setStatus(event.target.value)
              if (errors.status) {
                setErrors((prev) => ({ ...prev, status: undefined }))
              }
            }}
          />
        ) : (
          <Input
            name="incoming-status"
            label="الحالة (الكود) *"
            placeholder="أدخل كود الحالة"
            value={status}
            error={errors.status}
            onChange={(event) => {
              setStatus(event.target.value)
              if (errors.status) {
                setErrors((prev) => ({ ...prev, status: undefined }))
              }
            }}
          />
        )}

        <Input
          name="incoming-sent-at"
          type="datetime-local"
          label="تاريخ ووقت الإرسال *"
          value={sentAt}
          error={errors.sentAt}
          onChange={(event) => {
            setSentAt(event.target.value)
            if (errors.sentAt) {
              setErrors((prev) => ({ ...prev, sentAt: undefined }))
            }
          }}
        />
      </div>

      <div className="notif-composer__actions">
        <Button
          type="button"
          variant="secondary"
          onClick={onClose}
          disabled={submitting}
        >
          إلغاء
        </Button>
        <Button type="submit" variant="primary" loading={submitting}>
          {isEditing ? 'حفظ التعديلات' : 'إضافة الإخطار الوارد'}
        </Button>
      </div>
    </form>
  )
}

export default function IncomingNotificationFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialNotice = null,
  filters,
  submitting = false,
  submitError = null,
}: IncomingNotificationFormModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialNotice ? 'تعديل الإخطار الوارد' : 'إضافة إخطار وارد جديد'}
      size="md"
    >
      {isOpen ? (
        <IncomingNotificationFormBody
          key={initialNotice?.incomingNotificationId ?? 'create-incoming'}
          onClose={onClose}
          onSubmit={onSubmit}
          initialNotice={initialNotice}
          filters={filters}
          submitting={submitting}
          submitError={submitError}
        />
      ) : null}
    </Modal>
  )
}
