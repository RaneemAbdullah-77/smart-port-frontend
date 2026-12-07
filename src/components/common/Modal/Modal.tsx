
import type { ReactNode } from 'react'
import { useEffect } from 'react'
import './Modal.css'

type ModalProps = {
  isOpen: boolean
  onClose: () => void
  title?: string
  children: ReactNode
  size?: 'sm' | 'md' | 'lg'
}

function Modal({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
}: ModalProps) {
  useEffect(() => {
    if (!isOpen) return

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', handleEscape)
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = ''
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div className="app-modal-overlay" onMouseDown={onClose}>
      <div
        className={`app-modal app-modal--${size}`}
        role="dialog"
        aria-modal="true"
        aria-label={title || 'نافذة'}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="app-modal-header">
          {title && <h2 className="app-modal-title">{title}</h2>}
          <button
            type="button"
            className="app-modal-close"
            onClick={onClose}
            aria-label="إغلاق"
          >
            ×
          </button>
        </div>

        <div className="app-modal-body">{children}</div>
      </div>
    </div>
  )
}

export default Modal
