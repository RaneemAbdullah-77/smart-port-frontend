
import './FilterPanel.css'

export type FilterOption = {
  label: string
  value: string
}

export type FilterConfig = {
  name: string
  label: string
  type: 'select' | 'date' | 'text'
  options?: FilterOption[]
  placeholder?: string
}

type FilterPanelProps = {
  filters: FilterConfig[]
  values: Record<string, string>
  onChange: (values: Record<string, string>) => void
  title?: string
}

function FilterPanel({
  filters,
  values,
  onChange,
  title = 'الفلاتر',
}: FilterPanelProps) {
  const updateFilter = (name: string, value: string) => {
    onChange({ ...values, [name]: value })
  }

  const clearFilters = () => {
    onChange({})
  }

  return (
    <section className="filter-panel">
      <div className="filter-panel__header">
        <h3>{title}</h3>

        <button type="button" onClick={clearFilters}>
          مسح الفلاتر
        </button>
      </div>

      <div className="filter-panel__content">
        {filters.map((filter) => (
          <div className="filter-panel__field" key={filter.name}>
            <label htmlFor={`filter-${filter.name}`}>
              {filter.label}
            </label>

            {filter.type === 'select' ? (
              <select
                id={`filter-${filter.name}`}
                value={values[filter.name] || ''}
                onChange={(event) =>
                  updateFilter(filter.name, event.target.value)
                }
              >
                <option value="">
                  {filter.placeholder || 'الكل'}
                </option>

                {filter.options?.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={`filter-${filter.name}`}
                type={filter.type}
                value={values[filter.name] || ''}
                placeholder={filter.placeholder}
                onChange={(event) =>
                  updateFilter(filter.name, event.target.value)
                }
              />
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

export default FilterPanel