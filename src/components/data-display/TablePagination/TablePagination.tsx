import { useId } from 'react'
import './TablePagination.css'

type TablePaginationProps = {
  currentPage: number
  totalPages: number
  totalRecords: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  pageSizeOptions?: number[]
  itemLabel?: string
}

type PageToken = number | 'ellipsis-start' | 'ellipsis-end'

function buildPageTokens(currentPage: number, safeTotalPages: number): PageToken[] {
  if (safeTotalPages <= 5) {
    return Array.from({ length: safeTotalPages }, (_, index) => index + 1)
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 'ellipsis-end', safeTotalPages]
  }

  if (currentPage >= safeTotalPages - 2) {
    return [1, 'ellipsis-start', safeTotalPages - 2, safeTotalPages - 1, safeTotalPages]
  }

  return [
    1,
    'ellipsis-start',
    currentPage - 1,
    currentPage,
    currentPage + 1,
    'ellipsis-end',
    safeTotalPages,
  ]
}

function TablePagination({
  currentPage,
  totalPages,
  totalRecords,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [5, 10, 20, 50],
  itemLabel,
}: TablePaginationProps) {
  const selectId = useId()
  const safeTotalPages = Math.max(totalPages, 1)
  const clampedCurrentPage = Math.min(Math.max(currentPage, 1), safeTotalPages)

  const startRecord =
    totalRecords === 0 ? 0 : (clampedCurrentPage - 1) * pageSize + 1
  const endRecord = Math.min(clampedCurrentPage * pageSize, totalRecords)

  const pageTokens = buildPageTokens(clampedCurrentPage, safeTotalPages)
  const isFirstPage = clampedCurrentPage <= 1 || totalRecords === 0
  const isLastPage = clampedCurrentPage >= totalPages || totalPages === 0

  const normalizedOptions = pageSizeOptions.includes(pageSize)
    ? pageSizeOptions
    : [...pageSizeOptions, pageSize].sort((a, b) => a - b)

  return (
    <div className="table-pagination" dir="rtl">
      <div className="table-pagination__size">
        <label className="table-pagination__size-label" htmlFor={selectId}>
          صفوف كل صفحة
        </label>
        <div className="table-pagination__select-wrap">
          <select
            id={selectId}
            className="table-pagination__select"
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
          >
            {normalizedOptions.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
          <span className="table-pagination__select-chevron" aria-hidden="true">
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </span>
        </div>
      </div>

      <nav className="table-pagination__nav" aria-label="التنقل بين الصفحات">
        <button
          type="button"
          className="table-pagination__nav-btn"
          disabled={isFirstPage}
          onClick={() => onPageChange(clampedCurrentPage - 1)}
        >
          السابق
        </button>

        <div className="table-pagination__pages">
          {pageTokens.map((token) =>
            typeof token === 'number' ? (
              <button
                key={token}
                type="button"
                className={
                  token === clampedCurrentPage
                    ? 'table-pagination__page table-pagination__page--active'
                    : 'table-pagination__page'
                }
                aria-current={token === clampedCurrentPage ? 'page' : undefined}
                aria-label={`صفحة ${token}`}
                onClick={() => {
                  if (token !== clampedCurrentPage) {
                    onPageChange(token)
                  }
                }}
              >
                {token}
              </button>
            ) : (
              <span
                key={token}
                className="table-pagination__ellipsis"
                aria-hidden="true"
              >
                ...
              </span>
            ),
          )}
        </div>

        <button
          type="button"
          className="table-pagination__nav-btn"
          disabled={isLastPage}
          onClick={() => onPageChange(clampedCurrentPage + 1)}
        >
          التالي
        </button>
      </nav>

      <div className="table-pagination__info" aria-live="polite">
        {totalRecords === 0 ? (
          <span>لا توجد سجلات</span>
        ) : (
          <span>
            عرض{' '}
            <strong className="table-pagination__num">
              <bdi>
                {startRecord}-{endRecord}
              </bdi>
            </strong>{' '}
            من أصل{' '}
            <strong className="table-pagination__num">{totalRecords}</strong>
            {itemLabel ? ` ${itemLabel}` : ''}
          </span>
        )}
      </div>
    </div>
  )
}

export default TablePagination
