import apiClient from '../../../services/api/apiClient'
import {
  extractApiError,
  fetchDynamicList,
  isBackendUnavailableError,
  isRequestCanceledError,
  unwrapApiResponse,
} from '../../../shared/dynamic-table'
import type {
  ApiResponse,
  ColumnMeta,
  DynamicListFetchResult,
  FilterMeta,
  ListQuery,
  ListResult,
} from '../../../shared/dynamic-table'
import type {
  IncomingNotificationPayload,
  IncomingNotificationRecord,
  OutgoingNotificationPayload,
  OutgoingNotificationRecord,
} from '../types/notification.types'
import {
  extractBeneficiaryDisplay,
  inferSummaryPriority,
} from '../utils/notificationFormatters'

// ============================================================================
// LOCKED PUBLIC EXPORTS (consumed by Navbar.tsx & NotificationsSubNav.tsx)
// ============================================================================

export interface NotificationSummaryItem {
  id: string
  title: string
  summary: string
  priority: 'low' | 'medium' | 'high' | 'urgent'
  isRead: boolean
  createdAt: string
}

const INCOMING_DEMO_STORAGE_KEY = 'smart_port_incoming_api_v3'
const OUTGOING_DEMO_STORAGE_KEY = 'smart_port_outgoing_api_v3'
const VIEWED_INCOMING_IDS_KEY = 'smart_port_incoming_viewed_ids_v3'

const storeListeners = new Set<() => void>()
let storageListenerAttached = false
let incomingCache: IncomingNotificationRecord[] | null = null
let outgoingCache: OutgoingNotificationRecord[] | null = null
let viewedIdsCache: Set<number> | null = null

// ============================================================================
// SMART DEMO FALLBACK METADATA & SEED DATA (used ONLY when backend unreachable)
// ============================================================================

const DEMO_PARTIES: { id: number; label: string }[] = [
  { id: 1, label: 'الجمارك' },
  { id: 2, label: 'هيئة الميناء' },
  { id: 3, label: 'محطة الحاويات' },
  { id: 4, label: 'الوكيل الملاحي' },
  { id: 5, label: 'شركة التخزين' },
  { id: 6, label: 'شركة الشحن والتفريغ' },
  { id: 7, label: 'الشرطة والتفتيش البحري' },
  { id: 8, label: 'الرقابة' },
  { id: 9, label: 'الجهات المعنية' },
]

const DEMO_VOYAGES: { id: number; label: string }[] = [
  { id: 101, label: '101 — ON-7720E (MV Alexandria Star)' },
  { id: 102, label: '102 — EV-4453W (MV Evergreen Delta)' },
  { id: 103, label: '103 — ZH-2281E (MV ZIM Horizon)' },
  { id: 104, label: '104 — YM-6034W (MV Yang Ming Nile)' },
  { id: 105, label: '105 — OL-8815E (MV Ocean Link)' },
  { id: 106, label: '106 — AX-5190E (MV Alex Spirit)' },
]

const DEMO_INCOMING_TYPE_OPTIONS = [
  { value: 'CONTAINER_DISCHARGE_LOAD', label: 'بيان التفريغ والشحن (حاويات)' },
  { value: 'JOINT_INSPECTION', label: 'موعد ومكان الفحص المشترك' },
  { value: 'MANIFEST_CREATED', label: 'إنشاء المانيفست' },
  { value: 'GATE_MOVEMENT', label: 'حركة بوابات الحاويات (دخول / خروج)' },
  { value: 'CUSTOMS_RELEASE', label: 'رقم الإفراج الجمركي' },
  { value: 'DEPARTURE_DECISION', label: 'موافقة / رفض مغادرة السفينة' },
  { value: 'ACTUAL_ARRIVAL', label: 'الوصول الفعلي' },
  { value: 'STORAGE_PLAN', label: 'مخطط تخزين البضائع' },
  { value: 'INSPECTION_STATUS', label: 'موقف الرسالة (حالة الرقابة)' },
  { value: 'ABANDONED_MONTHLY', label: 'بيان المهمل (شهري)' },
]

const DEMO_INCOMING_STATUS_OPTIONS = [
  { value: 'RECEIVED', label: 'مستلم' },
  { value: 'UNDER_REVIEW', label: 'قيد المراجعة' },
  { value: 'APPROVED', label: 'مقبول' },
  { value: 'REJECTED', label: 'مرفوض' },
]

const DEMO_OUTGOING_TYPE_OPTIONS = [
  { value: 'GATE_ENTRY', label: 'حركة البوابات (دخول)' },
  { value: 'CONTAINER_STATEMENT', label: 'بيان الحاويات المفرغة والمشحونة' },
  { value: 'RESHIPMENT_REQUEST', label: 'طلب إعادة الشحن' },
  { value: 'VESSEL_DEPARTURE_APPROVAL', label: 'موافقة مغادرة السفينة' },
  { value: 'STOWAGE_PLAN', label: 'خطة التستيف' },
  { value: 'ABANDONED_MONTHLY', label: 'بيان المهمل (شهري)' },
  { value: 'CARGO_STATEMENT', label: 'بيان البضاعة المفرغة والمشحونة' },
  { value: 'YARD_MOVEMENT', label: 'حركة الحاويات بين الساحات' },
  { value: 'CUSTOMS_RELEASE', label: 'رقم الإفراج الجمركي' },
  { value: 'MARITIME_DEPARTURE', label: 'موافقة مغادرة السفينة (التفتيش البحري)' },
  { value: 'MANIFEST_CREATED', label: 'إنشاء المانيفست' },
  { value: 'JOINT_INSPECTION', label: 'موعد ومكان الفحص المشترك' },
  { value: 'STORAGE_PLAN', label: 'مخطط تخزين البضائع' },
]

const DEMO_OUTGOING_STATUS_OPTIONS = [
  { value: 'SENT', label: 'تم الإرسال' },
  { value: 'APPROVED', label: 'مقبول' },
  { value: 'UNDER_REVIEW', label: 'قيد المراجعة' },
  { value: 'REJECTED', label: 'مرفوض' },
  { value: 'DRAFT', label: 'مسودة' },
]

const INCOMING_DEMO_META_DATA: ColumnMeta[] = [
  {
    secondary_code: 'incomingNotificationId',
    name: 'المعرف',
    type: 'STRING',
    order: 0,
    is_public: 0,
    sortable: false,
  },
  {
    secondary_code: 'notificationNumber',
    name: 'رقم الإخطار',
    type: 'STRING',
    order: 1,
    is_public: 1,
    sortable: true,
  },
  {
    secondary_code: 'notificationTypeName',
    name: 'نوع الإخطار',
    type: 'STRING',
    order: 2,
    is_public: 1,
    sortable: true,
  },
  {
    secondary_code: 'senderPartyName',
    name: 'الجهة المرسلة',
    type: 'STRING',
    order: 3,
    is_public: 1,
    sortable: true,
  },
  {
    secondary_code: 'voyageId',
    name: 'الرحلة / الزيارة',
    type: 'STRING',
    order: 4,
    is_public: 1,
    sortable: true,
  },
  {
    secondary_code: 'sentAt',
    name: 'تاريخ ووقت الإرسال',
    type: 'STRING',
    order: 5,
    is_public: 1,
    sortable: true,
  },
  {
    secondary_code: 'status',
    name: 'الحالة',
    type: 'STRING',
    order: 6,
    is_public: 1,
    sortable: true,
  },
  {
    secondary_code: 'notificationType',
    name: 'كود نوع الإخطار',
    type: 'STRING',
    order: 7,
    is_public: 0,
    sortable: false,
  },
  {
    secondary_code: 'senderPartyId',
    name: 'معرف الجهة',
    type: 'STRING',
    order: 8,
    is_public: 0,
    sortable: false,
  },
  {
    secondary_code: 'statusName',
    name: 'اسم الحالة',
    type: 'STRING',
    order: 9,
    is_public: 0,
    sortable: false,
  },
  {
    secondary_code: 'createdAt',
    name: 'تاريخ الإنشاء',
    type: 'STRING',
    order: 10,
    is_public: 0,
    sortable: true,
  },
  {
    secondary_code: 'updatedAt',
    name: 'تاريخ التحديث',
    type: 'STRING',
    order: 11,
    is_public: 0,
    sortable: true,
  },
]

const INCOMING_DEMO_FILTERS: FilterMeta[] = [
  {
    field: 'notificationType',
    label: 'نوع الإخطار',
    type: 'string',
    options: DEMO_INCOMING_TYPE_OPTIONS,
  },
  {
    field: 'senderPartyId',
    label: 'الجهة المرسلة',
    type: 'string',
    options: DEMO_PARTIES.map((party) => ({
      value: String(party.id),
      label: party.label,
    })),
  },
  {
    field: 'voyageId',
    label: 'الرحلة / الزيارة',
    type: 'string',
    options: DEMO_VOYAGES.map((voyage) => ({
      value: String(voyage.id),
      label: voyage.label,
    })),
  },
  {
    field: 'status',
    label: 'الحالة',
    type: 'string',
    options: DEMO_INCOMING_STATUS_OPTIONS,
  },
]

const OUTGOING_DEMO_META_DATA: ColumnMeta[] = [
  {
    secondary_code: 'outgoingNotificationId',
    name: 'المعرف',
    type: 'STRING',
    order: 0,
    is_public: 0,
    sortable: false,
  },
  {
    secondary_code: 'notificationNumber',
    name: 'رقم الإخطار',
    type: 'STRING',
    order: 1,
    is_public: 1,
    sortable: true,
  },
  {
    secondary_code: 'notificationTypeName',
    name: 'نوع الإخطار',
    type: 'STRING',
    order: 2,
    is_public: 1,
    sortable: true,
  },
  {
    secondary_code: 'beneficiaries',
    name: 'المستقبلون',
    type: 'STRING',
    order: 3,
    is_public: 1,
    sortable: false,
  },
  {
    secondary_code: 'voyageId',
    name: 'رقم الرحلة',
    type: 'STRING',
    order: 4,
    is_public: 1,
    sortable: true,
  },
  {
    secondary_code: 'sentAt',
    name: 'تاريخ الإرسال',
    type: 'STRING',
    order: 5,
    is_public: 1,
    sortable: true,
  },
  {
    secondary_code: 'status',
    name: 'الحالة',
    type: 'STRING',
    order: 6,
    is_public: 1,
    sortable: true,
  },
  {
    secondary_code: 'notificationType',
    name: 'كود نوع الإخطار',
    type: 'STRING',
    order: 7,
    is_public: 0,
    sortable: false,
  },
  {
    secondary_code: 'statusName',
    name: 'اسم الحالة',
    type: 'STRING',
    order: 8,
    is_public: 0,
    sortable: false,
  },
  {
    secondary_code: 'createdAt',
    name: 'تاريخ الإنشاء',
    type: 'STRING',
    order: 9,
    is_public: 0,
    sortable: true,
  },
  {
    secondary_code: 'updatedAt',
    name: 'تاريخ التحديث',
    type: 'STRING',
    order: 10,
    is_public: 0,
    sortable: true,
  },
]

const OUTGOING_DEMO_FILTERS: FilterMeta[] = [
  {
    field: 'notificationType',
    label: 'نوع الإخطار',
    type: 'string',
    options: DEMO_OUTGOING_TYPE_OPTIONS,
  },
  {
    field: 'voyageId',
    label: 'الرحلة',
    type: 'string',
    options: DEMO_VOYAGES.map((voyage) => ({
      value: String(voyage.id),
      label: voyage.label,
    })),
  },
  {
    field: 'status',
    label: 'الحالة',
    type: 'string',
    options: DEMO_OUTGOING_STATUS_OPTIONS,
  },
]

function findPartyName(partyId: number): string {
  return (
    DEMO_PARTIES.find((party) => party.id === partyId)?.label ?? `جهة #${partyId}`
  )
}

function findOptionLabel(
  options: { value: string; label: string }[],
  code: string,
): string {
  return options.find((opt) => opt.value === code)?.label ?? code
}

function buildDemoBeneficiaries(partyIds: number[]): { partyId: number; partyName: string }[] {
  return partyIds.map((partyId) => ({
    partyId,
    partyName: findPartyName(partyId),
  }))
}

function createSeedIncomingRecords(): IncomingNotificationRecord[] {
  return [
    {
      incomingNotificationId: 1014,
      notificationNumber: 'IN-2026-014',
      notificationType: 'CONTAINER_DISCHARGE_LOAD',
      notificationTypeName: 'بيان التفريغ والشحن (حاويات)',
      senderPartyId: 3,
      senderPartyName: 'محطة الحاويات',
      voyageId: 101,
      status: 'RECEIVED',
      statusName: 'مستلم',
      sentAt: '2026-12-23T10:30:00+02:00',
      createdAt: '2026-12-23T08:32:00.000Z',
      updatedAt: '2026-12-23T08:32:00.000Z',
    },
    {
      incomingNotificationId: 1013,
      notificationNumber: 'IN-2026-013',
      notificationType: 'JOINT_INSPECTION',
      notificationTypeName: 'موعد ومكان الفحص المشترك',
      senderPartyId: 1,
      senderPartyName: 'الجمارك',
      voyageId: 102,
      status: 'UNDER_REVIEW',
      statusName: 'قيد المراجعة',
      sentAt: '2026-12-23T10:15:00+02:00',
      createdAt: '2026-12-23T08:17:00.000Z',
      updatedAt: '2026-12-23T08:17:00.000Z',
    },
    {
      incomingNotificationId: 1012,
      notificationNumber: 'IN-2026-012',
      notificationType: 'MANIFEST_CREATED',
      notificationTypeName: 'إنشاء المانيفست',
      senderPartyId: 4,
      senderPartyName: 'الوكيل الملاحي',
      voyageId: 101,
      status: 'RECEIVED',
      statusName: 'مستلم',
      sentAt: '2026-12-23T10:00:00+02:00',
      createdAt: '2026-12-23T08:02:00.000Z',
      updatedAt: '2026-12-23T08:02:00.000Z',
    },
    {
      incomingNotificationId: 1011,
      notificationNumber: 'IN-2026-011',
      notificationType: 'GATE_MOVEMENT',
      notificationTypeName: 'حركة بوابات الحاويات (دخول / خروج)',
      senderPartyId: 3,
      senderPartyName: 'محطة الحاويات',
      voyageId: 103,
      status: 'RECEIVED',
      statusName: 'مستلم',
      sentAt: '2026-12-23T09:45:00+02:00',
      createdAt: '2026-12-23T07:47:00.000Z',
      updatedAt: '2026-12-23T07:47:00.000Z',
    },
    {
      incomingNotificationId: 1010,
      notificationNumber: 'IN-2026-010',
      notificationType: 'CUSTOMS_RELEASE',
      notificationTypeName: 'رقم الإفراج الجمركي',
      senderPartyId: 1,
      senderPartyName: 'الجمارك',
      voyageId: 102,
      status: 'APPROVED',
      statusName: 'مقبول',
      sentAt: '2026-12-23T09:30:00+02:00',
      createdAt: '2026-12-23T07:32:00.000Z',
      updatedAt: '2026-12-23T07:32:00.000Z',
    },
    {
      incomingNotificationId: 1009,
      notificationNumber: 'IN-2026-009',
      notificationType: 'DEPARTURE_DECISION',
      notificationTypeName: 'موافقة / رفض مغادرة السفينة',
      senderPartyId: 7,
      senderPartyName: 'الشرطة والتفتيش البحري',
      voyageId: 104,
      status: 'APPROVED',
      statusName: 'مقبول',
      sentAt: '2026-12-23T09:15:00+02:00',
      createdAt: '2026-12-23T07:17:00.000Z',
      updatedAt: '2026-12-23T07:17:00.000Z',
    },
    {
      incomingNotificationId: 1008,
      notificationNumber: 'IN-2026-008',
      notificationType: 'ACTUAL_ARRIVAL',
      notificationTypeName: 'الوصول الفعلي',
      senderPartyId: 2,
      senderPartyName: 'هيئة الميناء',
      voyageId: 103,
      status: 'APPROVED',
      statusName: 'مقبول',
      sentAt: '2026-12-23T09:00:00+02:00',
      createdAt: '2026-12-23T07:02:00.000Z',
      updatedAt: '2026-12-23T07:02:00.000Z',
    },
    {
      incomingNotificationId: 1007,
      notificationNumber: 'IN-2026-007',
      notificationType: 'STORAGE_PLAN',
      notificationTypeName: 'مخطط تخزين البضائع',
      senderPartyId: 5,
      senderPartyName: 'شركة التخزين',
      voyageId: 105,
      status: 'RECEIVED',
      statusName: 'مستلم',
      sentAt: '2026-12-23T08:45:00+02:00',
      createdAt: '2026-12-23T06:47:00.000Z',
      updatedAt: '2026-12-23T06:47:00.000Z',
    },
    {
      incomingNotificationId: 1006,
      notificationNumber: 'IN-2026-006',
      notificationType: 'INSPECTION_STATUS',
      notificationTypeName: 'موقف الرسالة (حالة الرقابة)',
      senderPartyId: 8,
      senderPartyName: 'الرقابة',
      voyageId: 102,
      status: 'UNDER_REVIEW',
      statusName: 'قيد المراجعة',
      sentAt: '2026-12-23T08:30:00+02:00',
      createdAt: '2026-12-23T06:32:00.000Z',
      updatedAt: '2026-12-23T06:32:00.000Z',
    },
    {
      incomingNotificationId: 1005,
      notificationNumber: 'IN-2026-005',
      notificationType: 'ABANDONED_MONTHLY',
      notificationTypeName: 'بيان المهمل (شهري)',
      senderPartyId: 3,
      senderPartyName: 'محطة الحاويات',
      voyageId: 101,
      status: 'RECEIVED',
      statusName: 'مستلم',
      sentAt: '2026-12-23T08:15:00+02:00',
      createdAt: '2026-12-23T06:17:00.000Z',
      updatedAt: '2026-12-23T06:17:00.000Z',
    },
    {
      incomingNotificationId: 1004,
      notificationNumber: 'IN-2026-004',
      notificationType: 'ACTUAL_ARRIVAL',
      notificationTypeName: 'الوصول الفعلي',
      senderPartyId: 2,
      senderPartyName: 'هيئة الميناء',
      voyageId: 106,
      status: 'APPROVED',
      statusName: 'مقبول',
      sentAt: '2026-12-22T17:40:00+02:00',
      createdAt: '2026-12-22T15:42:00.000Z',
      updatedAt: '2026-12-22T15:42:00.000Z',
    },
    {
      incomingNotificationId: 1003,
      notificationNumber: 'IN-2026-003',
      notificationType: 'CUSTOMS_RELEASE',
      notificationTypeName: 'رقم الإفراج الجمركي',
      senderPartyId: 1,
      senderPartyName: 'الجمارك',
      voyageId: 105,
      status: 'APPROVED',
      statusName: 'مقبول',
      sentAt: '2026-12-22T15:18:00+02:00',
      createdAt: '2026-12-22T13:20:00.000Z',
      updatedAt: '2026-12-22T13:20:00.000Z',
    },
    {
      incomingNotificationId: 1002,
      notificationNumber: 'IN-2026-002',
      notificationType: 'JOINT_INSPECTION',
      notificationTypeName: 'موعد ومكان الفحص المشترك',
      senderPartyId: 8,
      senderPartyName: 'الرقابة',
      voyageId: 104,
      status: 'REJECTED',
      statusName: 'مرفوض',
      sentAt: '2026-12-22T12:12:00+02:00',
      createdAt: '2026-12-22T10:15:00.000Z',
      updatedAt: '2026-12-22T10:15:00.000Z',
    },
    {
      incomingNotificationId: 1001,
      notificationNumber: 'IN-2026-001',
      notificationType: 'DEPARTURE_DECISION',
      notificationTypeName: 'موافقة / رفض مغادرة السفينة',
      senderPartyId: 7,
      senderPartyName: 'الشرطة والتفتيش البحري',
      voyageId: 101,
      status: 'APPROVED',
      statusName: 'مقبول',
      sentAt: '2026-12-21T19:00:00+02:00',
      createdAt: '2026-12-21T17:05:00.000Z',
      updatedAt: '2026-12-21T17:05:00.000Z',
    },
  ]
}

function createSeedOutgoingRecords(): OutgoingNotificationRecord[] {
  return [
    {
      outgoingNotificationId: 2014,
      notificationNumber: 'NT-26-0125',
      notificationType: 'GATE_ENTRY',
      notificationTypeName: 'حركة البوابات (دخول)',
      voyageId: 101,
      status: 'SENT',
      statusName: 'تم الإرسال',
      sentAt: '2026-12-23T09:40:00+02:00',
      beneficiaries: buildDemoBeneficiaries([1, 5, 2, 3]),
      createdAt: '2026-12-23T07:40:00.000Z',
      updatedAt: '2026-12-23T07:40:00.000Z',
    },
    {
      outgoingNotificationId: 2013,
      notificationNumber: 'NT-26-0124',
      notificationType: 'CONTAINER_STATEMENT',
      notificationTypeName: 'بيان الحاويات المفرغة والمشحونة',
      voyageId: 102,
      status: 'APPROVED',
      statusName: 'مقبول',
      sentAt: '2026-12-23T08:15:00+02:00',
      beneficiaries: buildDemoBeneficiaries([2, 4, 1, 3, 8]),
      createdAt: '2026-12-23T06:15:00.000Z',
      updatedAt: '2026-12-23T06:15:00.000Z',
    },
    {
      outgoingNotificationId: 2012,
      notificationNumber: 'NT-26-0123',
      notificationType: 'RESHIPMENT_REQUEST',
      notificationTypeName: 'طلب إعادة الشحن',
      voyageId: 103,
      status: 'UNDER_REVIEW',
      statusName: 'قيد المراجعة',
      sentAt: '2026-12-22T16:20:00+02:00',
      beneficiaries: buildDemoBeneficiaries([1]),
      createdAt: '2026-12-22T14:20:00.000Z',
      updatedAt: '2026-12-22T14:20:00.000Z',
    },
    {
      outgoingNotificationId: 2011,
      notificationNumber: 'NT-26-0122',
      notificationType: 'VESSEL_DEPARTURE_APPROVAL',
      notificationTypeName: 'موافقة مغادرة السفينة',
      voyageId: 104,
      status: 'APPROVED',
      statusName: 'مقبول',
      sentAt: '2026-12-22T12:05:00+02:00',
      beneficiaries: buildDemoBeneficiaries([2]),
      createdAt: '2026-12-22T10:05:00.000Z',
      updatedAt: '2026-12-22T10:05:00.000Z',
    },
    {
      outgoingNotificationId: 2010,
      notificationNumber: 'NT-26-0121',
      notificationType: 'STOWAGE_PLAN',
      notificationTypeName: 'خطة التستيف',
      voyageId: 105,
      status: 'REJECTED',
      statusName: 'مرفوض',
      sentAt: '2026-12-22T10:30:00+02:00',
      beneficiaries: buildDemoBeneficiaries([3, 6]),
      createdAt: '2026-12-22T08:30:00.000Z',
      updatedAt: '2026-12-22T08:30:00.000Z',
    },
    {
      outgoingNotificationId: 2009,
      notificationNumber: 'NT-26-0120',
      notificationType: 'ABANDONED_MONTHLY',
      notificationTypeName: 'بيان المهمل (شهري)',
      voyageId: 101,
      status: 'SENT',
      statusName: 'تم الإرسال',
      sentAt: '2026-12-21T11:00:00+02:00',
      beneficiaries: buildDemoBeneficiaries([2]),
      createdAt: '2026-12-21T09:00:00.000Z',
      updatedAt: '2026-12-21T09:00:00.000Z',
    },
    {
      outgoingNotificationId: 2008,
      notificationNumber: 'NT-26-0119',
      notificationType: 'CARGO_STATEMENT',
      notificationTypeName: 'بيان البضاعة المفرغة والمشحونة',
      voyageId: 102,
      status: 'UNDER_REVIEW',
      statusName: 'قيد المراجعة',
      sentAt: '2026-12-21T09:45:00+02:00',
      beneficiaries: buildDemoBeneficiaries([2, 1, 5, 4]),
      createdAt: '2026-12-21T07:45:00.000Z',
      updatedAt: '2026-12-21T07:45:00.000Z',
    },
    {
      outgoingNotificationId: 2007,
      notificationNumber: 'NT-26-0118',
      notificationType: 'YARD_MOVEMENT',
      notificationTypeName: 'حركة الحاويات بين الساحات',
      voyageId: 103,
      status: 'APPROVED',
      statusName: 'مقبول',
      sentAt: '2026-12-20T14:10:00+02:00',
      beneficiaries: buildDemoBeneficiaries([2, 1]),
      createdAt: '2026-12-20T12:10:00.000Z',
      updatedAt: '2026-12-20T12:10:00.000Z',
    },
    {
      outgoingNotificationId: 2006,
      notificationNumber: 'NT-26-0117',
      notificationType: 'CUSTOMS_RELEASE',
      notificationTypeName: 'رقم الإفراج الجمركي',
      voyageId: 101,
      status: 'DRAFT',
      statusName: 'مسودة',
      sentAt: '2026-12-20T10:00:00+02:00',
      beneficiaries: buildDemoBeneficiaries([9]),
      createdAt: '2026-12-20T08:00:00.000Z',
      updatedAt: '2026-12-20T08:00:00.000Z',
    },
    {
      outgoingNotificationId: 2005,
      notificationNumber: 'NT-26-0116',
      notificationType: 'MARITIME_DEPARTURE',
      notificationTypeName: 'موافقة مغادرة السفينة (التفتيش البحري)',
      voyageId: 104,
      status: 'APPROVED',
      statusName: 'مقبول',
      sentAt: '2026-12-19T17:35:00+02:00',
      beneficiaries: buildDemoBeneficiaries([2]),
      createdAt: '2026-12-19T15:35:00.000Z',
      updatedAt: '2026-12-19T15:35:00.000Z',
    },
    {
      outgoingNotificationId: 2004,
      notificationNumber: 'NT-26-0115',
      notificationType: 'MANIFEST_CREATED',
      notificationTypeName: 'إنشاء المانيفست',
      voyageId: 106,
      status: 'SENT',
      statusName: 'تم الإرسال',
      sentAt: '2026-12-19T13:20:00+02:00',
      beneficiaries: buildDemoBeneficiaries([1, 2, 4]),
      createdAt: '2026-12-19T11:20:00.000Z',
      updatedAt: '2026-12-19T11:20:00.000Z',
    },
    {
      outgoingNotificationId: 2003,
      notificationNumber: 'NT-26-0114',
      notificationType: 'JOINT_INSPECTION',
      notificationTypeName: 'موعد ومكان الفحص المشترك',
      voyageId: 105,
      status: 'UNDER_REVIEW',
      statusName: 'قيد المراجعة',
      sentAt: '2026-12-18T15:45:00+02:00',
      beneficiaries: buildDemoBeneficiaries([1, 8]),
      createdAt: '2026-12-18T13:45:00.000Z',
      updatedAt: '2026-12-18T13:45:00.000Z',
    },
    {
      outgoingNotificationId: 2002,
      notificationNumber: 'NT-26-0113',
      notificationType: 'STORAGE_PLAN',
      notificationTypeName: 'مخطط تخزين البضائع',
      voyageId: 101,
      status: 'APPROVED',
      statusName: 'مقبول',
      sentAt: '2026-12-18T11:10:00+02:00',
      beneficiaries: buildDemoBeneficiaries([5, 3]),
      createdAt: '2026-12-18T09:10:00.000Z',
      updatedAt: '2026-12-18T09:10:00.000Z',
    },
    {
      outgoingNotificationId: 2001,
      notificationNumber: 'NT-26-0112',
      notificationType: 'CONTAINER_STATEMENT',
      notificationTypeName: 'بيان الحاويات المفرغة والمشحونة',
      voyageId: 102,
      status: 'DRAFT',
      statusName: 'مسودة',
      sentAt: '2026-12-17T09:05:00+02:00',
      beneficiaries: buildDemoBeneficiaries([2, 4]),
      createdAt: '2026-12-17T07:05:00.000Z',
      updatedAt: '2026-12-17T07:05:00.000Z',
    },
  ]
}

// ============================================================================
// LOCAL STORAGE & SUBSCRIPTION HELPERS
// ============================================================================

function canUseStorage(): boolean {
  return (
    typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
  )
}

function notifyStoreListeners(): void {
  storeListeners.forEach((listener) => {
    try {
      listener()
    } catch {
      // Ignore subscriber errors so remaining listeners still receive updates.
    }
  })
}

function handleCrossTabStorageEvent(event: StorageEvent): void {
  if (
    event.key === INCOMING_DEMO_STORAGE_KEY ||
    event.key === VIEWED_INCOMING_IDS_KEY
  ) {
    incomingCache = null
    viewedIdsCache = null
    notifyStoreListeners()
  }
  if (event.key === OUTGOING_DEMO_STORAGE_KEY) {
    outgoingCache = null
  }
}

function ensureStorageListener(): void {
  if (
    !storageListenerAttached &&
    typeof window !== 'undefined' &&
    storeListeners.size > 0
  ) {
    window.addEventListener('storage', handleCrossTabStorageEvent)
    storageListenerAttached = true
  }
}

function cleanupStorageListenerIfUnused(): void {
  if (
    storageListenerAttached &&
    typeof window !== 'undefined' &&
    storeListeners.size === 0
  ) {
    window.removeEventListener('storage', handleCrossTabStorageEvent)
    storageListenerAttached = false
  }
}

function readViewedIncomingIds(): Set<number> {
  if (viewedIdsCache) {
    return viewedIdsCache
  }

  if (canUseStorage()) {
    try {
      const raw = window.localStorage.getItem(VIEWED_INCOMING_IDS_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as unknown
        if (Array.isArray(parsed)) {
          viewedIdsCache = new Set(
            parsed.filter(
              (entry): entry is number =>
                typeof entry === 'number' && Number.isInteger(entry),
            ),
          )
          return viewedIdsCache
        }
      }
    } catch {
      // Fall back to default viewed seed set.
    }
  }

  // Mark older seed entries (1001..1009) as already viewed so top 5 appear unread.
  const initialViewed = new Set<number>([
    1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009,
  ])
  writeViewedIncomingIds(initialViewed, false)
  return initialViewed
}

function writeViewedIncomingIds(ids: Set<number>, emit = true): void {
  viewedIdsCache = ids

  if (canUseStorage()) {
    try {
      window.localStorage.setItem(
        VIEWED_INCOMING_IDS_KEY,
        JSON.stringify(Array.from(ids)),
      )
    } catch {
      // Continue from memory cache when storage is unavailable.
    }
  }

  if (emit) {
    notifyStoreListeners()
  }
}

function readIncomingStore(): IncomingNotificationRecord[] {
  if (incomingCache) {
    return incomingCache
  }

  if (canUseStorage()) {
    try {
      const raw = window.localStorage.getItem(INCOMING_DEMO_STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as unknown
        if (Array.isArray(parsed)) {
          incomingCache = parsed as IncomingNotificationRecord[]
          return incomingCache
        }
      }
    } catch {
      // Fall back to fresh seed data.
    }
  }

  const seeded = createSeedIncomingRecords()
  writeIncomingStore(seeded, false)
  return seeded
}

function writeIncomingStore(
  items: IncomingNotificationRecord[],
  emit = true,
): void {
  incomingCache = items

  if (canUseStorage()) {
    try {
      window.localStorage.setItem(
        INCOMING_DEMO_STORAGE_KEY,
        JSON.stringify(items),
      )
    } catch {
      // Continue operating from memory cache.
    }
  }

  if (emit) {
    notifyStoreListeners()
  }
}

function readOutgoingStore(): OutgoingNotificationRecord[] {
  if (outgoingCache) {
    return outgoingCache
  }

  if (canUseStorage()) {
    try {
      const raw = window.localStorage.getItem(OUTGOING_DEMO_STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as unknown
        if (Array.isArray(parsed)) {
          outgoingCache = parsed as OutgoingNotificationRecord[]
          return outgoingCache
        }
      }
    } catch {
      // Fall back to fresh seed data.
    }
  }

  const seeded = createSeedOutgoingRecords()
  writeOutgoingStore(seeded)
  return seeded
}

function writeOutgoingStore(items: OutgoingNotificationRecord[]): void {
  outgoingCache = items

  if (canUseStorage()) {
    try {
      window.localStorage.setItem(
        OUTGOING_DEMO_STORAGE_KEY,
        JSON.stringify(items),
      )
    } catch {
      // Continue operating from memory cache.
    }
  }
}

// ============================================================================
// LOCAL VIEWED TRACKING & LOCKED NAVBAR STORE CONTRACT
// ============================================================================

export function isIncomingNotificationViewed(id: number): boolean {
  return readViewedIncomingIds().has(id)
}

export function markIncomingNotificationViewed(id: number): void {
  const viewed = new Set(readViewedIncomingIds())
  if (viewed.has(id)) {
    return
  }
  viewed.add(id)
  writeViewedIncomingIds(viewed, true)
}

export function markAllIncomingNotificationsViewed(): void {
  const viewed = new Set(readViewedIncomingIds())
  const items = readIncomingStore()
  let changed = false
  for (const item of items) {
    if (!viewed.has(item.incomingNotificationId)) {
      viewed.add(item.incomingNotificationId)
      changed = true
    }
  }
  if (changed) {
    writeViewedIncomingIds(viewed, true)
  }
}

export function getUnreadIncomingCount(): number {
  const viewed = readViewedIncomingIds()
  return readIncomingStore().filter(
    (item) => !viewed.has(item.incomingNotificationId),
  ).length
}

export function getRecentIncomingSummaries(
  limit = 4,
): NotificationSummaryItem[] {
  const safeLimit =
    Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : 4
  const viewed = readViewedIncomingIds()

  return [...readIncomingStore()]
    .sort(
      (a, b) =>
        new Date(b.createdAt || b.sentAt).getTime() -
        new Date(a.createdAt || a.sentAt).getTime(),
    )
    .slice(0, safeLimit)
    .map((item) => ({
      id: String(item.incomingNotificationId),
      title: `${item.notificationTypeName || item.notificationType} (${item.notificationNumber})`,
      summary: `${item.senderPartyName || `جهة #${item.senderPartyId}`} · رحلة #${item.voyageId}`,
      priority: inferSummaryPriority(item.status, item.notificationType),
      isRead: viewed.has(item.incomingNotificationId),
      createdAt: item.sentAt || item.createdAt,
    }))
}

export function subscribeNotificationsStore(listener: () => void): () => void {
  storeListeners.add(listener)
  ensureStorageListener()

  return () => {
    storeListeners.delete(listener)
    cleanupStorageListenerIfUnused()
  }
}

// ============================================================================
// GENERIC LOCAL QUERY ENGINE FOR SMART DEMO FALLBACK
// ============================================================================

function compareFieldValues(
  aValue: unknown,
  bValue: unknown,
  direction: 'asc' | 'desc',
): number {
  const multiplier = direction === 'asc' ? 1 : -1

  if (aValue === bValue) return 0
  if (aValue === null || aValue === undefined) return 1 * multiplier
  if (bValue === null || bValue === undefined) return -1 * multiplier

  if (typeof aValue === 'number' && typeof bValue === 'number') {
    return (aValue - bValue) * multiplier
  }

  const strA = String(aValue)
  const strB = String(bValue)

  const timeA = Date.parse(strA)
  const timeB = Date.parse(strB)
  if (!Number.isNaN(timeA) && !Number.isNaN(timeB) && strA.includes('-') && strB.includes('-')) {
    return (timeA - timeB) * multiplier
  }

  return strA.localeCompare(strB, 'ar') * multiplier
}

function queryLocalList<T extends object>(
  allItems: T[],
  query: ListQuery,
  metaData: ColumnMeta[],
  filters: FilterMeta[],
  searchableFields: (item: T) => string[],
): ListResult<T> {
  const search = query.search.trim().toLowerCase()

  const filtered = allItems.filter((item) => {
    const record = item as Record<string, unknown>

    for (const [field, filterVal] of Object.entries(query.filters)) {
      const trimmed = filterVal.trim()
      if (!trimmed) continue

      const rowVal = record[field]
      if (rowVal === null || rowVal === undefined) {
        return false
      }

      if (String(rowVal).toLowerCase() !== trimmed.toLowerCase()) {
        return false
      }
    }

    if (!search) {
      return true
    }

    return searchableFields(item).some((candidate) =>
      candidate.toLowerCase().includes(search),
    )
  })

  const sortBy = query.sortBy || 'createdAt'
  const sorted = [...filtered].sort((a, b) =>
    compareFieldValues(
      (a as Record<string, unknown>)[sortBy],
      (b as Record<string, unknown>)[sortBy],
      query.direction,
    ),
  )

  const size = Math.max(1, Math.floor(query.size || 10))
  const totalItems = sorted.length
  const totalPages = totalItems > 0 ? Math.ceil(totalItems / size) : 0
  const requestedPage = Math.max(0, Math.floor(query.page || 0))
  const page = totalPages > 0 ? Math.min(requestedPage, totalPages - 1) : 0
  const start = page * size
  const pageItems = sorted.slice(start, start + size)

  return {
    paging: {
      page,
      size,
      total_items: totalItems,
      total_pages: totalPages,
      has_next: page + 1 < totalPages,
      has_previous: page > 0,
    },
    meta_data: metaData,
    filters,
    items: pageItems,
  }
}

// ============================================================================
// INCOMING NOTIFICATIONS CRUD (Section 13)
// ============================================================================

export async function listIncomingNotifications(
  query: ListQuery,
  signal?: AbortSignal,
): Promise<DynamicListFetchResult<IncomingNotificationRecord>> {
  try {
    const result = await fetchDynamicList<IncomingNotificationRecord>(
      '/api/notifications/incoming',
      query,
      signal,
    )
    // Sync Navbar cache when on unfiltered first page or cache is empty
    if (query.page === 0 && !query.search.trim() && Object.keys(query.filters).length === 0) {
      incomingCache = result.items
      notifyStoreListeners()
    }
    return { data: result, source: 'api' }
  } catch (err) {
    if (isRequestCanceledError(err)) {
      throw err
    }
    if (!isBackendUnavailableError(err)) {
      throw new Error(
        extractApiError(err, 'تعذر تحميل قائمة الإخطارات الواردة.'),
      )
    }

    const demoResult = queryLocalList(
      readIncomingStore(),
      query,
      INCOMING_DEMO_META_DATA,
      INCOMING_DEMO_FILTERS,
      (item) => [
        item.notificationNumber,
        item.notificationType,
        item.notificationTypeName ?? '',
        item.senderPartyName ?? '',
        String(item.senderPartyId),
        String(item.voyageId),
        item.status,
        item.statusName ?? '',
      ],
    )
    return { data: demoResult, source: 'demo' }
  }
}

export async function getIncomingNotificationById(
  id: number,
  signal?: AbortSignal,
): Promise<IncomingNotificationRecord> {
  try {
    const response = await apiClient.get<
      ApiResponse<IncomingNotificationRecord>
    >(`/api/notifications/incoming/${id}`, { signal })
    return unwrapApiResponse<IncomingNotificationRecord>(
      response.data,
      'تعذر تحميل تفاصيل الإخطار الوارد.',
    )
  } catch (err) {
    if (isRequestCanceledError(err)) {
      throw err
    }
    if (!isBackendUnavailableError(err)) {
      throw new Error(
        extractApiError(err, 'تعذر تحميل تفاصيل الإخطار الوارد.'),
      )
    }

    const found = readIncomingStore().find(
      (item) => item.incomingNotificationId === id,
    )
    if (!found) {
      throw new Error('لم يتم العثور على الإخطار الوارد المطلوب.')
    }
    return found
  }
}

export async function createIncomingNotification(
  payload: IncomingNotificationPayload,
): Promise<IncomingNotificationRecord> {
  try {
    const response = await apiClient.post<
      ApiResponse<IncomingNotificationRecord>
    >('/api/notifications/incoming', payload)
    const created = unwrapApiResponse<IncomingNotificationRecord>(
      response.data,
      'تعذر إنشاء الإخطار الوارد.',
    )
    if (incomingCache) {
      incomingCache = [created, ...incomingCache]
      notifyStoreListeners()
    }
    return created
  } catch (err) {
    if (!isBackendUnavailableError(err)) {
      throw new Error(extractApiError(err, 'تعذر إنشاء الإخطار الوارد.'))
    }

    const existing = readIncomingStore()
    const nextId =
      existing.reduce(
        (max, item) => Math.max(max, item.incomingNotificationId),
        1000,
      ) + 1
    const nowIso = new Date().toISOString()

    const created: IncomingNotificationRecord = {
      incomingNotificationId: nextId,
      notificationNumber: payload.notificationNumber.trim(),
      notificationType: payload.notificationType,
      notificationTypeName: findOptionLabel(
        DEMO_INCOMING_TYPE_OPTIONS,
        payload.notificationType,
      ),
      senderPartyId: payload.senderPartyId,
      senderPartyName: findPartyName(payload.senderPartyId),
      voyageId: payload.voyageId,
      status: payload.status,
      statusName: findOptionLabel(
        DEMO_INCOMING_STATUS_OPTIONS,
        payload.status,
      ),
      sentAt: payload.sentAt,
      createdAt: nowIso,
      updatedAt: nowIso,
    }

    writeIncomingStore([created, ...existing], true)
    return created
  }
}

export async function updateIncomingNotification(
  id: number,
  payload: IncomingNotificationPayload,
): Promise<IncomingNotificationRecord> {
  try {
    const response = await apiClient.put<
      ApiResponse<IncomingNotificationRecord>
    >(`/api/notifications/incoming/${id}`, payload)
    const updated = unwrapApiResponse<IncomingNotificationRecord>(
      response.data,
      'تعذر تحديث الإخطار الوارد.',
    )
    if (incomingCache) {
      incomingCache = incomingCache.map((item) =>
        item.incomingNotificationId === id ? updated : item,
      )
      notifyStoreListeners()
    }
    return updated
  } catch (err) {
    if (!isBackendUnavailableError(err)) {
      throw new Error(extractApiError(err, 'تعذر تحديث الإخطار الوارد.'))
    }

    const existing = readIncomingStore()
    const target = existing.find((item) => item.incomingNotificationId === id)
    if (!target) {
      throw new Error('لم يتم العثور على الإخطار الوارد المطلوب تحديثه.')
    }

    const updated: IncomingNotificationRecord = {
      ...target,
      notificationNumber: payload.notificationNumber.trim(),
      notificationType: payload.notificationType,
      notificationTypeName: findOptionLabel(
        DEMO_INCOMING_TYPE_OPTIONS,
        payload.notificationType,
      ),
      senderPartyId: payload.senderPartyId,
      senderPartyName: findPartyName(payload.senderPartyId),
      voyageId: payload.voyageId,
      status: payload.status,
      statusName: findOptionLabel(
        DEMO_INCOMING_STATUS_OPTIONS,
        payload.status,
      ),
      sentAt: payload.sentAt,
      updatedAt: new Date().toISOString(),
    }

    writeIncomingStore(
      existing.map((item) =>
        item.incomingNotificationId === id ? updated : item,
      ),
      true,
    )
    return updated
  }
}

export async function deleteIncomingNotification(id: number): Promise<void> {
  try {
    const response = await apiClient.delete<ApiResponse<unknown>>(
      `/api/notifications/incoming/${id}`,
    )
    unwrapApiResponse<unknown>(
      response.data,
      'تعذر حذف الإخطار الوارد (قد يكون مرتبطاً بسجل حالات سابق).',
    )
    if (incomingCache) {
      incomingCache = incomingCache.filter(
        (item) => item.incomingNotificationId !== id,
      )
      notifyStoreListeners()
    }
  } catch (err) {
    if (!isBackendUnavailableError(err)) {
      throw new Error(
        extractApiError(
          err,
          'تعذر حذف الإخطار الوارد (قد يكون مرتبطاً بسجل حالات سابق).',
        ),
      )
    }

    const updated = readIncomingStore().filter(
      (item) => item.incomingNotificationId !== id,
    )
    const viewed = new Set(readViewedIncomingIds())
    viewed.delete(id)
    writeViewedIncomingIds(viewed, false)
    writeIncomingStore(updated, true)
  }
}

// ============================================================================
// OUTGOING NOTIFICATIONS CRUD (Section 14)
// ============================================================================

export async function listOutgoingNotifications(
  query: ListQuery,
  signal?: AbortSignal,
): Promise<DynamicListFetchResult<OutgoingNotificationRecord>> {
  try {
    const result = await fetchDynamicList<OutgoingNotificationRecord>(
      '/api/notifications/outgoing',
      query,
      signal,
    )
    return { data: result, source: 'api' }
  } catch (err) {
    if (isRequestCanceledError(err)) {
      throw err
    }
    if (!isBackendUnavailableError(err)) {
      throw new Error(
        extractApiError(err, 'تعذر تحميل سجل الإخطارات الصادرة.'),
      )
    }

    const demoResult = queryLocalList(
      readOutgoingStore(),
      query,
      OUTGOING_DEMO_META_DATA,
      OUTGOING_DEMO_FILTERS,
      (item) => [
        item.notificationNumber,
        item.notificationType,
        item.notificationTypeName ?? '',
        String(item.voyageId),
        item.status,
        item.statusName ?? '',
        ...(Array.isArray(item.beneficiaries)
          ? item.beneficiaries.map((entry) => extractBeneficiaryDisplay(entry).label)
          : []),
      ],
    )
    return { data: demoResult, source: 'demo' }
  }
}

export async function getOutgoingNotificationById(
  id: number,
  signal?: AbortSignal,
): Promise<OutgoingNotificationRecord> {
  try {
    const response = await apiClient.get<
      ApiResponse<OutgoingNotificationRecord>
    >(`/api/notifications/outgoing/${id}`, { signal })
    return unwrapApiResponse<OutgoingNotificationRecord>(
      response.data,
      'تعذر تحميل تفاصيل الإخطار الصادر.',
    )
  } catch (err) {
    if (isRequestCanceledError(err)) {
      throw err
    }
    if (!isBackendUnavailableError(err)) {
      throw new Error(
        extractApiError(err, 'تعذر تحميل تفاصيل الإخطار الصادر.'),
      )
    }

    const found = readOutgoingStore().find(
      (item) => item.outgoingNotificationId === id,
    )
    if (!found) {
      throw new Error('لم يتم العثور على الإخطار الصادر المطلوب.')
    }
    return found
  }
}

export async function createOutgoingNotification(
  payload: OutgoingNotificationPayload,
): Promise<OutgoingNotificationRecord> {
  try {
    const response = await apiClient.post<
      ApiResponse<OutgoingNotificationRecord>
    >('/api/notifications/outgoing', payload)
    return unwrapApiResponse<OutgoingNotificationRecord>(
      response.data,
      'تعذر إنشاء الإخطار الصادر.',
    )
  } catch (err) {
    if (!isBackendUnavailableError(err)) {
      throw new Error(extractApiError(err, 'تعذر إنشاء الإخطار الصادر.'))
    }

    const existing = readOutgoingStore()
    const nextId =
      existing.reduce(
        (max, item) => Math.max(max, item.outgoingNotificationId),
        2000,
      ) + 1
    const nowIso = new Date().toISOString()

    const created: OutgoingNotificationRecord = {
      outgoingNotificationId: nextId,
      notificationNumber: payload.notificationNumber.trim(),
      notificationType: payload.notificationType,
      notificationTypeName: findOptionLabel(
        DEMO_OUTGOING_TYPE_OPTIONS,
        payload.notificationType,
      ),
      voyageId: payload.voyageId,
      status: payload.status,
      statusName: findOptionLabel(
        DEMO_OUTGOING_STATUS_OPTIONS,
        payload.status,
      ),
      sentAt: payload.sentAt,
      beneficiaries: buildDemoBeneficiaries(payload.beneficiaryPartyIds),
      createdAt: nowIso,
      updatedAt: nowIso,
    }

    writeOutgoingStore([created, ...existing])
    return created
  }
}

export async function updateOutgoingNotification(
  id: number,
  payload: OutgoingNotificationPayload,
): Promise<OutgoingNotificationRecord> {
  try {
    const response = await apiClient.put<
      ApiResponse<OutgoingNotificationRecord>
    >(`/api/notifications/outgoing/${id}`, payload)
    return unwrapApiResponse<OutgoingNotificationRecord>(
      response.data,
      'تعذر تحديث الإخطار الصادر.',
    )
  } catch (err) {
    if (!isBackendUnavailableError(err)) {
      throw new Error(extractApiError(err, 'تعذر تحديث الإخطار الصادر.'))
    }

    const existing = readOutgoingStore()
    const target = existing.find((item) => item.outgoingNotificationId === id)
    if (!target) {
      throw new Error('لم يتم العثور على الإخطار الصادر المطلوب تحديثه.')
    }

    const updated: OutgoingNotificationRecord = {
      ...target,
      notificationNumber: payload.notificationNumber.trim(),
      notificationType: payload.notificationType,
      notificationTypeName: findOptionLabel(
        DEMO_OUTGOING_TYPE_OPTIONS,
        payload.notificationType,
      ),
      voyageId: payload.voyageId,
      status: payload.status,
      statusName: findOptionLabel(
        DEMO_OUTGOING_STATUS_OPTIONS,
        payload.status,
      ),
      sentAt: payload.sentAt,
      beneficiaries: buildDemoBeneficiaries(payload.beneficiaryPartyIds),
      updatedAt: new Date().toISOString(),
    }

    writeOutgoingStore(
      existing.map((item) =>
        item.outgoingNotificationId === id ? updated : item,
      ),
    )
    return updated
  }
}

export async function deleteOutgoingNotification(id: number): Promise<void> {
  try {
    const response = await apiClient.delete<ApiResponse<unknown>>(
      `/api/notifications/outgoing/${id}`,
    )
    unwrapApiResponse<unknown>(response.data, 'تعذر حذف الإخطار الصادر.')
  } catch (err) {
    if (!isBackendUnavailableError(err)) {
      throw new Error(extractApiError(err, 'تعذر حذف الإخطار الصادر.'))
    }

    const updated = readOutgoingStore().filter(
      (item) => item.outgoingNotificationId !== id,
    )
    writeOutgoingStore(updated)
  }
}
