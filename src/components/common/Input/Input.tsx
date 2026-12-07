
import type { InputHTMLAttributes } from 'react'
import './Input.css'

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string
  error?: string
  hint?: string
}

function Input({
  label,
  error,
  hint,
  id,
  className = '',
  ...props
}: InputProps) {
  const inputId = id || `app-input-${props.name || 'field'}`

  return (
    <div className="app-input-field">
      {label && (
        <label className="app-input-label" htmlFor={inputId}>
          {label}
        </label>
      )}

      <input
        {...props}
        id={inputId}
        className={`app-input ${error ? 'app-input--error' : ''} ${className}`}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined
        }
      />

      {error && (
        <span id={`${inputId}-error`} className="app-input-error">
          {error}
        </span>
      )}

      {!error && hint && (
        <span id={`${inputId}-hint`} className="app-input-hint">
          {hint}
        </span>
      )}
    </div>
  )
}

export default Input
