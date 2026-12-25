import type { StatusType } from '../../../components/common'
import type {
  FilterMeta,
  FilterOptionMeta,
} from '../../../shared/dynamic-table'
import type {
  DepartmentGlyph,
  EmployeeRecord,
} from '../types/employee.types'

export function getFilterOptions(
  filters: FilterMeta[],
  field: string,
): FilterOptionMeta[] {
  const match = filters.find((filter) => filter.field === field)
  return Array.isArray(match?.options) ? match.options : []
}

export function getEmployeeDisplayName(
  employee: Pick<EmployeeRecord, 'firstName' | 'lastName'>,
): string {
  const full = `${employee.firstName || ''} ${employee.lastName || ''}`.trim()
  return full || '—'
}

export function getEmployeeInitials(
  firstName?: string | null,
  lastName?: string | null,
): string {
  const firstChar = (firstName ?? '').trim().charAt(0)
  const lastChar = (lastName ?? '').trim().charAt(0)

  if (firstChar && lastChar) {
    return `${firstChar}${lastChar}`
  }

  return firstChar || lastChar || 'م'
}

export function getAvatarToneFromSeed(
  seed?: string | null,
): 'navy' | 'teal' | 'blue' | 'indigo' {
  const tones: ('navy' | 'teal' | 'blue' | 'indigo')[] = [
    'navy',
    'teal',
    'blue',
    'indigo',
  ]
  const text = (seed ?? '').trim()
  if (!text) {
    return 'navy'
  }

  let hash = 0
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0
  }

  return tones[hash % tones.length]
}

export function getGlyphForDepartmentCode(
  departmentCode?: string | null,
): DepartmentGlyph {
  const upper = (departmentCode ?? '').trim().toUpperCase()
  if (!upper) {
    return 'cranes'
  }

  if (
    upper.includes('TRANSPORT') ||
    upper.includes('TRUCK') ||
    upper.includes('LOGISTIC') ||
    upper.includes('FLEET')
  ) {
    return 'truck'
  }

  if (
    upper.includes('TOWER') ||
    upper.includes('MARINE') ||
    upper.includes('MARITIME') ||
    upper.includes('VESSEL') ||
    upper.includes('BERTH') ||
    upper.includes('TRAFFIC')
  ) {
    return 'ship'
  }

  if (
    upper.includes('SAFETY') ||
    upper.includes('SECURITY') ||
    upper.includes('CUSTOMS') ||
    upper.includes('QUALITY') ||
    upper.includes('INSPECT')
  ) {
    return 'shield'
  }

  return 'cranes'
}

export function getShiftBadgeTone(
  shiftCode?: string | null,
): 'morning' | 'evening' | 'night' | 'neutral' {
  const value = String(shiftCode ?? '').trim().toUpperCase()
  if (value.includes('MORNING') || value.includes('DAY') || value.includes('صباح')) {
    return 'morning'
  }
  if (value.includes('EVENING') || value.includes('AFTERNOON') || value.includes('مسائ')) {
    return 'evening'
  }
  if (value.includes('NIGHT') || value.includes('ليل')) {
    return 'night'
  }
  if (value.includes('ROTATIONAL') || value.includes('متغير')) {
    return 'neutral'
  }
  return 'neutral'
}

export function getStatusVisualMeta(
  rawStatus?: string | null,
  resolvedLabel?: string | null,
): { badgeStatus: StatusType; toneClass: string; label: string } {
  const normalized = String(rawStatus ?? '').trim().toUpperCase()
  const label = String(resolvedLabel ?? rawStatus ?? '').trim() || '—'

  if (normalized.includes('على رأس العمل')) {
    return { badgeStatus: 'active', toneClass: 'active', label }
  }

  if (normalized.includes('فترة اختبار')) {
    return { badgeStatus: 'pending', toneClass: 'pending', label }
  }

  if (normalized.includes('إجازة')) {
    return { badgeStatus: 'pending', toneClass: 'on-leave', label }
  }

  if (normalized.includes('مستقيل') || normalized.includes('انتهت خدمته')) {
    return { badgeStatus: 'inactive', toneClass: 'inactive', label }
  }

  if (normalized === 'ACTIVE' || normalized === 'ENABLED' || normalized === 'AVAILABLE') {
    return { badgeStatus: 'active', toneClass: 'active', label }
  }

  if (normalized === 'ABSENT' || normalized === 'SUSPENDED' || normalized === 'WARNING') {
    return { badgeStatus: 'warning', toneClass: 'absent', label }
  }

  if (normalized === 'ON_LEAVE' || normalized === 'LEAVE' || normalized === 'VACATION') {
    return { badgeStatus: 'pending', toneClass: 'on-leave', label }
  }

  if (normalized === 'PENDING' || normalized === 'INVITED' || normalized === 'AWAITING_ACTIVATION') {
    return { badgeStatus: 'pending', toneClass: 'pending', label }
  }

  if (normalized === 'INACTIVE' || normalized === 'DISABLED' || normalized === 'TERMINATED') {
    return { badgeStatus: 'inactive', toneClass: 'inactive', label }
  }

  return { badgeStatus: 'pending', toneClass: 'neutral', label }
}

export function getInvitationStatusMeta(status?: string | null): {
  badgeStatus: StatusType
  toneClass: string
  label: string
} {
  const normalized = (status ?? '').trim().toUpperCase()
  if (normalized === 'ACTIVE') {
    return {
      badgeStatus: 'active',
      toneClass: 'active',
      label: 'مُفعّل (ACTIVE)',
    }
  }
  if (normalized === 'PENDING') {
    return {
      badgeStatus: 'pending',
      toneClass: 'pending',
      label: 'قيد الانتظار (PENDING)',
    }
  }
  return {
    badgeStatus: 'pending',
    toneClass: 'neutral',
    label: status?.trim() || '—',
  }
}

export function formatJoiningDateDisplay(value?: string | null): string {
  if (!value) return '—'
  const trimmed = value.trim()
  const match = /^(\d{4})[-/](\d{2})[-/](\d{2})/.exec(trimmed)
  if (match) {
    return `${match[1]}/${match[2]}/${match[3]}`
  }

  const parsed = new Date(trimmed)
  if (Number.isNaN(parsed.getTime())) {
    return trimmed
  }

  const y = parsed.getFullYear()
  const m = String(parsed.getMonth() + 1).padStart(2, '0')
  const d = String(parsed.getDate()).padStart(2, '0')
  return `${y}/${m}/${d}`
}

export function toDateInputValue(value?: string | null): string {
  if (!value) return ''
  const trimmed = value.trim()
  const match = /^(\d{4})[-/](\d{2})[-/](\d{2})/.exec(trimmed)
  if (match) {
    return `${match[1]}-${match[2]}-${match[3]}`
  }
  return ''
}

export function formatArabicDateTime(isoDate?: string | null): string {
  if (!isoDate) return '—'

  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) {
    return isoDate
  }

  try {
    return new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(parsed)
  } catch {
    return parsed.toISOString().slice(0, 16).replace('T', ' ')
  }
}
