# Smart Port – Shared Components

This folder contains reusable UI components shared across the Smart Port frontend project.

All components are reusable and controlled through props. They do not make API calls directly. Pages are responsible for fetching data and handling backend requests.

## 1. Common Components

### Button

Reusable button with different variants, sizes, and loading state.

```tsx
import { Button } from './common'

<Button variant="primary" onClick={handleSave}>
  Save
</Button>

<Button variant="danger" loading={isLoading}>
  Delete
</Button>
```

Props:
- `variant`: primary, secondary, danger, ghost.
- `size`: sm, md, lg.
- `loading`: displays a loading spinner.
- `disabled`: disables the button.

### Input

Reusable text input with label, error, and hint support.

```tsx
import { Input } from './common'

<Input
  label="Name"
  placeholder="Enter name"
  value={name}
  onChange={(event) => setName(event.target.value)}
  error={error}
/>
```

### Select

Reusable dropdown component.

```tsx
import { Select } from './common'

<Select
  label="Status"
  options={[
    { label: 'Active', value: 'active' },
    { label: 'Inactive', value: 'inactive' },
  ]}
  value={status}
  onChange={(event) => setStatus(event.target.value)}
/>
```

### Modal

Reusable modal dialog.

```tsx
import { Modal } from './common'

<Modal
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  title="Details"
>
  <p>Modal content</p>
</Modal>
```

## 2. Data Display Components

### DataTable

Generic reusable table for different project modules.

```tsx
import { DataTable } from './common'
import type { DataTableColumn, SortDirection } from './common'

type Vessel = {
  id: number
  name: string
  status: string
}

const columns: DataTableColumn<Vessel>[] = [
  { key: 'name', title: 'Vessel Name', sortable: true },
  { key: 'status', title: 'Status' },
]

const [sortKey, setSortKey] = useState<string>()
const [sortDirection, setSortDirection] = useState<SortDirection>('asc')

const handleSort = (key: string, direction: SortDirection) => {
  setSortKey(key)
  setSortDirection(direction)
}

<DataTable
  columns={columns}
  data={vessels}
  rowKey="id"
  currentPage={page}
  totalPages={totalPages}
  totalRecords={totalRecords}
  pageSize={pageSize}
  onPageChange={setPage}
  onPageSizeChange={setPageSize}
  sortKey={sortKey}
  sortDirection={sortDirection}
  onSortChange={handleSort}
/>
```

Important props:
- `columns`: table column configuration.
- `data`: records received from the page/backend.
- `rowKey`: unique key for each row.
- `loading`, `error`, `emptyMessage`: table states.
- `rowActions`: optional row actions such as View, Edit, and Delete.
- `onSortChange`: returns the selected column and sort direction.
- Pagination props: control the current page and page size.

A custom cell can be rendered using the column `render` function.

#### Row actions per row

Each action accepts two optional functions: `hidden` and `disabled`. Both receive the current row.

```tsx
import type { DataTableAction } from './common'

const rowActions: DataTableAction<Employee>[] = [
  {
    label: 'Activate',
    onClick: activateEmployee,
    hidden: (employee) => employee.status === 'active',
  },
  {
    label: 'Deactivate',
    variant: 'danger',
    onClick: deactivateEmployee,
    hidden: (employee) => employee.status !== 'active',
  },
]

<DataTable {...tableProps} rowActions={rowActions} />
```

### StatusBadge

Displays a reusable status indicator.

```tsx
import StatusBadge from './data-display/StatusBadge/StatusBadge'

<StatusBadge status="active" />
<StatusBadge status="pending" label="Under Review" />
```

Supported statuses: active, inactive, pending, warning.

### TablePagination

Pagination component used to navigate between table pages.

It receives the current page, total pages, total records, and page size. It returns page and page-size changes through callbacks.

`DataTable` already includes it. Use it directly only outside the table.

```tsx
import { TablePagination } from './common'

<TablePagination
  currentPage={page}
  totalPages={totalPages}
  totalRecords={totalRecords}
  pageSize={pageSize}
  onPageChange={setPage}
  onPageSizeChange={(size) => {
    setPageSize(size)
    setPage(1)
  }}
  pageSizeOptions={[10, 20, 50]}
/>
```

## 3. Table Toolbar Components

### SearchBar

```tsx
<SearchBar
  value={search}
  onChange={setSearch}
  placeholder="Search vessels..."
/>
```

Receives the search value and returns changes through `onChange`.

### FilterPanel

```tsx
<FilterPanel
  filters={[
    {
      name: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Pending', value: 'pending' },
      ],
    },
  ]}
  values={filterValues}
  onChange={setFilterValues}
/>
```

Supported filter types: select, date, text.

### TableToolbar

Combines the title, search bar, filters, and optional actions in one reusable toolbar.

```tsx
import { Button, TableToolbar } from './common'

<TableToolbar
  title="Vessels"
  searchValue={search}
  onSearchChange={(value) => {
    setSearch(value)
    setPage(1)
  }}
  searchPlaceholder="Search vessels..."
  filters={vesselFilters}
  filterValues={filterValues}
  onFilterChange={(values) => {
    setFilterValues(values)
    setPage(1)
  }}
  actions={<Button onClick={openAddModal}>Add Vessel</Button>}
/>
```

Reset the page to 1 when search, filters, or page size change.

## 4. General Usage Rules

- Shared components must not contain API calls.
- Each page is responsible for fetching and managing its own data.
- Components receive data and callbacks through props.
- Each module can provide its own columns, filters, and row actions.
- DataTable handles the shared table presentation and interactions.
- Keep shared styles consistent across all project modules.

## 5. Component Exports

All shared components and their types are exported from the `common` index:

```tsx
import {
  Button, Input, Select, Modal,
  DataTable, TablePagination, StatusBadge,
  SearchBar, FilterPanel, TableToolbar,
} from './common'
```

The paths in these examples are relative to `src/components`. Adjust them to your file's location.
