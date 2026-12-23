import type { StatusType } from '../../../components/common'
import type {
  FilterMeta,
  FilterOptionMeta,
} from '../../../shared/dynamic-table'
import type {
  BeneficiaryTone,
  NotificationSummaryPriority,
  PartyOption,
} from '../types/notification.types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

export interface ExtractedBeneficiary {
  id: number | null
  label: string
}

export function extractBeneficiaryDisplay(item: unknown): ExtractedBeneficiary {
  if (item === null || item === undefined) {
    return { id: null, label: '' }
  }

  if (typeof item === 'number' && Number.isFinite(item)) {
    const intId = Math.trunc(item)
    return { id: intId, label: `جهة #${intId}` }
  }

  if (typeof item === 'string') {
    const trimmed = item.trim()
    const asNumber = /^\d+$/.test(trimmed) ? Number.parseInt(trimmed, 10) : null
    return {
      id: asNumber,
      label: asNumber !== null ? `جهة #${asNumber}` : trimmed,
    }
  }

  if (isRecord(item)) {
    const idCandidates = [
      item.partyId,
      item.beneficiaryPartyId,
      item.id,
      item.value,
    ]
    let id: number | null = null
    for (const candidate of idCandidates) {
      if (typeof candidate === 'number' && Number.isFinite(candidate)) {
        id = Math.trunc(candidate)
        break
      }
      if (typeof candidate === 'string' && /^\d+$/.test(candidate.trim())) {
        id = Number.parseInt(candidate.trim(), 10)
        break
      }
    }

    const labelCandidates = [
      item.partyName,
      item.beneficiaryName,
      item.name,
      item.label,
      item.title,
      item.code,
    ]
    let label = ''
    for (const candidate of labelCandidates) {
      if (typeof candidate === 'string' && candidate.trim().length > 0) {
        label = candidate.trim()
        break
      }
    }

    if (!label && id !== null) {
      label = `جهة #${id}`
    }

    return { id, label }
  }

  return { id: null, label: String(item) }
}

export function extractBeneficiaryIds(
  beneficiaries: unknown[],
  knownParties: PartyOption[] = [],
): number[] {
  if (!Array.isArray(beneficiaries)) {
    return []
  }

  const ids = new Set<number>()

  for (const item of beneficiaries) {
    const extracted = extractBeneficiaryDisplay(item)
    if (extracted.id !== null && extracted.id > 0) {
      ids.add(extracted.id)
      continue
    }

    if (extracted.label) {
      const matched = knownParties.find(
        (party) => party.label.toLowerCase() === extracted.label.toLowerCase(),
      )
      if (matched) {
        ids.add(matched.id)
      }
    }
  }

  return Array.from(ids)
}

export function getBeneficiaryTone(label: string): BeneficiaryTone {
  const normalized = label.toLowerCase()
  if (normalized.includes('الجمارك') || normalized.includes('customs')) {
    return 'emerald'
  }
  if (
    normalized.includes('التخزين') ||
    normalized.includes('الشحن والتفريغ') ||
    normalized.includes('storage') ||
    normalized.includes('stevedor')
  ) {
    return 'amber'
  }
  return 'blue'
}

export interface NoticeStatusStyle {
  pillVariant: 'sent' | 'approved' | 'under_review' | 'rejected' | 'draft'
  badgeStatus: StatusType
}

export function getNoticeStatusStyle(
  rawCode?: string | null,
  label?: string | null,
): NoticeStatusStyle {
  const code = (rawCode ?? '').trim().toUpperCase()
  const text = (label ?? '').trim()

  if (
    code === 'APPROVED' ||
    code === 'ACCEPTED' ||
    code === 'CONFIRMED' ||
    code === 'COMPLETED' ||
    code === 'ACTIVE' ||
    text.includes('مقبول') ||
    text.includes('معتمد')
  ) {
    return { pillVariant: 'approved', badgeStatus: 'active' }
  }

  if (
    code === 'REJECTED' ||
    code === 'FAILED' ||
    code === 'CANCELLED' ||
    code === 'CANCELED' ||
    text.includes('مرفوض') ||
    text.includes('ملغي') ||
    text.includes('فشل')
  ) {
    return { pillVariant: 'rejected', badgeStatus: 'inactive' }
  }

  if (
    code === 'UNDER_REVIEW' ||
    code === 'PENDING' ||
    code === 'IN_REVIEW' ||
    code === 'IN_PROGRESS' ||
    text.includes('قيد المراجعة') ||
    text.includes('قيد الانتظار')
  ) {
    return { pillVariant: 'under_review', badgeStatus: 'pending' }
  }

  if (
    code === 'DRAFT' ||
    code === 'ARCHIVED' ||
    text.includes('مسودة')
  ) {
    return { pillVariant: 'draft', badgeStatus: 'inactive' }
  }

  return { pillVariant: 'sent', badgeStatus: 'active' }
}

export function formatOutgoingDateTime(isoDate?: string | null): string {
  if (!isoDate) return '—'
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) {
    return isoDate
  }

  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

export function formatIncomingDateTime(isoDate?: string | null): string {
  if (!isoDate) return '—'
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) {
    return isoDate
  }

  return `${date.getFullYear()}/${pad2(date.getMonth() + 1)}/${pad2(date.getDate())} · ${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

export function toDateTimeLocalInputValue(isoDate?: string | null): string {
  const date = isoDate ? new Date(isoDate) : new Date()
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date

  return `${safeDate.getFullYear()}-${pad2(safeDate.getMonth() + 1)}-${pad2(safeDate.getDate())}T${pad2(safeDate.getHours())}:${pad2(safeDate.getMinutes())}`
}

export function findFilterOptions(
  filters: FilterMeta[],
  candidateFields: string[],
): FilterOptionMeta[] {
  if (!Array.isArray(filters) || filters.length === 0) {
    return []
  }

  const lowerTargets = candidateFields.map((field) => field.toLowerCase())

  for (const target of lowerTargets) {
    const matched = filters.find(
      (filter) => filter.field.toLowerCase() === target,
    )
    if (matched?.options && matched.options.length > 0) {
      return matched.options
    }
  }

  return []
}

export function collectAvailablePartyOptions(
  filters: FilterMeta[],
  existingBeneficiariesLists: unknown[][] = [],
): PartyOption[] {
  const byId = new Map<number, string>()

  const filterOptions = findFilterOptions(filters, [
    'beneficiaryPartyId',
    'beneficiaryPartyIds',
    'partyId',
    'senderPartyId',
  ])

  for (const option of filterOptions) {
    const parsedId = Number.parseInt(option.value, 10)
    if (Number.isInteger(parsedId) && parsedId > 0) {
      byId.set(parsedId, option.label)
    }
  }

  for (const list of existingBeneficiariesLists) {
    if (!Array.isArray(list)) continue
    for (const item of list) {
      const extracted = extractBeneficiaryDisplay(item)
      if (extracted.id !== null && extracted.id > 0 && !byId.has(extracted.id)) {
        byId.set(extracted.id, extracted.label)
      }
    }
  }

  return Array.from(byId.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([id, label]) => ({ id, label }))
}

export function inferSummaryPriority(
  status?: string | null,
  notificationType?: string | null,
): NotificationSummaryPriority {
  const normalizedStatus = (status ?? '').toUpperCase()
  const normalizedType = (notificationType ?? '').toUpperCase()

  if (
    normalizedStatus === 'REJECTED' ||
    normalizedStatus === 'URGENT' ||
    normalizedType.includes('DEPARTURE') ||
    normalizedType.includes('EMERGENCY')
  ) {
    return 'urgent'
  }

  if (
    normalizedStatus === 'UNDER_REVIEW' ||
    normalizedStatus === 'PENDING' ||
    normalizedType.includes('INSPECTION') ||
    normalizedType.includes('RELEASE')
  ) {
    return 'high'
  }

  if (normalizedStatus === 'DRAFT' || normalizedType.includes('ABANDONED')) {
    return 'low'
  }

  return 'medium'
}
