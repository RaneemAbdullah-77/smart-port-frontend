
import './SearchBar.css'

type SearchBarProps = {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

function SearchBar({
  value,
  onChange,
  placeholder = 'بحث...',
}: SearchBarProps) {
  return (
    <div className="app-search">
      <span className="app-search__icon">⌕</span>

      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label="بحث"
      />

      {value && (
        <button
          type="button"
          className="app-search__clear"
          onClick={() => onChange('')}
          aria-label="مسح البحث"
        >
          ×
        </button>
      )}
    </div>
  )
}

export default SearchBar