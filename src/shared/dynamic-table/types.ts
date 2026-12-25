export interface Paging {
  page: number;
  size: number;
  total_items: number;
  total_pages: number;
  has_next: boolean;
  has_previous: boolean;
}

export interface ColumnMeta {
  secondary_code: string;
  name: string;
  type: string;
  order: number;
  is_public: 0 | 1;
  sortable: boolean;
}

export interface FilterOptionMeta {
  value: string;
  label: string;
}

export interface FilterMeta {
  field: string;
  label: string;
  type: string;
  options?: FilterOptionMeta[] | null;
}

export type DynamicRow = Record<string, unknown>;

export interface ListResult<T extends object = DynamicRow> {
  paging: Paging;
  meta_data: ColumnMeta[];
  filters: FilterMeta[];
  items: T[];
}

export interface ApiResponse<T> {
  success: boolean;
  messages?: string | null;
  result: T;
}

export interface ListQuery {
  page: number;
  size: number;
  sortBy: string;
  direction: 'asc' | 'desc';
  search: string;
  filters: Record<string, string>;
}

export type DynamicDataSource = 'api' | 'demo';

export interface DynamicListFetchResult<T extends object = DynamicRow> {
  data: ListResult<T>;
  source: DynamicDataSource;
}
