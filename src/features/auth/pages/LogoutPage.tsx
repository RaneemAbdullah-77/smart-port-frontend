
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthAlert, AuthButton } from '../components'
import AuthPageShell from './AuthPageShell'
import { useLogout } from '../hooks/useLogout'

function LogoutPage() {
  const navigate = useNavigate()

  const {
    logout,
    isLoading,
    error,
    message,
  } = useLogout()

  const [localError, setLocalError] = useState('')

  const handleConfirmLogout = async () => {
    setLocalError('')

    const response = await logout()

    // The hook returns undefined if the API request fails.
    // The AuthContext still clears the local session.
    if (error) {
      setLocalError(error.message)
      return
    }

    if (!response && !message) {
      setLocalError('تم إنهاء الجلسة محليًا، لكن لم نتأكد من استجابة الخادم.')
      navigate('/login', { replace: true })
      return
    }

    navigate('/login', {
      replace: true,
      state: {
        notice: 'تم تسجيل الخروج من النظام بنجاح',
      },
    })
  }

  const handleCancel = () => {
    if (window.history.length > 1) {
      navigate(-1)
      return
    }

    navigate('/login')
  }

  return (
    <AuthPageShell
      title="تسجيل الخروج"
      loading={isLoading}
      loadingLabel="جاري إنهاء الجلسة بأمان..."
    >
      <div className="auth-page__form">
        <p className="auth-page__message-block">
          هل أنت متأكد من رغبتك في تسجيل
          <br />
          الخروج من النظام؟
        </p>

        {(localError || error) && (
          <AuthAlert type="error">
            {localError || error?.message}
          </AuthAlert>
        )}

        <div className="auth-page__actions">
          <AuthButton
            type="button"
            variant="primary"
            loading={isLoading}
            disabled={isLoading}
            onClick={() => void handleConfirmLogout()}
          >
            نعم
          </AuthButton>

          <AuthButton
            type="button"
            variant="primary"
            disabled={isLoading}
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
