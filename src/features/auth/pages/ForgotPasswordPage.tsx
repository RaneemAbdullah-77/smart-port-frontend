
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthAlert, AuthButton, AuthInput } from '../components'
import AuthPageShell from './AuthPageShell'
import { isValidEmail } from './authPageUtils'
import { useForgotPassword } from '../hooks/useForgotPassword'

function ForgotPasswordPage() {
  const navigate = useNavigate()

  const {
    forgotPassword,
    isLoading,
    error,
  } = useForgotPassword()

  const [email, setEmail] = useState('')
  const [validationError, setValidationError] = useState('')

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const trimmedEmail = email.trim()

    if (!trimmedEmail) {
      setValidationError('يرجى إدخال البريد الإلكتروني أولاً')
      return
    }

    if (!isValidEmail(trimmedEmail)) {
      setValidationError('يرجى إدخال بريد إلكتروني صحيح')
      return
    }

    setValidationError('')

    try {
      await forgotPassword({
        email: trimmedEmail,
      })

      navigate('/check-email', {
        state: {
          email: trimmedEmail,
        },
      })
    } catch {
      // The hook handles and stores the API error.
    }
  }

  return (
    <AuthPageShell
      title="استعادة كلمة المرور"
      description={'هل نسيت كلمة المرور؟\nيرجى إدخال البريد الخاص بك لإعادة إنشاء كلمة المرور'}
      loading={isLoading}
      loadingLabel="جاري إرسال رابط الاستعادة..."
    >
      <form
        className="auth-page__form"
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
      >
        <AuthInput
          type="email"
          name="email"
          placeholder="البريد الإلكترونى"
          aria-label="البريد الإلكترونى"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            setValidationError('')
          }}
          aria-invalid={Boolean(validationError)}
          className={validationError ? 'auth-input--error' : ''}
          disabled={isLoading}
        />

        {validationError && (
          <AuthAlert type="error">
            {validationError}
          </AuthAlert>
        )}

        {error && !validationError && (
          <AuthAlert type="error">
            {error.message}
          </AuthAlert>
        )}

        <div className="auth-page__actions">
          <AuthButton
            type="button"
            variant="primary"
            onClick={() => navigate('/login')}
            disabled={isLoading}
          >
            رجوع
          </AuthButton>

          <AuthButton
            type="submit"
            variant="primary"
            loading={isLoading}
          >
            إرسال
          </AuthButton>
        </div>
      </form>
    </AuthPageShell>
  )
}

export default ForgotPasswordPage
