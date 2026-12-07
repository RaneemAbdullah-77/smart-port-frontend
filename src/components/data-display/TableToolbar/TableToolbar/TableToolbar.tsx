import type { ReactNode } from 'react'
import SearchBar from '../SearchBar/SearchBar'
import FilterPanel from '../FilterPanel/FilterPanel'
import type { FilterConfig } from '../FilterPanel/FilterPanel'
import './TableToolbar.css'

type TableToolbarProps = {
  title?: string
  children?: ReactNode
  actions?: ReactNode

  searchValue?: string
  onSearchChange?: (value: string) => void
  searchPlaceholder?: string

  filters?: FilterConfig[]
  filterValues?: Record<string, string>
  onFilterChange?: (values: Record<string, string>) => void
}

function TableToolbar({
  title,
  children,
  actions,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  filters,
  filterValues = {},
  onFilterChange,
}: TableToolbarProps) {
  return (
    <div className="table-toolbar">
      <div className="table-toolbar__info">
        {title && <h3>{title}</h3>}

        {onSearchChange && (
          <SearchBar
            value={searchValue || ''}
            onChange={onSearchChange}
            placeholder={searchPlaceholder}
          />
        )}

        {children}

        {filters && filters.length > 0 && onFilterChange && (
          <FilterPanel
            filters={filters}
            values={filterValues}
            onChange={onFilterChange}
          />
        )}
      </div>

      {actions && (
        <div className="table-toolbar__actions">
          {actions}
        </div>
      )}
    </div>
  )
}

export default TableToolbar