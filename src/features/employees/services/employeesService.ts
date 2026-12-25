
import apiClient from '../../../services/api/apiClient'
import {
  extractApiError,
  fetchDynamicList,
  isRequestCanceledError,
  unwrapApiResponse,
} from '../../../shared/dynamic-table'

import type {
  ApiResponse,
  ListQuery,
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

const EMPLOYEES_ENDPOINTS = {
  ROOT: '/api/employees',
  BY_ID: (id: string) => `/api/employees/${encodeURIComponent(id)}`,
} as const

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/**
 * Parses the standard backend invitation response.
 * Expected:
 * {
 *   success: true,
 *   messages: null,
 *   result: {
 *     userId: "...",
 *     status: "PENDING"
 *   }
 * }
 */
function parseInvitationResponse(body: unknown): InviteEmployeeResult {
  const result = unwrapApiResponse<unknown>(
    body as ApiResponse<unknown>,
    'تعذر إرسال دعوة الموظف.',
  )

  if (!isRecord(result) || typeof result.userId !== 'string') {
    throw new Error('استجابة دعوة الموظف لا تحتوي على معرّف المستخدم.')
  }

  return {
    userId: result.userId,
    status: typeof result.status === 'string' ? result.status : 'PENDING',
    message:
      typeof result.message === 'string' && result.message.trim()
        ? result.message.trim()
        : null,
  }
}

/**
 * GET /api/employees
 * All list data, metadata, filters and pagination come from backend.
 */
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

    return {
      data,
      source: 'api',
    }
  } catch (err: unknown) {
    if (isRequestCanceledError(err)) {
      throw err
    }

    throw new Error(
      extractApiError(err, 'تعذر تحميل قائمة الموظفين.'),
    )
  }
}

/**
 * GET /api/employees/{userId}
 */
export async function getEmployeeById(
  userId: string,
  _fallbackRow?: EmployeeRecord | null,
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

    return {
      employee,
      source: 'api',
    }
  } catch (err: unknown) {
    if (isRequestCanceledError(err)) {
      throw err
    }

    throw new Error(
      extractApiError(err, 'تعذر تحميل بيانات الموظف.'),
    )
  }
}

/**
 * POST /api/employees
 * Invitation payload contains only firstName, lastName and email.
 */
export async function inviteEmployee(
  payload: InviteEmployeePayload,
): Promise<InviteEmployeeResponse> {
  const requestBody: InviteEmployeePayload = {
    firstName: payload.firstName.trim(),
    lastName: payload.lastName.trim(),
    email: payload.email.trim().toLowerCase(),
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
        'تم إرسال دعوة الموظف بنجاح.',
    }
  } catch (err: unknown) {
    throw new Error(
      extractApiError(err, 'تعذر إرسال دعوة الموظف.'),
    )
  }
}

/**
 * PUT /api/employees/{userId}
 * Sends business profile fields only.
 * Does not send userId or accountStatus.
 *
 * Lookup fields must use their backend IDs.
 */
export async function updateEmployee(
  userId: string,
  payload: UpdateEmployeePayload,
): Promise<EmployeeUpdateResponse> {
  const requestBody: UpdateEmployeePayload = {
    firstName: payload.firstName.trim(),
    lastName: payload.lastName.trim(),
    employeeNumber: payload.employeeNumber.trim(),
    departmentId: payload.departmentId,
    jobTitleId: payload.jobTitleId,
    shiftId: payload.shiftId,
    employeeStatusId: payload.employeeStatusId,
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
    throw new Error(
      extractApiError(err, 'تعذر تحديث بيانات الموظف.'),
    )
  }
}

/**
 * DELETE /api/employees/{userId}
 */
export async function deleteEmployee(
  userId: string,
): Promise<EmployeeDeleteResponse> {
  try {
    const response = await apiClient.delete<ApiResponse<null>>(
      EMPLOYEES_ENDPOINTS.BY_ID(userId),
    )

    unwrapApiResponse<unknown>(
      response.data,
      'تعذر حذف سجل الموظف.',
    )

    return {
      source: 'api',
      message: 'تم حذف سجل الموظف بنجاح.',
    }
  } catch (err: unknown) {
    throw new Error(
      extractApiError(err, 'تعذر حذف سجل الموظف.'),
    )
  }
}
