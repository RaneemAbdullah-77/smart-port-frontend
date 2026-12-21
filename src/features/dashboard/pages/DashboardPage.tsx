
import { useMemo, useState } from 'react'

import {
  DataTable,
  StatusBadge,
  TableToolbar,
} from '../../../components/common'

import type { DataTableColumn } from '../../../components/common'

import './DashboardPage.css'

type Vessel = {
  id: number
  name: string
  type: string
  arrival: string
  berth: string
  status: 'active' | 'inactive' | 'pending' | 'warning'
}

const mockVessels: Vessel[] = [
  {
    id: 1,
    name: 'سفينة الإسكندرية',
    type: 'حاويات',
    arrival: '2026-12-21',
    berth: 'رصيف 1',
    status: 'active',
  },
  {
    id: 2,
    name: 'النيل إكسبريس',
    type: 'بضائع عامة',
    arrival: '2026-12-21',
    berth: 'رصيف 2',
    status: 'pending',
  },
  {
    id: 3,
    name: 'البحر الأحمر',
    type: 'حاويات',
    arrival: '2026-12-20',
    berth: 'رصيف 3',
    status: 'warning',
  },
  {
    id: 4,
    name: 'المتوسط',
    type: 'ناقل بضائع',
    arrival: '2026-12-20',
    berth: 'رصيف 4',
    status: 'active',
  },
  {
    id: 5,
    name: 'السلام',
    type: 'حاويات',
    arrival: '2026-12-19',
    berth: 'رصيف 1',
    status: 'inactive',
  },
  {
    id: 6,
    name: 'الأمل',
    type: 'بضائع عامة',
    arrival: '2026-12-19',
    berth: 'رصيف 2',
    status: 'active',
  },
  {
    id: 7,
    name: 'الفجر',
    type: 'حاويات',
    arrival: '2026-12-18',
    berth: 'رصيف 3',
    status: 'pending',
  },
  {
    id: 8,
    name: 'الشرق',
    type: 'ناقل بضائع',
    arrival: '2026-12-18',
    berth: 'رصيف 4',
    status: 'active',
  },
]

const columns: DataTableColumn<Vessel>[] = [
  {
    key: 'name',
    title: 'اسم السفينة',
  },
  {
    key: 'type',
    title: 'نوع السفينة',
  },
  {
    key: 'arrival',
    title: 'تاريخ الوصول',
  },
  {
    key: 'berth',
    title: 'الرصيف',
  },
  {
    key: 'status',
    title: 'الحالة',
    render: (vessel) => {
      const statusLabels = {
        active: 'نشطة',
        inactive: 'غير نشطة',
        pending: 'قيد الانتظار',
        warning: 'تحتاج مراجعة',
      }

      return (
        <StatusBadge
          status={vessel.status}
          label={statusLabels[vessel.status]}
        />
      )
    },
  },
]

const stats = [
  {
    title: 'إجمالي السفن',
    value: '24',
    description: 'السفن المسجلة بالميناء',
    icon: '🚢',
  },
  {
    title: 'الحاويات',
    value: '1,280',
    description: 'إجمالي الحاويات',
    icon: '📦',
  },
  {
    title: 'الأرصفة',
    value: '12',
    description: 'إجمالي الأرصفة',
    icon: '⚓',
  },
  {
    title: 'الشاحنات',
    value: '86',
    description: 'الشاحنات داخل الميناء',
    icon: '🚚',
  },
]

export default function DashboardPage() {
  const [searchValue, setSearchValue] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(5)

  const filteredVessels = useMemo(() => {
    const search = searchValue.trim().toLowerCase()

    if (!search) {
      return mockVessels
    }

    return mockVessels.filter((vessel) =>
      [
        vessel.name,
        vessel.type,
        vessel.berth,
        vessel.arrival,
      ].some((value) => value.toLowerCase().includes(search)),
    )
  }, [searchValue])

  const totalPages = Math.ceil(filteredVessels.length / pageSize)

  const paginatedVessels = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize

    return filteredVessels.slice(startIndex, startIndex + pageSize)
  }, [filteredVessels, currentPage, pageSize])

  const handleSearchChange = (value: string) => {
    setSearchValue(value)
    setCurrentPage(1)
  }

  const handlePageSizeChange = (size: number) => {
    setPageSize(size)
    setCurrentPage(1)
  }

  return (
    <section className="dashboard-page" dir="rtl">
      <div className="dashboard-page__header">
        <div>
          <h1>لوحة التحكم الرئيسية</h1>
          <p>نظرة عامة على عمليات الميناء</p>
        </div>

        <span className="dashboard-page__date">
          Smart Port Dashboard
        </span>
      </div>

      <div className="dashboard-stats">
        {stats.map((stat) => (
          <article className="dashboard-stat-card" key={stat.title}>
            <div className="dashboard-stat-card__top">
              <span className="dashboard-stat-card__icon">
                {stat.icon}
              </span>

              <span className="dashboard-stat-card__title">
                {stat.title}
              </span>
            </div>

            <strong className="dashboard-stat-card__value">
              {stat.value}
            </strong>

            <span className="dashboard-stat-card__description">
              {stat.description}
            </span>
          </article>
        ))}
      </div>

      <section className="dashboard-vessels">
        <div className="dashboard-vessels__header">
          <div>
            <h2>السفن</h2>
            <p>عرض ومتابعة السفن المسجلة بالميناء</p>
          </div>
        </div>

        <TableToolbar
          title="قائمة السفن"
          searchValue={searchValue}
          onSearchChange={handleSearchChange}
          searchPlaceholder="ابحث عن سفينة..."
        />

        <DataTable<Vessel>
          columns={columns}
          data={paginatedVessels}
          rowKey="id"
          emptyMessage="لا توجد سفن مطابقة لعملية البحث"
          currentPage={currentPage}
          totalPages={totalPages}
          totalRecords={filteredVessels.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={handlePageSizeChange}
        />
      </section>
    </section>
  )
}
