import { useMemo, useState } from 'react'
import {
  Button,
  DataTable,
  Input,
  Modal,
  Select,
  StatusBadge,
  TableToolbar,
} from '../../../components/common'
import type {
  DataTableColumn,
  FilterConfig,
  SortDirection,
  StatusType,
} from '../../../components/common'
import { useCollection } from '../useCollection'
import type { CollectionItem, CollectionMetaData } from '../types'
import './CollectionPage.css'

type CollectionPageProps = {
  title: string
  subtitle: string
  endpoint: string
  rowKey: string
  addLabel: string
}

type RowAction = 'view' | 'edit' | 'delete'

function formatCellValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '-'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

function statusFromValue(value: unknown): StatusType {
  const text = formatCellValue(value).toLowerCase()
  if (text.includes('pending') || text.includes('انتظار')) return 'pending'
  if (
    text.includes('inactive') ||
    text.includes('غير نشط') ||
    text.includes('blocked')
  ) {
    return 'inactive'
  }
  if (
    text.includes('maintenance') ||
    text.includes('warning') ||
    text.includes('occupied') ||
    text.includes('مشغول') ||
    text.includes('صيانة')
  ) {
    return 'warning'
  }
  return 'active'
}

export default function CollectionPage({
  title,
  subtitle,
  endpoint,
  rowKey,
  addLabel,
}: CollectionPageProps) {
  const [searchValue, setSearchValue] = useState('')
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(10)
  const [sortKey, setSortKey] = useState<string>()
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [filterValues, setFilterValues] = useState<Record<string, string>>({})
  const [overlay, setOverlay] = useState<RowAction | 'add' | null>(null)
  const [selectedRow, setSelectedRow] = useState<CollectionItem | null>(null)

  const { result, loading, error } = useCollection(endpoint, {
    page,
    size: pageSize,
    sortBy: sortKey,
    direction: sortKey ? sortDirection : undefined,
    search: searchValue,
    filters: filterValues,
  })

  const publicMeta = useMemo(
    () =>
      (result?.meta_data ?? [])
        .filter((column) => column.is_public === 1)
        .sort((a, b) => a.order - b.order),
    [result?.meta_data],
  )

  const filterConfigs = useMemo<FilterConfig[]>(
    () =>
      (result?.filters ?? []).map((filter) => ({
        name: filter.field,
        label: filter.label,
        type: filter.options?.length ? 'select' : 'text',
        options: filter.options?.map((option) => ({
          label: option.label,
          value: option.value,
        })),
      })),
    [result?.filters],
  )

  const columns = useMemo<DataTableColumn<CollectionItem>[]>(
    () =>
      publicMeta.map((meta) => ({
        key: meta.secondary_code,
        title: meta.name,
        sortable: meta.sortable,
        render:
          /status|state|حالة/i.test(meta.secondary_code)
            ? (row) => (
                <StatusBadge
                  status={statusFromValue(row[meta.secondary_code])}
                  label={formatCellValue(row[meta.secondary_code])}
                />
              )
            : undefined,
      })),
    [publicMeta],
  )

  const handleSearchChange = (value: string) => {
    setSearchValue(value)
    setPage(0)
  }

  const handleFilterChange = (values: Record<string, string>) => {
    setFilterValues(
      Object.fromEntries(
        Object.entries(values).filter(([, value]) => value !== ''),
      ),
    )
    setPage(0)
  }

  const handleSortChange = (key: string, direction: SortDirection) => {
    setSortKey(key)
    setSortDirection(direction)
    setPage(0)
  }

  const openOverlay = (
    action: RowAction | 'add',
    row: CollectionItem | null = null,
  ) => {
    setSelectedRow(row)
    setOverlay(action)
  }

  const closeOverlay = () => {
    setOverlay(null)
    setSelectedRow(null)
  }

  const paging = result?.paging
  const totalPages = paging?.total_pages ?? 0
  const totalRecords = paging?.total_items ?? 0

  return (
    <section className="collection-page" dir="rtl">
      <div className="collection-page__header">
        <div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
      </div>

      <div className="collection-page__card">
        <div className="collection-page__actions">
          <Button variant="primary" onClick={() => openOverlay('add')}>
            + {addLabel}
          </Button>
        </div>

        <TableToolbar
          title={title}
          searchValue={searchValue}
          onSearchChange={handleSearchChange}
          searchPlaceholder={`ابحث في ${title}`}
          filters={filterConfigs}
          filterValues={filterValues}
          onFilterChange={handleFilterChange}
        />

        <DataTable<CollectionItem>
          columns={columns}
          data={result?.items ?? []}
          rowKey={rowKey as keyof CollectionItem}
          loading={loading}
          error={error ?? undefined}
          emptyMessage="لا توجد بيانات مطابقة"
          sortKey={sortKey}
          sortDirection={sortDirection}
          onSortChange={handleSortChange}
          rowActions={[
            {
              label: 'عرض',
              onClick: (row) => openOverlay('view', row),
            },
            {
              label: 'تعديل',
              onClick: (row) => openOverlay('edit', row),
            },
            {
              label: 'حذف',
              variant: 'danger',
              onClick: (row) => openOverlay('delete', row),
            },
          ]}
          currentPage={page + 1}
          totalPages={totalPages}
          totalRecords={totalRecords}
          pageSize={pageSize}
          onPageChange={(displayPage) => setPage(displayPage - 1)}
          onPageSizeChange={(size) => {
            setPageSize(size)
            setPage(0)
          }}
        />
      </div>

      {(overlay === 'view' || overlay === 'edit' || overlay === 'add') && (
        <Modal
          isOpen
          onClose={closeOverlay}
          title={
            overlay === 'view'
              ? 'تفاصيل السجل'
              : overlay === 'edit'
                ? 'تعديل السجل'
                : addLabel
          }
          size="lg"
        >
          {overlay === 'view' ? (
            <dl className="collection-page__details">
              {publicMeta.map((meta) => (
                <div className="collection-page__detail" key={meta.secondary_code}>
                  <dt>{meta.name}</dt>
                  <dd>{formatCellValue(selectedRow?.[meta.secondary_code])}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <form
              className="collection-page__form-grid"
              onSubmit={(event) => event.preventDefault()}
            >
              {publicMeta.map((meta: CollectionMetaData) => {
                const options = result?.filters
                  ?.find((filter) => filter.field === meta.secondary_code)
                  ?.options

                if (options?.length) {
                  return (
                    <Select
                      key={meta.secondary_code}
                      name={meta.secondary_code}
                      label={meta.name}
                      options={options.map((option) => ({
                        label: option.label,
                        value: option.value,
                      }))}
                      defaultValue={
                        overlay === 'edit'
                          ? formatCellValue(selectedRow?.[meta.secondary_code])
                          : ''
                      }
                    />
                  )
                }

                return (
                  <Input
                    key={meta.secondary_code}
                    name={meta.secondary_code}
                    label={meta.name}
                    defaultValue={
                      overlay === 'edit'
                        ? formatCellValue(selectedRow?.[meta.secondary_code])
                        : ''
                    }
                  />
                )
              })}

              <div className="collection-page__form-actions">
                <Button type="button" variant="secondary" onClick={closeOverlay}>
                  إلغاء
                </Button>
                <Button type="button" variant="primary" onClick={closeOverlay}>
                  حفظ
                </Button>
              </div>
            </form>
          )}
        </Modal>
      )}

      {overlay === 'delete' && (
        <Modal
          isOpen
          onClose={closeOverlay}
          title="تأكيد الحذف"
          size="sm"
        >
          <p>هل أنت متأكد من حذف هذا السجل؟ لا يمكن التراجع عن هذا الإجراء.</p>
          <div className="collection-page__delete-actions">
            <Button type="button" variant="secondary" onClick={closeOverlay}>
              إلغاء
            </Button>
            <Button type="button" variant="danger" onClick={closeOverlay}>
              حذف
            </Button>
          </div>
        </Modal>
      )}
    </section>
  )
}
