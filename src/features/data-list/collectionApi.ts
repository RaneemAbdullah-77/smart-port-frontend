import apiClient from '../../services/api/apiClient'
import type { CollectionResponse } from './types'

export type CollectionQuery = {
  page: number
  size: number
  sortBy?: string
  direction?: 'asc' | 'desc'
  search?: string
  filters?: Record<string, string>
}

export async function getCollection(
  endpoint: string,
  query: CollectionQuery,
): Promise<CollectionResponse> {
  const params: Record<string, string | number> = {
    page: query.page,
    size: query.size,
  }

  if (query.sortBy) params.sortBy = query.sortBy
  if (query.direction) params.direction = query.direction
  if (query.search?.trim()) params.search = query.search.trim()

  Object.entries(query.filters ?? {}).forEach(([field, value]) => {
    if (value !== '') params[field] = value
  })

  const { data } = await apiClient.get<CollectionResponse>(endpoint, { params })
  return data
}
