
import type {
  DynamicDataSource,
  DynamicRow,
  FilterMeta,
  ListQuery,
  ListResult,
} from '../../../shared/dynamic-table'

export type DepartmentGlyph = 'cranes' | 'truck' | 'ship' | 'shield'

export type InvitationStatus = 'PENDING' | 'ACTIVE'

/**
 * Employee item returned by:
 * GET /api/employees
 * GET /api/employees/{id}
 *
 * Lookup IDs are used for updates and filtering.
 * Arabic names are used for displaying data in the UI.
 */
export interface EmployeeRecord extends DynamicRow {
  userId: string

  firstName: string
  lastName: string

  employeeNumber?: string | null

  // Database IDs - keep them for API requests.
  departmentId?: number | null
  jobTitleId?: number | null
  shiftId?: number | null
  employeeStatusId?: number | null

  // Arabic display names - use these in tables and details.
  departmentNameAr?: string | null
  jobTitleNameAr?: string | null
  shiftNameAr?: string | null
  employeeStatusNameAr?: string | null

  phone?: string | null
  alternatePhone?: string | null
  joiningDate?: string | null

  /**
   * Account status is independent from employment status.
   * Examples: PENDING, ACTIVE.
   */
  accountStatus?: string | null

  version?: number | null
  createdAt?: string | null
  updatedAt?: string | null
}

/**
 * Strict POST /api/employees request body.
 */
export interface InviteEmployeePayload {
  firstName: string
  lastName: string
  email: string
}

export interface InviteEmployeeResult {
  userId: string
  status: InvitationStatus | string
  message?: string | null
}

/**
 * Strict PUT /api/employees/{id} request body.
 * Lookup fields must contain database IDs, not Arabic labels.
 */
export interface UpdateEmployeePayload {
  firstName: string
  lastName: string
  employeeNumber: string

  departmentId: number | null
  jobTitleId: number | null
  shiftId: number | null
  employeeStatusId: number | null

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
