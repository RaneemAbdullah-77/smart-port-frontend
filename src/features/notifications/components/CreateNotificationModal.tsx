import type { FormEvent } from 'react'
import { useMemo, useState } from 'react'
import {
  Button,
  Input,
  Modal,
  Select,
  StatusBadge,
} from '../../../components/common'
import type { SelectOption } from '../../../components/common'
import {
  formatIsoWithLocalOffset,
  type FilterMeta,
} from '../../../shared/dynamic-table'
import type {
  OutgoingNotificationPayload,
  OutgoingNotificationRecord,
  PartyOption,
} from '../types/notification.types'
import {
  collectAvailablePartyOptions,
  extractBeneficiaryIds,
  findFilterOptions,
  formatOutgoingDateTime,
  getBeneficiaryTone,
  getNoticeStatusStyle,
  toDateTimeLocalInputValue,
} from '../utils/notificationFormatters'

interface CreateNotificationModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (
    payload: OutgoingNotificationPayload,
    editingId?: number,
  ) => Promise<void>
  initialNotice?: OutgoingNotificationRecord | null
  filters: FilterMeta[]
  existingBeneficiariesLists?: unknown[][]
  submitting?: boolean
  submitError?: string | null
}

interface ComposerErrors {
  notificationNumber?: string
  notificationType?: string
  voyageId?: string
  status?: string
  sentAt?: string
  beneficiaryPartyIds?: string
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

interface ComposerFormProps {
  onClose: () => void
  onSubmit: (
    payload: OutgoingNotificationPayload,
    editingId?: number,
  ) => Promise<void>
  initialNotice?: OutgoingNotificationRecord | null
  filters: FilterMeta[]
  existingBeneficiariesLists: unknown[][]
  submitting: boolean
  submitError: string | null
}

function OutgoingNoticeComposerForm({
  onClose,
  onSubmit,
  initialNotice,
  filters,
  existingBeneficiariesLists,
  submitting,
  submitError,
}: ComposerFormProps) {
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

  const discoveredParties = useMemo<PartyOption[]>(() => {
    const allLists = initialNotice?.beneficiaries
      ? [initialNotice.beneficiaries, ...existingBeneficiariesLists]
      : existingBeneficiariesLists
    return collectAvailablePartyOptions(filters, allLists)
  }, [existingBeneficiariesLists, filters, initialNotice])

  const [notificationNumber, setNotificationNumber] = useState<string>(
    initialNotice?.notificationNumber ?? '',
  )
  const [notificationType, setNotificationType] = useState<string>(
    initialNotice?.notificationType ?? typeOptions[0]?.value ?? '',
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
  const [beneficiaryPartyIds, setBeneficiaryPartyIds] = useState<number[]>(
    () => {
      if (initialNotice) {
        return extractBeneficiaryIds(
          initialNotice.beneficiaries,
          discoveredParties,
        )
      }
      return discoveredParties.slice(0, 2).map((party) => party.id)
    },
  )
  const [customPartyIdInput, setCustomPartyIdInput] = useState('')
  const [customPartyError, setCustomPartyError] = useState<string | null>(null)
  const [errors, setErrors] = useState<ComposerErrors>({})

  const partyLabelById = useMemo(() => {
    const map = new Map<number, string>()
    for (const party of discoveredParties) {
      map.set(party.id, party.label)
    }
    return map
  }, [discoveredParties])

  const togglePartyId = (partyId: number) => {
    setBeneficiaryPartyIds((prev) =>
      prev.includes(partyId)
        ? prev.filter((id) => id !== partyId)
        : [...prev, partyId],
    )
    if (errors.beneficiaryPartyIds) {
      setErrors((prev) => ({ ...prev, beneficiaryPartyIds: undefined }))
    }
  }

  const handleAddCustomPartyId = () => {
    const trimmed = customPartyIdInput.trim()
    const parsed = Number(trimmed)
    if (!trimmed || !Number.isInteger(parsed) || parsed <= 0) {
      setCustomPartyError('أدخل رقم معرف جهة صحيح (عدد صحيح موجب).')
      return
    }
    setCustomPartyError(null)
    setBeneficiaryPartyIds((prev) =>
      prev.includes(parsed) ? prev : [...prev, parsed],
    )
    setCustomPartyIdInput('')
    if (errors.beneficiaryPartyIds) {
      setErrors((prev) => ({ ...prev, beneficiaryPartyIds: undefined }))
    }
  }

  const validate = (): ComposerErrors => {
    const next: ComposerErrors = {}
    const trimmedNumber = notificationNumber.trim()

    if (!trimmedNumber) {
      next.notificationNumber = 'يرجى إدخال رقم الإخطار.'
    } else if (trimmedNumber.length > 50) {
      next.notificationNumber = 'الحد الأقصى لرقم الإخطار هو 50 حرفاً.'
    }

    if (!notificationType.trim()) {
      next.notificationType = 'يرجى تحديد نوع الإخطار.'
    }

    const parsedVoyage = Number(voyageId)
    if (
      !voyageId.trim() ||
      !Number.isInteger(parsedVoyage) ||
      parsedVoyage <= 0
    ) {
      next.voyageId = 'يرجى تحديد معرف رحلة صحيح (عدد صحيح موجب).'
    }

    if (!status.trim()) {
      next.status = 'يرجى تحديد حالة الإخطار.'
    }

    if (!sentAt.trim()) {
      next.sentAt = 'يرجى تحديد تاريخ ووقت الإرسال.'
    }

    if (beneficiaryPartyIds.length === 0) {
      next.beneficiaryPartyIds = 'يرجى اختيار جهة مستقبلة واحدة على الأقل.'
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

    const payload: OutgoingNotificationPayload = {
      notificationNumber: notificationNumber.trim(),
      notificationType: notificationType.trim(),
      voyageId: Number.parseInt(voyageId.trim(), 10),
      status: status.trim(),
      sentAt: formatIsoWithLocalOffset(sentAt),
      beneficiaryPartyIds,
    }

    await onSubmit(payload, initialNotice?.outgoingNotificationId)
  }

  const resolvedTypeLabel =
    typeOptions.find((opt) => opt.value === notificationType)?.label ||
    notificationType ||
    'اختر نوع الإخطار'
  const resolvedStatusLabel =
    statusOptions.find((opt) => opt.value === status)?.label ||
    status ||
    'الحالة'
  const resolvedVoyageLabel =
    voyageOptions.find((opt) => opt.value === voyageId)?.label ||
    (voyageId.trim() ? `رحلة #${voyageId.trim()}` : '—')

  const statusStyle = getNoticeStatusStyle(status, resolvedStatusLabel)
  const previewParties = beneficiaryPartyIds.map((id) => ({
    id,
    label: partyLabelById.get(id) ?? `جهة #${id}`,
  }))
  const visiblePreviewParties = previewParties.slice(0, 2)
  const overflowCount = Math.max(previewParties.length - 2, 0)
  const customOnlySelectedIds = beneficiaryPartyIds.filter(
    (id) => !partyLabelById.has(id),
  )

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
          <strong>تعذر حفظ الإخطار الصادر:</strong>
          <span>{submitError}</span>
        </div>
      )}

      <div className="notif-composer__layout">
        <div className="notif-composer__form">
          <div className="notif-composer__grid-2">
            <Input
              name="outgoing-notification-number"
              label="رقم الإخطار *"
              placeholder="مثال: OUT-2026-001"
              maxLength={50}
              value={notificationNumber}
              error={errors.notificationNumber}
              onChange={(event) => {
                setNotificationNumber(event.target.value)
                if (errors.notificationNumber) {
                  setErrors((prev) => ({
                    ...prev,
                    notificationNumber: undefined,
                  }))
                }
              }}
            />

            {typeOptions.length > 0 ? (
              <Select
                name="outgoing-notification-type"
                label="نوع الإخطار *"
                placeholder="اختر نوع الإخطار..."
                options={typeOptions}
                value={notificationType}
                error={errors.notificationType}
                onChange={(event) => {
                  setNotificationType(event.target.value)
                  if (errors.notificationType) {
                    setErrors((prev) => ({
                      ...prev,
                      notificationType: undefined,
                    }))
                  }
                }}
              />
            ) : (
              <Input
                name="outgoing-notification-type"
                label="نوع الإخطار (الكود) *"
                placeholder="أدخل كود نوع الإخطار"
                value={notificationType}
                error={errors.notificationType}
                onChange={(event) => {
                  setNotificationType(event.target.value)
                  if (errors.notificationType) {
                    setErrors((prev) => ({
                      ...prev,
                      notificationType: undefined,
                    }))
                  }
                }}
              />
            )}
          </div>

          <div className="notif-composer__grid-2">
            {voyageOptions.length > 0 ? (
              <Select
                name="outgoing-voyage-id"
                label="الرحلة *"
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
                name="outgoing-voyage-id"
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

            {statusOptions.length > 0 ? (
              <Select
                name="outgoing-status"
                label="حالة الإخطار *"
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
                name="outgoing-status"
                label="حالة الإخطار (الكود) *"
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
          </div>

          <Input
            name="outgoing-sent-at"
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

          <div className="notif-composer__section">
            <div className="notif-composer__label-row">
              <span className="app-input-label">
                المستقبلون (معرفات الجهات — beneficiaryPartyIds) *
              </span>
              <span className="notif-composer__counter">
                تم اختيار {beneficiaryPartyIds.length}
              </span>
            </div>

            {discoveredParties.length > 0 && (
              <div
                className="notif-recipient-picker"
                role="group"
                aria-label="اختيار الجهات المستقبلة"
              >
                {discoveredParties.map((party) => {
                  const selected = beneficiaryPartyIds.includes(party.id)
                  const tone = getBeneficiaryTone(party.label)
                  return (
                    <button
                      key={party.id}
                      type="button"
                      aria-pressed={selected}
                      className={`notif-recipient-choice ${
                        selected
                          ? `notif-recipient-choice--selected notif-recipient-choice--${tone}`
                          : ''
                      }`}
                      onClick={() => togglePartyId(party.id)}
                    >
                      {selected && <span aria-hidden="true">✓</span>}
                      <span>{party.label}</span>
                      <span className="notif-recipient-choice__id">
                        #{party.id}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}

            {customOnlySelectedIds.length > 0 && (
              <div className="notif-recipients-wrap">
                {customOnlySelectedIds.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className="notif-recipient-choice notif-recipient-choice--selected notif-recipient-choice--blue"
                    onClick={() => togglePartyId(id)}
                    title="إزالة الجهة"
                  >
                    <span>جهة #{id}</span>
                    <span aria-hidden="true">×</span>
                  </button>
                ))}
              </div>
            )}

            <div className="notif-custom-party-row">
              <Input
                name="custom-beneficiary-party-id"
                type="number"
                min={1}
                step={1}
                placeholder="إضافة معرف جهة مخصص (مثال: 12)"
                value={customPartyIdInput}
                error={customPartyError ?? undefined}
                onChange={(event) => {
                  setCustomPartyIdInput(event.target.value)
                  if (customPartyError) {
                    setCustomPartyError(null)
                  }
                }}
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleAddCustomPartyId}
              >
                + إضافة جهة
              </Button>
            </div>

            {errors.beneficiaryPartyIds && (
              <span className="app-input-error">
                {errors.beneficiaryPartyIds}
              </span>
            )}
          </div>
        </div>

        <aside
          className="notif-preview-panel"
          aria-label="بطاقة المعاينة الفورية للإخطار"
        >
          <div className="notif-preview-panel__header">
            <div className="notif-preview-panel__title-group">
              <span className="notif-preview-panel__pulse" />
              <div>
                <h3>معاينة فورية</h3>
                <p>شكل الإخطار في سجل الإخطارات الصادرة</p>
              </div>
            </div>
            <span className="notif-code-chip">
              <bdi>{notificationNumber.trim() || 'OUT-2026-NEW'}</bdi>
            </span>
          </div>

          <div className="notif-preview-card">
            <div className="notif-preview-card__top">
              <span
                className={`notif-status-pill notif-status-pill--${statusStyle.pillVariant}`}
              >
                <StatusBadge
                  status={statusStyle.badgeStatus}
                  label={resolvedStatusLabel}
                />
              </span>
              <span className="notif-preview-card__meta notif-tabular">
                <bdi>{beneficiaryPartyIds.length} مستقبل</bdi>
              </span>
            </div>

            <h4 className="notif-preview-card__title">{resolvedTypeLabel}</h4>

            <div className="notif-recipients-wrap">
              {visiblePreviewParties.length === 0 ? (
                <span className="notif-preview-card__placeholder">
                  لم يتم اختيار مستقبلين بعد
                </span>
              ) : (
                <>
                  {visiblePreviewParties.map((party) => (
                    <span
                      key={party.id}
                      className={`notif-recipient-badge notif-recipient-badge--${getBeneficiaryTone(
                        party.label,
                      )}`}
                    >
                      {party.label}
                    </span>
                  ))}
                  {overflowCount > 0 && (
                    <span className="notif-recipient-overflow">
                      <bdi>+{overflowCount}</bdi>
                    </span>
                  )}
                </>
              )}
            </div>

            <div className="notif-preview-card__footer">
              <span className="notif-tabular">
                الرحلة: <strong>{resolvedVoyageLabel}</strong>
              </span>
              <span className="notif-tabular">
                <bdi>
                  {sentAt
                    ? formatOutgoingDateTime(formatIsoWithLocalOffset(sentAt))
                    : '—'}
                </bdi>
              </span>
            </div>
          </div>
        </aside>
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
          {isEditing ? 'حفظ التعديلات' : 'إرسال الإخطار'}
        </Button>
      </div>
    </form>
  )
}

export default function CreateNotificationModal({
  isOpen,
  onClose,
  onSubmit,
  initialNotice = null,
  filters,
  existingBeneficiariesLists = [],
  submitting = false,
  submitError = null,
}: CreateNotificationModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialNotice ? 'تعديل الإخطار الصادر' : 'إنشاء إخطار جديد'}
      size="lg"
    >
      {isOpen ? (
        <OutgoingNoticeComposerForm
          key={initialNotice?.outgoingNotificationId ?? 'create-outgoing'}
          onClose={onClose}
          onSubmit={onSubmit}
          initialNotice={initialNotice}
          filters={filters}
          existingBeneficiariesLists={existingBeneficiariesLists}
          submitting={submitting}
          submitError={submitError}
        />
      ) : null}
    </Modal>
  )
}
