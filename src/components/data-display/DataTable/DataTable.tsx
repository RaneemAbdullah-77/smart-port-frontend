import type { ReactNode } from 'react'
import TablePagination from '../TablePagination/TablePagination'
import './DataTable.css'

export type SortDirection = 'asc' | 'desc'

export type DataTableColumn<T> = {
  key: keyof T | string
  title: string
  sortable?: boolean
  render?: (row: T) => ReactNode
}

export type DataTableAction<T> = {
  label: string
  onClick: (row: T) => void
  variant?: 'default' | 'danger'
  hidden?: (row: T) => boolean
  disabled?: (row: T) => boolean
}

type DataTableProps<T> = {
  columns: DataTableColumn<T>[]
  data: T[]
  rowKey: keyof T

  loading?: boolean
  error?: string
  emptyMessage?: string

  sortKey?: string
  sortDirection?: SortDirection
  onSortChange?: (key: string, direction: SortDirection) => void

  rowActions?: DataTableAction<T>[]

  currentPage: number
  totalPages: number
  totalRecords: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
}

function DataTable<T extends object>({
  columns,
  data,
  rowKey,
  loading = false,
  error,
  emptyMessage = 'لا توجد بيانات',
  sortKey,
  sortDirection = 'asc',
  onSortChange,
  rowActions = [],
  currentPage,
  totalPages,
  totalRecords,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: DataTableProps<T>) {
  const handleSort = (key: string) => {
    if (!onSortChange) return

    const nextDirection =
      sortKey === key && sortDirection === 'asc' ? 'desc' : 'asc'

    onSortChange(key, nextDirection)
  }

  const renderCell = (column: DataTableColumn<T>, row: T) => {
    if (column.render) return column.render(row)

    const value = row[column.key as keyof T]

    return value === null || value === undefined ? '-' : String(value)
  }

  return (
    <div className="data-table-wrapper">
      <div className="data-table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={String(column.key)}>
                  {column.sortable && onSortChange ? (
                    <button
                      type="button"
                      className="data-table__sort"
                      onClick={() => handleSort(String(column.key))}
                    >
                      {column.title}
                      {sortKey === String(column.key) &&
                        (sortDirection === 'asc' ? ' ↑' : ' ↓')}
                    </button>
                  ) : (
                    column.title
                  )}
                </th>
              ))}

              {rowActions.length > 0 && <th>الإجراءات</th>}
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length + (rowActions.length ? 1 : 0)}>
                  جارٍ التحميل...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={columns.length + (rowActions.length ? 1 : 0)}>
                  {error}
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (rowActions.length ? 1 : 0)}>
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((row) => (
                <tr key={String(row[rowKey])}>
                  {columns.map((column) => (
                    <td key={String(column.key)}>
                      {renderCell(column, row)}
                    </td>
                  ))}

                  {rowActions.length > 0 && (
                    <td>
                      <div className="data-table__actions">
                        {rowActions
                          .filter((action) => !action.hidden?.(row))
                          .map((action) => (
                          <button
                            key={action.label}
                            type="button"
                            className={
                              action.variant === 'danger'
                                ? 'data-table__action data-table__action--danger'
                                : 'data-table__action'
                            }
                            onClick={() => action.onClick(row)}
                            disabled={action.disabled?.(row)}
                          >
                            {action.label}
                          </button>
                        ))}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <TablePagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalRecords={totalRecords}
        pageSize={pageSize}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </div>
  )
}

export default DataTable