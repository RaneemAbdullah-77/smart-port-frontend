import apiClient from '../../../services/api/apiClient'
import {
  extractApiError,
  fetchDynamicList,
  isBackendUnavailableError,
  isRequestCanceledError,
  resolveOptionLabel,
  unwrapApiResponse,
} from '../../../shared/dynamic-table'
import type {
  ApiResponse,
  ColumnMeta,
  FilterMeta,
  ListQuery,
  ListResult,
} from '../../../shared/dynamic-table'
import type {
  EmployeeDeleteResponse,
  EmployeeDetailFetchResponse,
  EmployeeListFetchResponse,
  EmployeeRecord,
  EmployeeUpdateResponse,
  InviteEmployeePayload,
  InviteEmployeeResponse,
  InviteEmployeeResult,
  UpdateEmployeePayload,
} from '../types/employee.types'

const STORAGE_KEY = 'smart_port_employees_api_v4'
const DEMO_INVITE_EMAILS_KEY = 'smart_port_employees_invite_emails_v4'

const EMPLOYEES_ENDPOINTS = {
  ROOT: '/api/employees',
  BY_ID: (id: string) => `/api/employees/${encodeURIComponent(id)}`,
} as const

// Demo-only column metadata matching Section 9.1 (kept strictly inside service fallback)
const DEMO_META_DATA: ColumnMeta[] = [
  {
    secondary_code: 'employeeNumber',
    name: 'الكود الوظيفي',
    type: 'STRING',
    order: 1,
    is_public: 1,
    sortable: true,
  },
  {
    secondary_code: 'firstName',
    name: 'الاسم الأول',
    type: 'STRING',
    order: 2,
    is_public: 1,
    sortable: true,
  },
  {
    secondary_code: 'lastName',
    name: 'اسم العائلة',
    type: 'STRING',
    order: 3,
    is_public: 1,
    sortable: true,
  },
  {
    secondary_code: 'jobTitle',
    name: 'المسمى الوظيفي',
    type: 'STRING',
    order: 4,
    is_public: 1,
    sortable: true,
  },
  {
    secondary_code: 'department',
    name: 'القسم',
    type: 'STRING',
    order: 5,
    is_public: 1,
    sortable: true,
  },
  {
    secondary_code: 'shift',
    name: 'الوردية',
    type: 'STRING',
    order: 6,
    is_public: 1,
    sortable: true,
  },
  {
    secondary_code: 'employeeStatus',
    name: 'الحالة الوظيفية',
    type: 'STRING',
    order: 7,
    is_public: 1,
    sortable: true,
  },
  {
    secondary_code: 'accountStatus',
    name: 'حالة الحساب',
    type: 'STRING',
    order: 8,
    is_public: 1,
    sortable: true,
  },
  {
    secondary_code: 'phone',
    name: 'رقم الهاتف',
    type: 'STRING',
    order: 9,
    is_public: 1,
    sortable: false,
  },
  {
    secondary_code: 'joiningDate',
    name: 'تاريخ الالتحاق',
    type: 'STRING',
    order: 10,
    is_public: 1,
    sortable: true,
  },
  {
    secondary_code: 'userId',
    name: 'معرّف المستخدم',
    type: 'STRING',
    order: 11,
    is_public: 0,
    sortable: false,
  },
  {
    secondary_code: 'alternatePhone',
    name: 'هاتف بديل',
    type: 'STRING',
    order: 12,
    is_public: 0,
    sortable: false,
  },
  {
    secondary_code: 'version',
    name: 'الإصدار',
    type: 'STRING',
    order: 13,
    is_public: 0,
    sortable: false,
  },
  {
    secondary_code: 'createdAt',
    name: 'تاريخ الإنشاء',
    type: 'STRING',
    order: 14,
    is_public: 0,
    sortable: true,
  },
  {
    secondary_code: 'updatedAt',
    name: 'آخر تحديث',
    type: 'STRING',
    order: 15,
    is_public: 0,
    sortable: true,
  },
]

// Demo-only filter definitions matching Section 9.1 (never imported by UI components)
const DEMO_FILTERS: FilterMeta[] = [
  {
    field: 'department',
    label: 'القسم',
    type: 'string',
    options: [
      { value: 'OPERATIONS_YARD_A', label: 'قسم العمليات - ساحة أ' },
      { value: 'OPERATIONS_YARD_B', label: 'قسم العمليات - ساحة ب' },
      { value: 'OPERATIONS_YARD_C', label: 'قسم العمليات - ساحة ج' },
      { value: 'TRANSPORT_SERVICES', label: 'قسم النقل والخدمات المساعدة' },
      { value: 'CONTROL_TOWER', label: 'برج المراقبة والتحكم' },
      { value: 'ENGINEERING_MAINTENANCE', label: 'إدارة الصيانة الهندسية' },
      { value: 'CUSTOMS_INSPECTION', label: 'مكتب التفتيش الجمركي العام' },
      { value: 'MARINE_TRAFFIC', label: 'إدارة الحركة والقطر البحري' },
      { value: 'SAFETY_QUALITY', label: 'إدارة السلامة والجودة' },
    ],
  },
  {
    field: 'jobTitle',
    label: 'المسمى الوظيفي',
    type: 'string',
    options: [
      { value: 'GANTRY_CRANE_OPERATOR', label: 'مشغل رافعة جسرية' },
      { value: 'CONTAINER_TRACTOR_DRIVER', label: 'سائق قاطرة حاويات' },
      { value: 'HEAVY_FORKLIFT_OPERATOR', label: 'مشغل رافعة شوكية ثقيلة' },
      { value: 'VESSEL_TRAFFIC_CONTROLLER', label: 'مراقب حركة سفن' },
      { value: 'CRANE_MAINTENANCE_ENGINEER', label: 'مهندس صيانة رافعات' },
      { value: 'CUSTOMS_SAFETY_INSPECTOR', label: 'مفتش جمارك وسلامة' },
      { value: 'TUGBOAT_OPERATOR', label: 'مشغل قاطرة بحرية' },
      { value: 'OHS_OFFICER', label: 'مسؤول السلامة والصحة المهنية' },
      { value: 'BERTH_COORDINATOR', label: 'منسق أرصفة ومراسي' },
      { value: 'YARD_PLANNER', label: 'مخطط ساحة حاويات' },
      { value: 'CONTROL_SYSTEMS_ENGINEER', label: 'مهندس أنظمة وتحكم' },
    ],
  },
  {
    field: 'shift',
    label: 'الوردية',
    type: 'string',
    options: [
      { value: 'MORNING', label: 'صباحية' },
      { value: 'EVENING', label: 'مسائية' },
    ],
  },
  {
    field: 'employeeStatus',
    label: 'الحالة الوظيفية',
    type: 'string',
    options: [
      { value: 'ACTIVE', label: 'نشط' },
      { value: 'ABSENT', label: 'غائب' },
      { value: 'ON_LEAVE', label: 'إجازة' },
      { value: 'INACTIVE', label: 'غير نشط' },
    ],
  },
  {
    field: 'accountStatus',
    label: 'حالة الحساب',
    type: 'string',
    options: [
      { value: 'ACTIVE', label: 'مفعّل' },
      { value: 'PENDING', label: 'بانتظار التفعيل' },
      { value: 'INACTIVE', label: 'موقوف' },
    ],
  },
]

const SEED_EMPLOYEES: EmployeeRecord[] = [
  {
    userId: '3fa85f64-5717-4562-b3fc-2c963f66a101',
    firstName: 'خالد',
    lastName: 'الصافي',
    employeeNumber: 'P00101',
    department: 'OPERATIONS_YARD_A',
    jobTitle: 'GANTRY_CRANE_OPERATOR',
    shift: 'MORNING',
    employeeStatus: 'ACTIVE',
    phone: '012-3457891',
    alternatePhone: '010-3457891',
    joiningDate: '2021-04-12',
    accountStatus: 'ACTIVE',
    version: 2,
    createdAt: '2026-12-23T09:14:00.000Z',
    updatedAt: '2026-12-23T09:14:00.000Z',
  },
  {
    userId: '3fa85f64-5717-4562-b3fc-2c963f66a102',
    firstName: 'أحمد',
    lastName: 'حامد',
    employeeNumber: 'P00102',
    department: 'TRANSPORT_SERVICES',
    jobTitle: 'CONTAINER_TRACTOR_DRIVER',
    shift: 'EVENING',
    employeeStatus: 'ABSENT',
    phone: '010-9876543',
    alternatePhone: '011-9876543',
    joiningDate: '2019-11-05',
    accountStatus: 'ACTIVE',
    version: 1,
    createdAt: '2026-12-23T09:13:00.000Z',
    updatedAt: '2026-12-23T09:13:00.000Z',
  },
  {
    userId: '3fa85f64-5717-4562-b3fc-2c963f66a103',
    firstName: 'يوسف',
    lastName: 'جابر',
    employeeNumber: 'P00103',
    department: 'OPERATIONS_YARD_B',
    jobTitle: 'HEAVY_FORKLIFT_OPERATOR',
    shift: 'EVENING',
    employeeStatus: 'ON_LEAVE',
    phone: '011-4567890',
    alternatePhone: '010-4567890',
    joiningDate: '2020-06-15',
    accountStatus: 'ACTIVE',
    version: 1,
    createdAt: '2026-12-23T09:12:00.000Z',
    updatedAt: '2026-12-23T09:12:00.000Z',
  },
  {
    userId: '3fa85f64-5717-4562-b3fc-2c963f66a104',
    firstName: 'مروان',
    lastName: 'عمرو',
    employeeNumber: 'P00104',
    department: 'CONTROL_TOWER',
    jobTitle: 'VESSEL_TRAFFIC_CONTROLLER',
    shift: 'MORNING',
    employeeStatus: 'ACTIVE',
    phone: '012-4561234',
    alternatePhone: '015-4561234',
    joiningDate: '2022-01-10',
    accountStatus: 'ACTIVE',
    version: 3,
    createdAt: '2026-12-23T09:11:00.000Z',
    updatedAt: '2026-12-23T09:11:00.000Z',
  },
  {
    userId: '3fa85f64-5717-4562-b3fc-2c963f66a105',
    firstName: 'محمود',
    lastName: 'عماد',
    employeeNumber: 'P00105',
    department: 'ENGINEERING_MAINTENANCE',
    jobTitle: 'CRANE_MAINTENANCE_ENGINEER',
    shift: 'EVENING',
    employeeStatus: 'ACTIVE',
    phone: '015-1122334',
    alternatePhone: '010-1122334',
    joiningDate: '2018-03-22',
    accountStatus: 'ACTIVE',
    version: 4,
    createdAt: '2026-12-23T09:10:00.000Z',
    updatedAt: '2026-12-23T09:10:00.000Z',
  },
  {
    userId: '3fa85f64-5717-4562-b3fc-2c963f66a106',
    firstName: 'محمد',
    lastName: 'الجهري',
    employeeNumber: 'P00106',
    department: 'OPERATIONS_YARD_C',
    jobTitle: 'GANTRY_CRANE_OPERATOR',
    shift: 'MORNING',
    employeeStatus: 'ACTIVE',
    phone: '010-2233445',
    alternatePhone: '',
    joiningDate: '2021-08-14',
    accountStatus: 'ACTIVE',
    version: 1,
    createdAt: '2026-12-23T09:09:00.000Z',
    updatedAt: '2026-12-23T09:09:00.000Z',
  },
  {
    userId: '3fa85f64-5717-4562-b3fc-2c963f66a107',
    firstName: 'محمد',
    lastName: 'إيهاب',
    employeeNumber: 'P00107',
    department: 'CUSTOMS_INSPECTION',
    jobTitle: 'CUSTOMS_SAFETY_INSPECTOR',
    shift: 'MORNING',
    employeeStatus: 'ABSENT',
    phone: '012-7788990',
    alternatePhone: '010-7788990',
    joiningDate: '2017-05-30',
    accountStatus: 'ACTIVE',
    version: 2,
    createdAt: '2026-12-23T09:08:00.000Z',
    updatedAt: '2026-12-23T09:08:00.000Z',
  },
  {
    userId: '3fa85f64-5717-4562-b3fc-2c963f66a108',
    firstName: 'براء',
    lastName: 'محمد',
    employeeNumber: 'P00108',
    department: 'MARINE_TRAFFIC',
    jobTitle: 'TUGBOAT_OPERATOR',
    shift: 'EVENING',
    employeeStatus: 'ON_LEAVE',
    phone: '011-9988776',
    alternatePhone: '',
    joiningDate: '2020-10-18',
    accountStatus: 'ACTIVE',
    version: 1,
    createdAt: '2026-12-23T09:07:00.000Z',
    updatedAt: '2026-12-23T09:07:00.000Z',
  },
  {
    userId: '3fa85f64-5717-4562-b3fc-2c963f66a109',
    firstName: 'وسام',
    lastName: 'إبراهيم',
    employeeNumber: 'P00109',
    department: 'OPERATIONS_YARD_A',
    jobTitle: 'GANTRY_CRANE_OPERATOR',
    shift: 'MORNING',
    employeeStatus: 'ACTIVE',
    phone: '015-6677889',
    alternatePhone: '012-6677889',
    joiningDate: '2023-02-11',
    accountStatus: 'ACTIVE',
    version: 0,
    createdAt: '2026-12-23T09:06:00.000Z',
    updatedAt: '2026-12-23T09:06:00.000Z',
  },
  {
    userId: '3fa85f64-5717-4562-b3fc-2c963f66a110',
    firstName: 'محمد',
    lastName: 'العزب',
    employeeNumber: 'P00110',
    department: 'SAFETY_QUALITY',
    jobTitle: 'OHS_OFFICER',
    shift: 'MORNING',
    employeeStatus: 'ON_LEAVE',
    phone: '010-4455667',
    alternatePhone: '',
    joiningDate: '2021-05-15',
    accountStatus: 'ACTIVE',
    version: 1,
    createdAt: '2026-12-23T09:05:00.000Z',
    updatedAt: '2026-12-23T09:05:00.000Z',
  },
  {
    userId: '3fa85f64-5717-4562-b3fc-2c963f66a111',
    firstName: 'سارة',
    lastName: 'الشربيني',
    employeeNumber: 'P00111',
    department: 'CONTROL_TOWER',
    jobTitle: 'BERTH_COORDINATOR',
    shift: 'MORNING',
    employeeStatus: 'ACTIVE',
    phone: '010-6321940',
    alternatePhone: '011-6321940',
    joiningDate: '2023-09-04',
    accountStatus: 'ACTIVE',
    version: 2,
    createdAt: '2026-12-23T09:04:00.000Z',
    updatedAt: '2026-12-23T09:04:00.000Z',
  },
  {
    userId: '3fa85f64-5717-4562-b3fc-2c963f66a112',
    firstName: 'كريم',
    lastName: 'عبد الرحمن',
    employeeNumber: 'P00112',
    department: 'OPERATIONS_YARD_B',
    jobTitle: 'YARD_PLANNER',
    shift: 'EVENING',
    employeeStatus: 'ACTIVE',
    phone: '012-8490215',
    alternatePhone: '',
    joiningDate: '2026-12-19',
    accountStatus: 'PENDING',
    version: 0,
    createdAt: '2026-12-23T09:03:00.000Z',
    updatedAt: '2026-12-23T09:03:00.000Z',
  },
  {
    userId: '3fa85f64-5717-4562-b3fc-2c963f66a113',
    firstName: 'ندى',
    lastName: 'الهواري',
    employeeNumber: 'P00113',
    department: 'ENGINEERING_MAINTENANCE',
    jobTitle: 'CONTROL_SYSTEMS_ENGINEER',
    shift: 'MORNING',
    employeeStatus: 'ACTIVE',
    phone: '011-7054328',
    alternatePhone: '010-7054328',
    joiningDate: '2026-12-20',
    accountStatus: 'PENDING',
    version: 0,
    createdAt: '2026-12-23T09:02:00.000Z',
    updatedAt: '2026-12-23T09:02:00.000Z',
  },
  {
    userId: '3fa85f64-5717-4562-b3fc-2c963f66a114',
    firstName: 'طارق',
    lastName: 'المنشاوي',
    employeeNumber: 'P00114',
    department: 'SAFETY_QUALITY',
    jobTitle: 'OHS_OFFICER',
    shift: 'EVENING',
    employeeStatus: 'INACTIVE',
    phone: '015-3189402',
    alternatePhone: '',
    joiningDate: '2022-07-19',
    accountStatus: 'INACTIVE',
    version: 1,
    createdAt: '2026-12-23T09:01:00.000Z',
    updatedAt: '2026-12-23T09:01:00.000Z',
  },
]

let memoryStore: EmployeeRecord[] | null = null
let memoryInviteEmails: string[] | null = null

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function cloneEmployees(records: EmployeeRecord[]): EmployeeRecord[] {
  return records.map((item) => ({ ...item }))
}

function loadDemoEmployees(): EmployeeRecord[] {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed: unknown = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          return parsed.filter(isRecord).map((item) => ({
            ...item,
            userId: typeof item.userId === 'string' ? item.userId : generateUuid(),
            firstName: typeof item.firstName === 'string' ? item.firstName : '',
            lastName: typeof item.lastName === 'string' ? item.lastName : '',
            shift:
              typeof item.shift === 'string'
                ? item.shift === 'NIGHT'
                  ? 'EVENING'
                  : item.shift
                : item.shift === null
                  ? null
                  : undefined,
          }))
        }
      }
      const initial = cloneEmployees(SEED_EMPLOYEES)
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial))
      return initial
    } catch {
      // Fall back to in-memory store if localStorage is blocked or corrupted
    }
  }

  if (!memoryStore) {
    memoryStore = cloneEmployees(SEED_EMPLOYEES)
  }

  return cloneEmployees(memoryStore)
}

function saveDemoEmployees(records: EmployeeRecord[]): void {
  const snapshot = cloneEmployees(records)
  memoryStore = snapshot

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
    } catch {
      // Ignore storage quota or private mode errors
    }
  }
}

function loadDemoInviteEmails(): string[] {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(DEMO_INVITE_EMAILS_KEY)
      if (raw) {
        const parsed: unknown = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          return parsed.filter((item): item is string => typeof item === 'string')
        }
      }
    } catch {
      // Ignore storage errors
    }
  }

  return memoryInviteEmails ? [...memoryInviteEmails] : []
}

function saveDemoInviteEmails(emails: string[]): void {
  memoryInviteEmails = [...emails]
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(DEMO_INVITE_EMAILS_KEY, JSON.stringify(emails))
    } catch {
      // Ignore storage errors
    }
  }
}

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `3fa85f64-5717-4562-b3fc-${Date.now().toString(16).padStart(12, '0').slice(-12)}`
}

function generateNextEmployeeNumber(records: EmployeeRecord[]): string {
  const maxNumber = records.reduce((max, record) => {
    const code = typeof record.employeeNumber === 'string' ? record.employeeNumber : ''
    const match = /(\d+)$/.exec(code)
    if (!match) return max
    const parsed = Number.parseInt(match[1], 10)
    return Number.isNaN(parsed) ? max : Math.max(max, parsed)
  }, 100)

  return `P${String(maxNumber + 1).padStart(5, '0')}`
}

function buildDemoListResult(
  records: EmployeeRecord[],
  query: ListQuery,
): ListResult<EmployeeRecord> {
  const search = query.search.trim().toLowerCase()

  const filtered = records.filter((record) => {
    for (const [field, rawFilterValue] of Object.entries(query.filters)) {
      const filterValue = rawFilterValue.trim()
      if (!filterValue) {
        continue
      }

      const cellValue = record[field]
      const cellStr = cellValue === null || cellValue === undefined ? '' : String(cellValue)
      const matchingFilterMeta = DEMO_FILTERS.find((item) => item.field === field)
      const hasOptions = Boolean(matchingFilterMeta?.options?.length)

      if (hasOptions) {
        if (cellStr !== filterValue) {
          return false
        }
      } else if (!cellStr.toLowerCase().includes(filterValue.toLowerCase())) {
        return false
      }
    }

    if (search) {
      const searchableValues = [
        record.firstName,
        record.lastName,
        `${record.firstName} ${record.lastName}`,
        record.employeeNumber ?? '',
        record.phone ?? '',
        record.alternatePhone ?? '',
        record.department ?? '',
        resolveOptionLabel('department', record.department, DEMO_FILTERS) ?? '',
        record.jobTitle ?? '',
        resolveOptionLabel('jobTitle', record.jobTitle, DEMO_FILTERS) ?? '',
        record.shift ?? '',
        resolveOptionLabel('shift', record.shift, DEMO_FILTERS) ?? '',
        record.employeeStatus ?? '',
        resolveOptionLabel('employeeStatus', record.employeeStatus, DEMO_FILTERS) ?? '',
        record.accountStatus ?? '',
        resolveOptionLabel('accountStatus', record.accountStatus, DEMO_FILTERS) ?? '',
      ]

      const matched = searchableValues.some((value) =>
        value.toLowerCase().includes(search),
      )

      if (!matched) {
        return false
      }
    }

    return true
  })

  const sortBy = query.sortBy.trim() || 'createdAt'
  const factor = query.direction === 'asc' ? 1 : -1

  const sorted = [...filtered].sort((a, b) => {
    const aRaw = a[sortBy]
    const bRaw = b[sortBy]
    const aStr = aRaw === null || aRaw === undefined ? '' : String(aRaw)
    const bStr = bRaw === null || bRaw === undefined ? '' : String(bRaw)

    if (sortBy === 'createdAt' || sortBy === 'updatedAt' || sortBy === 'joiningDate') {
      const aTime = aStr ? new Date(aStr).getTime() : 0
      const bTime = bStr ? new Date(bStr).getTime() : 0
      return (aTime - bTime) * factor
    }

    if (sortBy === 'employeeNumber') {
      return aStr.localeCompare(bStr, 'en', { numeric: true }) * factor
    }

    const aLabel = resolveOptionLabel(sortBy, aRaw, DEMO_FILTERS) ?? aStr
    const bLabel = resolveOptionLabel(sortBy, bRaw, DEMO_FILTERS) ?? bStr
    return aLabel.localeCompare(bLabel, 'ar', { numeric: true }) * factor
  })

  const size = Math.max(1, Math.floor(query.size || 10))
  const totalItems = sorted.length
  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / size)
  const requestedPage = Math.max(0, Math.floor(query.page || 0))
  const page = totalPages === 0 ? 0 : Math.min(requestedPage, totalPages - 1)
  const start = page * size
  const items = sorted.slice(start, start + size)

  return {
    paging: {
      page,
      size,
      total_items: totalItems,
      total_pages: totalPages,
      has_next: page + 1 < totalPages,
      has_previous: page > 0,
    },
    meta_data: DEMO_META_DATA.map((column) => ({ ...column })),
    filters: DEMO_FILTERS.map((filter) => ({
      ...filter,
      options: filter.options ? filter.options.map((opt) => ({ ...opt })) : null,
    })),
    items,
  }
}

function parseInvitationResponse(body: unknown): InviteEmployeeResult {
  if (!isRecord(body)) {
    throw new Error('استجابة الخادم لدعوة الموظف غير صالحة.')
  }

  // Standard Section 3 / 9.2 / 15 envelope: { success: true, result: { userId, status }, messages? }
  if ('success' in body) {
    const result = unwrapApiResponse<unknown>(
      body,
      'تعذر إرسال دعوة الموظف.',
    )

    if (!isRecord(result) || typeof result.userId !== 'string') {
      throw new Error('استجابة دعوة الموظف لا تحتوي على معرّف المستخدم.')
    }

    const message =
      typeof body.messages === 'string' && body.messages.trim().length > 0
        ? body.messages.trim()
        : typeof result.message === 'string' && result.message.trim().length > 0
          ? result.message.trim()
          : null

    return {
      userId: result.userId,
      status: typeof result.status === 'string' ? result.status : 'PENDING',
      message,
    }
  }

  // Defensive tolerance for flat response: { userId, status, message? }
  if (typeof body.userId === 'string' && body.userId.trim().length > 0) {
    const message =
      typeof body.message === 'string' && body.message.trim().length > 0
        ? body.message.trim()
        : typeof body.messages === 'string' && body.messages.trim().length > 0
          ? body.messages.trim()
          : null

    return {
      userId: body.userId.trim(),
      status: typeof body.status === 'string' ? body.status : 'PENDING',
      message,
    }
  }

  throw new Error('استجابة الخادم لدعوة الموظف غير متوقعة.')
}

function upsertDemoEmployee(record: EmployeeRecord): void {
  const existing = loadDemoEmployees()
  const filtered = existing.filter((item) => item.userId !== record.userId)
  saveDemoEmployees([record, ...filtered])
}

export async function listEmployees(
  query: ListQuery,
  signal?: AbortSignal,
): Promise<EmployeeListFetchResponse> {
  try {
    const data = await fetchDynamicList<EmployeeRecord>(
      EMPLOYEES_ENDPOINTS.ROOT,
      query,
      signal,
    )
    return { data, source: 'api' }
  } catch (err: unknown) {
    if (isRequestCanceledError(err)) {
      throw err
    }

    if (isBackendUnavailableError(err)) {
      const records = loadDemoEmployees()
      return {
        data: buildDemoListResult(records, query),
        source: 'demo',
      }
    }

    throw new Error(extractApiError(err, 'تعذر تحميل قائمة الموظفين.'))
  }
}

export async function getEmployeeById(
  userId: string,
  fallbackRow?: EmployeeRecord | null,
  signal?: AbortSignal,
): Promise<EmployeeDetailFetchResponse> {
  try {
    const response = await apiClient.get<ApiResponse<EmployeeRecord>>(
      EMPLOYEES_ENDPOINTS.BY_ID(userId),
      { signal },
    )
    const employee = unwrapApiResponse<EmployeeRecord>(
      response.data,
      'تعذر تحميل بيانات الموظف.',
    )

    if (!isRecord(employee)) {
      throw new Error('استجابة بيانات الموظف غير مكتملة.')
    }

    return { employee, source: 'api' }
  } catch (err: unknown) {
    if (isRequestCanceledError(err)) {
      throw err
    }

    if (isBackendUnavailableError(err)) {
      const stored = loadDemoEmployees().find((item) => item.userId === userId)
      if (stored) {
        return { employee: stored, source: 'demo' }
      }
      if (fallbackRow) {
        return { employee: { ...fallbackRow }, source: 'demo' }
      }
      throw new Error('تعذر العثور على بيانات الموظف المطلوب.')
    }

    throw new Error(extractApiError(err, 'تعذر تحميل بيانات الموظف.'))
  }
}

export async function inviteEmployee(
  payload: InviteEmployeePayload,
): Promise<InviteEmployeeResponse> {
  const firstName = payload.firstName.trim()
  const lastName = payload.lastName.trim()
  const email = payload.email.trim().toLowerCase()

  // Strict Section 9.2 & 15 contract: ONLY { firstName, lastName, email }
  const requestBody: InviteEmployeePayload = {
    firstName,
    lastName,
    email,
  }

  try {
    const response = await apiClient.post<unknown>(
      EMPLOYEES_ENDPOINTS.ROOT,
      requestBody,
    )

    const invitation = parseInvitationResponse(response.data)

    return {
      invitation,
      source: 'api',
      message:
        invitation.message ??
        'تم إرسال دعوة الموظف بنجاح. يمكنك تعديل بيانات الملف الوظيفي عبر «تعديل».',
    }
  } catch (err: unknown) {
    if (!isBackendUnavailableError(err)) {
      throw new Error(extractApiError(err, 'تعذر إرسال دعوة الموظف.'))
    }

    const invitedEmails = loadDemoInviteEmails()
    if (invitedEmails.includes(email)) {
      throw new Error(
        'هذا البريد الإلكتروني مسجل بالفعل (This email is already registered.)',
      )
    }

    const nowIso = new Date().toISOString()
    const existing = loadDemoEmployees()
    const userId = generateUuid()

    const createdRecord: EmployeeRecord = {
      userId,
      firstName,
      lastName,
      employeeNumber: generateNextEmployeeNumber(existing),
      department: null,
      jobTitle: null,
      shift: null,
      employeeStatus: null,
      phone: null,
      alternatePhone: null,
      joiningDate: null,
      accountStatus: 'PENDING',
      version: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    }

    upsertDemoEmployee(createdRecord)
    saveDemoInviteEmails([email, ...invitedEmails])

    return {
      invitation: {
        userId,
        status: 'PENDING',
        message: null,
      },
      source: 'demo',
      message:
        'تم إرسال دعوة الموظف بنجاح. يمكنك استكمال بياناته الوظيفية عبر «تعديل».',
    }
  }
}

export async function updateEmployee(
  userId: string,
  payload: UpdateEmployeePayload,
): Promise<EmployeeUpdateResponse> {
  // Strict Section 9.4 contract: complete editable object; NEVER send userId or accountStatus!
  const requestBody: UpdateEmployeePayload = {
    firstName: payload.firstName.trim(),
    lastName: payload.lastName.trim(),
    employeeNumber: payload.employeeNumber.trim(),
    department: payload.department.trim(),
    jobTitle: payload.jobTitle.trim(),
    shift: payload.shift.trim(),
    employeeStatus: payload.employeeStatus.trim(),
    phone: payload.phone.trim(),
    alternatePhone: payload.alternatePhone.trim(),
    joiningDate: payload.joiningDate.trim(),
  }

  try {
    const response = await apiClient.put<ApiResponse<EmployeeRecord>>(
      EMPLOYEES_ENDPOINTS.BY_ID(userId),
      requestBody,
    )

    const employee = unwrapApiResponse<EmployeeRecord>(
      response.data,
      'تعذر تحديث بيانات الموظف.',
    )

    return {
      employee,
      source: 'api',
      message: 'تم تحديث بيانات الموظف بنجاح.',
    }
  } catch (err: unknown) {
    if (!isBackendUnavailableError(err)) {
      throw new Error(extractApiError(err, 'تعذر تحديث بيانات الموظف.'))
    }

    const existing = loadDemoEmployees()
    const index = existing.findIndex((item) => item.userId === userId)

    if (index === -1) {
      throw new Error('تعذر العثور على سجل الموظف المطلوب.')
    }

    const current = existing[index]
    const updatedEmployee: EmployeeRecord = {
      ...current,
      firstName: requestBody.firstName,
      lastName: requestBody.lastName,
      employeeNumber: requestBody.employeeNumber || null,
      department: requestBody.department || null,
      jobTitle: requestBody.jobTitle || null,
      shift: requestBody.shift || null,
      employeeStatus: requestBody.employeeStatus || null,
      phone: requestBody.phone || null,
      alternatePhone: requestBody.alternatePhone || null,
      joiningDate: requestBody.joiningDate || null,
      // userId and accountStatus are NEVER modified by PUT
      userId: current.userId,
      accountStatus: current.accountStatus ?? null,
      version:
        typeof current.version === 'number' && Number.isFinite(current.version)
          ? current.version + 1
          : 1,
      updatedAt: new Date().toISOString(),
    }

    const nextList = [...existing]
    nextList[index] = updatedEmployee
    saveDemoEmployees(nextList)

    return {
      employee: updatedEmployee,
      source: 'demo',
      message: 'تم تحديث بيانات الموظف بنجاح.',
    }
  }
}

export async function deleteEmployee(
  userId: string,
): Promise<EmployeeDeleteResponse> {
  try {
    const response = await apiClient.delete<ApiResponse<null>>(
      EMPLOYEES_ENDPOINTS.BY_ID(userId),
    )

    unwrapApiResponse<unknown>(response.data, 'تعذر حذف سجل الموظف.')

    return {
      source: 'api',
      message: 'تم حذف سجل الموظف بنجاح.',
    }
  } catch (err: unknown) {
    if (!isBackendUnavailableError(err)) {
      throw new Error(extractApiError(err, 'تعذر حذف سجل الموظف.'))
    }

    const existing = loadDemoEmployees()
    const exists = existing.some((item) => item.userId === userId)

    if (!exists) {
      throw new Error('تعذر العثور على سجل الموظف المطلوب.')
    }

    saveDemoEmployees(existing.filter((item) => item.userId !== userId))

    return {
      source: 'demo',
      message: 'تم حذف سجل الموظف بنجاح.',
    }
  }
}
