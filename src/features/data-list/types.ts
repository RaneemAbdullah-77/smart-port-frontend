export type CollectionPaging = {
  page: number
  size: number
  total_items: number
  total_pages: number
  has_next: boolean
  has_previous: boolean
}

export type CollectionMetaData = {
  secondary_code: string
  name: string
  type: string
  order: number
  is_public: number
  sortable: boolean
}

export type CollectionFilter = {
  field: string
  label: string
  type: string
  options?: Array<{
    value: string
    label: string
  }>
}

export type CollectionItem = Record<string, unknown>

export type CollectionResult = {
  paging: CollectionPaging
  meta_data: CollectionMetaData[]
  filters: CollectionFilter[]
  items: CollectionItem[]
}

export type CollectionResponse = {
  success: boolean
  messages: string | null
  result: CollectionResult | null
}
