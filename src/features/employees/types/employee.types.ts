import type {
  DynamicDataSource,
  DynamicRow,
  FilterMeta,
  ListQuery,
  ListResult,
} from '../../../shared/dynamic-table'

export type DepartmentGlyph = 'cranes' | 'truck' | 'ship' | 'shield'

export type InvitationStatus = 'PENDING' | 'ACTIVE'

export interface EmployeeRecord extends DynamicRow {
  userId: string
  firstName: string
  lastName: string
  employeeNumber?: string | null
  department?: string | null
  jobTitle?: string | null
  shift?: string | null
  employeeStatus?: string | null
  phone?: string | null
  alternatePhone?: string | null
  joiningDate?: string | null
  accountStatus?: string | null
  version?: number | null
  createdAt?: string | null
  updatedAt?: string | null
}

/** Strict POST /api/employees request body (Sections 9.2 & 15) */
export interface InviteEmployeePayload {
  firstName: string
  lastName: string
  email: string
}

/** POST /api/employees result payload (Sections 9.2 & 15) */
export interface InviteEmployeeResult {
  userId: string
  status: InvitationStatus | string
  message?: string | null
}

/**
 * Strict PUT /api/employees/{id} request body (Section 9.4).
 * `userId` and `accountStatus` must NEVER be sent in updates.
 */
export interface UpdateEmployeePayload {
  firstName: string
  lastName: string
  employeeNumber: string
  department: string
  jobTitle: string
  shift: string
  employeeStatus: string
  phone: string
  alternatePhone: string
  joiningDate: string
}

export interface EmployeeListFetchResponse {
  data: ListResult<EmployeeRecord>
  source: DynamicDataSource
}

export interface EmployeeDetailFetchResponse {
  employee: EmployeeRecord
  source: DynamicDataSource
}

export interface InviteEmployeeResponse {
  invitation: InviteEmployeeResult
  source: DynamicDataSource
  message: string
}

export interface EmployeeUpdateResponse {
  employee: EmployeeRecord
  source: DynamicDataSource
  message: string
}

export interface EmployeeDeleteResponse {
  source: DynamicDataSource
  message: string
}

export type EmployeeFiltersMeta = FilterMeta[]
export type EmployeeListQuery = ListQuery
