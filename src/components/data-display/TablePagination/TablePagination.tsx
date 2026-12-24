import './TablePagination.css'

type TablePaginationProps = {
  currentPage: number
  totalPages: number
  totalRecords: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  pageSizeOptions?: number[]
}

function TablePagination({
  currentPage,
  totalPages,
  totalRecords,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [5, 10, 20, 50],
}: TablePaginationProps) {
  const startRecord =
    totalRecords === 0 ? 0 : (currentPage - 1) * pageSize + 1

  const endRecord = Math.min(currentPage * pageSize, totalRecords)

  return (
    <div className="table-pagination">
      <span className="table-pagination__info">
        عرض <bdi>{startRecord}-{endRecord}</bdi> من {totalRecords}
      </span>

      <div className="table-pagination__controls">
        <label>
          عدد الصفوف:
          <select
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
          >
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          السابق
        </button>

        <span>
          صفحة {currentPage} من {Math.max(totalPages, 1)}
        </span>

        <button
          type="button"
          disabled={currentPage >= totalPages || totalPages === 0}
          onClick={() => onPageChange(currentPage + 1)}
        >
          التالي
        </button>
      </div>
    </div>
  )
}

export default TablePagination