
import type { SelectHTMLAttributes } from 'react'
import './Select.css'

export type SelectOption = {
  label: string
  value: string
  disabled?: boolean
}

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string
  error?: string
  hint?: string
  options: SelectOption[]
  placeholder?: string
}

function Select({
  label,
  error,
  hint,
  options,
  placeholder = 'اختر',
  id,
  className = '',
  ...props
}: SelectProps) {
  const selectId = id || `app-select-${props.name || 'field'}`

  return (
    <div className="app-select-field">
      {label && (
        <label className="app-select-label" htmlFor={selectId}>
          {label}
        </label>
      )}

      <select
        {...props}
        id={selectId}
        className={`app-select ${error ? 'app-select--error' : ''} ${className}`}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error ? `${selectId}-error` : hint ? `${selectId}-hint` : undefined
        }
      >
        <option value="" disabled>
          {placeholder}
        </option>

        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
            disabled={option.disabled}
          >
            {option.label}
          </option>
        ))}
      </select>

      {error && (
        <span id={`${selectId}-error`} className="app-select-error">
          {error}
        </span>
      )}

      {!error && hint && (
        <span id={`${selectId}-hint`} className="app-select-hint">
          {hint}
        </span>
      )}
    </div>
  )
}

export default Select
