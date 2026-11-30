import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthButton } from '../components'
import AuthPageShell from './AuthPageShell'
import { waitBrief } from './authPageUtils'

const SESSION_KEYS = [
  'smart_port_auth_user',
  'smart_port_auth_tokens',
  'smart_port_auth_logout_at',
] as const

function clearStoredSessionKeys() {
  if (typeof window === 'undefined') {
    return
  }

  try {
    for (const key of SESSION_KEYS) {
      window.localStorage.removeItem(key)
      window.sessionStorage.removeItem(key)
    }
  } catch {
    // Ignore restricted browser storage access.
  }
}

function LogoutPage() {
  const navigate = useNavigate()
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true)
    try {
      await waitBrief(400)
      clearStoredSessionKeys()
      navigate('/login', {
        replace: true,
        state: { notice: 'تم تسجيل الخروج من النظام بنجاح' },
      })
    } finally {
      setIsLoggingOut(false)
    }
  }

  const handleCancel = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      navigate(-1)
      return
    }
    navigate('/login')
  }

  return (
    <AuthPageShell
      title="تسجيل الخروج"
      loading={isLoggingOut}
      loadingLabel="جاري إنهاء الجلسة بأمان..."
    >
      <div className="auth-page__form">
        <p className="auth-page__message-block">
          هل أنت متأكد من رغبتك في تسجيل
          <br />
          الخروج من النظام؟
        </p>

        <div className="auth-page__actions">
          <AuthButton
            type="button"
            variant="primary"
            loading={isLoggingOut}
            onClick={() => void handleConfirmLogout()}
          >
            نعم
          </AuthButton>
          <AuthButton
            type="button"
            variant="primary"
            disabled={isLoggingOut}
            onClick={handleCancel}
          >
            لا
          </AuthButton>
        </div>
      </div>
    </AuthPageShell>
  )
}

export default LogoutPage
