import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Button,
  DataTable,
  StatusBadge,
  TableToolbar,
} from '../../components/common';
import type {
  DataTableColumn,
  SortDirection,
  StatusType,
} from '../../components/common';
import {
  buildFilterConfigs,
  exportDynamicRowsToCsv,
  exportDynamicRowsToPdf,
  getVisibleColumns,
  resolveOptionLabel,
} from './api';
import type {
  ColumnMeta,
  DynamicRow,
  ListQuery,
  ListResult,
} from './types';
import './DynamicDataTable.css';

const ACTIONS_COLUMN_KEY = '__dynamic_table_actions__';
const MAX_VISIBLE_CHIPS = 2;

const ISO_DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATE_TIME_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;

const STATUS_BADGE_TONES: Record<string, StatusType> = {
  ACTIVE: 'active',
  AVAILABLE: 'active',
  DELIVERED: 'active',
  SENT: 'active',
  COMPLETED: 'active',
  APPROVED: 'active',
  CONFIRMED: 'active',
  OPEN: 'active',
  PENDING: 'pending',
  DRAFT: 'pending',
  IN_PROGRESS: 'pending',
  QUEUED: 'pending',
  SCHEDULED: 'pending',
  NEW: 'pending',
  UNDER_MAINTENANCE: 'warning',
  OCCUPIED: 'warning',
  ON_LEAVE: 'warning',
  ABSENT: 'warning',
  WARNING: 'warning',
  DELAYED: 'warning',
  PARTIAL: 'warning',
  INACTIVE: 'inactive',
  DISABLED: 'inactive',
  CANCELLED: 'inactive',
  CANCELED: 'inactive',
  REJECTED: 'inactive',
  FAILED: 'inactive',
  CLOSED: 'inactive',
  ARCHIVED: 'inactive',
};

export interface DynamicDataTableActionsColumn<T extends object = DynamicRow> {
  title?: string;
  render: (row: T) => ReactNode;
}

export interface DynamicDataTableProps<T extends object = DynamicRow> {
  data: ListResult<T> | null;
  rowKey: keyof T & string;
  query: ListQuery;
  onQueryChange: (updater: (prev: ListQuery) => ListQuery) => void;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  searchPlaceholder?: string;
  emptyMessage?: string;
  emptyColumnsMessage?: string;
  primaryAction?: ReactNode;
  exportFilename?: string;
  reportTitle?: string;
  reportSubtitle?: string;
  renderCell?: (
    row: T,
    column: ColumnMeta,
    resolvedLabel: string | null,
  ) => ReactNode | undefined;
  actionsColumn?: DynamicDataTableActionsColumn<T>;
  className?: string;
}

function extractChipLabel(item: unknown): string {
  if (item === null || item === undefined) {
    return '';
  }

  if (
    typeof item === 'string' ||
    typeof item === 'number' ||
    typeof item === 'boolean'
  ) {
    return String(item);
  }

  if (typeof item === 'object' && !Array.isArray(item)) {
    const record = item as Record<string, unknown>;
    const candidateKeys = [
      'label',
      'name',
      'partyName',
      'beneficiaryName',
      'fullName',
      'title',
      'code',
      'partyId',
      'id',
    ];

    for (const key of candidateKeys) {
      const value = record[key];
      if (typeof value === 'string' && value.trim().length > 0) {
        return value.trim();
      }
      if (typeof value === 'number' && Number.isFinite(value)) {
        return String(value);
      }
    }

    try {
      return JSON.stringify(item);
    } catch {
      return '';
    }
  }

  return String(item);
}

function formatDisplayDate(rawValue: string): string | null {
  const dateOnlyMatch = ISO_DATE_ONLY_PATTERN.exec(rawValue);
  if (dateOnlyMatch) {
    return `${dateOnlyMatch[1]}/${dateOnlyMatch[2]}/${dateOnlyMatch[3]}`;
  }

  if (!ISO_DATE_TIME_PATTERN.test(rawValue)) {
    return null;
  }

  const parsed = new Date(rawValue);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  const pad = (value: number): string => String(value).padStart(2, '0');
  const year = parsed.getFullYear();
  const month = pad(parsed.getMonth() + 1);
  const day = pad(parsed.getDate());
  const hours = pad(parsed.getHours());
  const minutes = pad(parsed.getMinutes());

  return `${year}/${month}/${day} ${hours}:${minutes}`;
}

function renderDefaultCell(
  rawValue: unknown,
  column: ColumnMeta,
  resolvedLabel: string | null,
): ReactNode {
  if (rawValue === null || rawValue === undefined || rawValue === '') {
    return <span className="dynamic-table__empty-cell">—</span>;
  }

  if (typeof rawValue === 'boolean') {
    return (
      <StatusBadge
        status={rawValue ? 'active' : 'inactive'}
        label={rawValue ? 'نعم' : 'لا'}
      />
    );
  }

  if (Array.isArray(rawValue)) {
    const labels = rawValue
      .map((item) => extractChipLabel(item))
      .filter((label) => label.length > 0);

    if (labels.length === 0) {
      return <span className="dynamic-table__empty-cell">—</span>;
    }

    const visibleLabels = labels.slice(0, MAX_VISIBLE_CHIPS);
    const overflowCount = labels.length - visibleLabels.length;

    return (
      <div className="dynamic-table__chips" title={labels.join('، ')}>
        {visibleLabels.map((label, index) => (
          <span
            key={`${column.secondary_code}-${index}-${label}`}
            className="dynamic-table__chip"
          >
            {label}
          </span>
        ))}
        {overflowCount > 0 && (
          <span className="dynamic-table__chip dynamic-table__chip--more">
            +{overflowCount}
          </span>
        )}
      </div>
    );
  }

  if (
    typeof rawValue === 'string' &&
    /status$/i.test(column.secondary_code)
  ) {
    const tone = STATUS_BADGE_TONES[rawValue.trim().toUpperCase()];
    if (tone) {
      return <StatusBadge status={tone} label={resolvedLabel ?? rawValue} />;
    }
  }

  if (resolvedLabel !== null) {
    return resolvedLabel;
  }

  if (typeof rawValue === 'string') {
    const formattedDate = formatDisplayDate(rawValue.trim());
    if (formattedDate !== null) {
      return (
        <span className="dynamic-table__date" dir="ltr" title={rawValue}>
          {formattedDate}
        </span>
      );
    }
    return rawValue;
  }

  if (typeof rawValue === 'object') {
    const readable = extractChipLabel(rawValue);
    return readable || <span className="dynamic-table__empty-cell">—</span>;
  }

  return String(rawValue);
}

export function DynamicDataTable<T extends object = DynamicRow>({
  data,
  rowKey,
  query,
  onQueryChange,
  loading = false,
  error = null,
  onRetry,
  searchPlaceholder = 'بحث...',
  emptyMessage = 'لا توجد بيانات لعرضها حالياً.',
  emptyColumnsMessage = 'لا توجد أعمدة مهيأة للعرض حالياً.',
  primaryAction,
  exportFilename,
  reportTitle,
  reportSubtitle,
  renderCell,
  actionsColumn,
  className = '',
}: DynamicDataTableProps<T>) {
  const [showFilters, setShowFilters] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!exportMenuOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (
        exportMenuRef.current &&
        event.target instanceof Node &&
        !exportMenuRef.current.contains(event.target)
      ) {
        setExportMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setExportMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [exportMenuOpen]);

  const filtersMeta = useMemo(() => data?.filters ?? [], [data?.filters]);
  const visibleColumns = useMemo(
    () => getVisibleColumns(data?.meta_data ?? []),
    [data?.meta_data],
  );
  const filterConfigs = useMemo(
    () => buildFilterConfigs(filtersMeta),
    [filtersMeta],
  );
  const hasFilters = filterConfigs.length > 0;

  const activeFilterCount = useMemo(() => {
    const allowedFields = new Set(filterConfigs.map((filter) => filter.name));
    return Object.entries(query.filters).filter(([field, value]) => {
      if (allowedFields.size > 0 && !allowedFields.has(field)) {
        return false;
      }
      return typeof value === 'string' && value.trim().length > 0;
    }).length;
  }, [filterConfigs, query.filters]);

  const handleSearchChange = useCallback(
    (value: string) => {
      onQueryChange((prev) => ({
        ...prev,
        page: 0,
        search: value,
      }));
    },
    [onQueryChange],
  );

  const handleFilterChange = useCallback(
    (nextValues: Record<string, string>) => {
      onQueryChange((prev) => {
        const cleaned: Record<string, string> = {};
        for (const [key, value] of Object.entries(nextValues)) {
          if (value !== '') {
            cleaned[key] = value;
          }
        }
        return {
          ...prev,
          page: 0,
          filters: cleaned,
        };
      });
    },
    [onQueryChange],
  );

  const handleSortChange = useCallback(
    (key: string, direction: SortDirection) => {
      onQueryChange((prev) => ({
        ...prev,
        page: 0,
        sortBy: key,
        direction,
      }));
    },
    [onQueryChange],
  );

  const handlePageChange = useCallback(
    (nextOneBasedPage: number) => {
      onQueryChange((prev) => ({
        ...prev,
        page: Math.max(0, nextOneBasedPage - 1),
      }));
    },
    [onQueryChange],
  );

  const handlePageSizeChange = useCallback(
    (nextSize: number) => {
      onQueryChange((prev) => ({
        ...prev,
        page: 0,
        size: nextSize,
      }));
    },
    [onQueryChange],
  );

  const handleExportCsv = useCallback(() => {
    if (!exportFilename || !data || visibleColumns.length === 0) {
      return;
    }

    setExportMenuOpen(false);
    exportDynamicRowsToCsv(
      data.meta_data,
      data.items,
      data.filters,
      exportFilename,
    );
  }, [data, exportFilename, visibleColumns.length]);

  const handleExportPdf = useCallback(() => {
    if (!data || visibleColumns.length === 0 || data.items.length === 0) {
      return;
    }

    setExportMenuOpen(false);

    const activeFiltersList: { label: string; value: string }[] = [];
    for (const [field, rawValue] of Object.entries(query.filters)) {
      const trimmed = typeof rawValue === 'string' ? rawValue.trim() : '';
      if (!trimmed) {
        continue;
      }

      const matchedFilter = filtersMeta.find((item) => item.field === field);
      const filterLabel = matchedFilter?.label ?? field;
      const resolvedValue =
        resolveOptionLabel(field, trimmed, filtersMeta) ?? trimmed;
      activeFiltersList.push({ label: filterLabel, value: resolvedValue });
    }

    const fallbackTitle = (exportFilename ?? 'تقرير البيانات')
      .replace(/\.csv$/i, '')
      .replace(/\.pdf$/i, '')
      .replace(/[-_]+/g, ' ');

    exportDynamicRowsToPdf(visibleColumns, data.items, data.filters, {
      title: reportTitle?.trim() || fallbackTitle,
      subtitle: reportSubtitle,
      filename: exportFilename,
      search: query.search,
      activeFilters: activeFiltersList,
      totalRecords: data.paging.total_items,
    });
  }, [
    data,
    exportFilename,
    filtersMeta,
    query.filters,
    query.search,
    reportSubtitle,
    reportTitle,
    visibleColumns,
  ]);

  const tableColumns = useMemo<DataTableColumn<T>[]>(() => {
    const generatedColumns: DataTableColumn<T>[] = visibleColumns.map(
      (column) => ({
        key: column.secondary_code,
        title: column.name,
        sortable: column.sortable === true,
        render: (row: T) => {
          const rawValue = (row as Record<string, unknown>)[
            column.secondary_code
          ];
          const resolvedLabel = resolveOptionLabel(
            column.secondary_code,
            rawValue,
            filtersMeta,
          );

          if (renderCell) {
            const customCell = renderCell(row, column, resolvedLabel);
            if (customCell !== undefined) {
              return customCell;
            }
          }

          return renderDefaultCell(rawValue, column, resolvedLabel);
        },
      }),
    );

    if (actionsColumn && generatedColumns.length > 0) {
      generatedColumns.push({
        key: ACTIONS_COLUMN_KEY,
        title: actionsColumn.title ?? 'الإجراءات',
        sortable: false,
        render: (row: T) => (
          <div className="dynamic-table__actions-cell">
            {actionsColumn.render(row)}
          </div>
        ),
      });
    }

    return generatedColumns;
  }, [actionsColumn, filtersMeta, renderCell, visibleColumns]);

  const currentPage =
    (loading ? query.page : (data?.paging.page ?? query.page)) + 1;
  const totalPages = data?.paging.total_pages ?? 0;
  const totalRecords = data?.paging.total_items ?? 0;
  const pageSize = loading ? query.size : (data?.paging.size ?? query.size);
  const rows = data?.items ?? [];

  const isEmptyColumnsState =
    data !== null && !loading && !error && visibleColumns.length === 0;
  const isInitialLoading = loading && visibleColumns.length === 0;
  const shouldRenderTable =
    visibleColumns.length > 0 && (!error || rows.length > 0);

  const rootClassName = ['dynamic-table', className].filter(Boolean).join(' ');

  return (
    <div className={rootClassName} dir="rtl">
      <TableToolbar
        searchValue={query.search}
        onSearchChange={handleSearchChange}
        searchPlaceholder={searchPlaceholder}
        filters={hasFilters && showFilters ? filterConfigs : undefined}
        filterValues={query.filters}
        onFilterChange={hasFilters ? handleFilterChange : undefined}
        actions={primaryAction}
      >
        {hasFilters && (
          <button
            type="button"
            className={`dynamic-table__toolbar-btn ${
              showFilters || activeFilterCount > 0
                ? 'dynamic-table__toolbar-btn--active'
                : ''
            }`}
            aria-expanded={showFilters}
            onClick={() => setShowFilters((prev) => !prev)}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
            <span>فلترة</span>
            {activeFilterCount > 0 && (
              <span className="dynamic-table__toolbar-btn-badge">
                {activeFilterCount}
              </span>
            )}
          </button>
        )}

        {exportFilename && (
          <div className="dynamic-table__export-menu" ref={exportMenuRef}>
            <button
              type="button"
              className={`dynamic-table__toolbar-btn ${
                exportMenuOpen ? 'dynamic-table__toolbar-btn--active' : ''
              }`}
              aria-haspopup="menu"
              aria-expanded={exportMenuOpen}
              onClick={() => setExportMenuOpen((prev) => !prev)}
              disabled={loading || visibleColumns.length === 0 || rows.length === 0}
            >
              <span
                className="dynamic-table__toolbar-btn-export-icon"
                aria-hidden="true"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <path d="M12 18v-6" />
                  <path d="m9 15 3 3 3-3" />
                </svg>
              </span>
              <span>تصدير البيانات</span>
              <span
                className={`dynamic-table__export-chevron ${
                  exportMenuOpen ? 'dynamic-table__export-chevron--open' : ''
                }`}
                aria-hidden="true"
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </span>
            </button>

            {exportMenuOpen && (
              <div
                className="dynamic-table__export-dropdown"
                role="menu"
                aria-label="خيارات تصدير البيانات"
              >
                <button
                  type="button"
                  role="menuitem"
                  className="dynamic-table__export-option"
                  onClick={handleExportCsv}
                >
                  <span
                    className="dynamic-table__export-option-icon dynamic-table__export-option-icon--excel"
                    aria-hidden="true"
                  >
                    <svg
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                      <path d="M8 13h8" />
                      <path d="M8 17h8" />
                      <path d="M10 9h2" />
                    </svg>
                  </span>
                  <span className="dynamic-table__export-option-text">
                    <span className="dynamic-table__export-option-title">
                      تصدير Excel (CSV)
                    </span>
                    <span className="dynamic-table__export-option-hint">
                      جدول بيانات للتحليل
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="dynamic-table__export-option"
                  onClick={handleExportPdf}
                >
                  <span
                    className="dynamic-table__export-option-icon dynamic-table__export-option-icon--pdf"
                    aria-hidden="true"
                  >
                    <svg
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                      <path d="M9 15h6" />
                      <path d="M9 11h6" />
                      <path d="M9 19h4" />
                    </svg>
                  </span>
                  <span className="dynamic-table__export-option-text">
                    <span className="dynamic-table__export-option-title">
                      تصدير PDF رسمي (للطباعة)
                    </span>
                    <span className="dynamic-table__export-option-hint">
                      تقرير رسمي جاهز للطباعة A4
                    </span>
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
      </TableToolbar>

      {error && (
        <div className="dynamic-table__error-banner" role="alert">
          <div className="dynamic-table__error-banner-text">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{error}</span>
          </div>
          {onRetry && (
            <Button variant="secondary" size="sm" onClick={onRetry}>
              إعادة المحاولة
            </Button>
          )}
        </div>
      )}

      {isInitialLoading && (
        <div
          className="dynamic-table__state-card"
          role="status"
          aria-live="polite"
        >
          <span className="dynamic-table__spinner" aria-hidden="true" />
          <p>جارٍ تحميل البيانات...</p>
        </div>
      )}

      {isEmptyColumnsState && (
        <div className="dynamic-table__state-card" role="status">
          <span className="dynamic-table__state-icon" aria-hidden="true">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <path d="M3 9h18" />
              <path d="M9 21V9" />
            </svg>
          </span>
          <p>{emptyColumnsMessage}</p>
        </div>
      )}

      {shouldRenderTable && (
        <div className="dynamic-table__stage">
          <DataTable<T>
            columns={tableColumns}
            data={rows}
            rowKey={rowKey}
            loading={loading}
            emptyMessage={emptyMessage}
            sortKey={query.sortBy}
            sortDirection={query.direction}
            onSortChange={handleSortChange}
            currentPage={currentPage}
            totalPages={totalPages}
            totalRecords={totalRecords}
            pageSize={pageSize}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        </div>
      )}
    </div>
  );
}

export default DynamicDataTable;
